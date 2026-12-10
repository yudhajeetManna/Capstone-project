from __future__ import annotations

from datetime import date
from typing import Any, List, Optional

from pydantic import BaseModel


class SchemeSummary(BaseModel):
    id: int
    scheme_code: str
    scheme_name: str
    short_name: Optional[str] = None
    ministry: Optional[str] = None
    scheme_category: Optional[str] = None
    description: str
    eligible_sectors: List[str] = []
    eligible_business_stages: List[str] = []
    funding_details: Optional[str] = None
    loan_or_subsidy_type: Optional[str] = None
    application_url: Optional[str] = None
    official_source_url: str
    last_verified_date: Optional[date] = None
    scheme_status: str

    model_config = {"from_attributes": True}


class SchemeDetail(SchemeSummary):
    implementing_agency: Optional[str] = None
    target_beneficiaries: Optional[str] = None
    min_age: Optional[int] = None
    max_age: Optional[int] = None
    income_conditions: Optional[str] = None
    max_annual_family_income_inr: Optional[int] = None
    social_category_conditions: Optional[List[str]] = None
    gender_conditions: Optional[str] = None
    state_restrictions: Optional[List[str]] = None
    urban_rural_restriction: Optional[str] = None
    requires_udyam_registration: Optional[bool] = None
    requires_dpiit_recognition: Optional[bool] = None
    registration_requirements: Optional[str] = None
    max_years_since_incorporation: Optional[int] = None
    enterprise_size_conditions: Optional[str] = None
    max_annual_turnover_inr: Optional[int] = None
    max_project_cost_inr: Optional[int] = None
    max_loan_amount_inr: Optional[int] = None
    eligibility_conditions: List[str] = []
    subsidy_percent_text: Optional[str] = None
    special_category_benefits: Optional[str] = None
    required_documents: Optional[List[str]] = None
    application_procedure: Optional[str] = None
    additional_source_urls: Optional[List[str]] = None
    verification_notes: Optional[str] = None
    unverified_fields: Optional[List[str]] = None


class SchemeListResponse(BaseModel):
    total: int
    items: List[SchemeSummary]


class CategoryCount(BaseModel):
    category: str
    count: int


class CategoriesResponse(BaseModel):
    categories: List[CategoryCount]
    ministries: List[CategoryCount]
    sectors: List[str]
    business_stages: List[str]
