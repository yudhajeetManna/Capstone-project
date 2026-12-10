"""Step 4 – train the models.

* TF-IDF vectoriser fitted on the authentic scheme corpus → ml/saved_models/tfidf_model.joblib
* Logistic Regression (StandardScaler + LR) on rule-derived labels → ml/saved_models/logistic_regression.joblib
  - grouped 60/20/20 split by profile (no profile leaks across splits)
  - C chosen on the validation split by F1
* Split assignment saved to data/training/splits.csv for reproducibility
* Training metadata saved to reports/training_metadata.json
"""
from __future__ import annotations

import sys
import time
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, precision_score, recall_score, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import MODELS, RANDOM_SEED, REPORTS, TRAINING, dump_json  # noqa: E402
from training.dataset import build_pair_table, feature_matrix, grouped_split  # noqa: E402
from app.ml.classifier import RelevanceClassifier  # noqa: E402
from app.ml.features import FEATURE_NAMES  # noqa: E402

C_GRID = [0.01, 0.03, 0.1, 0.3, 1.0, 3.0, 10.0]
# scikit-learn >= 1.10 renames C -> alpha (= 1/C); C still works and keeps older versions compatible.
warnings.filterwarnings("ignore", category=FutureWarning, module="sklearn")


def main() -> None:
    t0 = time.time()
    df, schemes, tfidf = build_pair_table()
    df["split"] = grouped_split(df)
    df[["profile_id", "scheme_code", "split", "label"]].to_csv(TRAINING / "splits.csv", index=False)
    tfidf.save(MODELS / "tfidf_model.joblib")

    tr, va, te = (df[df.split == s] for s in ("train", "validation", "test"))
    Xtr, ytr = feature_matrix(tr), tr.label.values
    Xva, yva = feature_matrix(va), va.label.values

    best = None
    val_rows = []
    for C in C_GRID:
        pipe = Pipeline([("scaler", StandardScaler()),
                         ("clf", LogisticRegression(C=C, class_weight="balanced", max_iter=2000,
                                                    random_state=RANDOM_SEED))])
        pipe.fit(Xtr, ytr)
        pv = pipe.predict(Xva)
        f1 = f1_score(yva, pv)
        val_rows.append({"C": C, "val_f1": round(f1, 4), "val_precision": round(precision_score(yva, pv), 4),
                         "val_recall": round(recall_score(yva, pv), 4),
                         "val_auc": round(roc_auc_score(yva, pipe.predict_proba(Xva)[:, 1]), 4)})
        if best is None or f1 > best[1]:
            best = (C, f1, pipe)
    C_best, f1_best, pipe = best

    coefs = {n: round(float(c), 4) for n, c in zip(FEATURE_NAMES, pipe.named_steps["clf"].coef_.ravel())}
    meta = {
        "trained_on": time.strftime("%Y-%m-%d %H:%M:%S"),
        "status": "ok",
        "label_source": "rule_derived_synthetic (see data/training/README.md)",
        "n_schemes": len(schemes), "n_profiles": int(df.profile_id.nunique()), "n_pairs": int(len(df)),
        "split_sizes": {"train": int(len(tr)), "validation": int(len(va)), "test": int(len(te))},
        "split_profiles": {"train": int(tr.profile_id.nunique()), "validation": int(va.profile_id.nunique()),
                           "test": int(te.profile_id.nunique())},
        "positive_rate": {"train": round(float(ytr.mean()), 4), "validation": round(float(yva.mean()), 4),
                          "test": round(float(te.label.mean()), 4)},
        "features": FEATURE_NAMES,
        "excluded_rubric_features": ["purpose_pass", "special_benefit_applies"],
        "hyperparameters": {"model": "LogisticRegression", "C": C_best, "class_weight": "balanced",
                            "penalty": "l2", "solver": "lbfgs", "max_iter": 2000, "scaler": "StandardScaler",
                            "C_grid": C_GRID, "selection_metric": "validation F1"},
        "validation_grid": val_rows,
        "coefficients_standardised": coefs,
        "tfidf_params": {"ngram_range": [1, 2], "min_df": 1, "max_df": 0.95, "sublinear_tf": True,
                         "stop_words": "english", "vocabulary_size": int(len(tfidf.vectorizer.vocabulary_))},
        "train_seconds": round(time.time() - t0, 2),
        "random_seed": RANDOM_SEED,
    }
    RelevanceClassifier(pipe, meta).save(MODELS / "logistic_regression.joblib")
    dump_json(meta, REPORTS / "training_metadata.json")
    print(f"TF-IDF vocabulary: {meta['tfidf_params']['vocabulary_size']} terms over {len(schemes)} schemes")
    print(f"Pairs: {len(df)} | train {len(tr)} / val {len(va)} / test {len(te)} (profiles "
          f"{meta['split_profiles']})")
    print(f"Best C = {C_best} (validation F1 = {f1_best:.4f})")
    print("Standardised coefficients:", coefs)
    print(f"Saved models → {MODELS}")


if __name__ == "__main__":
    main()
