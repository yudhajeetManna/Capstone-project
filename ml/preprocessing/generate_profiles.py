"""Step 2 – generate SYNTHETIC entrepreneur profiles.

These profiles are randomly generated with a fixed seed.  They are NOT real
applicants, NOT real users, and carry no real personal data.  They exist only so
that the classifier can be trained and the three ranking approaches compared
against the documented relevance rubric.

Output: data/training/entrepreneur_profiles.csv  (column is_synthetic = True)
"""
from __future__ import annotations

import csv
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import RANDOM_SEED, TRAINING  # noqa: E402
from app.eligibility.vocab import (BUSINESS_LOCATIONS, BUSINESS_STAGES, BUSINESS_TYPES, FUNDING_PURPOSES,  # noqa: E402
                                   INDIAN_STATES, SECTORS)

N_PROFILES = 200

# Distributions are rough, documented choices – not survey data.
SECTOR_P = [0.14, 0.17, 0.10, 0.14, 0.09, 0.05, 0.05, 0.08, 0.04, 0.12, 0.02]
STAGE_P = [0.18, 0.17, 0.25, 0.25, 0.15]
CATEGORY_CHOICES = ["general", "obc", "sc", "st", "minority", None]
CATEGORY_P = [0.32, 0.26, 0.14, 0.07, 0.06, 0.15]          # None = user chose not to disclose
GENDER_CHOICES = ["female", "male", "other", None]
GENDER_P = [0.40, 0.47, 0.01, 0.12]
PURPOSE_P = [0.22, 0.18, 0.20, 0.12, 0.07, 0.06, 0.06, 0.03, 0.03, 0.03]


def main() -> None:
    rng = np.random.default_rng(RANDOM_SEED)
    rows = []
    for i in range(1, N_PROFILES + 1):
        stage = rng.choice(BUSINESS_STAGES, p=STAGE_P)
        sector = rng.choice(SECTORS, p=SECTOR_P)
        age = int(np.clip(rng.normal(34, 9), 18, 65))
        income = None if rng.random() < 0.10 else int(np.clip(rng.lognormal(12.3, 0.7), 60_000, 6_000_000) // 1000 * 1000)
        pre_revenue = stage in ("idea", "pre_startup")
        years = 0.0 if pre_revenue else float(np.round(np.clip(rng.gamma(2.0, 2.0), 0.3, 25), 1))
        if stage == "newly_established":
            years = float(np.round(min(years, 3.0), 1))
        turnover = None if pre_revenue else int(np.clip(rng.lognormal(13.5, 1.2), 50_000, 400_000_000) // 1000 * 1000)
        employees = 0 if pre_revenue else int(np.clip(rng.gamma(1.5, 4), 1, 300))
        if pre_revenue:
            reg = "unregistered"
            btype = rng.choice(["not_yet_formed", "proprietorship", "partnership"], p=[0.6, 0.3, 0.1])
        else:
            reg = rng.choice(["unregistered", "udyam_registered", "gst_registered", "company_registered",
                              "shop_establishment"], p=[0.30, 0.38, 0.12, 0.12, 0.08])
            btype = rng.choice(BUSINESS_TYPES, p=[0.45, 0.14, 0.06, 0.12, 0.03, 0.06, 0.04, 0.03, 0.0, 0.07])
        dpiit = (btype in ("private_limited", "llp", "partnership", "one_person_company") and sector == "technology"
                 and rng.random() < 0.5) if not pre_revenue else False
        funding = int(np.clip(rng.lognormal(13.2, 1.1), 50_000, 100_000_000) // 10_000 * 10_000)
        rows.append({
            "profile_id": f"SYN-{i:04d}", "is_synthetic": True,
            "full_name": f"Synthetic Profile {i}", "age": age,
            "gender": rng.choice(GENDER_CHOICES, p=GENDER_P),
            "state": rng.choice(INDIAN_STATES), "district": None,
            "social_category": rng.choice(CATEGORY_CHOICES, p=CATEGORY_P),
            "annual_family_income": income,
            "disability_status": bool(rng.random() < 0.04) if rng.random() < 0.85 else None,
            "business_name": None, "business_sector": sector, "business_type": btype,
            "registration_status": reg, "dpiit_recognised": dpiit, "business_stage": stage,
            "business_location": rng.choice(BUSINESS_LOCATIONS + [None], p=[0.55, 0.37, 0.08]),
            "years_of_operation": years, "number_of_employees": employees, "annual_turnover": turnover,
            "funding_requirement": funding, "funding_purpose": rng.choice(FUNDING_PURPOSES, p=PURPOSE_P),
        })
    cols = list(rows[0].keys())
    with open(TRAINING / "entrepreneur_profiles.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=cols)
        w.writeheader()
        for r in rows:
            w.writerow({k: ("" if v is None else v) for k, v in r.items()})
    print(f"Wrote {len(rows)} SYNTHETIC profiles → {TRAINING / 'entrepreneur_profiles.csv'}")


if __name__ == "__main__":
    main()
