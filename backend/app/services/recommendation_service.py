"""Glue between the API layer, the database and the Recommender."""
from __future__ import annotations

import threading
from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.core.config import settings
from app.ml.recommender import Recommender
from app.models import EntrepreneurProfile, Recommendation, Scheme, User
from app.services.scheme_loader import schemes_as_dicts

_lock = threading.Lock()
_cache: Dict[str, Any] = {"recommender": None, "scheme_signature": None}


def _signature(db: Session) -> tuple:
    rows = db.query(Scheme.id, Scheme.updated_at).order_by(Scheme.id).all()
    return tuple((r[0], str(r[1])) for r in rows)


def get_recommender(db: Session) -> Recommender:
    """Build (or reuse) the recommender.  Rebuilt automatically when schemes change."""
    sig = _signature(db)
    with _lock:
        if _cache["recommender"] is None or _cache["scheme_signature"] != sig:
            _cache["recommender"] = Recommender.from_disk(schemes_as_dicts(db))
            _cache["scheme_signature"] = sig
        return _cache["recommender"]


def reset_recommender_cache() -> None:
    with _lock:
        _cache["recommender"] = None
        _cache["scheme_signature"] = None


PROFILE_FIELDS_FOR_COMPLETION = [
    "full_name", "age", "gender", "state", "district", "social_category", "annual_family_income",
    "business_sector", "business_type", "registration_status", "business_stage", "business_location",
    "years_of_operation", "number_of_employees", "annual_turnover", "funding_requirement", "funding_purpose",
]


def profile_completion(profile: Optional[EntrepreneurProfile | Dict[str, Any]]) -> int:
    if profile is None:
        return 0
    d = profile if isinstance(profile, dict) else profile.to_dict()
    filled = sum(1 for f in PROFILE_FIELDS_FOR_COMPLETION if d.get(f) not in (None, ""))
    return round(100 * filled / len(PROFILE_FIELDS_FOR_COMPLETION))


def run_recommendation(db: Session, user: User, profile_data: Dict[str, Any], profile_id: Optional[int],
                       top_k: Optional[int], save_history: bool) -> Dict[str, Any]:
    rec = get_recommender(db).recommend(profile_data, top_k=top_k or settings.DEFAULT_TOP_K)
    if save_history:
        row = Recommendation(
            user_id=user.id, profile_id=profile_id, model_version=rec["model_version"], weights=rec["weights"],
            profile_snapshot=profile_data, eligible_count=rec["eligible_count"],
            info_required_count=rec["info_required_count"], not_eligible_count=rec["not_eligible_count"],
            recommended_schemes=rec["recommended"], not_eligible_schemes=rec["not_eligible"],
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        rec["id"] = row.id
        rec["created_at"] = row.created_at
    return rec
