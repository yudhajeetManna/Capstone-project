/**
 * Server-side Transparent Two-Stage Scheme Matching Engine
 * Mirrors src/utils/eligibility.js:
 * Stage 1: Mandatory eligibility filtering (treats unanswered fields as UNKNOWN).
 * Stage 2: Weighted score S = w1*M + w2*B + w3*R
 */

export const MATCH_WEIGHTS = {
  w1: 0.55,
  w2: 0.30,
  w3: 0.15,
};

const INCOME_RANGES = [
  'Up to ₹1.5 Lakh',
  '₹1.5 Lakh – ₹3 Lakh',
  '₹3 Lakh – ₹8 Lakh',
  'Above ₹8 Lakh',
];

const FUNDING_BRACKETS = [
  { label: 'Under ₹1 Lakh', maxValue: 100000 },
  { label: '₹1 Lakh – ₹5 Lakh', maxValue: 500000 },
  { label: '₹5 Lakh – ₹10 Lakh', maxValue: 1000000 },
  { label: '₹10 Lakh – ₹25 Lakh', maxValue: 2500000 },
  { label: '₹25 Lakh – ₹1 Crore', maxValue: 10000000 },
  { label: 'Above ₹1 Crore', maxValue: 50000000 },
];

const isBlank = (val) => val === undefined || val === null || String(val).trim() === '';

function getCategoryTokens(profile = {}) {
  const tokens = new Set();
  if (profile.gender === 'Female') tokens.add('Women');
  switch (profile.socialCategory) {
    case 'Women-Led / Special Category':
      tokens.add('Women');
      break;
    case 'SC':
      tokens.add('SC');
      break;
    case 'ST':
      tokens.add('ST');
      break;
    case 'OBC':
      tokens.add('OBC');
      break;
    case 'Minority':
      tokens.add('Minority');
      break;
    case 'Persons with Disabilities (PwD)':
      tokens.add('PwD');
      break;
    case 'Rural / First-Time Entrepreneur':
      tokens.add('Rural');
      break;
    default:
      break;
  }
  return Array.from(tokens);
}

export function computeVerificationFreshness(scheme) {
  if (scheme.isDemoData) return 40;
  const verifiedStr = String(scheme.lastVerified || '').toLowerCase();
  if (verifiedStr.includes('2026') || verifiedStr.includes('2025')) return 100;
  if (verifiedStr.includes('2024')) return 80;
  if (verifiedStr) return 65;
  return 50;
}

