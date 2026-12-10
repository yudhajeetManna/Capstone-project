"""Step 5 – evaluate the three recommendation approaches on the held-out TEST profiles.

Approaches compared (all ranked over the eligibility-filtered candidate set, i.e. the
production pipeline; an unfiltered variant is also reported to show why the
mandatory filter matters):

    tfidf        – cosine similarity only
    logreg       – Logistic Regression probability only
    hybrid       – 0.45·tfidf + 0.35·logreg + 0.20·structured  (configured weights)
    structured   – structured match score only (extra baseline)

Metrics: Precision@K, Recall@K, F1@K, MAP@K, NDCG@K for K ∈ {3, 5, 10}; plus pair-level
classification metrics for the classifier and the "mandatory-violation rate@K" of the
unfiltered rankings.

Ground truth = rule-derived synthetic labels, so these numbers measure agreement with the
documented relevance rubric, not real-world success.

Outputs: reports/evaluation_results.json, reports/model_comparison.csv,
         reports/evaluation_report.md, reports/charts/*.png
"""
from __future__ import annotations

import sys
import time
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, precision_score, recall_score,
                             roc_auc_score)

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import CHARTS, MODELS, REPORTS, TRAINING, dump_json  # noqa: E402
from evaluation.metrics import average_precision_at_k, f1_at_k, mean, ndcg_at_k, precision_at_k, recall_at_k  # noqa: E402
from training.dataset import build_pair_table, feature_matrix  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.ml.classifier import RelevanceClassifier  # noqa: E402
from app.ml.hybrid import hybrid_score  # noqa: E402
from app.ml.tfidf_model import TfidfSchemeModel  # noqa: E402

KS = [3, 5, 10]
METHODS = ["tfidf", "logreg", "hybrid", "structured"]


def rank_metrics(df: pd.DataFrame, score_col: str, filtered: bool) -> dict:
    out = {f"{m}@{k}": [] for k in KS for m in ("precision", "recall", "f1", "map", "ndcg")}
    violations = {f"violation_rate@{k}": [] for k in KS}
    for pid, g in df.groupby("profile_id"):
        relevant = set(g.loc[g.label == 1, "scheme_code"])
        cand = g[g.eligibility_overall != "NOT_ELIGIBLE"] if filtered else g
        ranked = list(cand.sort_values(score_col, ascending=False).scheme_code)
        if not relevant:
            continue   # no relevant scheme exists for this profile – ranking metrics undefined
        for k in KS:
            out[f"precision@{k}"].append(precision_at_k(ranked, relevant, k))
            out[f"recall@{k}"].append(recall_at_k(ranked, relevant, k))
            out[f"f1@{k}"].append(f1_at_k(ranked, relevant, k))
            out[f"map@{k}"].append(average_precision_at_k(ranked, relevant, k))
            out[f"ndcg@{k}"].append(ndcg_at_k(ranked, relevant, k))
            top = cand.set_index("scheme_code").loc[ranked[:k]]
            violations[f"violation_rate@{k}"].append(float((top.eligibility_overall == "NOT_ELIGIBLE").mean()))
    res = {k: round(mean(v), 4) for k, v in out.items()}
    res.update({k: round(mean(v), 4) for k, v in violations.items()})
    res["profiles_evaluated"] = len(out["precision@5"])
    return res


