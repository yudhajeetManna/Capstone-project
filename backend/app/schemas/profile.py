from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator

from app.eligibility.vocab import (BUSINESS_LOCATIONS, BUSINESS_STAGES, BUSINESS_TYPES, FUNDING_PURPOSES, GENDERS,
                                   INDIAN_STATES, REGISTRATION_STATUSES, SECTORS, SOCIAL_CATEGORIES)


def _choice(field: str, allowed):
    def check(v):
        if v is None:
            return v
        if v not in allowed:
            raise ValueError(f"{field} must be one of: {', '.join(allowed)}")
        return v
    return check


class ProfileBase(BaseModel):
    # Personal
    full_name: str = Field(min_length=2, max_length=120)
    age: int = Field(ge=16, le=100)
    gender: Optional[str] = None
    state: str
    district: Optional[str] = Field(default=None, max_length=80)
    social_category: Optional[str] = None
    annual_family_income: Optional[float] = Field(default=None, ge=0, le=1e10)
    disability_status: Optional[bool] = None
    # Business
    business_name: Optional[str] = Field(default=None, max_length=160)
    business_sector: str
    business_type: Optional[str] = None
    registration_status: str = "unregistered"
    dpiit_recognised: Optional[bool] = None
    business_stage: str
    business_location: Optional[str] = None
    years_of_operation: Optional[float] = Field(default=None, ge=0, le=100)
    number_of_employees: Optional[int] = Field(default=None, ge=0, le=100000)
    annual_turnover: Optional[float] = Field(default=None, ge=0, le=1e12)
    funding_requirement: Optional[float] = Field(default=None, ge=0, le=1e11)
    funding_purpose: Optional[str] = None

    _v_gender = field_validator("gender")(_choice("gender", GENDERS))
    _v_state = field_validator("state")(_choice("state", INDIAN_STATES))
    _v_cat = field_validator("social_category")(_choice("social_category", SOCIAL_CATEGORIES))
    _v_sector = field_validator("business_sector")(_choice("business_sector", SECTORS))
    _v_type = field_validator("business_type")(_choice("business_type", BUSINESS_TYPES))
    _v_reg = field_validator("registration_status")(_choice("registration_status", REGISTRATION_STATUSES))
    _v_stage = field_validator("business_stage")(_choice("business_stage", BUSINESS_STAGES))
    _v_loc = field_validator("business_location")(_choice("business_location", BUSINESS_LOCATIONS))
    _v_purpose = field_validator("funding_purpose")(_choice("funding_purpose", FUNDING_PURPOSES))

    @field_validator("gender", "social_category", "business_type", "business_location", "funding_purpose",
                     "district", "business_name", mode="before")
    @classmethod
    def _empty_to_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


class ProfileCreate(ProfileBase):
    pass


class ProfileUpdate(ProfileBase):
    pass


class ProfileOut(ProfileBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    completion_percent: int = 0

    model_config = {"from_attributes": True}


class ProfileOptions(BaseModel):
    sectors: list[str]
    business_stages: list[str]
    social_categories: list[str]
    genders: list[str]
    business_types: list[str]
    registration_statuses: list[str]
    business_locations: list[str]
    funding_purposes: list[str]
    states: list[str]
