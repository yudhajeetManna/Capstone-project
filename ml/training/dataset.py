"""Build the feature matrix for every profile–scheme pair and the grouped split."""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import GroupShuffleSplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import RANDOM_SEED, TRAINING, load_schemes  # noqa: E402
from preprocessing.generate_labels import read_profiles  # noqa: E402
from app.eligibility.engine import EligibilityEngine  # noqa: E402
from app.ml.features import FEATURE_NAMES, build_features, structured_match_score  # noqa: E402
from app.ml.tfidf_model import TfidfSchemeModel  # noqa: E402


def build_pair_table(tfidf: TfidfSchemeModel | None = None):
    """Return (pairs DataFrame, schemes, tfidf model).  One row per (profile, scheme) with
    eligibility outcome, all features, structured score and the rule-derived label."""
    schemes = load_schemes()
    profiles = read_profiles(TRAINING / "entrepreneur_profiles.csv")
    labels = pd.read_csv(TRAINING / "profile_scheme_labels.csv")
    label_map = {(r.profile_id, r.scheme_code): int(r.label) for r in labels.itertuples()}
    tfidf = tfidf or TfidfSchemeModel().fit(schemes)
    engine = EligibilityEngine()
    rows = []
    for p in profiles:
        sims = tfidf.similarities(p)
        for s in schemes:
            res = engine.evaluate(p, s)
            feats = build_features(p, s, res, sims[s["scheme_code"]])
            row = {"profile_id": p["profile_id"], "scheme_code": s["scheme_code"], "eligibility_overall": res.overall,
                   "structured_score": structured_match_score(feats, res),
                   "label": label_map[(p["profile_id"], s["scheme_code"])]}
            row.update({k: feats[k] for k in feats})
            rows.append(row)
    return pd.DataFrame(rows), schemes, tfidf


def grouped_split(df: pd.DataFrame, seed: int = RANDOM_SEED):
    """60 / 20 / 20 split at the PROFILE level so no profile appears in two splits."""
    groups = df["profile_id"].values
    gss = GroupShuffleSplit(n_splits=1, test_size=0.4, random_state=seed)
    train_idx, rest_idx = next(gss.split(df, groups=groups))
    rest = df.iloc[rest_idx]
    gss2 = GroupShuffleSplit(n_splits=1, test_size=0.5, random_state=seed)
    val_rel, test_rel = next(gss2.split(rest, groups=rest["profile_id"].values))
    split = pd.Series("train", index=df.index)
    split.iloc[rest_idx[val_rel]] = "validation"
    split.iloc[rest_idx[test_rel]] = "test"
    return split


def feature_matrix(df: pd.DataFrame) -> np.ndarray:
    return df[FEATURE_NAMES].to_numpy(dtype=float)
