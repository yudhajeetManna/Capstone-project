"""Structured profile–scheme features.

These features feed (a) the Logistic Regression classifier and (b) the
structured match score used by the hybrid ranker.  Every feature is derived
transparently from eligibility rule outcomes, so each one can be explained.
"""
from __future__ import annotations

from typing import Any, Dict, List

from app.eligibility.engine import EligibilityEngine
from app.eligibility.rules import EligibilityResult, Status
from app.eligibility.vocab import BUSINESS_STAGES, sector_matches

# Features given to the Logistic Regression classifier.
# NOTE: "purpose_pass" and "special_benefit_applies" are intentionally EXCLUDED here even though they are
# computed below.  They are two of the components of the rule-derived relevance rubric used to create the
# training labels (see ml/preprocessing/generate_labels.py).  Withholding them means the classifier cannot
# simply re-implement the labelling rule; it has to learn relevance from sector/stage/eligibility/TF-IDF
# signals, which makes the comparison between the three models meaningful.
FEATURE_NAMES: List[str] = [
    "sector_explicit_match", "sector_open", "stage_explicit_match", "stage_open",
    "age_pass", "state_pass", "income_pass", "category_pass", "gender_pass",
    "registration_pass", "turnover_pass", "funding_fit_pass",
    "n_mandatory_fail", "n_mandatory_unknown", "tfidf_similarity",
]
# All computed feature keys (superset of FEATURE_NAMES) – used by the structured score and explanations.
ALL_FEATURE_KEYS: List[str] = FEATURE_NAMES + ["purpose_pass", "special_benefit_applies"]


def _status_val(result: EligibilityResult, rule: str) -> float:
    """1 = PASS, 0.5 = NOT_APPLICABLE (condition does not restrict), 0.25 = UNKNOWN, 0 = FAIL."""
    for c in result.conditions:
        if c.rule == rule:
            return {Status.PASS: 1.0, Status.NOT_APPLICABLE: 0.5, Status.UNKNOWN: 0.25, Status.FAIL: 0.0}[c.status]
    return 0.5


def special_benefit_applies(profile: Dict[str, Any], scheme: Dict[str, Any]) -> float:
    """1 if the scheme documents an extra benefit for the user's own category/gender/location."""
    text = (scheme.get("special_category_benefits") or "").lower()
    if not text:
        return 0.0
    hits = []
    cat = (profile.get("social_category") or "").lower()
    if cat and cat != "general":
        hits.append(cat in text or {"sc": "scheduled caste", "st": "scheduled tribe", "obc": "backward"}.get(cat, "§") in text)
    if (profile.get("gender") or "").lower() == "female":
        hits.append("women" in text or "female" in text)
    if profile.get("disability_status"):
        hits.append("disab" in text or "pwd" in text or "divyang" in text)
    if (profile.get("business_location") or "").lower() == "rural":
        hits.append("rural" in text)
    if (profile.get("state") or "") and any(k in text for k in ("north east", "hill", "special category state")):
        hits.append(profile["state"] in {"Assam", "Arunachal Pradesh", "Manipur", "Meghalaya", "Mizoram",
                                         "Nagaland", "Sikkim", "Tripura", "Himachal Pradesh", "Uttarakhand",
                                         "Jammu and Kashmir", "Ladakh"})
    return 1.0 if any(hits) else 0.0


def build_features(profile: Dict[str, Any], scheme: Dict[str, Any], result: EligibilityResult,
                   tfidf_similarity: float) -> Dict[str, float]:
    sectors = [s.lower() for s in (scheme.get("eligible_sectors") or [])]
    stages = [s.lower() for s in (scheme.get("eligible_business_stages") or [])]
    sector = (profile.get("business_sector") or "").lower()
    stage = (profile.get("business_stage") or "").lower()
    sector_open = 1.0 if (not sectors or "all" in sectors) else 0.0
    stage_open = 1.0 if (not stages or set(stages) >= set(BUSINESS_STAGES)) else 0.0

    feats = {
        "sector_explicit_match": 1.0 if (not sector_open and sector_matches(sector, sectors)) else 0.0,
        "sector_open": sector_open,
        "stage_explicit_match": 1.0 if (stage and stage in stages and not stage_open) else 0.0,
        "stage_open": stage_open,
        "age_pass": _status_val(result, "age"),
        "state_pass": _status_val(result, "state"),
        "income_pass": _status_val(result, "income"),
        "category_pass": _status_val(result, "social_category"),
        "gender_pass": _status_val(result, "gender"),
        "registration_pass": min(_status_val(result, "udyam_registration"), _status_val(result, "dpiit_recognition")),
        "turnover_pass": _status_val(result, "annual_turnover"),
        "funding_fit_pass": _status_val(result, "funding_fit"),
        "purpose_pass": _status_val(result, "funding_purpose"),
        "n_mandatory_fail": float(len(result.failed)),
        "n_mandatory_unknown": float(len(result.unknown)),
        "special_benefit_applies": special_benefit_applies(profile, scheme),
        "tfidf_similarity": float(tfidf_similarity),
    }
    return feats


def feature_vector(feats: Dict[str, float]) -> List[float]:
    return [feats[name] for name in FEATURE_NAMES]


# Weights for the structured match score (documented, configurable).
STRUCTURED_WEIGHTS = {
    "sector": 0.30, "stage": 0.20, "funding_fit": 0.15, "purpose": 0.15, "special_benefit": 0.10, "conditions": 0.10,
}


def structured_match_score(feats: Dict[str, float], result: EligibilityResult) -> float:
    """Weighted average in [0, 1] of how well the profile matches the scheme's
    documented targeting.  An explicit sector/stage match scores 1, an "open to
    all" scheme scores 0.6 (relevant but not targeted), otherwise 0."""
    sector = 1.0 if feats["sector_explicit_match"] else (0.6 if feats["sector_open"] else 0.0)
    stage = 1.0 if feats["stage_explicit_match"] else (0.6 if feats["stage_open"] else 0.0)
    funding = {1.0: 1.0, 0.5: 0.6, 0.25: 0.5, 0.0: 0.2}[feats["funding_fit_pass"]]
    purpose = {1.0: 1.0, 0.5: 0.5, 0.25: 0.5, 0.0: 0.0}[feats["purpose_pass"]]
    special = feats["special_benefit_applies"]
    mandatory = [c for c in result.conditions if c.mandatory and c.status != Status.NOT_APPLICABLE]
    if mandatory:
        conditions = sum(1.0 if c.status == Status.PASS else 0.5 if c.status == Status.UNKNOWN else 0.0
                         for c in mandatory) / len(mandatory)
    else:
        conditions = 0.6
    w = STRUCTURED_WEIGHTS
    score = (w["sector"] * sector + w["stage"] * stage + w["funding_fit"] * funding + w["purpose"] * purpose
             + w["special_benefit"] * special + w["conditions"] * conditions)
    return round(min(max(score, 0.0), 1.0), 4)
