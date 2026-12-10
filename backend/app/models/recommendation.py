from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class Recommendation(Base):
    """One recommendation run.  The full ranked result (scores, eligibility,
    explanations) is stored as JSON so that the history view can replay it."""

    __tablename__ = "recommendations"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    profile_id: Mapped[Optional[int]] = mapped_column(ForeignKey("entrepreneur_profiles.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
    model_version: Mapped[str] = mapped_column(String(40), nullable=False)
    weights: Mapped[dict] = mapped_column(JSON, default=dict)
    profile_snapshot: Mapped[dict] = mapped_column(JSON, default=dict)
    eligible_count: Mapped[int] = mapped_column(Integer, default=0)
    info_required_count: Mapped[int] = mapped_column(Integer, default=0)
    not_eligible_count: Mapped[int] = mapped_column(Integer, default=0)
    recommended_schemes: Mapped[list] = mapped_column(JSON, default=list)   # ranked eligible results
    not_eligible_schemes: Mapped[list] = mapped_column(JSON, default=list)  # "may not qualify" section

    user = relationship("User", back_populates="recommendations")
    profile = relationship("EntrepreneurProfile", back_populates="recommendations")
