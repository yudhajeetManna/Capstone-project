# UdyamSetu 2.0 — Academic Report Content

*An Explainable Hybrid Machine-Learning-Based Government Scheme Recommendation and Eligibility Assessment System for Entrepreneurs.*

> Numbers quoted below were measured on 2026-12-10 by `scripts/run_ml_pipeline.sh` and are reproduced in `reports/evaluation_report.md`. Items marked **[PLACEHOLDER]** must be supplied by the students (screenshots, institution details, final page layout). No experimental result in this document is fabricated.

---

## 1. Abstract

Entrepreneurs in India, particularly first-generation and under-served founders, struggle to identify the government schemes for which they are eligible because scheme information is fragmented across ministry portals and eligibility conditions are expressed in administrative language. UdyamSetu 2.0 is a web-based decision-support system that (i) stores a verified, source-attributed dataset of 30 central government schemes, (ii) evaluates every documented eligibility condition with a modular rule engine that returns PASS, FAIL, UNKNOWN or NOT APPLICABLE for each condition, (iii) ranks the schemes that survive mandatory filtering with a hybrid relevance model combining TF-IDF cosine similarity, a Logistic Regression relevance classifier and a structured profile-to-scheme match score, and (iv) generates traceable, feature-based explanations for every recommendation. The system is implemented as a React/FastAPI application backed by SQLAlchemy (SQLite or PostgreSQL). Because no real applicant outcome data is publicly available, the classifier is trained on 6,000 rule-derived labels over 200 synthetic profiles, split by profile into training, validation and test sets. On the held-out test profiles the hybrid ranker reaches MAP@5 = 0.979 and NDCG@5 = 0.988, against 0.805 / 0.872 for TF-IDF alone; the classifier reaches F1 = 0.849 and ROC-AUC = 0.990 at pair level. Removing the eligibility filter would place an ineligible scheme in 41.7 % of TF-IDF top-3 slots, which quantifies why eligibility must be assessed independently of similarity. The limitations of synthetic labels are stated explicitly: the metrics measure agreement with documented relevance criteria, not real-world success.

**Keywords:** recommender systems, eligibility assessment, explainable AI, TF-IDF, logistic regression, hybrid ranking, government schemes, MSME.

## 2. Introduction

India operates several hundred central and state schemes that offer credit, subsidy, guarantee, training, certification and market-access support to micro, small and medium enterprises and to startups. Portals such as myScheme and Startup India list them, but they rely on the user to interpret eligibility. This project builds an end-to-end system that turns a structured profile into a ranked, explained shortlist. It is intentionally conservative: a scheme that fails a documented mandatory condition is never recommended regardless of how similar it looks, and missing user information is never assumed to satisfy a condition.

## 3. Problem statement

Given an entrepreneur profile *p* (personal attributes, business attributes, funding need) and a set of schemes *S* with documented conditions and descriptive text, produce (a) for each scheme an eligibility assessment over its conditions, (b) a ranked list of schemes that do not fail any mandatory condition, ordered by relevance, and (c) human-readable justifications for both (a) and (b), without claiming to predict government approval.

## 4. Objectives

1. Collect and verify a structured dataset of 20–30 schemes from official sources with provenance.
2. Design a modular, extensible rule-based eligibility engine with four outcome types.
3. Implement and compare three relevance models (TF-IDF cosine, Logistic Regression, hybrid).
4. Guarantee that machine-learned relevance cannot override failed mandatory conditions.
5. Produce feature-level explanations for every recommendation.
6. Evaluate with Precision@K, Recall@K, F1@K, MAP@K and NDCG@K on a leakage-free split.
7. Deliver a secure, documented, containerised full-stack application with tests.

## 5. Literature review and related work

