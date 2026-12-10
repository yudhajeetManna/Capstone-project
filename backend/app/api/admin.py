from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.config import settings
from app.database.session import get_db
from app.models import EntrepreneurProfile, Feedback, Recommendation, SavedScheme, Scheme, User
from app.schemas.misc import AdminStatistics
from app.services.recommendation_service import get_recommender

router = APIRouter(prefix="/api/admin", tags=["admin"])

EVAL_RESULTS = Path(settings.REPORTS_DIR) / "evaluation_results.json"
DATASET_SUMMARY = Path(settings.DATA_DIR) / "processed" / "dataset_summary.json"


def _read_json(path: Path):
    if not path.exists():
        return None
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


@router.get("/statistics", response_model=AdminStatistics)
def statistics(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    schemes = db.query(Scheme).all()
    rec = get_recommender(db) if schemes else None
    return AdminStatistics(
        total_schemes=len(schemes),
        schemes_by_status=dict(Counter(s.scheme_status for s in schemes)),
        schemes_by_category=dict(Counter(s.scheme_category or "unspecified" for s in schemes)),
        registered_users=db.query(User).count(),
        profiles=db.query(EntrepreneurProfile).count(),
        recommendation_runs=db.query(Recommendation).count(),
        saved_schemes=db.query(SavedScheme).count(),
        feedback_entries=db.query(Feedback).count(),
        model_version=settings.MODEL_VERSION,
        hybrid_weights=settings.hybrid_weights,
        classifier_available=bool(rec and rec.classifier.available),
        dataset_summary=_read_json(DATASET_SUMMARY) or {"status": "dataset_summary.json not found"},
    )


@router.get("/model-performance")
def model_performance(_: User = Depends(require_admin)):
    """Measured evaluation results written by ml/evaluation/evaluate.py (never hard-coded)."""
    data = _read_json(EVAL_RESULTS)
    if data is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND,
                            "No evaluation results found. Run `python ml/evaluation/evaluate.py` first.")
    return data
