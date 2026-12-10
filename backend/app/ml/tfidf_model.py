"""Model 1 – TF-IDF + cosine similarity (content-based)."""
from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Sequence

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.ml.text import profile_to_text, scheme_to_text

TFIDF_PARAMS = dict(ngram_range=(1, 2), min_df=1, max_df=0.95, sublinear_tf=True, stop_words="english")


class TfidfSchemeModel:
    def __init__(self, params: Dict[str, Any] | None = None):
        self.vectorizer = TfidfVectorizer(**(params or TFIDF_PARAMS))
        self.scheme_codes: List[str] = []
        self.scheme_matrix = None

    def fit(self, schemes: Sequence[Dict[str, Any]]) -> "TfidfSchemeModel":
        docs = [s.get("tfidf_document") or scheme_to_text(s) for s in schemes]
        self.scheme_codes = [s["scheme_code"] for s in schemes]
        if len(docs) < 20:
            # max_df as a proportion is meaningless for tiny corpora (e.g. unit tests); keep every term.
            self.vectorizer.set_params(max_df=1.0)
        self.scheme_matrix = self.vectorizer.fit_transform(docs)
        return self

    def similarities(self, profile: Dict[str, Any]) -> Dict[str, float]:
        """Cosine similarity between the profile pseudo-document and each scheme."""
        if self.scheme_matrix is None:
            raise RuntimeError("TF-IDF model is not fitted")
        vec = self.vectorizer.transform([profile_to_text(profile)])
        sims = cosine_similarity(vec, self.scheme_matrix).ravel()
        return {code: float(s) for code, s in zip(self.scheme_codes, sims)}

    def top_terms(self, profile: Dict[str, Any], scheme_code: str, n: int = 5) -> List[str]:
        """Terms that contribute most to the profile–scheme similarity (for explanations)."""
        if scheme_code not in self.scheme_codes:
            return []
        idx = self.scheme_codes.index(scheme_code)
        pv = self.vectorizer.transform([profile_to_text(profile)]).toarray().ravel()
        sv = self.scheme_matrix[idx].toarray().ravel()
        contrib = pv * sv
        order = np.argsort(-contrib)
        names = self.vectorizer.get_feature_names_out()
        return [str(names[i]) for i in order[:n] if contrib[i] > 0]

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump({"vectorizer": self.vectorizer, "scheme_codes": self.scheme_codes,
                     "scheme_matrix": self.scheme_matrix, "params": TFIDF_PARAMS}, path)

    @classmethod
    def load(cls, path: Path) -> "TfidfSchemeModel":
        obj = joblib.load(path)
        m = cls()
        m.vectorizer, m.scheme_codes, m.scheme_matrix = obj["vectorizer"], obj["scheme_codes"], obj["scheme_matrix"]
        return m
