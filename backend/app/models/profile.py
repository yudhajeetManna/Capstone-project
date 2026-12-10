from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class EntrepreneurProfile(Base):
    """One profile per user.  Optional / sensitive fields are nullable and are
    never returned by any public endpoint."""

    __tablename__ = "entrepreneur_profiles"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)

    # Personal information
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    gender: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    state: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    district: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    social_category: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)   # general|sc|st|obc|minority
    annual_family_income: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    disability_status: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)

    # Business information
    business_name: Mapped[Optional[str]] = mapped_column(String(160), nullable=True)
    business_sector: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    business_type: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    registration_status: Mapped[str] = mapped_column(String(40), nullable=False, default="unregistered")
    dpiit_recognised: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    business_stage: Mapped[str] = mapped_column(String(30), nullable=False, index=True)
    business_location: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)   # urban|rural
    years_of_operation: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    number_of_employees: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    annual_turnover: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    funding_requirement: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    funding_purpose: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(),
                                                 onupdate=func.now())

    user = relationship("User", back_populates="profile")
    recommendations = relationship("Recommendation", back_populates="profile")

    def to_dict(self) -> dict:
        """Plain dict used by the eligibility engine and ML pipeline."""
        return {
            "full_name": self.full_name, "age": self.age, "gender": self.gender, "state": self.state,
            "district": self.district, "social_category": self.social_category,
            "annual_family_income": self.annual_family_income, "disability_status": self.disability_status,
            "business_name": self.business_name, "business_sector": self.business_sector,
            "business_type": self.business_type, "registration_status": self.registration_status,
            "dpiit_recognised": self.dpiit_recognised, "business_stage": self.business_stage,
            "business_location": self.business_location, "years_of_operation": self.years_of_operation,
            "number_of_employees": self.number_of_employees, "annual_turnover": self.annual_turnover,
            "funding_requirement": self.funding_requirement, "funding_purpose": self.funding_purpose,
        }
