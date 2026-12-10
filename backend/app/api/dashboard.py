from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models import Recommendation, SavedScheme, Scheme, User
from app.schemas.misc import DashboardStats
from app.services.recommendation_service import profile_completion

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardStats)
def dashboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    runs = (db.query(Recommendation).filter(Recommendation.user_id == user.id)
            .order_by(Recommendation.created_at.desc(), Recommendation.id.desc()).all())
    latest = runs[0] if runs else None
    return DashboardStats(
        total_schemes=db.query(Scheme).count(),
        active_schemes=db.query(Scheme).filter(Scheme.scheme_status == "active").count(),
        saved_schemes=db.query(SavedScheme).filter(SavedScheme.user_id == user.id).count(),
        recommendation_runs=len(runs),
        profile_completion=profile_completion(user.profile),
        has_profile=user.profile is not None,
        latest_eligible_count=latest.eligible_count if latest else None,
        latest_info_required_count=latest.info_required_count if latest else None,
        latest_recommendation_id=latest.id if latest else None,
        latest_recommendation_at=latest.created_at if latest else None,
        top_recommended=[{"scheme_id": i["scheme"]["id"], "scheme_name": i["scheme_name"],
                          "ministry": i["scheme"].get("ministry"), "hybrid_score": i["scores"]["hybrid_score"],
                          "eligibility_status": i["eligibility_status"]}
                         for i in (latest.recommended_schemes[:5] if latest else [])],
        recent_runs=[{"id": r.id, "created_at": r.created_at.isoformat(), "eligible_count": r.eligible_count,
                      "info_required_count": r.info_required_count, "not_eligible_count": r.not_eligible_count}
                     for r in runs[:5]],
    )
