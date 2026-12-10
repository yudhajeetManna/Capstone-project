"""Step 3 – create RULE-DERIVED profile–scheme relevance labels.

For every (synthetic profile, verified scheme) pair we run the eligibility
engine and a documented relevance rubric:

    relevant (label = 1)  iff  no mandatory eligibility condition FAILS
                           and relevance_points >= 3.5

    relevance_points =  2.0 if the user's sector (or its parent sector, see vocab.SECTOR_PARENTS) is targeted by the scheme
                        1.0 if the scheme is open to all sectors
                      + 1.0 if the user's stage is explicitly targeted, 0.5 if the scheme accepts all stages
                      + 1.0 if the funding requirement fits the scheme limit, 0.5 if no limit is specified
                      + 1.0 if the funding purpose matches the scheme type (credit / subsidy / training ...)
                      + 1.0 if the scheme documents an extra benefit for the user's category / gender / location

These labels encode *documented relevance criteria*.  They are NOT real
application outcomes, NOT user feedback and NOT government decisions.  Model
evaluation therefore measures agreement with this rubric, nothing more.

Output: data/training/profile_scheme_labels.csv
"""
from __future__ import annotations

import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import TRAINING, load_schemes  # noqa: E402
from app.eligibility.engine import NOT_ELIGIBLE, EligibilityEngine  # noqa: E402
from app.eligibility.rules import Status  # noqa: E402
from app.ml.features import special_benefit_applies  # noqa: E402
from app.eligibility.vocab import BUSINESS_STAGES, sector_matches  # noqa: E402

THRESHOLD = 3.5


def read_profiles(path: Path) -> list[dict]:
    with open(path, encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    out = []
    for r in rows:
        p = dict(r)
        for k in ("age", "number_of_employees"):
            p[k] = int(float(p[k])) if p[k] else None
        for k in ("annual_family_income", "years_of_operation", "annual_turnover", "funding_requirement"):
            p[k] = float(p[k]) if p[k] else None
        for k in ("disability_status", "dpiit_recognised", "is_synthetic"):
            p[k] = None if p[k] == "" else p[k] == "True"
        for k, v in list(p.items()):
            if v == "":
                p[k] = None
        out.append(p)
    return out


def _cond(result, rule):
    return next((c for c in result.conditions if c.rule == rule), None)


def relevance_points(profile: dict, scheme: dict, result) -> tuple[float, dict]:
    sectors = [s.lower() for s in scheme.get("eligible_sectors") or []]
    stages = [s.lower() for s in scheme.get("eligible_business_stages") or []]
    sector_open = not sectors or "all" in sectors
    stage_open = not stages or set(stages) >= set(BUSINESS_STAGES)
    pts = {}
    pts["sector"] = 1.0 if sector_open else (2.0 if sector_matches(profile.get("business_sector"), sectors) else 0.0)
    pts["stage"] = 0.5 if stage_open else (1.0 if profile.get("business_stage") in stages else 0.0)
    ff = _cond(result, "funding_fit")
    pts["funding_fit"] = 1.0 if ff and ff.status == Status.PASS else (0.5 if ff and ff.status in (Status.NOT_APPLICABLE, Status.UNKNOWN) else 0.0)
    pp = _cond(result, "funding_purpose")
    pts["purpose"] = 1.0 if pp and pp.status == Status.PASS else 0.0
    pts["special_benefit"] = special_benefit_applies(profile, scheme)
    return sum(pts.values()), pts


def main() -> None:
    profiles = read_profiles(TRAINING / "entrepreneur_profiles.csv")
    schemes = load_schemes()
    engine = EligibilityEngine()
    rows = []
    for p in profiles:
        for s in schemes:
            res = engine.evaluate(p, s)
            total, pts = relevance_points(p, s, res)
            label = int(res.overall != NOT_ELIGIBLE and total >= THRESHOLD)
            rows.append({
                "profile_id": p["profile_id"], "scheme_code": s["scheme_code"], "eligibility_overall": res.overall,
                "mandatory_failures": len(res.failed), "mandatory_unknown": len(res.unknown),
                "pts_sector": pts["sector"], "pts_stage": pts["stage"], "pts_funding_fit": pts["funding_fit"],
                "pts_purpose": pts["purpose"], "pts_special_benefit": pts["special_benefit"],
                "relevance_points": total, "label": label, "label_source": "rule_derived_synthetic",
            })
    with open(TRAINING / "profile_scheme_labels.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    pos = sum(r["label"] for r in rows)
    print(f"Wrote {len(rows)} RULE-DERIVED labels ({pos} positive = {100 * pos / len(rows):.1f}%) → "
          f"{TRAINING / 'profile_scheme_labels.csv'}")
    with open(TRAINING / "README.md", "w", encoding="utf-8") as fh:
        fh.write(__doc__.strip() + f"\n\nGenerated: {len(profiles)} synthetic profiles × {len(schemes)} schemes = "
                 f"{len(rows)} pairs, {pos} labelled relevant ({100 * pos / len(rows):.1f}%).\n")


if __name__ == "__main__":
    main()
