# Model evaluation report

Generated: 2026-12-10 13:59:20

> Labels are rule-derived from documented relevance criteria applied to **synthetic** profiles. These metrics measure agreement with that rubric and do **not** demonstrate real-world recommendation success or predict government approval.

## Dataset

- Schemes: 30  ·  Synthetic profiles: 200  ·  Pairs: 6000  ·  Positive rate: 0.184
- Grouped split by profile (no profile in two splits): train: 120 profiles / 3600 pairs, validation: 40 profiles / 1200 pairs, test: 40 profiles / 1200 pairs
- Hybrid weights: {'tfidf': 0.45, 'classifier': 0.35, 'structured': 0.2}

## Ranking metrics (test split, eligibility-filtered candidates)

| Method | K | Precision@K | Recall@K | F1@K | MAP@K | NDCG@K |
|---|---|---|---|---|---|---|
| tfidf | 3 | 0.817 | 0.571 | 0.643 | 0.833 | 0.879 |
| tfidf | 5 | 0.715 | 0.790 | 0.724 | 0.805 | 0.872 |
| tfidf | 10 | 0.477 | 0.985 | 0.625 | 0.881 | 0.943 |
| logreg | 3 | 0.933 | 0.639 | 0.727 | 0.975 | 0.982 |
| logreg | 5 | 0.800 | 0.860 | 0.800 | 0.934 | 0.957 |
| logreg | 10 | 0.485 | 0.997 | 0.634 | 0.966 | 0.987 |
| hybrid | 3 | 0.950 | 0.651 | 0.741 | 0.992 | 0.994 |
| hybrid | 5 | 0.840 | 0.900 | 0.839 | 0.979 | 0.988 |
| hybrid | 10 | 0.485 | 0.997 | 0.634 | 0.980 | 0.992 |
| structured | 3 | 0.958 | 0.660 | 0.750 | 1.000 | 1.000 |
| structured | 5 | 0.855 | 0.916 | 0.855 | 1.000 | 1.000 |
| structured | 10 | 0.487 | 1.000 | 0.636 | 1.000 | 1.000 |

Best method per metric at K=5: precision@5 → **structured**, recall@5 → **structured**, f1@5 → **structured**, map@5 → **structured**, ndcg@5 → **structured**

## Why mandatory filtering matters

Violation rate@K = share of top-K schemes that FAIL at least one mandatory eligibility condition when the ranking is NOT filtered:

| Method | K=3 | K=5 | K=10 |
|---|---|---|---|
| tfidf | 0.417 | 0.465 | 0.517 |
| logreg | 0.000 | 0.005 | 0.188 |
| hybrid | 0.000 | 0.055 | 0.230 |
| structured | 0.325 | 0.375 | 0.475 |

In the production pipeline the filter is always applied, so this rate is 0 by construction.

## Pair-level classification (Logistic Regression, threshold 0.5)

| Split | Accuracy | Precision | Recall | F1 | ROC-AUC |
|---|---|---|---|---|---|
| validation | 0.950 | 0.807 | 0.964 | 0.878 | 0.988 |
| test | 0.945 | 0.765 | 0.954 | 0.849 | 0.990 |

TF-IDF-threshold baseline on test (threshold 0.08 chosen on validation): precision 0.441, recall 0.646, F1 0.524, ROC-AUC 0.824.

## Classifier coefficients (standardised)

| Feature | Coefficient |
|---|---|
| n_mandatory_fail | -7.008 |
| sector_explicit_match | +2.209 |
| stage_explicit_match | +1.570 |
| funding_fit_pass | +1.392 |
| sector_open | +1.306 |
| turnover_pass | -0.943 |
| registration_pass | +0.843 |
| category_pass | +0.598 |
| tfidf_similarity | +0.469 |
| stage_open | +0.441 |
| age_pass | -0.438 |
| income_pass | +0.298 |
| n_mandatory_unknown | +0.207 |
| state_pass | +0.000 |
| gender_pass | +0.000 |

## Charts

![](charts/ranking_metrics_at_5.png)
![](charts/ndcg_vs_k.png)
![](charts/mandatory_violation_unfiltered.png)
![](charts/logreg_coefficients.png)
