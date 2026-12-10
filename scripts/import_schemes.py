"""Import data/processed/schemes.json into the application database (idempotent)."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.database.session import SessionLocal, init_db  # noqa: E402
from app.services.scheme_loader import SCHEMES_JSON, import_schemes  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", default=str(SCHEMES_JSON), help="path to schemes.json")
    ap.add_argument("--include-unverified", action="store_true", help="also import records marked for manual review")
    args = ap.parse_args()
    init_db()
    db = SessionLocal()
    try:
        stats = import_schemes(db, Path(args.file), include_unverified=args.include_unverified)
    finally:
        db.close()
    print(f"Schemes imported: {stats}")


if __name__ == "__main__":
    main()
