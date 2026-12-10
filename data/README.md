# data/

| Folder | Contents | Nature |
|---|---|---|
| `raw/batch_*.json` | Scheme records as collected and verified from official sources (3 batches × 10 schemes) | **Real** government scheme information; nulls = not published |
| `raw/sources/` | Text extracts of the official pages / PDFs each record relies on (URL + fetch date header) | Reference material |
| `raw/open_data/` | data.gov.in metadata + licence, MSME booklet/annual report, DFS statistics pages, myScheme policy pages, `SUMMARY.md` | Reference material; see SUMMARY.md for what could not be obtained |
| `processed/schemes.json`, `processed/schemes.csv` | Cleaned, normalised dataset produced by `ml/preprocessing/preprocess_schemes.py` (controlled vocabularies, TF-IDF document, duplicate check) | Derived from raw |
| `processed/dataset_summary.json` | Counts, null-field statistics, official source list | Derived |
| `training/entrepreneur_profiles.csv` | 200 **synthetic** profiles (`is_synthetic = True`), generated with seed 42 | Synthetic – not real people |
| `training/profile_scheme_labels.csv` | 6,000 **rule-derived** relevance labels (`label_source = rule_derived_synthetic`) | Synthetic – not real outcomes |
| `training/splits.csv` | Train / validation / test assignment (grouped by profile) | Derived |

Adding a scheme: append a record to a `raw/batch_*.json` file (same keys, nulls for anything the official source does not state), then run `bash scripts/run_ml_pipeline.sh` (or just `python ml/preprocessing/preprocess_schemes.py && python scripts/import_schemes.py` to skip retraining).
