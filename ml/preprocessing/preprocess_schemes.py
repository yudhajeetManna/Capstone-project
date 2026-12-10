"""Step 1 – build the processed scheme dataset from the raw research batches.

Input : data/raw/batch_*.json   (verified records collected from official sources)
Output: data/processed/schemes.json, data/processed/schemes.csv, data/processed/dataset_summary.json

What it does
* loads every raw batch and merges them
* validates / normalises sector and business-stage categories against the controlled vocabulary
* cleans descriptions (whitespace, HTML, quotes)
* fills missing optional fields with null (never guesses)
* checks for duplicate scheme ids / names
* generates the TF-IDF document for each scheme
* marks records that still need manual review (status "unclear" without an official source)
"""
from __future__ import annotations

import csv
import glob
import json
import logging
import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import PROCESSED, RAW, dump_json  # noqa: E402
from app.eligibility.vocab import BUSINESS_STAGES, SECTORS  # noqa: E402
from app.ml.text import scheme_to_text  # noqa: E402

log = logging.getLogger("preprocess")

SECTOR_ALIASES = {"food": "food_processing", "food-processing": "food_processing", "agri": "agriculture",
                  "it": "technology", "tech": "technology", "health": "healthcare", "crafts": "handicrafts",
                  "service": "services", "trading": "retail", "trade": "retail"}
STAGE_ALIASES = {"idea_stage": "idea", "pre-startup": "pre_startup", "prestartup": "pre_startup",
                 "new": "newly_established", "newly-established": "newly_established", "existing_business": "existing",
                 "expanding_business": "expanding", "expansion": "expanding"}
OPTIONAL_NULL_FIELDS = [
    "short_name", "implementing_agency", "min_age", "max_age", "income_conditions", "max_annual_family_income_inr",
    "social_category_conditions", "gender_conditions", "state_restrictions", "urban_rural_restriction",
    "requires_udyam_registration", "requires_dpiit_recognition", "registration_requirements",
    "max_years_since_incorporation", "enterprise_size_conditions", "max_annual_turnover_inr", "max_project_cost_inr",
    "max_loan_amount_inr", "subsidy_percent_text", "special_category_benefits", "required_documents",
    "application_url", "additional_source_urls", "verification_notes", "unverified_fields",
]
LIST_FIELDS = ["eligible_sectors", "eligible_business_stages", "social_category_conditions", "state_restrictions",
               "eligibility_conditions", "required_documents", "additional_source_urls", "unverified_fields"]
INT_FIELDS = ["min_age", "max_age", "max_annual_family_income_inr", "max_years_since_incorporation",
              "max_annual_turnover_inr", "max_project_cost_inr", "max_loan_amount_inr"]


def clean_description(text) -> str:
    if not text:
        return ""
    t = re.sub(r"<[^>]+>", " ", str(text))
    t = t.replace("“", '"').replace("”", '"').replace("’", "'")
    return re.sub(r"\s+", " ", t).strip()


def norm_list(values, vocab, aliases, field, sid):
    if values is None:
        return []
    if isinstance(values, str):
        values = [v.strip() for v in values.split(",")]
    out = []
    for v in values:
        key = str(v).strip().lower().replace(" ", "_")
        key = aliases.get(key, key)
        if key == "all" or key in vocab:
            out.append(key)
        else:
            log.warning("%s: unknown %s value %r dropped", sid, field, v)
    return sorted(set(out), key=out.index)


def to_int(v):
    if v in (None, "", "null"):
        return None
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return None