export function evaluateSchemeMatch(scheme, profile = {}, weights = MATCH_WEIGHTS) {
  const rules = scheme.eligibilityRules || {};
  const matchedReasons = [];
  const failedMandatory = [];
  const unknownConditions = [];

  if (scheme.isActive === false) {
    failedMandatory.push('Scheme is currently inactive or closed.');
  }

  if (scheme.stateScope.includes('All India')) {
    matchedReasons.push('Available pan-India across all States & UTs');
  } else if (isBlank(profile.state)) {
    unknownConditions.push(`State not provided (scheme limited to: ${scheme.stateScope.join(', ')})`);
  } else if (scheme.stateScope.includes(profile.state)) {
    matchedReasons.push(`Active in ${profile.state}`);
  } else {
    failedMandatory.push(`State mismatch: scheme applies only to ${scheme.stateScope.join(', ')}`);
  }

  const userTokens = getCategoryTokens(profile);
  const allowed = rules.allowedCategories || ['All'];
  if (!allowed.includes('All')) {
    const hasCategoryMatch = userTokens.some((token) => allowed.includes(token));
    if (hasCategoryMatch) {
      matchedReasons.push(`Matches targeted beneficiary criteria (${scheme.targetBeneficiaryLabel})`);
    } else if (isBlank(profile.socialCategory) && isBlank(profile.gender)) {
      unknownConditions.push(`Social category / gender unknown (reserved for: ${scheme.targetBeneficiaryLabel})`);
    } else {
      failedMandatory.push(`Reserved specifically for: ${scheme.targetBeneficiaryLabel}`);
    }
  }

  const ageNum = Number(profile.age);
  if (isBlank(profile.age)) {
    unknownConditions.push(`Applicant age not provided (requires ${rules.minAge || 18}–${rules.maxAge || 65} years)`);
  } else if (rules.minAge && ageNum < rules.minAge) {
    failedMandatory.push(`Minimum applicant age is ${rules.minAge} years`);
  } else if (rules.maxAge && ageNum > rules.maxAge) {
    failedMandatory.push(`Maximum applicant age is ${rules.maxAge} years`);
  } else {
    matchedReasons.push(`Meets age requirement (${rules.minAge || 18}+ years)`);
  }

  if (isBlank(profile.businessStage)) {
    unknownConditions.push(`Business stage not provided (targets: ${scheme.stages.join(', ')})`);
  } else if (scheme.stages.includes(profile.businessStage)) {
    matchedReasons.push(`Designed for ${profile.businessStage} ventures`);
  } else {
    failedMandatory.push(`Business stage mismatch: scheme targets ${scheme.stages.join(' / ')}`);
  }

  if (rules.maxIncomeBracketIndex !== undefined && rules.maxIncomeBracketIndex < 3) {
    if (isBlank(profile.incomeRange)) {
      unknownConditions.push(`Annual household income not provided (ceiling: ${INCOME_RANGES[rules.maxIncomeBracketIndex]})`);
    } else {
      const incomeIdx = INCOME_RANGES.indexOf(profile.incomeRange);
      if (incomeIdx !== -1 && incomeIdx <= rules.maxIncomeBracketIndex) {
        matchedReasons.push('Household income within scheme limit');
      } else if (incomeIdx > rules.maxIncomeBracketIndex) {
        failedMandatory.push(`Annual household income exceeds scheme limit (${INCOME_RANGES[rules.maxIncomeBracketIndex]})`);
      }
    }
  }

  if (rules.requiresRegistered) {
    const isUdyamRegistered =
      profile.udyamStatus === 'Registered' ||
      (profile.registrationStatus && profile.registrationStatus !== 'Not Registered Yet');

    if (isBlank(profile.registrationStatus) && isBlank(profile.udyamStatus)) {
      unknownConditions.push('Business/Udyam registration status not provided (registration required)');
    } else if (isUdyamRegistered) {
      matchedReasons.push('Meets business registration requirement');
    } else {
      failedMandatory.push('Requires active business registration (e.g., Udyam / DPIIT / SHG)');
    }
  }

  let mScore = 50;
  if (!isBlank(profile.businessSector)) {
    if (scheme.sectors.includes(profile.businessSector)) {
      mScore += 25;
      matchedReasons.push(`Supports ${profile.businessSector} sector`);
    } else if (scheme.sectors.includes('Other')) {
      mScore += 10;
      matchedReasons.push('Accepts general micro-enterprise sectors');
    } else {
      mScore -= 25;
      unknownConditions.push(`Sector focus is ${scheme.sectors.slice(0, 3).join(', ')}`);
    }
  } else {
    unknownConditions.push('Business sector not provided');
  }

  if (!isBlank(profile.assistanceType)) {
    if (scheme.assistanceTypes.includes(profile.assistanceType)) {
      mScore += 15;
      matchedReasons.push(`Provides requested ${profile.assistanceType}`);
    } else {
      mScore -= 5;
    }
  }

  const M = Math.max(0, Math.min(100, mScore));

  let B = 65;
  const fundingObj = FUNDING_BRACKETS.find((b) => b.label === profile.requiredFunding);
  if (fundingObj && scheme.financialBenefits?.maxAmountNumeric) {
    if (fundingObj.maxValue <= scheme.financialBenefits.maxAmountNumeric) {
      B = 100;
      matchedReasons.push('Scheme financial ceiling fully covers your funding requirement');
    } else if (fundingObj.maxValue <= scheme.financialBenefits.maxAmountNumeric * 1.5) {
      B = 75;
    } else {
      B = 35;
      unknownConditions.push('Requested funding exceeds typical scheme maximum ceiling');
    }
  }

  const R = computeVerificationFreshness(scheme);
  const weightedScore = Math.round(weights.w1 * M + weights.w2 * B + weights.w3 * R);

  let eligibilityStatus = 'Potential Match';
  let finalScore = Math.max(10, Math.min(99, weightedScore));

  if (failedMandatory.length > 0) {
    eligibilityStatus = 'Not Eligible';
    finalScore = Math.min(finalScore, 44);
  } else if (unknownConditions.length === 0) {
    eligibilityStatus = 'Eligible';
  }

  return {
    matchScore: finalScore,
    eligibilityStatus,
    matchedReasons,
    failedMandatory,
    unknownConditions,
    unmetConditions: [...failedMandatory, ...unknownConditions],
    scoreBreakdown: { M, B, R, weights, formula: 'S = w1*M + w2*B + w3*R' },
  };
}
