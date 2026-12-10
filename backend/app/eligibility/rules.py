"""Rule-based eligibility assessment.

Each rule inspects one documented scheme condition and returns a ConditionResult
with one of four outcomes:

    PASS            the user's data satisfies the condition
    FAIL            the user's data violates the condition
    UNKNOWN         the condition applies but the user has not supplied the data
    NOT_APPLICABLE  the scheme does not impose this condition

Rules are small classes; adding a new condition means adding one class and
registering it in DEFAULT_RULES (engine.py).  Rules flagged ``mandatory`` decide
eligibility; non-mandatory rules only inform the structured match score and
the explanation text.

Missing user information is NEVER treated as satisfying a condition.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional

from app.eligibility.vocab import BUSINESS_STAGES, SECTOR_PARENTS, UDYAM_STATUSES, sector_matches


class Status(str, Enum):
    PASS = "PASS"
    FAIL = "FAIL"
    UNKNOWN = "UNKNOWN"
    NOT_APPLICABLE = "NOT_APPLICABLE"


@dataclass
class ConditionResult:
    rule: str                 # machine name, e.g. "age"
    label: str                # human label, e.g. "Age requirement"
    status: Status
    message: str              # human-readable outcome
    mandatory: bool = True
    remediable: bool = False  # FAIL that the user could fix (e.g. register on Udyam)
    scheme_value: Any = None  # what the scheme requires
    profile_value: Any = None # what the user supplied

    def to_dict(self) -> Dict[str, Any]:
        return {
            "rule": self.rule, "label": self.label, "status": self.status.value, "message": self.message,
            "mandatory": self.mandatory, "remediable": self.remediable,
            "scheme_value": self.scheme_value, "profile_value": self.profile_value,
        }


@dataclass
class EligibilityResult:
    scheme_code: str
    overall: str                              # ELIGIBLE | INFORMATION_REQUIRED | NOT_ELIGIBLE
    conditions: List[ConditionResult] = field(default_factory=list)

    def by_status(self, status: Status, mandatory_only: bool = False) -> List[ConditionResult]:
        return [c for c in self.conditions if c.status == status and (c.mandatory or not mandatory_only)]

    @property
    def failed(self) -> List[ConditionResult]:
        return self.by_status(Status.FAIL, mandatory_only=True)

    @property
    def unknown(self) -> List[ConditionResult]:
        return self.by_status(Status.UNKNOWN, mandatory_only=True)

    @property
    def passed(self) -> List[ConditionResult]:
        return self.by_status(Status.PASS)

    @property
    def not_applicable(self) -> List[ConditionResult]:
        return self.by_status(Status.NOT_APPLICABLE)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "scheme_code": self.scheme_code, "overall": self.overall,
            "conditions": [c.to_dict() for c in self.conditions],
            "summary": {
                "passed": len(self.passed), "failed": len(self.failed),
                "unknown": len(self.unknown), "not_applicable": len(self.not_applicable),
            },
        }


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #
def _fmt_inr(v: Optional[float]) -> str:
    if v is None:
        return "not specified"
    v = float(v)
    if v >= 1e7:
        return f"₹{v / 1e7:g} crore"
    if v >= 1e5:
        return f"₹{v / 1e5:g} lakh"
    return f"₹{v:,.0f}"


def _is_missing(v: Any) -> bool:
    return v is None or (isinstance(v, str) and not v.strip())


class Rule:
    """Base class.  Sub-classes implement ``evaluate(profile, scheme)``.

    ``profile`` and ``scheme`` are plain dicts so the engine can be used by the
    API (ORM rows converted with .to_dict()) and by the offline ML scripts
    (pandas rows) alike.
    """
    name: str = "rule"
    label: str = "Rule"
    mandatory: bool = True

    def evaluate(self, profile: Dict[str, Any], scheme: Dict[str, Any]) -> ConditionResult:  # pragma: no cover
        raise NotImplementedError

    def _result(self, status: Status, message: str, scheme_value=None, profile_value=None,
                remediable: bool = False) -> ConditionResult:
        return ConditionResult(self.name, self.label, status, message, self.mandatory, remediable,
                               scheme_value, profile_value)


# --------------------------------------------------------------------------- #
# Mandatory rules
# --------------------------------------------------------------------------- #
class SchemeStatusRule(Rule):
    name, label = "scheme_status", "Scheme currently open"

    def evaluate(self, profile, scheme):
        status = (scheme.get("scheme_status") or "active").lower()
        if status == "closed":
            return self._result(Status.FAIL, "This scheme is recorded as closed / not accepting applications.",
                                scheme_value=status)
        if status == "unclear":
            return self._result(Status.UNKNOWN, "Current availability of this scheme could not be verified; "
                                "confirm on the official portal.", scheme_value=status)
        return self._result(Status.PASS, "Scheme is recorded as active.", scheme_value=status)


class AgeRule(Rule):
    name, label = "age", "Age requirement"

    def evaluate(self, profile, scheme):
        lo, hi = scheme.get("min_age"), scheme.get("max_age")
        if lo is None and hi is None:
            return self._result(Status.NOT_APPLICABLE, "No age limit is specified for this scheme.")
        age = profile.get("age")
        rng = f"{lo if lo is not None else 'any'}–{hi if hi is not None else 'any'} years"
        if age is None:
            return self._result(Status.UNKNOWN, f"Age is required to check the limit ({rng}).", scheme_value=rng)
        if lo is not None and age < lo:
            return self._result(Status.FAIL, f"Minimum age is {lo}; you reported {age}.", rng, age)
        if hi is not None and age > hi:
            return self._result(Status.FAIL, f"Maximum age is {hi}; you reported {age}.", rng, age)
        return self._result(Status.PASS, f"Your age ({age}) is within the allowed range ({rng}).", rng, age)


class StateRule(Rule):
    name, label = "state", "State / location coverage"

    def evaluate(self, profile, scheme):
        allowed = scheme.get("state_restrictions")
        if not allowed:
            return self._result(Status.NOT_APPLICABLE, "Scheme is available across India.")
        state = profile.get("state")
        if _is_missing(state):
            return self._result(Status.UNKNOWN, "State is required to check coverage.", scheme_value=allowed)
        norm = {s.strip().lower() for s in allowed}
        if state.strip().lower() in norm:
            return self._result(Status.PASS, f"Scheme covers {state}.", allowed, state)
        return self._result(Status.FAIL, f"Scheme is limited to {', '.join(allowed)}; you are in {state}.",
                            allowed, state)


class IncomeRule(Rule):
    name, label = "income", "Family income ceiling"

    def evaluate(self, profile, scheme):
        ceiling = scheme.get("max_annual_family_income_inr")
        if ceiling is None:
            if scheme.get("income_conditions"):
                # Textual condition exists but no numeric ceiling could be verified.
                return self._result(Status.UNKNOWN, f"Income condition applies: {scheme['income_conditions']} "
                                    "(cannot be checked automatically).", scheme_value=scheme["income_conditions"])
            return self._result(Status.NOT_APPLICABLE, "No income ceiling is specified.")
        income = profile.get("annual_family_income")
        if income is None:
            return self._result(Status.UNKNOWN, f"Annual family income is required (ceiling {_fmt_inr(ceiling)}).",
                                scheme_value=ceiling)
        if income > ceiling:
            return self._result(Status.FAIL, f"Family income ceiling is {_fmt_inr(ceiling)}; you reported "
                                f"{_fmt_inr(income)}.", ceiling, income)
        return self._result(Status.PASS, f"Your family income ({_fmt_inr(income)}) is within the ceiling "
                            f"({_fmt_inr(ceiling)}).", ceiling, income)


class SectorRule(Rule):
    name, label = "sector", "Business sector"

    def evaluate(self, profile, scheme):
        sectors = [s.lower() for s in (scheme.get("eligible_sectors") or [])]
        if not sectors or "all" in sectors:
            return self._result(Status.NOT_APPLICABLE, "Scheme is open to all business sectors.")
        sector = profile.get("business_sector")
        if _is_missing(sector):
            return self._result(Status.UNKNOWN, "Business sector is required.", scheme_value=sectors)
        sector = sector.lower()
        if sector == "other":
            return self._result(Status.UNKNOWN, "Your sector is 'other'; the scheme is limited to "
                                f"{', '.join(sectors)}. Specify your sector to confirm.", sectors, sector)
        match = sector_matches(sector, sectors)
        if match == "explicit":
            return self._result(Status.PASS, f"Your sector ({sector.replace('_', ' ')}) is covered.", sectors, sector)
        if match == "parent":
            parent = next(p for p in SECTOR_PARENTS[sector] if p in sectors)
            return self._result(Status.PASS, f"Your sector ({sector.replace('_', ' ')}) is a {parent} activity, "
                                "which the scheme covers.", sectors, sector)
        return self._result(Status.FAIL, f"Scheme covers {', '.join(s.replace('_', ' ') for s in sectors)}; "
                            f"your sector is {sector.replace('_', ' ')}.", sectors, sector)


class BusinessStageRule(Rule):
    name, label = "business_stage", "Business stage"

    def evaluate(self, profile, scheme):
        stages = [s.lower() for s in (scheme.get("eligible_business_stages") or [])]
        if not stages or set(stages) >= set(BUSINESS_STAGES):
            return self._result(Status.NOT_APPLICABLE, "Scheme does not restrict business stage.")
        stage = profile.get("business_stage")
        if _is_missing(stage):
            return self._result(Status.UNKNOWN, "Business stage is required.", scheme_value=stages)
        if stage.lower() in stages:
            return self._result(Status.PASS, f"Your stage ({stage.replace('_', ' ')}) is supported.", stages, stage)
        return self._result(Status.FAIL, f"Scheme targets {', '.join(s.replace('_', ' ') for s in stages)} "
                            f"businesses; yours is {stage.replace('_', ' ')}.", stages, stage)


class SocialCategoryRule(Rule):
    """Social-category restriction.

    ``social_category_conditions`` lists the groups a scheme is restricted to, e.g. ["sc", "st"].
    Some schemes (Stand-Up India) are open to SC/ST **or** women: the list then also contains
    "women", which is treated as an alternative qualifying route via the gender field.
    """
    name, label = "social_category", "Social category restriction"

    def evaluate(self, profile, scheme):
        raw = [c.lower() for c in (scheme.get("social_category_conditions") or [])]
        allowed = [c for c in raw if c not in ("women", "pwd")]
        women_route = "women" in raw
        if not allowed:
            return self._result(Status.NOT_APPLICABLE, "No social-category restriction.")
        label = ", ".join(c.upper() for c in allowed) + (" or women entrepreneurs" if women_route else "")
        cat = profile.get("social_category")
        gender = (profile.get("gender") or "").lower()
        if women_route and gender == "female":
            return self._result(Status.PASS, f"Scheme is for {label}; you qualify as a woman entrepreneur.",
                                raw, {"social_category": cat, "gender": gender})
        if not _is_missing(cat) and cat.lower() in allowed:
            return self._result(Status.PASS, f"Your category ({cat.upper()}) is covered.", raw, cat)
        if _is_missing(cat) or (women_route and not gender):
            return self._result(Status.UNKNOWN, f"Scheme is restricted to {label}; "
                                + ("social category" if _is_missing(cat) else "gender") + " not provided.",
                                scheme_value=raw)
        return self._result(Status.FAIL, f"Scheme is restricted to {label}; you reported {cat.upper()}"
                            + (f" and gender {gender}" if women_route else "") + ".", raw, cat)


class GenderRule(Rule):
    name, label = "gender", "Gender restriction"

    def evaluate(self, profile, scheme):
        cond = scheme.get("gender_conditions")
        cats = [c.lower() for c in (scheme.get("social_category_conditions") or [])]
        women_only = cond == "women_only" or (cats and set(cats) == {"women"})
        if not women_only:
            return self._result(Status.NOT_APPLICABLE, "No gender restriction.")
        g = profile.get("gender")
        if _is_missing(g):
            return self._result(Status.UNKNOWN, "Scheme is for women entrepreneurs; gender not provided.",
                                scheme_value="women_only")
        if g.lower() == "female":
            return self._result(Status.PASS, "Scheme is for women entrepreneurs; you qualify.", "women_only", g)
        return self._result(Status.FAIL, "Scheme is restricted to women entrepreneurs.", "women_only", g)


class DisabilityRule(Rule):
    name, label = "disability", "Persons-with-disability restriction"

    def evaluate(self, profile, scheme):
        cats = [c.lower() for c in (scheme.get("social_category_conditions") or [])]
        if "pwd" not in cats or set(cats) != {"pwd"}:
            return self._result(Status.NOT_APPLICABLE, "No disability-based restriction.")
        d = profile.get("disability_status")
        if d is None:
            return self._result(Status.UNKNOWN, "Scheme is for persons with disabilities; status not provided.")
        if d:
            return self._result(Status.PASS, "Scheme is for persons with disabilities; you qualify.")
        return self._result(Status.FAIL, "Scheme is restricted to persons with disabilities.")


class UrbanRuralRule(Rule):
    name, label = "business_location", "Urban / rural restriction"

    def evaluate(self, profile, scheme):
        req = scheme.get("urban_rural_restriction")
        if _is_missing(req):
            return self._result(Status.NOT_APPLICABLE, "No urban/rural restriction.")
        loc = profile.get("business_location")
        if _is_missing(loc):
            return self._result(Status.UNKNOWN, f"Scheme is for {req} areas; business location not provided.",
                                scheme_value=req)
        if loc.lower() == req.lower():
            return self._result(Status.PASS, f"Your business is in a {loc} area as required.", req, loc)
        return self._result(Status.FAIL, f"Scheme is limited to {req} areas; your business is {loc}.", req, loc)


class UdyamRegistrationRule(Rule):
    name, label = "udyam_registration", "Udyam (MSME) registration"

    def evaluate(self, profile, scheme):
        req = scheme.get("requires_udyam_registration")
        if not req:
            return self._result(Status.NOT_APPLICABLE, "Udyam registration is not a stated pre-condition.")
        status = profile.get("registration_status")
        if _is_missing(status):
            return self._result(Status.UNKNOWN, "Udyam registration is required; registration status not provided.",
                                scheme_value=True)
        if status in UDYAM_STATUSES:
            return self._result(Status.PASS, "You hold Udyam registration as required.", True, status)
        return self._result(Status.FAIL, "Udyam registration is required. It is free at udyamregistration.gov.in; "
                            "you can apply once registered.", True, status, remediable=True)


class DPIITRecognitionRule(Rule):
    name, label = "dpiit_recognition", "DPIIT Startup recognition"

    def evaluate(self, profile, scheme):
        if not scheme.get("requires_dpiit_recognition"):
            return self._result(Status.NOT_APPLICABLE, "DPIIT recognition is not required.")
        rec = profile.get("dpiit_recognised")
        if rec is None:
            return self._result(Status.UNKNOWN, "DPIIT Startup recognition is required; status not provided.",
                                scheme_value=True)
        if rec:
            return self._result(Status.PASS, "You hold DPIIT Startup recognition as required.", True, rec)
        return self._result(Status.FAIL, "DPIIT Startup recognition is required (apply at startupindia.gov.in).",
                            True, rec, remediable=True)


class IncorporationAgeRule(Rule):
    name, label = "years_since_incorporation", "Maximum age of enterprise"

    def evaluate(self, profile, scheme):
        max_years = scheme.get("max_years_since_incorporation")
        if max_years is None:
            return self._result(Status.NOT_APPLICABLE, "No limit on years since incorporation.")
        years = profile.get("years_of_operation")
        if years is None:
            return self._result(Status.UNKNOWN, f"Enterprise must be ≤ {max_years} years old; years of operation "
                                "not provided.", scheme_value=max_years)
        if years > max_years:
            return self._result(Status.FAIL, f"Enterprise must be ≤ {max_years} years old; yours is {years:g} years.",
                                max_years, years)
        return self._result(Status.PASS, f"Enterprise age ({years:g} years) is within the {max_years}-year limit.",
                            max_years, years)


class TurnoverRule(Rule):
    name, label = "annual_turnover", "Turnover ceiling"

    def evaluate(self, profile, scheme):
        ceiling = scheme.get("max_annual_turnover_inr")
        if ceiling is None:
            return self._result(Status.NOT_APPLICABLE, "No turnover ceiling is specified.")
        t = profile.get("annual_turnover")
        if t is None:
            # Pre-revenue businesses: a null turnover means nothing to check against the ceiling,
            # but we still ask so the user confirms.
            stage = (profile.get("business_stage") or "").lower()
            if stage in ("idea", "pre_startup"):
                return self._result(Status.PASS, f"Pre-revenue business; turnover ceiling ({_fmt_inr(ceiling)}) "
                                    "is satisfied.", ceiling, 0)
            return self._result(Status.UNKNOWN, f"Turnover ceiling is {_fmt_inr(ceiling)}; annual turnover not "
                                "provided.", scheme_value=ceiling)
        if t > ceiling:
            return self._result(Status.FAIL, f"Turnover ceiling is {_fmt_inr(ceiling)}; you reported {_fmt_inr(t)}.",
                                ceiling, t)
        return self._result(Status.PASS, f"Your turnover ({_fmt_inr(t)}) is within the ceiling "
                            f"({_fmt_inr(ceiling)}).", ceiling, t)


# --------------------------------------------------------------------------- #
# Non-mandatory (advisory) rules - they never exclude a scheme
# --------------------------------------------------------------------------- #
class FundingFitRule(Rule):
    name, label, mandatory = "funding_fit", "Funding requirement vs scheme limit", False

    def evaluate(self, profile, scheme):
        limit = scheme.get("max_project_cost_inr") or scheme.get("max_loan_amount_inr")
        if limit is None:
            return self._result(Status.NOT_APPLICABLE, "Scheme does not state a maximum amount.")
        need = profile.get("funding_requirement")
        if need is None:
            return self._result(Status.UNKNOWN, f"Scheme supports up to {_fmt_inr(limit)}; your requirement is "
                                "not provided.", scheme_value=limit)
        if need > limit:
            return self._result(Status.FAIL, f"Your requirement ({_fmt_inr(need)}) exceeds the scheme limit "
                                f"({_fmt_inr(limit)}); partial funding may still be possible.", limit, need)
        return self._result(Status.PASS, f"Your requirement ({_fmt_inr(need)}) is within the scheme limit "
                            f"({_fmt_inr(limit)}).", limit, need)


PURPOSE_TO_CATEGORIES = {
    "working_capital": {"credit", "credit_guarantee", "interest_subvention"},
    "machinery_equipment": {"credit", "subsidy", "credit_guarantee"},
    "new_unit_setup": {"credit", "subsidy", "grant", "equity", "credit_guarantee"},
    "expansion": {"credit", "subsidy", "credit_guarantee", "equity", "infrastructure"},
    "technology_upgradation": {"subsidy", "grant", "certification"},
    "marketing": {"market_access", "grant"},
    "training_skill": {"training"},
    "infrastructure": {"infrastructure", "subsidy", "credit"},
    "certification_quality": {"certification", "subsidy"},
}


class FundingPurposeRule(Rule):
    name, label, mandatory = "funding_purpose", "Funding purpose alignment", False

    def evaluate(self, profile, scheme):
        cat = scheme.get("scheme_category")
        purpose = profile.get("funding_purpose")
        if _is_missing(cat):
            return self._result(Status.NOT_APPLICABLE, "Scheme category not recorded.")
        if _is_missing(purpose) or purpose == "other":
            return self._result(Status.UNKNOWN, "Funding purpose not provided.", scheme_value=cat)
        if cat in PURPOSE_TO_CATEGORIES.get(purpose, set()):
            return self._result(Status.PASS, f"Scheme type ({cat.replace('_', ' ')}) suits your purpose "
                                f"({purpose.replace('_', ' ')}).", cat, purpose)
        return self._result(Status.FAIL, f"Scheme type ({cat.replace('_', ' ')}) is not primarily aimed at "
                            f"{purpose.replace('_', ' ')}.", cat, purpose)
