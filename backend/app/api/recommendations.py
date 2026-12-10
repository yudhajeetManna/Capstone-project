from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models import Recommendation, Scheme, User
from app.schemas.recommendation import RecommendationHistoryItem, RecommendationRequest, RecommendationResponse
from app.services.recommendation_service import run_recommendation

router = APIRouter(prefix="/api/recommendations", tags=["recommendations"])


@router.post("", response_model=RecommendationResponse)
def recommend(payload: RecommendationRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if db.query(Scheme).count() == 0:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE,
                            "No schemes loaded. Run `python scripts/import_schemes.py` first.")
    if payload.profile is not None:
        profile_data = payload.profile.model_dump()
        profile_id = user.profile.id if user.profile else None
    elif user.profile is not None:
        profile_data = user.profile.to_dict()
        profile_id = user.profile.id
    else:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Create a profile first or send one in the request body")
    return run_recommendation(db, user, profile_data, profile_id, payload.top_k, payload.save_history)


@router.get("/history", response_model=list[RecommendationHistoryItem])
def history(limit: int = Query(default=20, ge=1, le=100), db: Session = Depends(get_db),
            user: User = Depends(get_current_user)):
    rows = (db.query(Recommendation).filter(Recommendation.user_id == user.id)
            .order_by(Recommendation.created_at.desc(), Recommendation.id.desc()).limit(limit).all())
    return [RecommendationHistoryItem(id=r.id, created_at=r.created_at, model_version=r.model_version,
                                      eligible_count=r.eligible_count, info_required_count=r.info_required_count,
                                      not_eligible_count=r.not_eligible_count,
                                      top_schemes=[i["scheme_name"] for i in (r.recommended_schemes or [])[:3]])
            for r in rows]


@router.get("/{recommendation_id}", response_model=RecommendationResponse)
def get_recommendation(recommendation_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    r = db.get(Recommendation, recommendation_id)
    if r is None or r.user_id != user.id:          # users may only read their own history
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Recommendation not found")
    return RecommendationResponse(
        id=r.id, created_at=r.created_at, model_version=r.model_version, weights=r.weights or {},
        classifier_available=any((i.get("scores") or {}).get("classifier_probability") is not None
                                 for i in r.recommended_schemes or []),
        classifier_status="stored", total_schemes=len(r.recommended_schemes or []) + len(r.not_eligible_schemes or []),
        eligible_count=r.eligible_count, info_required_count=r.info_required_count,
        not_eligible_count=r.not_eligible_count, recommended=r.recommended_schemes or [],
        not_eligible=r.not_eligible_schemes or [],
        disclaimer="Stored recommendation. Relevance scores do not indicate approval probability.",
    )
