"""Model 3 – hybrid weighted score.

    hybrid = w_tfidf * tfidf_similarity + w_clf * classifier_probability + w_struct * structured_score

Weights come from configuration (default 0.45 / 0.35 / 0.20).  If the
classifier is unavailable its weight is redistributed proportionally to the
other two components and the response says so.
"""
from __future__ import annotations

from typing import Dict, Optional


def hybrid_score(tfidf_similarity: float, classifier_probability: Optional[float], structured_score: float,
                 weights: Dict[str, float]) -> Dict[str, float]:
    w_t, w_c, w_s = weights["tfidf"], weights["classifier"], weights["structured"]
    if classifier_probability is None:
        total = w_t + w_s
        w_t, w_c, w_s = w_t / total, 0.0, w_s / total
        classifier_probability = 0.0
    score = w_t * tfidf_similarity + w_c * classifier_probability + w_s * structured_score
    return {
        "hybrid_score": round(float(score), 4),
        "tfidf_contribution": round(w_t * tfidf_similarity, 4),
        "classifier_contribution": round(w_c * classifier_probability, 4),
        "structured_contribution": round(w_s * structured_score, 4),
        "effective_weights": {"tfidf": round(w_t, 3), "classifier": round(w_c, 3), "structured": round(w_s, 3)},
    }
