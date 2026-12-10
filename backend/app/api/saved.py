from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models import Feedback, SavedScheme, Scheme, User
from app.schemas.misc import FeedbackCreate, SavedSchemeOut

router = APIRouter(prefix="/api/saved-schemes", tags=["saved-schemes"])


def _scheme_or_404(db: Session, scheme_id: int) -> Scheme:
    s = db.get(Scheme, scheme_id)
    if s is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Scheme not found")
    return s


@router.get("", response_model=list[SavedSchemeOut])
def list_saved(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (db.query(SavedScheme).filter(SavedScheme.user_id == user.id)
            .order_by(SavedScheme.saved_at.desc()).all())


@router.post("/{scheme_id}", response_model=SavedSchemeOut, status_code=status.HTTP_201_CREATED)
def save_scheme(scheme_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    _scheme_or_404(db, scheme_id)
    existing = db.query(SavedScheme).filter_by(user_id=user.id, scheme_id=scheme_id).one_or_none()
    if existing:
        return existing
    row = SavedScheme(user_id=user.id, scheme_id=scheme_id)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{scheme_id}", status_code=status.HTTP_204_NO_CONTENT)
def unsave_scheme(scheme_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    row = db.query(SavedScheme).filter_by(user_id=user.id, scheme_id=scheme_id).one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Scheme is not in your saved list")
    db.delete(row)
    db.commit()
    return None


feedback_router = APIRouter(prefix="/api/feedback", tags=["feedback"])


@feedback_router.post("/{scheme_id}", status_code=status.HTTP_201_CREATED)
def give_feedback(scheme_id: int, payload: FeedbackCreate, db: Session = Depends(get_db),
                  user: User = Depends(get_current_user)):
    _scheme_or_404(db, scheme_id)
    row = Feedback(user_id=user.id, scheme_id=scheme_id, feedback_type=payload.feedback_type, comment=payload.comment)
    db.add(row)
    db.commit()
    return {"status": "recorded", "note": "Feedback is advisory only and does not affect eligibility."}