def main() -> None:
    files = sorted(glob.glob(str(RAW / "batch_*.json")))
    if not files:
        raise SystemExit("No raw batches found in data/raw/. Research output is required first.")
    raw_records, sources = [], []
    for f in files:
        with open(f, encoding="utf-8") as fh:
            batch = json.load(fh)
        recs = batch["schemes"] if isinstance(batch, dict) else batch
        for r in recs:
            r["_source_file"] = Path(f).name
        raw_records.extend(recs)
        sources.append({"file": Path(f).name, "records": len(recs), "collected_on": batch.get("collected_on")
                        if isinstance(batch, dict) else None})
    log.info("Loaded %d raw records from %d files", len(raw_records), len(files))

    seen_ids, seen_names, processed, dropped = set(), set(), [], []
    null_counts = Counter()
    for r in raw_records:
        sid = (r.get("scheme_id") or r.get("scheme_code") or "").strip().lower()
        name = clean_description(r.get("scheme_name"))
        if not sid or not name or not r.get("official_source_url"):
            dropped.append({"scheme_id": sid, "reason": "missing id/name/official_source_url"})
            continue
        if sid in seen_ids or name.lower() in seen_names:
            dropped.append({"scheme_id": sid, "reason": "duplicate"})
            continue
        seen_ids.add(sid)
        seen_names.add(name.lower())

        rec = {k: v for k, v in r.items() if not k.startswith("_")}
        rec["scheme_code"] = sid
        rec["scheme_id"] = sid
        rec["scheme_name"] = name
        rec["description"] = clean_description(rec.get("description"))
        rec["eligible_sectors"] = norm_list(rec.get("eligible_sectors"), SECTORS, SECTOR_ALIASES, "sector", sid) or ["all"]
        rec["eligible_business_stages"] = (norm_list(rec.get("eligible_business_stages"), BUSINESS_STAGES,
                                                     STAGE_ALIASES, "stage", sid) or list(BUSINESS_STAGES))
        for f in INT_FIELDS:
            rec[f] = to_int(rec.get(f))
        for f in LIST_FIELDS:
            if rec.get(f) in ("", None):
                rec[f] = None if f in OPTIONAL_NULL_FIELDS else []
        for f in OPTIONAL_NULL_FIELDS:
            if rec.get(f) in ("", [], {}):
                rec[f] = None
            if rec.get(f) is None:
                null_counts[f] += 1
        if rec.get("social_category_conditions"):
            rec["social_category_conditions"] = [c.lower() for c in rec["social_category_conditions"]]
        rec["scheme_status"] = (rec.get("scheme_status") or "unclear").lower()
        if rec["scheme_status"] not in ("active", "closed", "unclear"):
            rec["scheme_status"] = "unclear"
        rec["needs_manual_review"] = rec["scheme_status"] == "unclear" and not rec.get("verification_notes")
        rec["tfidf_document"] = scheme_to_text(rec)
        rec["source_batch"] = r.get("_source_file")
        processed.append(rec)

    processed.sort(key=lambda x: x["scheme_code"])
    summary = {
        "generated_on": "2026-12-10",
        "raw_files": sources,
        "raw_records": len(raw_records),
        "processed_records": len(processed),
        "dropped": dropped,
        "needs_manual_review": [p["scheme_code"] for p in processed if p["needs_manual_review"]],
        "status_counts": dict(Counter(p["scheme_status"] for p in processed)),
        "category_counts": dict(Counter(p.get("scheme_category") or "unspecified" for p in processed)),
        "ministry_counts": dict(Counter(p.get("ministry") or "unspecified" for p in processed)),
        "sector_coverage": dict(Counter(s for p in processed for s in p["eligible_sectors"])),
        "null_field_counts": dict(null_counts),
        "official_sources": sorted({p["official_source_url"] for p in processed}),
        "note": "All records were checked against the listed official sources on the last_verified_date. Fields that "
                "the official source does not specify are null and are shown to users as 'not specified'.",
    }
    dump_json({"dataset": "UdyamSetu verified scheme dataset", "version": "1.0", "schemes": processed},
              PROCESSED / "schemes.json")
    dump_json(summary, PROCESSED / "dataset_summary.json")

    # Flat CSV (lists joined with " | ")
    cols = ["scheme_code", "scheme_name", "short_name", "ministry", "implementing_agency", "scheme_category",
            "scheme_status", "description", "target_beneficiaries", "eligible_sectors", "eligible_business_stages",
            "min_age", "max_age", "max_annual_family_income_inr", "income_conditions", "social_category_conditions",
            "gender_conditions", "state_restrictions", "urban_rural_restriction", "requires_udyam_registration",
            "requires_dpiit_recognition", "max_years_since_incorporation", "max_annual_turnover_inr",
            "max_project_cost_inr", "max_loan_amount_inr", "subsidy_percent_text", "funding_details",
            "loan_or_subsidy_type", "special_category_benefits", "eligibility_conditions", "required_documents",
            "application_procedure", "application_url", "official_source_url", "last_verified_date",
            "unverified_fields", "needs_manual_review"]
    with open(PROCESSED / "schemes.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=cols)
        w.writeheader()
        for p in processed:
            row = {}
            for c in cols:
                v = p.get(c)
                row[c] = " | ".join(map(str, v)) if isinstance(v, list) else ("" if v is None else v)
            w.writerow(row)
    log.info("Wrote %d schemes → %s (dropped %d, manual review %d)", len(processed), PROCESSED,
             len(dropped), len(summary["needs_manual_review"]))


if __name__ == "__main__":
    main()
