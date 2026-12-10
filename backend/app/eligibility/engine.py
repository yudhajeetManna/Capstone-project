"""Eligibility engine: runs every registered rule and aggregates the outcome."""
from __future__ import annotations

from typing import Any, Dict, Iterable, List, Optional

from app.eligibility.rules import (AgeRule, BusinessStageRule, DisabilityRule, DPIITRecognitionRule,
                                   EligibilityResult, FundingFitRule, FundingPurposeRule, GenderRule,
                                   IncomeRule, IncorporationAgeRule, Rule, SchemeStatusRule, SectorRule,
                                   SocialCategoryRule, StateRule, Status, TurnoverRule, UdyamRegistrationRule,
                                   UrbanRuralRule)

DEFAULT_RULES: List[Rule] = [
    SchemeStatusRule(), AgeRule(), StateRule(), IncomeRule(), SectorRule(), BusinessStageRule(),
    SocialCategoryRule(), GenderRule(), DisabilityRule(), UrbanRuralRule(), UdyamRegistrationRule(),
    DPIITRecognitionRule(), IncorporationAgeRule(), TurnoverRule(),
    # advisory
    FundingFitRule(), FundingPurposeRule(),
]

ELIGIBLE = "ELIGIBLE"
INFORMATION_REQUIRED = "INFORMATION_REQUIRED"
NOT_ELIGIBLE = "NOT_ELIGIBLE"


class EligibilityEngine:
    def __init__(self, rules: Optional[Iterable[Rule]] = None):
        self.rules: List[Rule] = list(rules) if rules is not None else list(DEFAULT_RULES)

    def add_rule(self, rule: Rule) -> None:
        self.rules.append(rule)

    def evaluate(self, profile: Dict[str, Any], scheme: Dict[str, Any]) -> EligibilityResult:
        conditions = [rule.evaluate(profile, scheme) for rule in self.rules]
        mandatory = [c for c in conditions if c.mandatory]
        if any(c.status == Status.FAIL for c in mandatory):
            overall = NOT_ELIGIBLE
        elif any(c.status == Status.UNKNOWN for c in mandatory):
            overall = INFORMATION_REQUIRED
        else:
            overall = ELIGIBLE
        return EligibilityResult(scheme_code=scheme.get("scheme_code") or scheme.get("scheme_id", ""),
                                 overall=overall, conditions=conditions)

    def evaluate_many(self, profile: Dict[str, Any], schemes: Iterable[Dict[str, Any]]) -> List[EligibilityResult]:
        return [self.evaluate(profile, s) for s in schemes]


_default_engine = EligibilityEngine()


def evaluate_eligibility(profile: Dict[str, Any], scheme: Dict[str, Any]) -> EligibilityResult:
    return _default_engine.evaluate(profile, scheme)
