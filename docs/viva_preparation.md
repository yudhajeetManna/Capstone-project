# UdyamSetu 2.0 – Viva Preparation Guide

> Measured numbers (metrics, dataset sizes, coefficients) live in `reports/evaluation_report.md` and `reports/training_metadata.json`. Quote them from there; they are regenerated every time `scripts/run_ml_pipeline.sh` runs.

## 1. One-minute project explanation

UdyamSetu 2.0 is a web application that helps Indian entrepreneurs find government schemes they are actually eligible for. The user fills in a profile (age, state, sector, business stage, registration status, funding need, optional category/income data). The backend first runs a **rule-based eligibility engine** that checks every documented condition of every scheme and labels each as PASS, FAIL, UNKNOWN or NOT APPLICABLE. Schemes that fail a mandatory condition are set aside with the reason. The remaining schemes are **ranked by a hybrid relevance score** combining TF-IDF cosine similarity, a Logistic Regression relevance classifier and a structured match score. Every recommendation comes with a traceable explanation: which conditions passed, which information is missing, which features drove the score and why it ranked where it did. The scheme data (about 30 central schemes) was verified against official government sources, each record stores its source URL and last-verified date, and fields the government does not publish are stored as null and shown as "not specified".

## 2. Architecture explanation

* **Frontend** – React 18 + Vite + Tailwind CSS, React Router, Axios; pages: landing, register, login, profile form, dashboard, recommendations, scheme details, saved schemes, history, admin. No business logic lives in the frontend; it renders backend responses.
* **Backend** – FastAPI (Python). Layers: `api/` routers → `services/` (orchestration, caching of the recommender) → `eligibility/` (rules) and `ml/` (models) → `models/` (SQLAlchemy ORM) → SQLite/PostgreSQL.
* **Offline ML pipeline** – `ml/` scripts: preprocess → synthetic profiles → rule-derived labels → train (TF-IDF + LR) → evaluate. Artefacts in `ml/saved_models/`, metrics in `reports/`.
* **Separation of concerns** – the eligibility engine and the ML models are independent modules; the recommender composes them. The same Python code is used offline (training/evaluation) and online (API), so there is no train/serve skew.

## 3. Why three models and how they differ

| Model | Input | Output | Strength | Weakness |
|---|---|---|---|---|
| TF-IDF + cosine | scheme text vs profile pseudo-document | similarity 0–1 | unsupervised, works with no labels, explainable via shared terms | purely lexical; ignores hard constraints |
| Logistic Regression | 15 structured features (rule outcomes, sector/stage match, TF-IDF sim) | probability of relevance | learns weights from data, probabilistic, coefficients are interpretable | needs labels (ours are rule-derived) |
| Hybrid | the two above + structured match score | weighted sum | combines textual and structural evidence, configurable | weights are heuristics, not learned |

## 4. Why TF-IDF?
Term Frequency–Inverse Document Frequency weights a term by how often it occurs in a document and how rare it is across the corpus. Common words ("scheme", "government") get low weight; discriminative words ("artisan", "street vendor", "incubator") get high weight. It is cheap, deterministic, needs no training labels and lets us show the exact shared terms that produced a similarity score. We fit it only on the authentic scheme corpus (uni- and bi-grams, sub-linear TF, English stop words) and only *transform* profiles.

## 5. Why cosine similarity?
Cosine similarity measures the angle between two TF-IDF vectors, so it is independent of document length: a long scheme description and a short profile pseudo-document can be compared fairly. It returns a value in [0, 1] for non-negative TF-IDF vectors, which we present as "textual relevance", explicitly **not** as an approval probability.

## 6. Why Logistic Regression?
It is the simplest well-understood probabilistic classifier for a binary target ("is this profile–scheme pair relevant?"). Its coefficients tell us the direction and relative importance of each feature after standardisation (e.g. `n_mandatory_fail` strongly negative, `sector_explicit_match` strongly positive), which supports explainability. It trains in seconds, is robust on small datasets, and `class_weight="balanced"` handles our ~15 % positive rate. We tune only the regularisation strength C on the validation split.

