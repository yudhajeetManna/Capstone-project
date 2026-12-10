"""Test configuration: isolated SQLite database + a small FIXTURE scheme set.

The fixture schemes below are deliberately simplified TEST DATA (clearly named
"Test ..."), used so that rule behaviour can be asserted exactly.  They are not
real schemes and are never loaded into the application database.
"""
from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path

import pytest

_TMP = tempfile.mkdtemp(prefix="udyamsetu-test-")
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_TMP) / 'test.db'}"
os.environ["SECRET_KEY"] = "test-secret-key-not-for-production"
os.environ["ADMIN_EMAILS"] = "admin@example.com"
os.environ["MODEL_DIR"] = str(Path(_TMP) / "models")          # no persisted models → TF-IDF fitted on the fly
os.environ["REPORTS_DIR"] = str(Path(_TMP) / "reports")

from fastapi.testclient import TestClient  # noqa: E402

from app.database.session import Base, SessionLocal, engine, init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.services.recommendation_service import reset_recommender_cache  # noqa: E402
from app.services.scheme_loader import import_schemes  # noqa: E402

ALL_STAGES = ["idea", "pre_startup", "newly_established", "existing", "expanding"]

FIXTURE_SCHEMES = [
    {
        "scheme_id": "test_open_credit", "scheme_name": "Test Open Credit Scheme",
        "description": "Collateral free working capital and term loans for micro enterprises in any sector.",
        "ministry": "Test Ministry", "scheme_category": "credit", "target_beneficiaries": "Any micro enterprise",
        "eligible_sectors": ["all"], "eligible_business_stages": ALL_STAGES, "max_loan_amount_inr": 1_000_000,
        "funding_details": "Loans up to 10 lakh", "loan_or_subsidy_type": "Loan", "scheme_status": "active",
        "official_source_url": "https://example.test/open-credit", "application_url": "https://example.test/apply",
        "eligibility_conditions": ["Any non-farm income generating micro enterprise"], "last_verified_date": "2026-12-10",
    },
    {
        "scheme_id": "test_youth_manufacturing", "scheme_name": "Test Youth Manufacturing Subsidy",
        "description": "Capital subsidy for young entrepreneurs setting up manufacturing units and factories with machinery.",
        "ministry": "Test Ministry", "scheme_category": "subsidy", "target_beneficiaries": "Entrepreneurs aged 18-35",
        "eligible_sectors": ["manufacturing"], "eligible_business_stages": ["idea", "pre_startup", "newly_established"],
        "min_age": 18, "max_age": 35, "max_project_cost_inr": 5_000_000, "funding_details": "25% subsidy on machinery",
        "loan_or_subsidy_type": "Subsidy", "scheme_status": "active", "official_source_url": "https://example.test/youth",
        "eligibility_conditions": ["Age 18 to 35"], "last_verified_date": "2026-12-10",
    },
    {
        "scheme_id": "test_state_only", "scheme_name": "Test Kerala Food Processing Grant",
        "description": "Grant for food processing units located in Kerala.",
        "ministry": "Test State Department", "scheme_category": "grant", "target_beneficiaries": "Kerala food processors",
        "eligible_sectors": ["food_processing", "agriculture"], "eligible_business_stages": ALL_STAGES,
        "state_restrictions": ["Kerala"], "scheme_status": "active", "official_source_url": "https://example.test/kerala",
        "funding_details": "Grant up to 5 lakh", "eligibility_conditions": ["Unit located in Kerala"],
    },
    {
        "scheme_id": "test_sc_women", "scheme_name": "Test SC Women Entrepreneur Loan",
        "description": "Concessional loans for women entrepreneurs from scheduled castes with low family income.",
        "ministry": "Test Ministry", "scheme_category": "credit", "target_beneficiaries": "SC women",
        "eligible_sectors": ["all"], "eligible_business_stages": ALL_STAGES, "social_category_conditions": ["sc"],
        "gender_conditions": "women_only", "max_annual_family_income_inr": 300_000, "scheme_status": "active",
        "official_source_url": "https://example.test/sc-women", "funding_details": "Loan up to 5 lakh at 4%",
        "special_category_benefits": "Interest rebate for women applicants",
    },
    {
        "scheme_id": "test_udyam_required", "scheme_name": "Test Udyam Marketing Support",
        "description": "Reimbursement of exhibition and marketing costs for Udyam registered MSMEs.",
        "ministry": "Test Ministry", "scheme_category": "market_access", "target_beneficiaries": "Registered MSMEs",
        "eligible_sectors": ["all"], "eligible_business_stages": ["existing", "expanding"],
        "requires_udyam_registration": True, "scheme_status": "active", "official_source_url": "https://example.test/udyam",
        "funding_details": "Up to 80% of stall charges",
    },
    {
        "scheme_id": "test_closed", "scheme_name": "Test Closed Technology Scheme",
        "description": "Technology upgradation subsidy for software startups.", "ministry": "Test Ministry",
        "scheme_category": "subsidy", "eligible_sectors": ["technology"], "eligible_business_stages": ALL_STAGES,
        "scheme_status": "closed", "official_source_url": "https://example.test/closed", "funding_details": "15% subsidy",
    },
    {
        "scheme_id": "test_incomplete", "scheme_name": "Test Incomplete Info Scheme",
        "description": "Support for service enterprises; eligibility details partially published.",
        "ministry": "Test Ministry", "scheme_category": "training", "eligible_sectors": ["services"],
        "eligible_business_stages": ALL_STAGES, "income_conditions": "Income ceiling applies (amount not published)",
        "scheme_status": "unclear", "verification_notes": "Guidelines PDF unavailable",
        "official_source_url": "https://example.test/incomplete",
    },
]

BASE_PROFILE = {
    "full_name": "Test Entrepreneur", "age": 30, "gender": "female", "state": "Karnataka", "district": "Mysuru",
    "social_category": "obc", "annual_family_income": 400000, "disability_status": False,
    "business_name": "Test Works", "business_sector": "manufacturing", "business_type": "proprietorship",
    "registration_status": "unregistered", "dpiit_recognised": False, "business_stage": "pre_startup",
    "business_location": "urban", "years_of_operation": 0, "number_of_employees": 0, "annual_turnover": None,
    "funding_requirement": 800000, "funding_purpose": "machinery_equipment",
}


@pytest.fixture(scope="session")
def fixture_schemes():
    return [dict(s) for s in FIXTURE_SCHEMES]


@pytest.fixture(scope="session", autouse=True)
def _database(fixture_schemes):
    Base.metadata.drop_all(bind=engine)
    init_db()
    path = Path(_TMP) / "fixture_schemes.json"
    path.write_text(json.dumps({"schemes": fixture_schemes}), encoding="utf-8")
    db = SessionLocal()
    try:
        import_schemes(db, path)
    finally:
        db.close()
    reset_recommender_cache()
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


_counter = {"n": 0}


@pytest.fixture
def user_token(client):
    _counter["n"] += 1
    email = f"user{_counter['n']}@example.com"
    r = client.post("/api/auth/register", json={"full_name": "Test User", "email": email, "password": "password123"})
    assert r.status_code == 201, r.text
    return r.json()["access_token"]


@pytest.fixture
def auth(user_token):
    return {"Authorization": f"Bearer {user_token}"}


@pytest.fixture
def admin_auth(client):
    r = client.post("/api/auth/register", json={"full_name": "Admin", "email": "admin@example.com", "password": "password123"})
    if r.status_code == 409:
        r = client.post("/api/auth/login", json={"email": "admin@example.com", "password": "password123"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture
def base_profile():
    return dict(BASE_PROFILE)
