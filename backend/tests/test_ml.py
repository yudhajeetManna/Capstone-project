"""ML component tests: text preprocessing, TF-IDF, classifier, hybrid score, filtering, metrics."""
import sys
from pathlib import Path

import numpy as np
import pytest
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from app.eligibility.engine import EligibilityEngine, NOT_ELIGIBLE
from app.ml.classifier import RelevanceClassifier
from app.ml.features import FEATURE_NAMES, build_features, feature_vector, structured_match_score
from app.ml.hybrid import hybrid_score
from app.ml.recommender import Recommender
from app.ml.text import clean_text, profile_to_text, scheme_to_text
from app.ml.tfidf_model import TfidfSchemeModel

from tests.conftest import FIXTURE_SCHEMES

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "ml"))
from evaluation.metrics import average_precision_at_k, ndcg_at_k, precision_at_k, recall_at_k  # noqa: E402

SCHEMES = [{**s, "scheme_code": s["scheme_id"]} for s in FIXTURE_SCHEMES]
WEIGHTS = {"tfidf": 0.45, "classifier": 0.35, "structured": 0.20}


def test_clean_text():
    assert clean_text("  <b>Hello,</b> WORLD_wide!  ") == "hello world wide"
    assert clean_text(None) == ""


def test_scheme_and_profile_text(base_profile):
    doc = scheme_to_text(SCHEMES[1])
    assert "manufacturing" in doc and "subsidy" in doc
    ptxt = profile_to_text(base_profile)
    assert "manufacturing" in ptxt and "women" in ptxt and "machinery" in ptxt


def test_tfidf_similarity_in_range_and_ranks_matching_sector(base_profile):
    model = TfidfSchemeModel().fit(SCHEMES)
    sims = model.similarities(base_profile)
    assert set(sims) == {s["scheme_code"] for s in SCHEMES}
    assert all(0.0 <= v <= 1.0 for v in sims.values())
    # manufacturing profile should be textually closer to the manufacturing scheme than to the Kerala food grant
    assert sims["test_youth_manufacturing"] > sims["test_state_only"]
    assert model.top_terms(base_profile, "test_youth_manufacturing")  # non-empty explanation terms


def test_tfidf_save_and_load(tmp_path, base_profile):
    model = TfidfSchemeModel().fit(SCHEMES)
    model.save(tmp_path / "tfidf.joblib")
    loaded = TfidfSchemeModel.load(tmp_path / "tfidf.joblib")
    assert loaded.similarities(base_profile) == pytest.approx(model.similarities(base_profile))


def test_features_and_structured_score(base_profile):
    model = TfidfSchemeModel().fit(SCHEMES)
    sims = model.similarities(base_profile)
    res = EligibilityEngine().evaluate(base_profile, SCHEMES[1])
    feats = build_features(base_profile, SCHEMES[1], res, sims["test_youth_manufacturing"])
    assert feats["sector_explicit_match"] == 1.0 and feats["stage_explicit_match"] == 1.0
    assert len(feature_vector(feats)) == len(FEATURE_NAMES)
    assert "purpose_pass" not in FEATURE_NAMES and "purpose_pass" in feats   # withheld from classifier on purpose
    assert 0.0 <= structured_match_score(feats, res) <= 1.0


def test_logistic_regression_prediction(tmp_path, base_profile):
    rng = np.random.default_rng(0)
    X = rng.random((60, len(FEATURE_NAMES)))
    y = (X[:, 0] + X[:, -1] > 1.0).astype(int)
    pipe = Pipeline([("scaler", StandardScaler()), ("clf", LogisticRegression(max_iter=500))]).fit(X, y)
    clf = RelevanceClassifier(pipe, {"status": "ok"})
    clf.save(tmp_path / "lr.joblib")
    loaded = RelevanceClassifier.load(tmp_path / "lr.joblib")
    assert loaded.available
    feats = dict(zip(FEATURE_NAMES, X[0]))
    p = loaded.predict_proba(feats)
    assert 0.0 <= p <= 1.0
    assert set(loaded.coefficients()) == set(FEATURE_NAMES)
    assert not RelevanceClassifier.load(tmp_path / "missing.joblib").available


def test_hybrid_score_formula_and_fallback():
    h = hybrid_score(0.5, 0.8, 0.6, WEIGHTS)
    assert h["hybrid_score"] == pytest.approx(0.45 * 0.5 + 0.35 * 0.8 + 0.20 * 0.6, abs=1e-4)
    # without a classifier the remaining weights are renormalised
    h2 = hybrid_score(0.5, None, 0.6, WEIGHTS)
    assert h2["effective_weights"]["classifier"] == 0.0
    assert h2["hybrid_score"] == pytest.approx((0.45 * 0.5 + 0.20 * 0.6) / 0.65, abs=1e-3)


def test_high_similarity_cannot_override_mandatory_failure(base_profile):
    """A manufacturing profile aged 45 is textually very similar to the youth scheme but must be excluded."""
    base_profile["age"] = 45
    rec = Recommender(SCHEMES, weights=WEIGHTS).recommend(base_profile)
    excluded = {r["scheme"]["scheme_code"] for r in rec["not_eligible"]}
    recommended = {r["scheme"]["scheme_code"] for r in rec["recommended"]}
    assert "test_youth_manufacturing" in excluded and "test_youth_manufacturing" not in recommended
    youth = next(r for r in rec["not_eligible"] if r["scheme"]["scheme_code"] == "test_youth_manufacturing")
    assert youth["scores"]["tfidf_similarity"] > 0.1   # it IS similar …
    assert youth["eligibility_status"] == NOT_ELIGIBLE  # … but still excluded
    assert all(r["eligibility_status"] != NOT_ELIGIBLE for r in rec["recommended"])


def test_ranking_is_sorted_and_explained(base_profile):
    rec = Recommender(SCHEMES, weights=WEIGHTS).recommend(base_profile)
    scores = [r["scores"]["hybrid_score"] for r in rec["recommended"]]
    assert scores == sorted(scores, reverse=True)
    assert [r["rank"] for r in rec["recommended"]] == list(range(1, len(scores) + 1))
    top = rec["recommended"][0]
    assert top["explanation"]["headline"] and top["explanation"]["matching_reasons"]
    if len(rec["recommended"]) > 1:
        assert "below" in rec["recommended"][1]["explanation"]["ranking_note"]


def test_no_scheme_matches_profile(base_profile):
    only_kerala = [s for s in SCHEMES if s["scheme_code"] == "test_state_only"]
    rec = Recommender(only_kerala, weights=WEIGHTS).recommend(base_profile)   # Karnataka user
    assert rec["recommended"] == [] and len(rec["not_eligible"]) == 1


def test_ranking_metrics():
    ranked = ["a", "b", "c", "d"]
    rel = {"a", "c", "x"}
    assert precision_at_k(ranked, rel, 2) == 0.5
    assert recall_at_k(ranked, rel, 4) == pytest.approx(2 / 3)
    assert average_precision_at_k(ranked, rel, 4) == pytest.approx((1 + 2 / 3) / 3)
    assert ndcg_at_k(["a", "c"], {"a", "c"}, 2) == pytest.approx(1.0)
    assert 0 < ndcg_at_k(["b", "a"], {"a"}, 2) < 1
