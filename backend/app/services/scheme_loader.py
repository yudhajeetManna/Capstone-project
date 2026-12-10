"""Import the processed scheme dataset (data/processed/schemes.json) into the DB.

Idempotent: schemes are matched on ``scheme_code`` and updated in place, so the
script can be re-run whenever new schemes are added to the dataset.
"""
from __future__ import annotations

import json
import logging
from datetime import date
from pathlib import Path
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.core.config import settings
from app.ml.text import scheme_to_text
from app.models import Scheme

log = logging.getLogger(__name__)

SCHEMES_JSON = Path(settings.DATA_DIR) / "processed" / "schemes.json"

_COLUMNS = {c.name for c in Scheme.__table__.columns} - {"id", "created_at", "updated_at"}


def _parse_date(v: Any) -> Optional[date]:
    if not v:
        return None
    if isinstance(v, date):
        return v
    try:
        return date.fromisoformat(str(v)[:10])
    except ValueError:
        return None


def load_scheme_records(path: Path = SCHEMES_JSON) -> List[Dict[str, Any]]:
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    records = data["schemes"] if isinstance(data, dict) else data
    out = []
    for rec in records:
        rec = dict(rec)
        if "scheme_id" in rec and "scheme_code" not in rec:
            rec["scheme_code"] = rec.pop("scheme_id")
        out.append(rec)
    return out


def import_schemes(db: Session, path: Path = SCHEMES_JSON, include_unverified: bool = False) -> Dict[str, int]:
    records = load_scheme_records(path)
    created = updated = skipped = 0
    for rec in records:
        if rec.get("needs_manual_review") and not include_unverified:
            skipped += 1
            continue
        payload = {k: v for k, v in rec.items() if k in _COLUMNS}
        payload["last_verified_date"] = _parse_date(rec.get("last_verified_date"))
        payload["tfidf_document"] = rec.get("tfidf_document") or scheme_to_text(rec)
        payload.setdefault("scheme_status", "active")
        row = db.query(Scheme).filter(Scheme.scheme_code == payload["scheme_code"]).one_or_none()
        if row is None:
            db.add(Scheme(**payload))
            created += 1
        else:
            for k, v in payload.items():
                setattr(row, k, v)
            updated += 1
    db.commit()
    log.info("Scheme import: %d created, %d updated, %d skipped", created, updated, skipped)
    return {"created": created, "updated": updated, "skipped": skipped, "total_in_file": len(records)}


def schemes_as_dicts(db: Session, active_only: bool = False) -> List[Dict[str, Any]]:
    q = db.query(Scheme)
    if active_only:
        q = q.filter(Scheme.scheme_status == "active")
    return [s.to_dict() for s in q.order_by(Scheme.id).all()]
