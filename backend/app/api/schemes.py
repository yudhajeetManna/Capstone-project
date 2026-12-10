from __future__ import annotations

from collections import Counter
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.eligibility import vocab
from app.models import Scheme
from app.schemas.scheme import CategoriesResponse, CategoryCount, SchemeDetail, SchemeListResponse

router = APIRouter(prefix="/api/schemes", tags=["schemes"])


@router.get("", response_model=SchemeListResponse)
def list_schemes(q: Optional[str] = Query(default=None, max_length=100), category: Optional[str] = None,
                 sector: Optional[str] = None, stage: Optional[str] = None, ministry: Optional[str] = None,
                 status_filter: Optional[str] = Query(default=None, alias="status"),
                 limit: int = Query(default=50, ge=1, le=200), offset: int = Query(default=0, ge=0),
                 db: Session = Depends(get_db)):
    query = db.query(Scheme)
    if q:
        like = f"%{q.lower()}%"
        query = query.filter(or_(func.lower(Scheme.scheme_name).like(like), func.lower(Scheme.description).like(like),
                                 func.lower(Scheme.short_name).like(like), func.lower(Scheme.ministry).like(like)))
    if category:
        query = query.filter(Scheme.scheme_category == category)
    if ministry:
        query = query.filter(Scheme.ministry == ministry)
    if status_filter:
        query = query.filter(Scheme.scheme_status == status_filter)
    rows = query.order_by(Scheme.scheme_name).all()
    # JSON-list filters are applied in Python for cross-database portability.
    if sector:
        rows = [r for r in rows if "all" in (r.eligible_sectors or []) or sector in (r.eligible_sectors or [])]
    if stage:
        rows = [r for r in rows if stage in (r.eligible_business_stages or [])]
    total = len(rows)
    return SchemeListResponse(total=total, items=rows[offset: offset + limit])


@router.get("/categories", response_model=CategoriesResponse)
def categories(db: Session = Depends(get_db)):
    cats = Counter(c for (c,) in db.query(Scheme.scheme_category).all() if c)
    mins = Counter(m for (m,) in db.query(Scheme.ministry).all() if m)
    return CategoriesResponse(
        categories=[CategoryCount(category=k, count=v) for k, v in sorted(cats.items())],
        ministries=[CategoryCount(category=k, count=v) for k, v in sorted(mins.items())],
        sectors=vocab.SECTORS, business_stages=vocab.BUSINESS_STAGES,
    )


@router.get("/{scheme_id}", response_model=SchemeDetail)
def scheme_detail(scheme_id: str, db: Session = Depends(get_db)):
    row = None
    if scheme_id.isdigit():
        row = db.get(Scheme, int(scheme_id))
    if row is None:
        row = db.query(Scheme).filter(Scheme.scheme_code == scheme_id).one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Scheme not found")
    return row
