"""Eligibility engine unit tests – every outcome type and the critical edge cases."""
from app.eligibility.engine import ELIGIBLE, INFORMATION_REQUIRED, NOT_ELIGIBLE, EligibilityEngine
from app.eligibility.rules import AgeRule, Rule, Status

from tests.conftest import FIXTURE_SCHEMES

S = {s["scheme_id"]: {**s, "scheme_code": s["scheme_id"]} for s in FIXTURE_SCHEMES}
engine = EligibilityEngine()


def cond(result, rule):
    return next(c for c in result.conditions if c.rule == rule)


def test_user_fails_age_requirement(base_profile):
    base_profile["age"] = 45
    res = engine.evaluate(base_profile, S["test_youth_manufacturing"])
    assert cond(res, "age").status == Status.FAIL
    assert res.overall == NOT_ELIGIBLE


def test_user_passes_age_requirement(base_profile):
    res = engine.evaluate(base_profile, S["test_youth_manufacturing"])
    assert cond(res, "age").status == Status.PASS
    assert cond(res, "sector").status == Status.PASS
    assert res.overall == ELIGIBLE


def test_unsupported_state_fails(base_profile):
    res = engine.evaluate(base_profile, S["test_state_only"])
    assert cond(res, "state").status == Status.FAIL
    assert res.overall == NOT_ELIGIBLE


def test_supported_state_and_sector_pass(base_profile):
    base_profile.update(state="Kerala", business_sector="food_processing")
    res = engine.evaluate(base_profile, S["test_state_only"])
    assert cond(res, "state").status == Status.PASS
    assert res.overall == ELIGIBLE


def test_blank_optional_field_gives_unknown_not_pass(base_profile):
    """Missing information must never be treated as satisfying a condition."""
    base_profile.update(social_category=None, gender=None, annual_family_income=None)
    res = engine.evaluate(base_profile, S["test_sc_women"])
    assert cond(res, "social_category").status == Status.UNKNOWN
    assert cond(res, "gender").status == Status.UNKNOWN
    assert cond(res, "income").status == Status.UNKNOWN
    assert res.overall == INFORMATION_REQUIRED


def test_category_mismatch_fails(base_profile):
    base_profile.update(social_category="obc", gender="female", annual_family_income=200000)
    res = engine.evaluate(base_profile, S["test_sc_women"])
    assert cond(res, "social_category").status == Status.FAIL
    assert cond(res, "gender").status == Status.PASS
    assert cond(res, "income").status == Status.PASS
    assert res.overall == NOT_ELIGIBLE


def test_income_ceiling_fail(base_profile):
    base_profile.update(social_category="sc", gender="female", annual_family_income=900000)
    res = engine.evaluate(base_profile, S["test_sc_women"])
    assert cond(res, "income").status == Status.FAIL


def test_not_applicable_when_scheme_has_no_condition(base_profile):
    res = engine.evaluate(base_profile, S["test_open_credit"])
    for rule in ("age", "state", "income", "sector", "business_stage", "social_category", "gender", "udyam_registration"):
        assert cond(res, rule).status == Status.NOT_APPLICABLE
    assert res.overall == ELIGIBLE


def test_udyam_registration_required_is_remediable_fail(base_profile):
    base_profile.update(business_stage="existing", registration_status="gst_registered")
    res = engine.evaluate(base_profile, S["test_udyam_required"])
    c = cond(res, "udyam_registration")
    assert c.status == Status.FAIL and c.remediable is True
    assert res.overall == NOT_ELIGIBLE
    base_profile["registration_status"] = "udyam_registered"
    assert engine.evaluate(base_profile, S["test_udyam_required"]).overall == ELIGIBLE


def test_business_stage_mismatch(base_profile):
    base_profile.update(business_stage="pre_startup", registration_status="udyam_registered")
    res = engine.evaluate(base_profile, S["test_udyam_required"])
    assert cond(res, "business_stage").status == Status.FAIL


def test_closed_scheme_not_eligible(base_profile):
    base_profile["business_sector"] = "technology"
    res = engine.evaluate(base_profile, S["test_closed"])
    assert cond(res, "scheme_status").status == Status.FAIL
    assert res.overall == NOT_ELIGIBLE


def test_incomplete_scheme_information_yields_unknown(base_profile):
    """A scheme with a textual income condition but no verified ceiling cannot be auto-checked."""
    base_profile["business_sector"] = "services"
    res = engine.evaluate(base_profile, S["test_incomplete"])
    assert cond(res, "income").status == Status.UNKNOWN
    assert cond(res, "scheme_status").status == Status.UNKNOWN
    assert res.overall == INFORMATION_REQUIRED


def test_other_sector_is_unknown_for_restricted_scheme(base_profile):
    base_profile["business_sector"] = "other"
    res = engine.evaluate(base_profile, S["test_youth_manufacturing"])
    assert cond(res, "sector").status == Status.UNKNOWN


def test_advisory_rule_never_excludes(base_profile):
    base_profile["funding_requirement"] = 50_000_000      # far above the scheme limit
    res = engine.evaluate(base_profile, S["test_open_credit"])
    c = cond(res, "funding_fit")
    assert c.status == Status.FAIL and c.mandatory is False
    assert res.overall == ELIGIBLE


def test_engine_is_extensible(base_profile):
    class NeverRule(Rule):
        name, label = "never", "Always fails"

        def evaluate(self, profile, scheme):
            return self._result(Status.FAIL, "nope")

    custom = EligibilityEngine([AgeRule(), NeverRule()])
    assert custom.evaluate(base_profile, S["test_open_credit"]).overall == NOT_ELIGIBLE
    assert len(custom.rules) == 2


def test_category_or_women_route(base_profile):
    """Schemes open to 'SC/ST or women' must pass a general-category woman and fail a general-category man."""
    scheme = {**S["test_open_credit"], "scheme_code": "x", "social_category_conditions": ["sc", "st", "women"]}
    base_profile.update(social_category="general", gender="female")
    assert cond(engine.evaluate(base_profile, scheme), "social_category").status == Status.PASS
    base_profile.update(social_category="general", gender="male")
    assert cond(engine.evaluate(base_profile, scheme), "social_category").status == Status.FAIL
    base_profile.update(social_category="st", gender="male")
    assert cond(engine.evaluate(base_profile, scheme), "social_category").status == Status.PASS
    base_profile.update(social_category="general", gender=None)
    assert cond(engine.evaluate(base_profile, scheme), "social_category").status == Status.UNKNOWN
    # the dedicated gender rule must NOT treat this as women-only
    assert cond(engine.evaluate(base_profile, scheme), "gender").status == Status.NOT_APPLICABLE


def test_sector_hierarchy_food_processing_counts_as_manufacturing(base_profile):
    base_profile["business_sector"] = "food_processing"
    res = engine.evaluate(base_profile, S["test_youth_manufacturing"])
    c = cond(res, "sector")
    assert c.status == Status.PASS and "manufacturing activity" in c.message
    base_profile["business_sector"] = "retail"
    assert cond(engine.evaluate(base_profile, S["test_youth_manufacturing"]), "sector").status == Status.FAIL