* **Content-based filtering with TF-IDF and cosine similarity** is the classical approach for text-rich items with cold-start users (Salton & Buckley, 1988; Lops, de Gemmis & Semeraro, 2011). It requires no interaction history, which matches our setting.
* **Hybrid recommenders** combine content, collaborative and knowledge-based signals to overcome the weaknesses of each (Burke, 2002). Our hybrid is a weighted linear combination (Burke's "weighted" class).
* **Knowledge-based / constraint-based recommendation** (Felfernig & Burke, 2008) encodes hard requirements as constraints that filter candidates before ranking — the role our eligibility engine plays.
* **Learning to rank with logistic regression** over hand-crafted features is a standard, interpretable baseline (Liu, 2009).
* **Explainable recommendation** surveys (Zhang & Chen, 2020) distinguish post-hoc from intrinsically interpretable models; we use intrinsically interpretable components (rules, linear coefficients, shared terms).
* **Ranking evaluation**: MAP and NDCG (Järvelin & Kekäläinen, 2002) are the standard position-aware metrics used here.
* **Government scheme discovery in India**: the myScheme platform (Government of India) provides eligibility-based search but no public API and no explanation of ranking; academic prototypes typically use keyword matching or chatbots. **[PLACEHOLDER: add 3–5 peer-reviewed papers from your institution's library with full citations after reading them; do not cite papers you have not read.]**

## 6. Existing system

Manual discovery via ministry websites, bank branches, consultants, or portal search. Limitations: fragmented information, no personalised eligibility check, no explanation, and reliance on intermediaries. Keyword-matching prototypes can surface textually similar but ineligible schemes.

## 7. Proposed system

A three-stage pipeline — *eligibility filtering → hybrid relevance ranking → explanation* — behind a REST API and a responsive React dashboard, with a verified, dated and source-attributed scheme dataset, user accounts, history and saved schemes, and an admin dashboard reading live statistics and measured evaluation results.

## 8. System requirements

**Functional:** registration/login; profile capture with validation; scheme catalogue and details with official links; recommendation with eligibility statuses and explanations; history; saved schemes; feedback; admin statistics and model performance.
**Non-functional:** security (bcrypt, JWT, role checks, CORS, parameterised SQL, secrets in environment); maintainability (modular rules, single API-client file); reproducibility (seeded pipeline, persisted artefacts); portability (SQLite/PostgreSQL, Docker).
**Software:** Python 3.12, FastAPI, SQLAlchemy 2, scikit-learn 1.10, pandas, Node 18+/24, React 18, Vite 6, Tailwind 3, Docker.
**Hardware:** any laptop; the full pipeline runs in about one minute on a consumer CPU.

## 9. Architecture and design

See `docs/architecture.md` for the architecture, data-flow, use-case, ER, ML-workflow and eligibility-workflow diagrams (Mermaid). Key design decisions:

* Business logic lives only in the backend; the frontend renders API responses.
* The same `eligibility` and `ml` packages are used offline (training, evaluation) and online (API), eliminating train/serve skew.
* The recommender is cached per scheme-set signature and rebuilt automatically when schemes change.
* Every recommendation run is stored with a profile snapshot and full result JSON for reproducible history.

## 10. Database design

Six entities (`users`, `entrepreneur_profiles`, `schemes`, `recommendations`, `saved_schemes`, `feedback`) with foreign keys, a unique (user, scheme) constraint on saved schemes, indexes on e-mail, scheme_code, state, sector, stage, status and timestamps. List-valued attributes (sectors, stages, conditions, documents, source URLs) are JSON columns so the schema is identical on SQLite and PostgreSQL. Sensitive optional attributes (gender, social category, income, disability) are nullable and never exposed by public endpoints. ER diagram in `docs/architecture.md`.

## 11. Machine-learning methodology

### 11.1 Text representation
Scheme document = name + description + target beneficiaries + sectors + stages + benefits + category + conditions, plus synonym expansions of its sector/stage codes. Profile pseudo-document = template over the user's categorical answers with the same synonym lists. Cleaning: lower-casing, HTML/punctuation removal, whitespace collapsing. The vectoriser is fitted only on the 30 authentic scheme documents (8,160 uni/bi-gram terms, sublinear TF, English stop words).

### 11.2 Model 1 — TF-IDF + cosine similarity
`sim(p, s) = cos(v_p, v_s)` ∈ [0, 1]. Explanation: the top contributing shared terms are returned to the user.

### 11.3 Structured features and match score
Fifteen classifier features derived from eligibility rule outcomes (encoded PASS = 1, N/A = 0.5, UNKNOWN = 0.25, FAIL = 0), explicit/parent sector match, explicit stage match, counts of mandatory FAIL/UNKNOWN, and the TF-IDF similarity. The structured match score is a documented weighted average: sector 0.30, stage 0.20, funding fit 0.15, purpose alignment 0.15, special-category benefit 0.10, share of passed mandatory conditions 0.10.

### 11.4 Model 2 — Logistic Regression
Pipeline: `StandardScaler → LogisticRegression(penalty=l2, class_weight=balanced, max_iter=2000)`. C selected on the validation split by F1 from {0.01, 0.03, 0.1, 0.3, 1, 3, 10} → C = 1.0 (validation F1 0.879). Standardised coefficients (test model): `n_mandatory_fail` −7.01, `sector_explicit_match` +2.21, `stage_explicit_match` +1.57, `funding_fit_pass` +1.39, `sector_open` +1.31, `turnover_pass` −0.94, `registration_pass` +0.84, `tfidf_similarity` +0.47, … (full list in `reports/training_metadata.json`).

### 11.5 Model 3 — Hybrid
`hybrid = 0.45·sim + 0.35·P(relevant) + 0.20·structured`, weights from configuration and normalised; if the classifier artefact is missing its weight is redistributed and the response flags it.

### 11.6 Label creation (synthetic, rule-derived)
200 synthetic profiles (seed 42, documented distributions, deliberate missing values). For every pair: relevant ⇔ no mandatory FAIL **and** rubric points ≥ 3.5 (sector 2 explicit/parent or 1 open; stage 1 explicit or 0.5 open; funding fit 1 or 0.5 unspecified; purpose alignment 1; special-category benefit 1). 6,000 pairs, 1,102 positive (18.4 %). Two rubric inputs are withheld from the classifier's features. These labels are not real outcomes.

### 11.7 Data split
`GroupShuffleSplit` by `profile_id`: 120 / 40 / 40 profiles → 3,600 / 1,200 / 1,200 pairs (positive rate 18.9 % / 18.8 % / 16.3 %). No profile appears in two splits.

## 12. Eligibility engine

Sixteen rule classes, each returning PASS / FAIL / UNKNOWN / NOT_APPLICABLE with a message, a mandatory flag and a remediable flag: scheme status, age, state, income ceiling, sector (with a documented hierarchy: food processing and handicrafts ⊂ manufacturing; healthcare, education, tourism, technology ⊂ services), business stage, social category (supporting "SC/ST **or** women" lists), gender, disability, urban/rural, Udyam registration, DPIIT recognition, enterprise age, turnover ceiling (mandatory); funding fit and funding-purpose alignment (advisory). Aggregation: any mandatory FAIL → NOT_ELIGIBLE; else any mandatory UNKNOWN → INFORMATION_REQUIRED; else ELIGIBLE. Missing user data never passes a condition. A new rule is one class plus one registry entry. Workflow diagram in `docs/architecture.md`.

## 13. Implementation

* Backend: FastAPI routers (`auth`, `profiles`, `schemes`, `recommendations`, `saved`, `feedback`, `dashboard`, `admin`), Pydantic validation with controlled vocabularies, SQLAlchemy 2 ORM, JWT/bcrypt security, Swagger documentation.
* ML: `backend/app/ml/` (shared code) and `ml/` scripts (offline pipeline, joblib artefacts, matplotlib charts).
* Frontend: React pages for all ten required screens; recommendation cards show eligibility and relevance separately; the explanation panel lists reasons, condition groups, score contributions and ranking notes; the admin page charts the measured metrics with Recharts.
* DevOps: `scripts/setup.sh`, `run_ml_pipeline.sh`, Docker Compose (PostgreSQL + backend + nginx frontend).
* **[PLACEHOLDER: screenshots — landing page, profile form, recommendations (three tabs), scheme details with explanation panel, admin dashboard.]**

## 14. Results and evaluation

Test split (40 unseen synthetic profiles), ranking over eligibility-filtered candidates:

| Method | P@3 | R@3 | F1@3 | MAP@3 | NDCG@3 | P@5 | R@5 | F1@5 | MAP@5 | NDCG@5 | MAP@10 | NDCG@10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| TF-IDF | 0.817 | 0.571 | 0.643 | 0.833 | 0.879 | 0.715 | 0.790 | 0.724 | 0.805 | 0.872 | 0.881 | 0.943 |
| Logistic Regression | 0.933 | 0.639 | 0.727 | 0.975 | 0.982 | 0.800 | 0.860 | 0.800 | 0.934 | 0.957 | 0.966 | 0.987 |
| Hybrid | 0.950 | 0.651 | 0.741 | 0.992 | 0.994 | 0.840 | 0.900 | 0.839 | 0.979 | 0.988 | 0.980 | 0.992 |
| Structured only | 0.958 | 0.660 | 0.750 | 1.000 | 1.000 | 0.855 | 0.916 | 0.855 | 1.000 | 1.000 | 1.000 | 1.000 |

Pair-level classification (threshold 0.5), test: accuracy 0.945, precision 0.765, recall 0.954, F1 0.849, ROC-AUC 0.990 (confusion matrix TN 948, FP 57, FN 9, TP 186). A TF-IDF-threshold baseline (threshold 0.08 chosen on validation) reaches F1 0.524, ROC-AUC 0.824 on the same pairs.

Mandatory-violation rate of the *unfiltered* top-K (share of recommended schemes that fail a mandatory condition): TF-IDF 0.417 @3 / 0.465 @5 / 0.518 @10; LR 0.000 / 0.005 / 0.188; hybrid 0.000 / 0.055 / 0.230; structured 0.325 / 0.375 / 0.475.

**Interpretation.** (1) Textual similarity alone is a weak proxy for documented relevance and, unfiltered, would recommend ineligible schemes almost half of the time, confirming the need for an independent eligibility stage. (2) The classifier generalises to unseen profiles (ROC-AUC 0.99) even though two rubric inputs are hidden from it. (3) The hybrid ranking is within 0.01–0.02 of the structured upper bound on MAP/NDCG while incorporating textual relevance; because the labels are rule-derived, the structured score is by construction near-perfect and the comparison cannot establish that the hybrid is "better" than the rules it approximates. (4) Precision@10 is bounded by the number of relevant schemes (≈3–4 per profile), so K = 3 and K = 5 are the informative cut-offs. Charts: `reports/charts/`.

## 15. Testing

40 automated tests (`backend/tests/`): API (registration, login, `me`, invalid data → 422, unauthenticated → 401, profile CRUD, scheme retrieval and filters, recommendation ranking and exclusion, history privacy, saved schemes, feedback, dashboard, admin 403/200), eligibility rules (age failure, unsupported state, blank optional field → UNKNOWN, category mismatch, income ceiling, closed scheme, incomplete scheme information, "other" sector, SC/ST-or-women, sector hierarchy, advisory rule, extensibility), ML (text cleaning, TF-IDF similarity and persistence, features, LR prediction and persistence, hybrid formula and fallback, **high similarity cannot override a mandatory failure**, ranking order and explanations, no-match profile, metric functions). Result on 2026-12-10: 40 passed. Manual end-to-end test in a browser: register → profile → recommendations → details → saved → history → admin. **[PLACEHOLDER: test-case table with IDs, inputs, expected and observed results, formatted per department template.]**

## 16. Limitations

Synthetic, rule-derived labels; 30 central schemes only; eight schemes with unverifiable continuation status; heuristic hybrid weights; unpublished official fields stored as null; constant features for state/gender restrictions in the current dataset; no public API access to myScheme/data.gov.in bulk data; English-only UI; no automated re-verification.

## 17. Future scope

State schemes and periodic re-verification jobs; consented user feedback to replace synthetic labels; learned hybrid weights or learning-to-rank; multilingual UI; document checklists and application tracking; integration of data.gov.in aggregate statistics with a registered key; accessibility audit.

## 18. Conclusion

UdyamSetu 2.0 demonstrates a complete, explainable pipeline that puts documented eligibility ahead of machine-learned relevance, combines three relevance signals into a configurable hybrid, and evaluates them honestly on a leakage-free split. The measured results support the design choice of mandatory filtering and show that the hybrid ranker reproduces documented relevance criteria on unseen profiles, while the report is explicit that synthetic labels cannot demonstrate real-world effectiveness.

## 19. References

1. Salton, G., & Buckley, C. (1988). Term-weighting approaches in automatic text retrieval. *Information Processing & Management*, 24(5), 513–523.
2. Burke, R. (2002). Hybrid recommender systems: Survey and experiments. *User Modeling and User-Adapted Interaction*, 12(4), 331–370.
3. Felfernig, A., & Burke, R. (2008). Constraint-based recommender systems: technologies and research issues. *Proc. ICEC '08*.
4. Lops, P., de Gemmis, M., & Semeraro, G. (2011). Content-based recommender systems: State of the art and trends. In *Recommender Systems Handbook* (pp. 73–105). Springer.
5. Liu, T.-Y. (2009). Learning to rank for information retrieval. *Foundations and Trends in Information Retrieval*, 3(3), 225–331.
6. Järvelin, K., & Kekäläinen, J. (2002). Cumulated gain-based evaluation of IR techniques. *ACM TOIS*, 20(4), 422–446.
7. Zhang, Y., & Chen, X. (2020). Explainable recommendation: A survey and new perspectives. *Foundations and Trends in Information Retrieval*, 14(1), 1–101.
8. Pedregosa, F. et al. (2011). Scikit-learn: Machine learning in Python. *JMLR*, 12, 2825–2830.
9. Government of India. myScheme — https://www.myscheme.gov.in (accessed 2026-12-10).
10. Ministry of MSME. *Schemes for MSMEs 2025-26* booklet — https://www.dcmsme.gov.in/ebook/MSMESchemebooklet2025-26.pdf.
11. Official scheme sources listed in `docs/dataset_sources.md` (PMEGP, PMMY, CGTMSE, Stand-Up India, PM Vishwakarma, PM SVANidhi, ZED, PMS, CLCSS, PMFME, SISFS, FFS, CGSS, DPIIT recognition, ASPIRE, SFURTI, MSME Innovative, ESDP, RAMP, AIC, AIF, PMKSY, NLM-EDP, Coir Udyami Yojana, NSSH-SCLCSS, NSFDC, NBCFDC, DAY-NULM SEP, CEGSSC, VCF-SC).

**[PLACEHOLDER: verify each reference against the original publication before submission and format per the department's citation style.]**
