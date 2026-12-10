"""Feature-based explanations.  Every sentence is traceable to a rule outcome or
score component; nothing is generated that contradicts the eligibility result."""
from __future__ import annotations

from typing import Any, Dict, List, Optional

from app.eligibility.rules import EligibilityResult, Status

_HUMAN = {"sc": "SC", "st": "ST", "obc": "OBC", "minority": "minority"}


def _nice(v: str) -> str:
    return (v or "").replace("_", " ")


def build_explanation(profile: Dict[str, Any], scheme: Dict[str, Any], result: EligibilityResult,
                      feats: Dict[str, float], scores: Dict[str, Any], top_terms: List[str],
                      rank: Optional[int] = None, previous: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    reasons: List[str] = []
    sector, stage = _nice(profile.get("business_sector")), _nice(profile.get("business_stage"))

    if feats["sector_explicit_match"]:
        reasons.append(f"Your business operates in {sector}, which is one of the scheme's target sectors.")
    elif feats["sector_open"]:
        reasons.append("The scheme is open to businesses in any sector, including yours.")
    if feats["stage_explicit_match"]:
        reasons.append(f"Your reported business stage ({stage}) is explicitly supported by the scheme's documented eligibility.")
    if feats["purpose_pass"] == 1.0 and profile.get("funding_purpose"):
        reasons.append(f"The scheme offers {_nice(scheme.get('scheme_category'))} support, which suits your stated purpose "
                       f"({_nice(profile['funding_purpose'])}).")
    if feats["funding_fit_pass"] == 1.0:
        reasons.append("Your funding requirement is within the scheme's documented limit.")
    if feats["special_benefit_applies"]:
        reasons.append("The scheme documents additional benefits for your category: "
                       f"{scheme.get('special_category_benefits')}")
    if top_terms:
        reasons.append("Textual relevance comes from shared terms such as: " + ", ".join(top_terms[:5]) + ".")

    passed = [c.message for c in result.conditions if c.status == Status.PASS and c.mandatory]
    failed = [c.message for c in result.failed]
    unknown = [c.message for c in result.unknown]
    not_applicable = [c.label for c in result.not_applicable]
    remediable = [c.message for c in result.failed if c.remediable]

    if result.overall == "NOT_ELIGIBLE":
        headline = "Not eligible based on the information provided: " + failed[0] if failed else "Not eligible."
    elif result.overall == "INFORMATION_REQUIRED":
        headline = ("Potentially relevant, but eligibility cannot be confirmed until "
                    f"{len(unknown)} more detail{'s' if len(unknown) != 1 else ''} are provided.")
    else:
        headline = "All documented mandatory conditions that we can check are satisfied."

    ranking_note = None
    if rank is not None and previous is not None:
        diff = previous["scores"]["hybrid_score"] - scores["hybrid_score"]
        comp = max(("tfidf_contribution", "classifier_contribution", "structured_contribution"),
                   key=lambda k: previous["scores"][k] - scores[k])
        comp_name = {"tfidf_contribution": "textual similarity", "classifier_contribution": "classifier probability",
                     "structured_contribution": "structured profile match"}[comp]
        ranking_note = (f"Ranked #{rank}, {diff:.3f} below '{previous['scheme_name']}', mainly because of lower "
                        f"{comp_name}.")
    elif rank == 1:
        ranking_note = "Ranked #1: highest combined relevance among the schemes you appear eligible for."

    contributions = {
        "tfidf_similarity": scores.get("tfidf_similarity"),
        "classifier_probability": scores.get("classifier_probability"),
        "structured_match_score": scores.get("structured_match_score"),
        "weights": scores.get("effective_weights"),
    }
    return {
        "headline": headline,
        "matching_reasons": reasons,
        "conditions_passed": passed,
        "conditions_failed": failed,
        "information_required": unknown,
        "conditions_not_applicable": not_applicable,
        "fixable_conditions": remediable,
        "score_contributions": contributions,
        "ranking_note": ranking_note,
        "disclaimer": "Relevance scores measure how well the scheme's documented text and criteria match your "
                      "profile. They are not a probability of government approval.",
    }
