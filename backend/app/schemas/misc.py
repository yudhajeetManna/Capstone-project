from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.schemas.scheme import SchemeSummary


class SavedSchemeOut(BaseModel):
    id: int
    saved_at: datetime
    scheme: SchemeSummary

    model_config = {"from_attributes": True}


class FeedbackCreate(BaseModel):
    feedback_type: str = Field(pattern="^(helpful|not_relevant|applied|report_issue)$")
    comment: Optional[str] = Field(default=None, max_length=500)


class DashboardStats(BaseModel):
    total_schemes: int
    active_schemes: int
    saved_schemes: int
    recommendation_runs: int
    profile_completion: int
    has_profile: bool
    latest_eligible_count: Optional[int] = None
    latest_info_required_count: Optional[int] = None
    latest_recommendation_id: Optional[int] = None
    latest_recommendation_at: Optional[datetime] = None
    top_recommended: List[Dict[str, Any]] = []
    recent_runs: List[Dict[str, Any]] = []


class AdminStatistics(BaseModel):
    total_schemes: int
    schemes_by_status: Dict[str, int]
    schemes_by_category: Dict[str, int]
    registered_users: int
    profiles: int
    recommendation_runs: int
    saved_schemes: int
    feedback_entries: int
    model_version: str
    hybrid_weights: Dict[str, float]
    classifier_available: bool
    dataset_summary: Dict[str, Any]
