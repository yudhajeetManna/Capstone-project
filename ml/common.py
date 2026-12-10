"""Shared helpers for the offline ML scripts (paths, loading, logging)."""
from __future__ import annotations

import json
import logging
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

DATA = ROOT / "data"
RAW = DATA / "raw"
PROCESSED = DATA / "processed"
TRAINING = DATA / "training"
MODELS = ROOT / "ml" / "saved_models"
REPORTS = ROOT / "reports"
CHARTS = REPORTS / "charts"

for d in (PROCESSED, TRAINING, MODELS, REPORTS, CHARTS):
    d.mkdir(parents=True, exist_ok=True)

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")

RANDOM_SEED = 42


def load_schemes() -> list[dict]:
    with open(PROCESSED / "schemes.json", encoding="utf-8") as fh:
        data = json.load(fh)
    schemes = [s for s in data["schemes"] if not s.get("needs_manual_review")]
    for s in schemes:
        s.setdefault("scheme_code", s.get("scheme_id"))
    return schemes


def dump_json(obj, path: Path) -> None:
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, indent=2, ensure_ascii=False, default=str)
