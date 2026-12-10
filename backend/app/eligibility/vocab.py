"""Controlled vocabularies shared by the profile form, dataset and rules."""

SECTORS = ["agriculture", "manufacturing", "food_processing", "retail", "technology",
           "healthcare", "education", "handicrafts", "tourism", "services", "other"]

BUSINESS_STAGES = ["idea", "pre_startup", "newly_established", "existing", "expanding"]

SOCIAL_CATEGORIES = ["general", "sc", "st", "obc", "minority"]

GENDERS = ["female", "male", "other"]

BUSINESS_TYPES = ["proprietorship", "partnership", "llp", "private_limited", "one_person_company",
                  "self_help_group", "cooperative", "fpo", "not_yet_formed", "other"]

REGISTRATION_STATUSES = ["unregistered", "udyam_registered", "shop_establishment", "gst_registered",
                         "company_registered", "other"]

BUSINESS_LOCATIONS = ["urban", "rural"]

FUNDING_PURPOSES = ["working_capital", "machinery_equipment", "new_unit_setup", "expansion",
                    "technology_upgradation", "marketing", "training_skill", "infrastructure",
                    "certification_quality", "other"]

INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
    "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
    "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
    "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
]

# Which registration statuses count as "Udyam registered".
UDYAM_STATUSES = {"udyam_registered"}

# Documented sector hierarchy: a scheme that targets the parent sector also covers the child sector
# (e.g. food processing is a manufacturing activity; tourism / healthcare / education are service businesses).
SECTOR_PARENTS = {
    "food_processing": ["manufacturing"],
    "handicrafts": ["manufacturing"],
    "healthcare": ["services"],
    "education": ["services"],
    "tourism": ["services"],
    "technology": ["services"],
}


def sector_matches(profile_sector: str | None, scheme_sectors: list[str]) -> str | None:
    """Return "explicit" if the profile sector is listed, "parent" if a parent sector is listed, else None."""
    if not profile_sector:
        return None
    ps = profile_sector.lower()
    listed = [x.lower() for x in scheme_sectors]
    if ps in listed:
        return "explicit"
    if any(parent in listed for parent in SECTOR_PARENTS.get(ps, [])):
        return "parent"
    return None
