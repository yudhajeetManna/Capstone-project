# UdyamSetu 2.0 – REST API

Base URL (development): `http://localhost:8000`. Interactive documentation: `/docs` (Swagger UI) and `/redoc`.
All protected endpoints expect `Authorization: Bearer <JWT>`; the token is returned by register/login.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | – | Liveness + model version |
| POST | `/api/auth/register` | – | Create account → token. E-mails listed in `ADMIN_EMAILS` get role `admin` |
| POST | `/api/auth/login` | – | JSON login → token |
| POST | `/api/auth/token` | – | OAuth2 form login (used by Swagger "Authorize") |
| GET | `/api/auth/me` | user | Current user (`has_profile`, `role`) |
| PUT | `/api/auth/password` | user | `{current_password, new_password}` → 204; 400 if the current password is wrong |
| DELETE | `/api/auth/me` | user | Delete the account and all dependent rows → 204 |
| GET | `/api/profiles/options` | – | Controlled vocabularies for the profile form |
| POST | `/api/profiles` | user | Create profile (409 if one exists) |
| GET | `/api/profiles/me` | user | Own profile + `completion_percent` |
| PUT | `/api/profiles/me` | user | Update (or create) own profile |
| GET | `/api/schemes` | – | List; filters `q`, `category`, `sector`, `stage`, `ministry`, `status`, `limit`, `offset` |
| GET | `/api/schemes/categories` | – | Category / ministry counts + vocabularies |
| GET | `/api/schemes/{id}` | – | Full scheme record (numeric id or `scheme_code`) |
| POST | `/api/recommendations` | user | Run pipeline. Body: `{profile?, top_k?, save_history?}` |
| GET | `/api/recommendations/history` | user | Own runs (newest first) |
| GET | `/api/recommendations/{id}` | user | Stored run (owner only, else 404) |
| GET | `/api/saved-schemes` | user | Saved schemes |
| POST | `/api/saved-schemes/{scheme_id}` | user | Save (idempotent) |
| DELETE | `/api/saved-schemes/{scheme_id}` | user | Unsave |
| POST | `/api/feedback/{scheme_id}` | user | `{feedback_type: helpful|not_relevant|applied|report_issue, comment?}` (comment ≤ 500 chars) |
| GET | `/api/dashboard` | user | Dashboard counters + latest run summary |
| GET | `/api/admin/statistics` | admin | Live DB counts, weights, dataset summary |
| GET | `/api/admin/model-performance` | admin | Contents of `reports/evaluation_results.json` (404 until evaluation has run) |

## Recommendation response (abridged)

```json
{
  "id": 12, "model_version": "hybrid-v1",
  "weights": {"tfidf": 0.45, "classifier": 0.35, "structured": 0.2},
  "classifier_available": true,
  "total_schemes": 30, "eligible_count": 9, "info_required_count": 6, "not_eligible_count": 15,
  "recommended": [
    {
      "rank": 1, "scheme_name": "...", "scheme": {"id": 3, "scheme_code": "pmegp", "ministry": "...", "application_url": "...", "official_source_url": "...", "last_verified_date": "2026-12-10"},
      "eligibility_status": "ELIGIBLE",
      "eligibility": {"overall": "ELIGIBLE", "conditions": [{"rule": "age", "label": "Age requirement", "status": "PASS", "message": "...", "mandatory": true}]},
      "scores": {"tfidf_similarity": 0.31, "classifier_probability": 0.92, "structured_match_score": 0.86, "hybrid_score": 0.63,
                 "tfidf_contribution": 0.14, "classifier_contribution": 0.32, "structured_contribution": 0.17,
                 "effective_weights": {"tfidf": 0.45, "classifier": 0.35, "structured": 0.2}},
      "explanation": {"headline": "...", "matching_reasons": ["..."], "conditions_passed": ["..."], "conditions_failed": [],
                      "information_required": [], "fixable_conditions": [], "ranking_note": "...", "disclaimer": "..."}
    }
  ],
  "not_eligible": [ "... same shape, rank null, eligibility_status NOT_ELIGIBLE ..." ],
  "disclaimer": "Recommendations indicate relevance ... do not guarantee approval ..."
}
```

## Error conventions
* `401` missing/invalid token · `403` not admin · `404` not found / not owner · `409` duplicate · `422` validation error (Pydantic detail list) · `503` schemes not imported yet.
