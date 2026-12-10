from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.schemas.profile import ProfileBase


class RecommendationRequest(BaseModel):
    """Run the pipeline.  If ``profile`` is omitted the user's saved profile is used."""
    profile: Optional[ProfileBase] = None
    top_k: Optional[int] = Field(default=None, ge=1, le=50)
    save_history: bool = True


class RecommendationResponse(BaseModel):
    id: Optional[int] = None
    created_at: Optional[datetime] = None
    model_version: str
    weights: Dict[str, float]
    classifier_available: bool
    classifier_status: str
    total_schemes: int
    eligible_count: int
    info_required_count: int
    not_eligible_count: int
    recommended: List[Dict[str, Any]]
    not_eligible: List[Dict[str, Any]]
    disclaimer: str


class RecommendationHistoryItem(BaseModel):
    id: int
    created_at: datetime
    model_version: str
    eligible_count: int
    info_required_count: int
    not_eligible_count: int
    top_schemes: List[str]

    model_config = {"from_attributes": True}