def main() -> None:
    t0 = time.time()
    tfidf = TfidfSchemeModel.load(MODELS / "tfidf_model.joblib")
    clf = RelevanceClassifier.load(MODELS / "logistic_regression.joblib")
    if not clf.available:
        raise SystemExit("Classifier not trained – run ml/training/train.py first")
    df, schemes, _ = build_pair_table(tfidf)
    splits = pd.read_csv(TRAINING / "splits.csv")
    df = df.merge(splits[["profile_id", "scheme_code", "split"]], on=["profile_id", "scheme_code"])
    weights = settings.hybrid_weights

    df["tfidf"] = df["tfidf_similarity"]
    df["logreg"] = clf.pipeline.predict_proba(feature_matrix(df))[:, 1]
    df["structured"] = df["structured_score"]
    df["hybrid"] = [hybrid_score(t, l, s, weights)["hybrid_score"]
                    for t, l, s in zip(df.tfidf, df.logreg, df.structured)]

    results = {"generated_on": time.strftime("%Y-%m-%d %H:%M:%S"), "weights": weights,
               "label_source": "rule_derived_synthetic", "ks": KS,
               "note": "Ground truth labels are rule-derived from documented relevance criteria applied to synthetic "
                       "profiles. Metrics measure agreement with that rubric, not real-world recommendation success "
                       "or approval probability.",
               "dataset": {"schemes": len(schemes), "profiles": int(df.profile_id.nunique()), "pairs": int(len(df)),
                           "positive_rate": round(float(df.label.mean()), 4)},
               "splits": {}, "ranking": {}, "ranking_unfiltered": {}, "classification": {}}
    for s in ("train", "validation", "test"):
        part = df[df.split == s]
        results["splits"][s] = {"pairs": int(len(part)), "profiles": int(part.profile_id.nunique()),
                                "positive_rate": round(float(part.label.mean()), 4)}

    test = df[df.split == "test"]
    for m in METHODS:
        results["ranking"][m] = rank_metrics(test, m, filtered=True)
        results["ranking_unfiltered"][m] = rank_metrics(test, m, filtered=False)

    # Pair-level classification metrics (classifier, threshold 0.5) on val + test
    for s in ("validation", "test"):
        part = df[df.split == s]
        pred = (part.logreg >= 0.5).astype(int)
        cm = confusion_matrix(part.label, pred, labels=[0, 1])
        results["classification"][s] = {
            "accuracy": round(accuracy_score(part.label, pred), 4),
            "precision": round(precision_score(part.label, pred, zero_division=0), 4),
            "recall": round(recall_score(part.label, pred, zero_division=0), 4),
            "f1": round(f1_score(part.label, pred, zero_division=0), 4),
            "roc_auc": round(roc_auc_score(part.label, part.logreg), 4),
            "confusion_matrix": {"tn": int(cm[0, 0]), "fp": int(cm[0, 1]), "fn": int(cm[1, 0]), "tp": int(cm[1, 1])},
        }
    # Classifier-free baseline for the same pair-level task: TF-IDF similarity thresholded at the value
    # that maximises F1 on the validation split (so the comparison is fair).
    val = df[df.split == "validation"]
    best_t, best_f1 = 0.0, -1
    for t in np.linspace(0.01, 0.6, 60):
        f = f1_score(val.label, (val.tfidf >= t).astype(int), zero_division=0)
        if f > best_f1:
            best_t, best_f1 = float(t), f
    pred = (test.tfidf >= best_t).astype(int)
    results["classification"]["tfidf_threshold_baseline_test"] = {
        "threshold_from_validation": round(best_t, 3),
        "precision": round(precision_score(test.label, pred, zero_division=0), 4),
        "recall": round(recall_score(test.label, pred, zero_division=0), 4),
        "f1": round(f1_score(test.label, pred, zero_division=0), 4),
        "roc_auc": round(roc_auc_score(test.label, test.tfidf), 4),
    }

    # Which method is best?  Use NDCG@5 and MAP@5 on the filtered test ranking.
    ranking = results["ranking"]
    best_by = {metric: max(METHODS, key=lambda m: ranking[m][metric]) for metric in ("precision@5", "recall@5", "f1@5", "map@5", "ndcg@5")}
    results["best_method_by_metric"] = best_by
    results["classifier_coefficients"] = clf.coefficients()
    results["training_metadata"] = clf.metadata
    results["eval_seconds"] = round(time.time() - t0, 2)
    dump_json(results, REPORTS / "evaluation_results.json")

    # Comparison table
    rows = []
    for m in METHODS:
        for k in KS:
            r = ranking[m]
            rows.append({"method": m, "K": k, "precision": r[f"precision@{k}"], "recall": r[f"recall@{k}"],
                         "f1": r[f"f1@{k}"], "map": r[f"map@{k}"], "ndcg": r[f"ndcg@{k}"],
                         "violation_rate_unfiltered": results["ranking_unfiltered"][m][f"violation_rate@{k}"]})
    table = pd.DataFrame(rows)
    table.to_csv(REPORTS / "model_comparison.csv", index=False)

    # Charts
    k = 5
    fig, ax = plt.subplots(figsize=(8, 4.5))
    metrics = ["precision", "recall", "f1", "map", "ndcg"]
    x = np.arange(len(metrics))
    w = 0.2
    for i, m in enumerate(METHODS):
        vals = [ranking[m][f"{met}@{k}"] for met in metrics]
        ax.bar(x + (i - 1.5) * w, vals, w, label=m)
    ax.set_xticks(x); ax.set_xticklabels([f"{m}@{k}" for m in metrics]); ax.set_ylim(0, 1.05)
    ax.set_title(f"Ranking quality on held-out test profiles (K={k}, eligibility-filtered)")
    ax.legend(); ax.grid(axis="y", alpha=0.3); fig.tight_layout()
    fig.savefig(CHARTS / "ranking_metrics_at_5.png", dpi=150); plt.close(fig)

    fig, ax = plt.subplots(figsize=(8, 4.5))
    for m in METHODS:
        ax.plot(KS, [ranking[m][f"ndcg@{kk}"] for kk in KS], marker="o", label=f"{m} NDCG@K")
    ax.set_xlabel("K"); ax.set_ylabel("NDCG@K"); ax.set_ylim(0, 1.05); ax.set_xticks(KS)
    ax.set_title("NDCG@K by method (test split)"); ax.legend(); ax.grid(alpha=0.3); fig.tight_layout()
    fig.savefig(CHARTS / "ndcg_vs_k.png", dpi=150); plt.close(fig)

    fig, ax = plt.subplots(figsize=(8, 4.5))
    for i, m in enumerate(METHODS):
        ax.bar(x[:len(KS)] + (i - 1.5) * w, [results["ranking_unfiltered"][m][f"violation_rate@{kk}"] for kk in KS], w, label=m)
    ax.set_xticks(x[:len(KS)]); ax.set_xticklabels([f"K={kk}" for kk in KS])
    ax.set_title("Share of top-K schemes that FAIL a mandatory condition if eligibility filtering is removed")
    ax.set_ylabel("violation rate"); ax.legend(); ax.grid(axis="y", alpha=0.3); fig.tight_layout()
    fig.savefig(CHARTS / "mandatory_violation_unfiltered.png", dpi=150); plt.close(fig)

    coef = clf.coefficients()
    fig, ax = plt.subplots(figsize=(8, 5))
    names = sorted(coef, key=lambda n: coef[n])
    ax.barh(names, [coef[n] for n in names], color=["#C0392B" if coef[n] < 0 else "#138808" for n in names])
    ax.set_title("Logistic Regression standardised coefficients"); ax.grid(axis="x", alpha=0.3); fig.tight_layout()
    fig.savefig(CHARTS / "logreg_coefficients.png", dpi=150); plt.close(fig)

    # Markdown report
    md = ["# Model evaluation report", "", f"Generated: {results['generated_on']}", "",
          "> Labels are rule-derived from documented relevance criteria applied to **synthetic** profiles. "
          "These metrics measure agreement with that rubric and do **not** demonstrate real-world recommendation "
          "success or predict government approval.", "",
          "## Dataset", "",
          f"- Schemes: {len(schemes)}  ·  Synthetic profiles: {results['dataset']['profiles']}  ·  Pairs: {results['dataset']['pairs']}  ·  Positive rate: {results['dataset']['positive_rate']:.3f}",
          "- Grouped split by profile (no profile in two splits): " + ", ".join(
              f"{s}: {v['profiles']} profiles / {v['pairs']} pairs" for s, v in results["splits"].items()),
          f"- Hybrid weights: {weights}", "",
          "## Ranking metrics (test split, eligibility-filtered candidates)", "",
          "| Method | K | Precision@K | Recall@K | F1@K | MAP@K | NDCG@K |", "|---|---|---|---|---|---|---|"]
    for r in rows:
        md.append(f"| {r['method']} | {r['K']} | {r['precision']:.3f} | {r['recall']:.3f} | {r['f1']:.3f} | {r['map']:.3f} | {r['ndcg']:.3f} |")
    md += ["", "Best method per metric at K=5: " + ", ".join(f"{k} → **{v}**" for k, v in best_by.items()), "",
           "## Why mandatory filtering matters", "",
           "Violation rate@K = share of top-K schemes that FAIL at least one mandatory eligibility condition when the "
           "ranking is NOT filtered:", "", "| Method | K=3 | K=5 | K=10 |", "|---|---|---|---|"]
    for m in METHODS:
        u = results["ranking_unfiltered"][m]
        md.append(f"| {m} | {u['violation_rate@3']:.3f} | {u['violation_rate@5']:.3f} | {u['violation_rate@10']:.3f} |")
    md += ["", "In the production pipeline the filter is always applied, so this rate is 0 by construction.", "",
           "## Pair-level classification (Logistic Regression, threshold 0.5)", "",
           "| Split | Accuracy | Precision | Recall | F1 | ROC-AUC |", "|---|---|---|---|---|---|"]
    for s in ("validation", "test"):
        c = results["classification"][s]
        md.append(f"| {s} | {c['accuracy']:.3f} | {c['precision']:.3f} | {c['recall']:.3f} | {c['f1']:.3f} | {c['roc_auc']:.3f} |")
    b = results["classification"]["tfidf_threshold_baseline_test"]
    md += ["", f"TF-IDF-threshold baseline on test (threshold {b['threshold_from_validation']} chosen on validation): "
           f"precision {b['precision']:.3f}, recall {b['recall']:.3f}, F1 {b['f1']:.3f}, ROC-AUC {b['roc_auc']:.3f}.", "",
           "## Classifier coefficients (standardised)", "", "| Feature | Coefficient |", "|---|---|"]
    for n, c in sorted(coef.items(), key=lambda kv: -abs(kv[1])):
        md.append(f"| {n} | {c:+.3f} |")
    md += ["", "## Charts", "", "![](charts/ranking_metrics_at_5.png)", "![](charts/ndcg_vs_k.png)",
           "![](charts/mandatory_violation_unfiltered.png)", "![](charts/logreg_coefficients.png)", ""]
    (REPORTS / "evaluation_report.md").write_text("\n".join(md), encoding="utf-8")

    print(table.to_string(index=False))
    print("\nBest method by metric @5:", best_by)
    print("Classification (test):", results["classification"]["test"])
    print(f"Reports → {REPORTS}")


if __name__ == "__main__":
    main()