## 7. Hybrid ranking formula
```
hybrid = 0.45 × tfidf_similarity + 0.35 × classifier_probability + 0.20 × structured_match_score
```
Weights are configuration (`.env`), normalised to sum to 1; if the classifier is unavailable its weight is redistributed proportionally and the response says so. They are *starting* values, not learned optima — a limitation we state. The structured score itself is a documented weighted average: sector 0.30, stage 0.20, funding fit 0.15, purpose alignment 0.15, special-category benefit 0.10, share of passed conditions 0.10.

## 8. Eligibility versus relevance — the key distinction
* **Eligibility** is binary logic over documented rules. A FAIL on a mandatory rule excludes the scheme from the ranked list no matter how high its similarity. The engine never treats missing information as a pass; it returns UNKNOWN and the UI asks for the data.
* **Relevance** is a graded score of how well the scheme's purpose and target group fit the profile. It orders the schemes that survived the eligibility filter.
* Why both? A content-based recommender alone would happily recommend a women-only scheme to a male applicant because the text matches. Our evaluation quantifies this: without the filter, a large share of the top-K items of the TF-IDF ranking violate a mandatory condition (see "violation rate" in the report).

## 9. Metrics
* **Precision@K** – fraction of the top K recommendations that are relevant.
* **Recall@K** – fraction of all relevant schemes that appear in the top K.
* **F1@K** – harmonic mean of the two.
* **MAP@K** – mean over users of Average Precision: precision is computed at each rank where a relevant item appears and averaged; rewards putting relevant items early.
* **NDCG@K** – Discounted Cumulative Gain (relevant items at rank *i* earn 1/log₂(i+1)) divided by the ideal DCG; the standard position-aware ranking metric.
* **Pair-level classification** – accuracy, precision, recall, F1 and ROC-AUC of the Logistic Regression at threshold 0.5.
* Because there are only ~30 schemes and the eligibility filter leaves ~10–15 candidates per profile, Recall@10 saturates near 1 and Precision@10 is bounded by (#relevant / 10). MAP and NDCG are therefore the informative metrics.

## 10. Training, validation and testing
* Labels: for every (synthetic profile, scheme) pair, relevance = eligible AND rubric points ≥ 3.5 (sector 2/1, stage 1/0.5, funding fit 1/0.5, purpose alignment 1, special benefit 1). Documented in `data/training/README.md`.
* **Grouped split by profile** (`GroupShuffleSplit`): 60 % profiles train, 20 % validation, 20 % test. No profile appears in two splits → no leakage of near-identical profile rows.
* Validation picks C from {0.01 … 10} by F1. Test is touched once, for the reported numbers.
* Honest framing: labels are rule-derived from synthetic profiles, so metrics measure *agreement with the documented rubric*, not real-world success. The structured score shares inputs with the rubric and therefore behaves as an upper bound in our comparison; the hybrid is judged on whether it stays close to that bound while adding textual relevance and the classifier's generalisation.
* Two rubric inputs (purpose alignment, special-category benefit) are deliberately withheld from the classifier's features so the classifier cannot merely re-implement the rule.

## 11. Database relationships
`users 1—0..1 entrepreneur_profiles`, `users 1—* recommendations`, `users 1—* saved_schemes` (unique per user+scheme), `users 1—* feedback`, `schemes 1—* saved_schemes`, `schemes 1—* feedback`, `entrepreneur_profiles 1—* recommendations`. Recommendation runs store the full ranked JSON plus a profile snapshot so history is reproducible even after the profile changes. Lists (sectors, conditions, documents) are JSON columns, portable across SQLite and PostgreSQL. Indexes on e-mail, scheme_code, state, sector, stage, status and FK columns.

## 12. API workflow
Register → JWT → `POST /api/profiles` → `POST /api/recommendations` (loads schemes, runs engine + models, stores run) → `GET /api/recommendations/{id}` for history → `POST /api/saved-schemes/{id}`. Admin endpoints require role `admin` (403 otherwise). All inputs are validated with Pydantic (controlled vocabularies, numeric ranges); SQLAlchemy parameterises every query (no SQL injection); passwords are bcrypt-hashed; secrets come from `.env`.

## 13. Security measures
bcrypt via passlib, HS256 JWT with expiry, OAuth2 bearer dependency, role check, per-user ownership checks on history/saved data, CORS allow-list, no secrets in code, `.env.example` only, optional PII fields nullable and never exposed by public endpoints.

## 14. Limitations and future improvements
* ~30 central schemes; state schemes largely absent. Add more via `data/raw/batch_*.json` + import script.
* Labels are synthetic/rule-derived; no real applicant outcomes. Future: collect consented user feedback, re-train, A/B test weights.
* Hybrid weights are heuristic; could be learned (e.g. logistic stacking or learning-to-rank).
* Several official fields are unpublished (documents, exact income ceilings) → stored as null.
* myScheme has no public API and forbids scraping; data.gov.in needs a registered key — only metadata was captured.
* Scheme status can change; the `last_verified_date` makes staleness visible but a periodic re-verification job is future work.
* No Hindi/regional-language UI yet; no document upload or application tracking.

## 15. Thirty likely viva questions with answers

1. **What problem does UdyamSetu solve?** Information fragmentation and opaque eligibility: entrepreneurs cannot easily tell which of hundreds of schemes apply to them. We centralise verified scheme data, check eligibility rule-by-rule and rank by relevance with explanations.
2. **Why not just use myScheme?** myScheme is an official portal, but it has no public API and its terms forbid scraping; our contribution is the explainable hybrid ranking plus a transparent eligibility engine, built on independently verified records.
3. **Is this a classification or a recommendation problem?** Both: the classifier solves a binary classification over profile–scheme pairs; the system then uses its probability inside a ranking (top-K recommendation) task, evaluated with ranking metrics.
4. **Why a hybrid and not just the classifier?** The classifier only sees structured features; TF-IDF adds free-text relevance (e.g. a "street vendor" profile and PM SVANidhi). The structured score adds documented targeting. The hybrid lets us combine evidence and keep each part explainable.
5. **Can the ML override eligibility?** No. Filtering happens before ranking; excluded schemes are returned in a separate list with the failed conditions. A unit test (`test_high_similarity_cannot_override_mandatory_failure`) guards this.
6. **What happens when a user leaves a field blank?** The related rule returns UNKNOWN; the scheme is labelled "Eligibility unconfirmed", still ranked, and the UI tells the user which data would confirm it. It is never treated as a pass.
7. **What are the four condition outcomes and why four?** PASS, FAIL, UNKNOWN, NOT_APPLICABLE. The last two separate "the scheme has no such condition" from "the user did not tell us", which matters for explanations and for the structured score.
8. **How do you add a new rule?** Sub-class `Rule`, implement `evaluate(profile, scheme)` returning a `ConditionResult`, add it to `DEFAULT_RULES`. No other code changes.
9. **How is the profile turned into text for TF-IDF?** A template concatenates the user's categorical answers expanded with documented synonym lists (e.g. manufacturing → "factory industry machinery"), so there is vocabulary overlap with scheme descriptions.
10. **Why fit TF-IDF only on scheme text?** The scheme corpus is authentic government text; fitting on synthetic profiles would bias IDF weights toward our templates. Profiles are only transformed.
11. **What are n-grams and why (1,2)?** Uni- and bi-grams; bi-grams capture phrases like "working capital", "margin money", "street vendor".
12. **What is sublinear TF?** Replaces raw count with 1+log(tf) so a term repeated ten times is not ten times as important.
13. **Why cosine rather than Euclidean distance?** Length-invariant; TF-IDF vectors differ hugely in length between a long scheme description and a short profile.
14. **What features feed the Logistic Regression?** Sector explicit/open match, stage explicit/open match, rule outcomes for age/state/income/category/gender/registration/turnover/funding-fit encoded 1/0.5/0.25/0, counts of mandatory fails and unknowns, TF-IDF similarity — 15 features, standardised.
15. **Why is the classifier not just re-learning your labelling rule?** Two rubric components (purpose alignment, special-category benefit) are deliberately excluded from its features, so it must generalise from the remaining signals; its test F1/ROC-AUC quantify how well it does.
16. **What does a negative coefficient on `n_mandatory_fail` mean?** Each additional failed mandatory condition lowers the log-odds of relevance; the model has learned the eligibility constraint from data, which is why its unfiltered ranking already has a low violation rate.
17. **What is `class_weight="balanced"`?** Re-weights samples inversely to class frequency so the minority "relevant" class is not ignored.
18. **How did you choose C?** Grid {0.01…10} on the validation split by F1; the chosen value and the whole grid are stored in `reports/training_metadata.json`.
19. **How do you prevent data leakage?** `GroupShuffleSplit` on `profile_id`, so all 30 pairs of a profile are in one split; TF-IDF is unsupervised and fit on schemes, not on labels.
20. **What is MAP@K?** For each user, average the precision at the ranks where relevant items occur (within K), divided by min(#relevant, K); then average over users.
21. **What is NDCG@K and why use it alongside MAP?** NDCG applies a logarithmic position discount and normalises by the ideal ordering; it is the standard for graded or binary ranking quality and complements MAP.
22. **Why do Precision@10 values look low and identical across methods?** With ~10–15 eligible candidates and ~3 relevant per profile, every method retrieves all relevant items in the top 10 (recall 1.0), so precision@10 = relevant/10 for all. K=3 and K=5 are more discriminative.
23. **Are your labels real?** No. They are rule-derived from documented relevance criteria applied to synthetic profiles and are labelled as such in the CSV (`label_source = rule_derived_synthetic`). Metrics measure agreement with the rubric, not real approval outcomes.
24. **Then what does the evaluation prove?** That the pipeline reproduces the documented relevance criteria on unseen profiles, that TF-IDF alone is insufficient, and — via the unfiltered violation rate — why the mandatory filter is required. It does not prove real-world effectiveness.
25. **How do you keep scheme data honest?** Each record has `official_source_url`, `last_verified_date`, `scheme_status` (active/closed/unclear), `verification_notes` and `unverified_fields`. Nulls mean "not published". Closed schemes (e.g. CLCSS) are kept but always fail the status rule; unclear ones return UNKNOWN.
26. **Why SQLite and PostgreSQL?** SQLite needs zero setup for development and tests; PostgreSQL is used in Docker Compose. SQLAlchemy and JSON columns make the switch a one-line env change.
27. **How is authentication implemented?** bcrypt password hashes (passlib), JWT (python-jose) carrying user id and role, FastAPI dependency `get_current_user`, `require_admin` for admin routes.
28. **How does the frontend talk to the backend?** Axios client with a bearer interceptor; in development Vite proxies `/api` to port 8000; in Docker nginx proxies it. All API URLs are defined in one file (`services/api.js`).
29. **What is stored for a recommendation run?** Model version, weights, profile snapshot, counts, the full ranked list with scores/eligibility/explanations and the not-eligible list, so history is reproducible.
30. **What would you do with more time?** Add state schemes and a re-verification scheduler, learn the hybrid weights, collect consented feedback for real labels, add multilingual UI, and integrate the data.gov.in API with a registered key for live aggregate statistics.
31. **How do you handle a scheme restricted to "SC/ST or women"?** The social-category rule treats "women" in the restriction list as an alternative route: a female applicant passes regardless of category; a general-category male fails; missing data → UNKNOWN. Covered by `test_category_or_women_route`.
32. **What is the "violation rate" chart?** For each method, the fraction of top-K items that fail a mandatory condition if the eligibility filter is switched off. It demonstrates empirically that textual similarity alone would recommend ineligible schemes.
