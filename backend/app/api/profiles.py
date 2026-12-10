from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.eligibility import vocab
from app.models import EntrepreneurProfile, User
from app.schemas.profile import ProfileCreate, ProfileOptions, ProfileOut, ProfileUpdate
from app.services.recommendation_service import profile_completion

router = APIRouter(prefix="/api/profiles", tags=["profiles"])


def _out(p: EntrepreneurProfile) -> ProfileOut:
    out = ProfileOut.model_validate(p)
    out.completion_percent = profile_completion(p)
    return out


@router.get("/options", response_model=ProfileOptions)
def options():
    """Controlled vocabularies for the profile form (public)."""
    return ProfileOptions(
        sectors=vocab.SECTORS, business_stages=vocab.BUSINESS_STAGES, social_categories=vocab.SOCIAL_CATEGORIES,
        genders=vocab.GENDERS, business_types=vocab.BUSINESS_TYPES, registration_statuses=vocab.REGISTRATION_STATUSES,
        business_locations=vocab.BUSINESS_LOCATIONS, funding_purposes=vocab.FUNDING_PURPOSES, states=vocab.INDIAN_STATES,
    )


@router.post("", response_model=ProfileOut, status_code=status.HTTP_201_CREATED)
def create_profile(payload: ProfileCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.profile is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Profile already exists; use PUT /api/profiles/me")
    profile = EntrepreneurProfile(user_id=user.id, **payload.model_dump())
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return _out(profile)


@router.get("/me", response_model=ProfileOut)
def my_profile(user: User = Depends(get_current_user)):
    if user.profile is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No profile yet")
    return _out(user.profile)


@router.put("/me", response_model=ProfileOut)
def update_profile(payload: ProfileUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    profile = user.profile
    if profile is None:
        profile = EntrepreneurProfile(user_id=user.id, **payload.model_dump())
        db.add(profile)
    else:
        for k, v in payload.model_dump().items():
            setattr(profile, k, v)
    db.commit()
    db.refresh(profile)
    return _out(profile)
