from __future__ import annotations

from datetime import date, datetime
from typing import Optional

from sqlalchemy import JSON, Boolean, Date, DateTime, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class Scheme(Base):
    """A verified government scheme record.

    Fields that the official source does not specify are stored as NULL and are
    reported to the user as "not specified"; they are never guessed.
    """

    __tablename__ = "schemes"

    id: Mapped[int] = mapped_column(primary_key=True)
    scheme_code: Mapped[str] = mapped_column(String(60), unique=True, index=True, nullable=False)
    scheme_name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    short_name: Mapped[Optional[str]] = mapped_column(String(80))
    description: Mapped[str] = mapped_column(Text, nullable=False)
    ministry: Mapped[Optional[str]] = mapped_column(String(255), index=True)
    implementing_agency: Mapped[Optional[str]] = mapped_column(String(255))
    scheme_category: Mapped[Optional[str]] = mapped_column(String(40), index=True)
    target_beneficiaries: Mapped[Optional[str]] = mapped_column(Text)

    # Eligibility conditions (structured)
    eligible_sectors: Mapped[list] = mapped_column(JSON, default=list)
    eligible_business_stages: Mapped[list] = mapped_column(JSON, default=list)
    min_age: Mapped[Optional[int]] = mapped_column(Integer)
    max_age: Mapped[Optional[int]] = mapped_column(Integer)
    income_conditions: Mapped[Optional[str]] = mapped_column(Text)
    max_annual_family_income_inr: Mapped[Optional[int]] = mapped_column(Integer)
    social_category_conditions: Mapped[Optional[list]] = mapped_column(JSON)
    gender_conditions: Mapped[Optional[str]] = mapped_column(String(30))
    state_restrictions: Mapped[Optional[list]] = mapped_column(JSON)
    urban_rural_restriction: Mapped[Optional[str]] = mapped_column(String(10))
    requires_udyam_registration: Mapped[Optional[bool]] = mapped_column(Boolean)
    requires_dpiit_recognition: Mapped[Optional[bool]] = mapped_column(Boolean)
    registration_requirements: Mapped[Optional[str]] = mapped_column(Text)
    max_years_since_incorporation: Mapped[Optional[int]] = mapped_column(Integer)
    enterprise_size_conditions: Mapped[Optional[str]] = mapped_column(Text)
    max_annual_turnover_inr: Mapped[Optional[int]] = mapped_column(Integer)
    max_project_cost_inr: Mapped[Optional[int]] = mapped_column(Integer)
    max_loan_amount_inr: Mapped[Optional[int]] = mapped_column(Integer)
    eligibility_conditions: Mapped[list] = mapped_column(JSON, default=list)   # plain-text list

    # Benefits (kept separate from eligibility)
    subsidy_percent_text: Mapped[Optional[str]] = mapped_column(Text)
    funding_details: Mapped[Optional[str]] = mapped_column(Text)
    loan_or_subsidy_type: Mapped[Optional[str]] = mapped_column(String(255))
    special_category_benefits: Mapped[Optional[str]] = mapped_column(Text)
    required_documents: Mapped[Optional[list]] = mapped_column(JSON)
    application_procedure: Mapped[Optional[str]] = mapped_column(Text)

    # Provenance
    application_url: Mapped[Optional[str]] = mapped_column(String(500))
    official_source_url: Mapped[str] = mapped_column(String(500), nullable=False)
    additional_source_urls: Mapped[Optional[list]] = mapped_column(JSON)
    last_verified_date: Mapped[Optional[date]] = mapped_column(Date)
    scheme_status: Mapped[str] = mapped_column(String(20), default="active", index=True)  # active|closed|unclear
    verification_notes: Mapped[Optional[str]] = mapped_column(Text)
    unverified_fields: Mapped[Optional[list]] = mapped_column(JSON)

    # Pre-computed text document used by TF-IDF (filled by the import script)
    tfidf_document: Mapped[Optional[str]] = mapped_column(Text)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(),
                                                 onupdate=func.now())

    saved_by = relationship("SavedScheme", back_populates="scheme", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        d = {c.name: getattr(self, c.name) for c in self.__table__.columns}
        if d.get("last_verified_date"):
            d["last_verified_date"] = d["last_verified_date"].isoformat()
        for k in ("created_at", "updated_at"):
            if d.get(k):
                d[k] = d[k].isoformat()
        return d
