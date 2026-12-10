"""Text representations for TF-IDF.

* ``clean_text``       – lower-case, strip punctuation/HTML, collapse whitespace.
* ``scheme_to_text``   – builds the scheme document (name, description, target
                         beneficiaries, sectors, stages, benefits, category).
* ``profile_to_text``  – builds a short pseudo-document from the profile using a
                         fixed template plus sector/stage/purpose synonym
                         expansions, so that the lexical overlap with scheme
                         documents is meaningful.

Only the scheme corpus is used to FIT the vectoriser (authentic government
text).  Profiles are only transformed.
"""
from __future__ import annotations

import re
from typing import Any, Dict, Iterable

_HTML = re.compile(r"<[^>]+>")
_NON_WORD = re.compile(r"[^a-z0-9\s]")
_WS = re.compile(r"\s+")


def clean_text(text: Any) -> str:
    if text is None:
        return ""
    t = str(text).lower()
    t = _HTML.sub(" ", t)
    t = t.replace("_", " ")
    t = _NON_WORD.sub(" ", t)
    return _WS.sub(" ", t).strip()


def _join(items: Iterable[Any]) -> str:
    return " ".join(str(i) for i in items if i)


# Synonym expansions make the user's categorical answers lexically comparable
# with the free-text scheme descriptions.
SECTOR_TERMS = {
    "agriculture": "agriculture farming farmer agri allied crop horticulture livestock dairy fisheries",
    "manufacturing": "manufacturing production unit factory industry machinery plant",
    "food_processing": "food processing agro processing food products value addition",
    "retail": "retail trade shop trading vendor kirana store",
    "technology": "technology startup innovation software digital it product deep tech",
    "healthcare": "healthcare health medical clinic pharmacy wellness",
    "education": "education training coaching skill institute",
    "handicrafts": "handicrafts artisan craft handloom traditional khadi village industry",
    "tourism": "tourism hospitality travel homestay",
    "services": "services service enterprise business services",
    "other": "enterprise business",
}
STAGE_TERMS = {
    "idea": "idea stage aspiring new entrepreneur start new venture setting up",
    "pre_startup": "pre startup planning new unit setting up establish new enterprise",
    "newly_established": "newly established new enterprise recently started early stage startup",
    "existing": "existing enterprise running business operational unit",
    "expanding": "expansion upgrade scale up existing enterprise modernisation growth",
}
PURPOSE_TERMS = {
    "working_capital": "working capital loan credit",
    "machinery_equipment": "machinery equipment plant purchase term loan",
    "new_unit_setup": "setting up new unit project cost margin money subsidy loan",
    "expansion": "expansion upgradation scale up second loan",
    "technology_upgradation": "technology upgradation modernisation quality",
    "marketing": "marketing market access exhibition procurement",
    "training_skill": "training skill development entrepreneurship development programme",
    "infrastructure": "infrastructure common facility cluster",
    "certification_quality": "certification quality standards zed",
}
CATEGORY_TERMS = {"sc": "scheduled caste sc", "st": "scheduled tribe st", "obc": "other backward class obc",
                  "minority": "minority", "general": ""}
REGISTRATION_TERMS = {"udyam_registered": "udyam registered msme micro small enterprise",
                      "company_registered": "company registered private limited llp",
                      "unregistered": "unregistered informal"}


def scheme_to_text(s: Dict[str, Any]) -> str:
    parts = [
        s.get("scheme_name"), s.get("short_name"), s.get("description"), s.get("target_beneficiaries"),
        _join(s.get("eligible_sectors") or []), _join(s.get("eligible_business_stages") or []),
        s.get("funding_details"), s.get("loan_or_subsidy_type"), s.get("scheme_category"),
        s.get("special_category_benefits"), _join(s.get("eligibility_conditions") or []),
    ]
    # Expand sector/stage keywords so the scheme and profile share vocabulary.
    for sec in s.get("eligible_sectors") or []:
        parts.append(SECTOR_TERMS.get(sec, ""))
    for st in s.get("eligible_business_stages") or []:
        parts.append(STAGE_TERMS.get(st, ""))
    return clean_text(_join(parts))


def profile_to_text(p: Dict[str, Any]) -> str:
    parts = []
    sector = p.get("business_sector")
    stage = p.get("business_stage")
    parts.append(SECTOR_TERMS.get(sector, sector or ""))
    parts.append(STAGE_TERMS.get(stage, stage or ""))
    parts.append(PURPOSE_TERMS.get(p.get("funding_purpose"), p.get("funding_purpose") or ""))
    parts.append(CATEGORY_TERMS.get((p.get("social_category") or "").lower(), ""))
    parts.append(REGISTRATION_TERMS.get(p.get("registration_status"), ""))
    if (p.get("gender") or "").lower() == "female":
        parts.append("women woman female entrepreneur")
    if p.get("disability_status"):
        parts.append("persons with disabilities divyang")
    if p.get("business_location"):
        parts.append(p["business_location"])
    if p.get("dpiit_recognised"):
        parts.append("dpiit recognised startup")
    bt = p.get("business_type")
    if bt:
        parts.append(bt)
    if p.get("funding_requirement"):
        fr = float(p["funding_requirement"])
        parts.append("micro enterprise small loan" if fr <= 1_000_000 else
                     "small enterprise term loan" if fr <= 10_000_000 else "large project")
    return clean_text(_join(parts))
