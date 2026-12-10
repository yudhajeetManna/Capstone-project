"""End-to-end recommendation pipeline.

    1. read profile
    2. evaluate eligibility for every scheme (rule engine)
    3. split: NOT_ELIGIBLE → "may not qualify"; others → candidates
    4. TF-IDF similarity, structured features, classifier probability
    5. hybrid score (weights from config)
    6. rank candidates, build explanations
    7. return ranked recommendations + excluded schemes with reasons

A failed mandatory condition can never be overridden: excluded schemes are not
even scored for ranking (their ML scores are computed only for transparency).
"""
from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence

from app.core.config import settings
from app.eligibility.engine import NOT_ELIGIBLE, EligibilityEngine
from app.ml.classifier import RelevanceClassifier
from app.ml.features import build_features, structured_match_score
from app.ml.hybrid import hybrid_score
from app.ml.explain import build_explanation
from app.ml.tfidf_model import TfidfSchemeModel

log = logging.getLogger(__name__)

TFIDF_PATH = Path(settings.MODEL_DIR) / "tfidf_model.joblib"
CLASSIFIER_PATH = Path(settings.MODEL_DIR) / "logistic_regression.joblib"

PUBLIC_SCHEME_FIELDS = ("id", "scheme_code", "scheme_name", "short_name", "ministry", "scheme_category",
                        "description", "funding_details", "loan_or_subsidy_type", "application_url",
                        "official_source_url", "last_verified_date", "scheme_status")


class Recommender:
    def __init__(self, schemes: Sequence[Dict[str, Any]], tfidf: Optional[TfidfSchemeModel] = None,
                 classifier: Optional[RelevanceClassifier] = None, engine: Optional[EligibilityEngine] = None,
                 weights: Optional[Dict[str, float]] = None):
        self.schemes = list(schemes)
        self.engine = engine or EligibilityEngine()
        self.weights = weights or settings.hybrid_weights
        # TF-IDF: load the persisted model if it covers the same schemes, otherwise fit on the fly.
        codes = [s["scheme_code"] for s in self.schemes]
        if tfidf is not None and set(tfidf.scheme_codes) == set(codes):
            self.tfidf = tfidf
        else:
            self.tfidf = TfidfSchemeModel().fit(self.schemes)
        self.classifier = classifier or RelevanceClassifier(None, {"status": "not_loaded"})

    @classmethod
    def from_disk(cls, schemes: Sequence[Dict[str, Any]]) -> "Recommender":
        tfidf = TfidfSchemeModel.load(TFIDF_PATH) if TFIDF_PATH.exists() else None
        clf = RelevanceClassifier.load(CLASSIFIER_PATH)
        if not clf.available:
            log.warning("Logistic Regression model unavailable (%s); hybrid falls back to TF-IDF + structured.",
                        clf.metadata.get("status"))
        return cls(schemes, tfidf=tfidf, classifier=clf)

    # ------------------------------------------------------------------ #
    def score_pairs(self, profile: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Compute eligibility + all three scores for every scheme (no filtering)."""
        sims = self.tfidf.similarities(profile)
        rows = []
        feats_list = []
        for s in self.schemes:
            result = self.engine.evaluate(profile, s)
            sim = sims.get(s["scheme_code"], 0.0)
            feats = build_features(profile, s, result, sim)
            feats_list.append(feats)
            rows.append({"scheme": s, "eligibility": result, "features": feats, "tfidf_similarity": sim,
                         "structured_match_score": structured_match_score(feats, result)})
        probs = self.classifier.predict_proba_many(feats_list)
        for row, p in zip(rows, probs):
            row["classifier_probability"] = None if p is None else round(p, 4)
            h = hybrid_score(row["tfidf_similarity"], p, row["structured_match_score"], self.weights)
            row["scores"] = {"tfidf_similarity": round(row["tfidf_similarity"], 4),
                             "classifier_probability": row["classifier_probability"],
                             "structured_match_score": row["structured_match_score"], **h}
        return rows

    def recommend(self, profile: Dict[str, Any], top_k: Optional[int] = None) -> Dict[str, Any]:
        rows = self.score_pairs(profile)
        candidates = [r for r in rows if r["eligibility"].overall != NOT_ELIGIBLE]
        excluded = [r for r in rows if r["eligibility"].overall == NOT_ELIGIBLE]
        candidates.sort(key=lambda r: r["scores"]["hybrid_score"], reverse=True)
        excluded.sort(key=lambda r: r["scores"]["hybrid_score"], reverse=True)

        recommended: List[Dict[str, Any]] = []
        prev = None
        for rank, r in enumerate(candidates, start=1):
            item = self._serialise(profile, r, rank, prev)
            recommended.append(item)
            prev = item
        not_eligible = [self._serialise(profile, r, None, None) for r in excluded]
        if top_k:
            recommended = recommended[:top_k]

        return {
            "model_version": settings.MODEL_VERSION,
            "weights": self.weights,
            "classifier_available": self.classifier.available,
            "classifier_status": self.classifier.metadata.get("status", "ok" if self.classifier.available else "unavailable"),
            "total_schemes": len(rows),
            "eligible_count": sum(1 for r in candidates if r["eligibility"].overall == "ELIGIBLE"),
            "info_required_count": sum(1 for r in candidates if r["eligibility"].overall == "INFORMATION_REQUIRED"),
            "not_eligible_count": len(excluded),
            "recommended": recommended,
            "not_eligible": not_eligible,
            "disclaimer": "Recommendations indicate relevance to documented scheme criteria. They do not guarantee "
                          "approval, funding or a successful application. Verify details on the official portal.",
        }

    def _serialise(self, profile: Dict[str, Any], r: Dict[str, Any], rank: Optional[int],
                   prev: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        s = r["scheme"]
        top_terms = self.tfidf.top_terms(profile, s["scheme_code"])
        item = {
            "rank": rank,
            "scheme_name": s["scheme_name"],
            "scheme": {k: s.get(k) for k in PUBLIC_SCHEME_FIELDS},
            "eligibility_status": r["eligibility"].overall,
            "eligibility": r["eligibility"].to_dict(),
            "scores": r["scores"],
            "features": r["features"],
        }
        item["explanation"] = build_explanation(profile, s, r["eligibility"], r["features"], r["scores"],
                                                top_terms, rank, prev)
        return item
