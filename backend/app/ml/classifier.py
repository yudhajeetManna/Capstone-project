"""Model 2 – Logistic Regression relevance classifier (inference wrapper).

The training code lives in ml/training/train.py.  Here we only load the
persisted pipeline (StandardScaler + LogisticRegression) and predict the
probability that a profile–scheme pair is relevant.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
import numpy as np

from app.ml.features import FEATURE_NAMES, feature_vector


class RelevanceClassifier:
    def __init__(self, pipeline=None, metadata: Optional[Dict[str, Any]] = None):
        self.pipeline = pipeline
        self.metadata = metadata or {}

    @property
    def available(self) -> bool:
        return self.pipeline is not None

    def predict_proba(self, feats: Dict[str, float]) -> Optional[float]:
        if not self.available:
            return None
        x = np.asarray([feature_vector(feats)], dtype=float)
        return float(self.pipeline.predict_proba(x)[0, 1])

    def predict_proba_many(self, feats_list: List[Dict[str, float]]) -> List[Optional[float]]:
        if not self.available or not feats_list:
            return [None] * len(feats_list)
        x = np.asarray([feature_vector(f) for f in feats_list], dtype=float)
        return [float(p) for p in self.pipeline.predict_proba(x)[:, 1]]

    def coefficients(self) -> Dict[str, float]:
        """Standardised coefficients, used to explain which features matter."""
        if not self.available:
            return {}
        lr = self.pipeline.named_steps.get("clf")
        return {n: float(c) for n, c in zip(FEATURE_NAMES, lr.coef_.ravel())}

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump({"pipeline": self.pipeline, "metadata": self.metadata, "feature_names": FEATURE_NAMES}, path)

    @classmethod
    def load(cls, path: Path) -> "RelevanceClassifier":
        if not Path(path).exists():
            return cls(None, {"status": "not_trained"})
        obj = joblib.load(path)
        if obj.get("feature_names") != FEATURE_NAMES:
            # Feature set changed since training: refuse to use a mismatched model.
            return cls(None, {"status": "feature_mismatch"})
        return cls(obj["pipeline"], obj.get("metadata", {}))
