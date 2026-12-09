import { DEMO_SCHEMES, INCOME_RANGES } from '../data/schemes';
import { evaluateSchemeMatch } from '../utils/eligibility';

const GEMINI_STORAGE_KEY = 'udyamsetu_gemini_api_key';

export function getConfiguredGeminiKey() {
  const envKey = import.meta.env?.VITE_GEMINI_API_KEY;
  if (envKey && envKey.trim()) return envKey.trim();
  try {
    const stored = localStorage.getItem(GEMINI_STORAGE_KEY);
    return stored ? stored.trim() : '';
  } catch {
    return '';
  }
}

export function setConfiguredGeminiKey(key) {
  try {
    if (key && key.trim()) {
      localStorage.setItem(GEMINI_STORAGE_KEY, key.trim());
    } else {
      localStorage.removeItem(GEMINI_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Identifies missing or incomplete user profile fields that are needed
 * to accurately evaluate eligibility for a specific scheme.
 */
export function identifyMissingUserInfo(scheme, profile = {}) {
  const rules = scheme.eligibilityRules || {};
  const missing = [];

  const isBlank = (val) => val === undefined || val === null || String(val).trim() === '';

  if (isBlank(profile.state)) {
    const isRegional = !scheme.stateScope.includes('All India');
    missing.push({
      field: 'state',
      label: 'State / UT',
      importance: isRegional ? 'Critical' : 'Recommended',
      reason: isRegional
        ? `Required to verify availability, as this scheme only covers: ${scheme.stateScope.join(', ')}.`
        : 'Helps confirm state-level implementing agency and regional subsidy slabs.',
    });
  }

  if (isBlank(profile.businessSector)) {
    missing.push({
      field: 'businessSector',
      label: 'Business Sector',
      importance: 'Critical',
      reason: `Required to check alignment with eligible sectors (${scheme.sectors.join(', ')}).`,
    });
  }

  if (isBlank(profile.businessStage)) {
    missing.push({
      field: 'businessStage',
      label: 'Business Stage',
      importance: 'Critical',
      reason: `Required to verify whether your venture matches the supported stages (${scheme.stages.join(', ')}).`,
    });
  }

  const allowed = rules.allowedCategories || ['All'];
  const preferred = rules.preferredCategories || [];
  const needsCategory = !allowed.includes('All') || preferred.length > 0;

  if (isBlank(profile.socialCategory) && isBlank(profile.gender) && needsCategory) {
    missing.push({
      field: 'socialCategory',
      label: 'Social Category / Gender',
      importance: !allowed.includes('All') ? 'Critical' : 'Recommended',
      reason: !allowed.includes('All')
        ? `This scheme is specifically reserved for: ${scheme.targetBeneficiaryLabel}.`
        : 'Determines eligibility for higher subsidy rates, interest rebates, or priority processing.',
    });
  }

  if (isBlank(profile.age)) {
    missing.push({
      field: 'age',
      label: 'Applicant Age',
      importance: rules.minAge ? 'Critical' : 'Recommended',
      reason: `Required to verify the minimum age requirement (${rules.minAge || 18}+ years).`,
    });
  }

  if (isBlank(profile.incomeRange) && rules.maxIncomeBracketIndex !== undefined && rules.maxIncomeBracketIndex < 3) {
    missing.push({
      field: 'incomeRange',
      label: 'Annual Household Income',
      importance: 'Critical',
      reason: `This scheme enforces an income ceiling (up to ${INCOME_RANGES[rules.maxIncomeBracketIndex]}).`,
    });
  }

  if (isBlank(profile.registrationStatus) && rules.requiresRegistered) {
    missing.push({
      field: 'registrationStatus',
      label: 'Business Registration Status',
      importance: 'Critical',
      reason: 'This scheme requires an active business registration (such as Udyam, DPIIT, or SHG registration).',
    });
  }

  if (isBlank(profile.requiredFunding)) {
    missing.push({
      field: 'requiredFunding',
      label: 'Required Funding Bracket',
      importance: 'Recommended',
      reason: `Helps check whether your capital need fits within the scheme ceiling (${scheme.financialBenefits?.summary}).`,
    });
  }

  if (isBlank(profile.assistanceType)) {
    missing.push({
      field: 'assistanceType',
      label: 'Preferred Assistance Type',
      importance: 'Recommended',
      reason: `Helps confirm if this scheme's support (${scheme.assistanceTypes.join(', ')}) matches what you need.`,
    });
  }

  return missing;
}

/**
 * Extracts all numeric tokens from an object/string to build a strict grounding whitelist.
 * Used to prevent the LLM from inventing percentages, rupee amounts, or age/year limits.
 */
function extractNumericTokens(text) {
  if (!text) return [];
  const matches = String(text).match(/\d+(?:[.,]\d+)?/g);
  return matches ? matches.map((m) => m.replace(/,/g, '')) : [];
}

/**
 * Post-generation anti-hallucination guardrail.
 * Verifies that every numeric claim (₹ amounts, percentages, years, limits) in the LLM output
 * exists in the verified scheme record or user profile.
 */
export function verifyExplanationGrounding(llmPayload, scheme, profile) {
  if (!llmPayload || typeof llmPayload !== 'object') {
    return { valid: false, reason: 'Invalid structured response from LLM.' };
  }

  const requiredKeys = ['summaryNarrative', 'whyItMatches', 'eligibilitySummary', 'benefitsSummary'];
  for (const key of requiredKeys) {
    if (!llmPayload[key]) {
      return { valid: false, reason: `Missing required field: ${key}` };
    }
  }

  const allowedNumbers = new Set([
    ...extractNumericTokens(JSON.stringify(scheme)),
    ...extractNumericTokens(JSON.stringify(profile)),
    '1', '2', '3', '4', '5', '100',
  ]);

  const generatedText = [
    llmPayload.summaryNarrative,
    llmPayload.eligibilitySummary,
    llmPayload.benefitsSummary,
    ...(Array.isArray(llmPayload.whyItMatches)
      ? llmPayload.whyItMatches.map((item) => `${item.factor || ''} ${item.explanation || ''}`)
      : []),
  ].join(' ');

  const generatedNumbers = extractNumericTokens(generatedText);
  const ungroundedNumbers = generatedNumbers.filter((num) => !allowedNumbers.has(num));

  if (ungroundedNumbers.length > 0) {
    return {
      valid: false,
      reason: `Guardrail blocked unverified numeric claims not found in official scheme record: ${ungroundedNumbers.join(', ')}`,
    };
  }

  return { valid: true };
}

/**
 * Builds a 100% deterministic, zero-hallucination explanation grounded strictly
 * in the verified scheme record and deterministic profile match evaluation.
 */
export function buildDeterministicExplanation(scheme, profile = {}, existingMatchInfo = null) {
  const matchInfo = existingMatchInfo || evaluateSchemeMatch(scheme, profile);
  const missingInformation = identifyMissingUserInfo(scheme, profile);

  const whyItMatches = [];

  if (matchInfo.matchedReasons?.length > 0) {
    matchInfo.matchedReasons.forEach((reason) => {
      whyItMatches.push({
        factor: 'Profile Alignment',
        explanation: reason,
        groundedRule: `Verified in ${scheme.name} (${scheme.department})`,
      });
    });
  }

  if (whyItMatches.length === 0) {
    whyItMatches.push({
      factor: 'General Scheme Scope',
      explanation: `This scheme covers ${scheme.stateScope.join(', ')} for ${scheme.sectors.slice(0, 3).join(', ')} enterprises at the ${scheme.stages.join(' / ')} stage.`,
      groundedRule: `Verified scope: ${scheme.targetBeneficiaryLabel}`,
    });
  }

  const criticalMissingCount = missingInformation.filter((m) => m.importance === 'Critical').length;

  let summaryNarrative = '';
  if (matchInfo.eligibilityStatus === 'Complete Profile') {
    summaryNarrative = `Your profile is currently incomplete, so personalized eligibility for ${scheme.name} cannot be fully confirmed yet. Based on available scheme rules, it targets ${scheme.targetBeneficiaryLabel} and provides ${scheme.financialBenefits.summary}.`;
  } else if (matchInfo.eligibilityStatus === 'Eligible') {
    summaryNarrative = `Based strictly on your saved profile and verified scheme guidelines, you appear Eligible (${matchInfo.matchScore}% Match) for ${scheme.name}. ${
      criticalMissingCount > 0
        ? `However, ${criticalMissingCount} critical profile detail(s) should still be filled to confirm final eligibility.`
        : 'Your state, sector, business stage, and category align with the official criteria.'
    }`;
  } else if (matchInfo.eligibilityStatus === 'Potential Match' || matchInfo.eligibilityStatus === 'Partially Eligible') {
    summaryNarrative = `Your profile is a Potential Match (${matchInfo.matchScore}% Match) for ${scheme.name}. While no mandatory rules failed, there are ${
      missingInformation.length
    } unknown or missing profile detail(s) to confirm before applying.`;
  } else {
    summaryNarrative = `Based on your current profile, you are marked Not Eligible (${matchInfo.matchScore}% Match) for ${scheme.name} due to specific rule mismatches (${matchInfo.unmetConditions[0] || 'eligibility constraints'}).`;
  }

  return {
    mode: 'deterministic-grounded',
    modelLabel: 'Grounded Rule Engine (Zero-Hallucination)',
    guardrailTriggered: false,
    guardrailNote: 'All eligibility rules and financial benefits are sourced directly from the verified scheme record.',
    matchScore: matchInfo.matchScore,
    eligibilityStatus: matchInfo.eligibilityStatus,
    summaryNarrative,
    whyItMatches,
    unmetConditions: matchInfo.unmetConditions || [],
    missingInformation,
    eligibilitySummary: scheme.eligibilityRules.criteriaList,
    benefitsSummary: {
      headline: scheme.financialBenefits.summary,
      terms: scheme.financialBenefits.subsidyRate,
      details: scheme.financialBenefits.details,
    },
    sourceCitation: {
      portal: scheme.officialPortalDirectory,
      sourceUrl: scheme.sourceUrl,
      lastVerified: scheme.lastVerified,
    },
  };
}

/**
 * Calls Gemini API with strict grounding instructions and verifies the response
 * with the anti-hallucination guardrail. Falls back seamlessly to the deterministic
 * grounded explainer if no API key is configured or if verification fails.
 */
export async function explainSchemeWithAI(scheme, profile = {}, existingMatchInfo = null) {
  const deterministic = buildDeterministicExplanation(scheme, profile, existingMatchInfo);
  const apiKey = getConfiguredGeminiKey();

  if (!apiKey) {
    return deterministic;
  }

  const verifiedSchemePayload = {
    name: scheme.name,
    department: scheme.department,
    stateScope: scheme.stateScope,
    sectors: scheme.sectors,
    stages: scheme.stages,
    assistanceTypes: scheme.assistanceTypes,
    targetBeneficiaryLabel: scheme.targetBeneficiaryLabel,
    financialBenefits: scheme.financialBenefits,
    eligibilityCriteria: scheme.eligibilityRules?.criteriaList || [],
    minAge: scheme.eligibilityRules?.minAge,
    maxAge: scheme.eligibilityRules?.maxAge,
    requiresRegistered: scheme.eligibilityRules?.requiresRegistered,
    requiredDocuments: scheme.requiredDocuments,
    lastVerified: scheme.lastVerified,
  };

  const sanitizedProfile = {
    age: profile.age || null,
    gender: profile.gender || null,
    socialCategory: profile.socialCategory || null,
    state: profile.state || null,
    incomeRange: profile.incomeRange || null,
    businessSector: profile.businessSector || null,
    businessStage: profile.businessStage || null,
    registrationStatus: profile.registrationStatus || null,
    requiredFunding: profile.requiredFunding || null,
    assistanceType: profile.assistanceType || null,
  };

  const systemPrompt = `You are a strictly grounded Indian Government Scheme Explainer.
CRITICAL ANTI-HALLUCINATION RULES:
1. You MUST ONLY cite eligibility criteria, monetary amounts, percentages, age limits, and benefits that appear verbatim in VERIFIED_SCHEME_DATA.
2. NEVER invent, guess, or extrapolate any benefit, subsidy rate, loan amount, interest rate, or eligibility rule not present in VERIFIED_SCHEME_DATA.
3. Explain clearly why the scheme matches (or does not match) USER_PROFILE based on MATCH_EVALUATION.
4. Clearly identify any missing user profile fields from MISSING_FIELDS and why they matter.
5. Output valid JSON matching this exact schema:
{
  "summaryNarrative": "2-3 sentence grounded summary",
  "whyItMatches": [{"factor": "string", "explanation": "string", "groundedRule": "string"}],
  "eligibilitySummary": "1-2 sentence summary strictly from eligibilityCriteria",
  "benefitsSummary": "1-2 sentence summary strictly from financialBenefits"
}`;

  const userPrompt = JSON.stringify({
    VERIFIED_SCHEME_DATA: verifiedSchemePayload,
    USER_PROFILE: sanitizedProfile,
    MATCH_EVALUATION: {
      matchScore: deterministic.matchScore,
      eligibilityStatus: deterministic.eligibilityStatus,
      matchedReasons: deterministic.whyItMatches.map((w) => w.explanation),
      unmetConditions: deterministic.unmetConditions,
    },
    MISSING_FIELDS: deterministic.missingInformation,
  });

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      return {
        ...deterministic,
        guardrailNote: `Live LLM unavailable (HTTP ${response.status}); using deterministic grounded engine.`,
      };
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return deterministic;
    }

    const parsed = JSON.parse(rawText);
    const check = verifyExplanationGrounding(parsed, verifiedSchemePayload, sanitizedProfile);

    if (!check.valid) {
      return {
        ...deterministic,
        guardrailTriggered: true,
        guardrailNote: `${check.reason} Switched to deterministic grounded output to prevent invented facts.`,
      };
    }

    return {
      ...deterministic,
      mode: 'live-llm-grounded',
      modelLabel: 'Gemini LLM + Grounding Guardrail',
      guardrailTriggered: false,
      guardrailNote: 'Verified by anti-hallucination guardrail against official scheme data.',
      summaryNarrative: parsed.summaryNarrative,
      whyItMatches:
        Array.isArray(parsed.whyItMatches) && parsed.whyItMatches.length > 0
          ? parsed.whyItMatches
          : deterministic.whyItMatches,
      llmEligibilityNote: parsed.eligibilitySummary,
      llmBenefitsNote: parsed.benefitsSummary,
    };
  } catch {
    return {
      ...deterministic,
      guardrailNote: 'Could not reach live LLM endpoint; using deterministic grounded engine.',
    };
  }
}

const GENERAL_BUSINESS_KB = [
  {
    keywords: ['udyam', 'msme registration', 'udyog aadhaar'],
    title: 'Udyam Registration (MSME Registration)',
    answer:
      '**Udyam Registration** is the official, 100% free, paperless MSME registration portal by the Ministry of MSME ([udyamregistration.gov.in](https://udyamregistration.gov.in)).\n\n' +
      '• **What you need:** Aadhaar number (linked to mobile), PAN card, and bank account details.\n' +
      '• **Why it matters:** Mandatory for collateral-free loans under **CGTMSE**, **ZED Certification**, **CLCSS**, and **National SC-ST Hub (SCLCSS)**.\n' +
      '• **Cost:** Completely free on the official `.gov.in` portal (avoid third-party paid agents).',
    relatedIds: ['cgtmse', 'zed-certification', 'clcss-tech-upgrade'],
  },
  {
    keywords: ['dpr', 'project report', 'business plan'],
    title: 'How to Prepare a Detailed Project Report (DPR)',
    answer:
      'A **Detailed Project Report (DPR)** is required by banks and ministries for schemes like **PMEGP**, **Stand-Up India**, **PMFME**, and **AIF**.\n\n' +
      '• **Key sections:** Promoter background, product/service overview, land/shed details, machinery & equipment quotations (from GST-registered vendors), working capital cycle, means of finance, and 3–5 year projected Profit & Loss + Cash Flow.\n' +
      '• **Free help:** Schemes like **PMFME** (via District Resource Persons) and **Stand-Up India** (via SIDBI Handholding Agencies) offer free DPR preparation support.',
    relatedIds: ['pmegp', 'stand-up-india', 'pmfme-scheme'],
  },
  {
    keywords: ['fssai', 'food license', 'hygiene'],
    title: 'FSSAI Registration for Food Businesses',
    answer:
      '**FSSAI Registration/License** ([foscos.fssai.gov.in](https://foscos.fssai.gov.in)) is mandatory for any food processing, dairy, bakery, or catering enterprise.\n\n' +
      '• **Basic Registration:** Turnover up to ₹12 Lakh/year.\n' +
      '• **State License:** Turnover ₹12 Lakh – ₹20 Crore/year.\n' +
      '• **Scheme Link:** Required for **PMFME**, **DIDF**, and **AHIDF** subsidies.',
    relatedIds: ['pmfme-scheme', 'didf-dairy-fund', 'ahidf'],
  },
  {
    keywords: ['collateral', 'guarantee', 'security', 'without security', 'cibil'],
    title: 'Collateral-Free Loan Options & Credit Score',
    answer:
      'If you do not have property/assets to pledge as collateral, these verified government schemes offer **collateral-free credit**:\n\n' +
      '• **PM MUDRA Yojana (PMMY):** Collateral-free up to ₹20 Lakh.\n' +
      '• **CGTMSE:** Credit guarantee up to ₹5 Crore (up to 85% cover for Women, SC/ST, PwD).\n' +
      '• **PM Vishwakarma:** Collateral-free up to ₹3 Lakh at 5% interest for traditional artisans.\n' +
      '• **PM SVANidhi:** Collateral-free ₹10k–₹50k for street vendors.\n\n' +
      '*Note: Banks still check that you are not a prior loan defaulter.*',
    relatedIds: ['pm-mudra-yojana', 'cgtmse', 'pm-vishwakarma'],
  },
];

function scoreSchemeForQuery(scheme, tokens) {
  const haystack = [
    scheme.id,
    scheme.name,
    scheme.department,
    scheme.shortDescription,
    scheme.overview,
    scheme.targetBeneficiaryLabel,
    ...(scheme.sectors || []),
    ...(scheme.stages || []),
    ...(scheme.assistanceTypes || []),
    ...(scheme.beneficiaryCategories || []),
    ...(scheme.eligibilityRules?.criteriaList || []),
    scheme.financialBenefits?.summary || '',
  ]
    .join(' ')
    .toLowerCase();

  let hits = 0;
  for (const token of tokens) {
    if (scheme.id.toLowerCase().includes(token) || scheme.name.toLowerCase().includes(token)) {
      hits += 5;
    } else if (haystack.includes(token)) {
      hits += 1;
    }
  }
  return hits;
}

function runActiveReasoningFallback(query, profile = {}, contextSchemeId = null) {
  const lower = query.toLowerCase().trim();
  const enriched = DEMO_SCHEMES.map((s) => ({
    ...s,
    matchInfo: evaluateSchemeMatch(s, profile),
  })).sort((a, b) => b.matchInfo.matchScore - a.matchInfo.matchScore);

  // 1. Greeting
  if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|help)\b/i.test(lower) && lower.length < 30) {
    const top = enriched[0];
    return {
      text:
        `Namaste${profile.fullName ? ` **${profile.fullName}**` : ''}! I am your active **UdyamSetu AI Assistant**.\n\n` +
        'I can help you with:\n' +
        '• **Scheme Eligibility & Benefits** across all **30 verified government schemes**\n' +
        '• **Profile Fit & Missing Info** (e.g., *"Why does PMEGP match my profile?"* or *"What info am I missing?"*)\n' +
        '• **Comparisons & Documents** (e.g., *"Compare MUDRA and Stand-Up India"*, *"How to get Udyam registration?"*)\n\n' +
        (profile.businessSector
          ? `Right now, your top match for **${profile.businessSector}** is **${top.name}** (${top.matchInfo.matchScore}% Match). Ask me anything!`
          : 'Ask me any question about schemes, eligibility, documents, or starting a business!'),
      relatedSchemeIds: enriched.slice(0, 2).map((s) => s.id),
      isGroundedLLM: false,
    };
  }

  // 2. General entrepreneurship KB check (Udyam, DPR, FSSAI, collateral-free)
  for (const kb of GENERAL_BUSINESS_KB) {
    if (kb.keywords.some((kw) => lower.includes(kw))) {
      return {
        text: `${kb.answer}\n\nClick any related scheme below to view its official portal and full checklist.`,
        relatedSchemeIds: kb.relatedIds,
        isGroundedLLM: false,
      };
    }
  }

  // 3. Identify if user is asking about a specific scheme (or currently viewed scheme)
  const stopWords = new Set([
    'what', 'which', 'how', 'when', 'where', 'tell', 'about', 'give', 'explain', 'scheme',
    'schemes', 'government', 'indian', 'for', 'the', 'and', 'with', 'this', 'that', 'from',
    'does', 'have', 'need', 'can', 'are', 'you', 'your', 'please', 'info', 'information',
    'check', 'compare', 'between', 'best', 'match', 'eligible', 'eligibility',
  ]);
  const tokens = lower
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  const scoredByQuery = enriched
    .map((s) => ({ scheme: s, queryScore: scoreSchemeForQuery(s, tokens) }))
    .filter((item) => item.queryScore > 0)
    .sort((a, b) => b.queryScore - a.queryScore);

  const contextScheme = contextSchemeId
    ? enriched.find((s) => s.id === contextSchemeId)
    : null;

  const refersToCurrent =
    contextScheme &&
    (lower.includes('this scheme') ||
      lower.includes('this page') ||
      lower.includes('am i eligible') ||
      lower.includes('do i qualify'));

  // 4. Comparison query
  if (lower.includes('compare') || lower.includes('difference') || lower.includes(' vs ')) {
    const compareList =
      scoredByQuery.length >= 2
        ? scoredByQuery.slice(0, 3).map((i) => i.scheme)
        : enriched.slice(0, 2);

    return {
      text:
        `Here is a verified side-by-side comparison:\n\n` +
        compareList
          .map(
            (s, idx) =>
              `**${idx + 1}. ${s.name}** (${s.matchInfo.matchScore}% Profile Match)\n` +
              `• **Benefit:** ${s.financialBenefits.summary}\n` +
              `• **Target:** ${s.targetBeneficiaryLabel}\n` +
              `• **Key Rule:** ${s.eligibilityRules.criteriaList[0]}\n` +
              `• **Portal:** ${s.officialPortalDirectory}`
          )
          .join('\n\n'),
      relatedSchemeIds: compareList.map((s) => s.id),
      isGroundedLLM: false,
    };
  }

  // 5. Focused single-scheme Q&A (either from contextScheme or strong query match)
  const targetScheme = refersToCurrent
    ? contextScheme
    : scoredByQuery.length > 0 && scoredByQuery[0].queryScore >= 5
      ? scoredByQuery[0].scheme
      : null;

  if (targetScheme) {
    const missing = identifyMissingUserInfo(targetScheme, profile);
    const wantsDocs = lower.includes('doc') || lower.includes('paper');
    const wantsApply = lower.includes('apply') || lower.includes('link') || lower.includes('portal') || lower.includes('process');
    const wantsBenefits = lower.includes('benefit') || lower.includes('loan') || lower.includes('subsidy') || lower.includes('grant') || lower.includes('amount') || lower.includes('interest');
    const wantsElig = lower.includes('eligib') || lower.includes('qualify') || lower.includes('criteria') || lower.includes('who') || lower.includes('why');

    let body = `**${targetScheme.name}** (${targetScheme.department})\n`;
    body += `• **Your Profile Fit:** ${targetScheme.matchInfo.matchScore}% Match · **${targetScheme.matchInfo.eligibilityStatus}**\n\n`;

    if (wantsDocs) {
      body +=
        `**Required Documents:**\n` +
        targetScheme.requiredDocuments.map((d) => `• ${d}`).join('\n');
    } else if (wantsApply) {
      body +=
        `**How to Apply:**\n` +
        targetScheme.applicationProcess.map((step, i) => `${i + 1}. ${step}`).join('\n') +
        `\n\n**Official Portal:** ${targetScheme.officialPortalDirectory}`;
    } else if (wantsBenefits) {
      body +=
        `**Verified Financial Benefits:**\n• ${targetScheme.financialBenefits.summary}\n• **Terms:** ${targetScheme.financialBenefits.subsidyRate}\n\n` +
        targetScheme.financialBenefits.details.map((d) => `• ${d}`).join('\n');
    } else if (wantsElig) {
      body +=
        `**Official Eligibility Criteria:**\n` +
        targetScheme.eligibilityRules.criteriaList.map((c) => `• ${c}`).join('\n') +
        (targetScheme.matchInfo.matchedReasons.length > 0
          ? `\n\n**Why it matches your profile:** ${targetScheme.matchInfo.matchedReasons.join('; ')}.`
          : '');
    } else {
      body +=
        `${targetScheme.shortDescription}\n\n` +
        `• **Benefits:** ${targetScheme.financialBenefits.summary}\n` +
        `• **Key Eligibility:** ${targetScheme.eligibilityRules.criteriaList[0]}\n` +
        `• **Official Portal:** ${targetScheme.officialPortalDirectory}`;
    }

    if (missing.length > 0) {
      body +=
        `\n\n**Missing Info in Your Profile (${missing.length}):** ` +
        missing
          .slice(0, 3)
          .map((m) => `${m.label} (${m.importance})`)
          .join(', ');
    }

    return {
      text: body,
      relatedSchemeIds: [targetScheme.id],
      isGroundedLLM: false,
    };
  }

  // 6. Profile fit / missing info / recommendations
  if (
    lower.includes('missing') ||
    lower.includes('my profile') ||
    lower.includes('fit') ||
    lower.includes('recommend') ||
    lower.includes('best for me') ||
    lower.includes('why')
  ) {
    const topScheme = enriched[0];
    const missing = identifyMissingUserInfo(topScheme, profile);
    const missingText =
      missing.length > 0
        ? `\n\n**Missing Profile Information to Confirm Eligibility:**\n` +
          missing.slice(0, 4).map((m) => `• **${m.label}** (${m.importance}): ${m.reason}`).join('\n')
        : '\n\nYour profile has all key fields filled for accurate eligibility matching!';

    const topMatches = enriched.slice(0, 3);
    return {
      text:
        `Based strictly on your saved profile (${profile.state || 'State not set'}, ${profile.businessSector || 'Sector not set'}, ${profile.businessStage || 'Stage not set'}), your top matching verified schemes are:\n\n` +
        topMatches
          .map(
            (s) =>
              `• **${s.name}** (${s.matchInfo.matchScore}% Match · ${s.matchInfo.eligibilityStatus}) — ${
                s.matchInfo.matchedReasons[0] || s.shortDescription
              }`
          )
          .join('\n') +
        missingText,
      relatedSchemeIds: topMatches.map((s) => s.id),
      isGroundedLLM: false,
    };
  }

  // 7. Multi-scheme keyword search across all 30 schemes
  if (scoredByQuery.length > 0) {
    const topResults = scoredByQuery.slice(0, 3).map((item) => item.scheme);
    return {
      text:
        `Here is what I found across our 30 verified schemes for **"${query}"**:\n\n` +
        topResults
          .map(
            (s) =>
              `• **${s.name}** (${s.matchInfo.matchScore}% Match)\n  ${s.financialBenefits.summary} — *${s.targetBeneficiaryLabel}*`
          )
          .join('\n\n') +
        `\n\nClick any scheme below to inspect full eligibility criteria, required documents, and official portal links.`,
      relatedSchemeIds: topResults.map((s) => s.id),
      isGroundedLLM: false,
    };
  }

  // 8. Helpful fallback for any other question
  return {
    text:
      `I searched all **30 verified government schemes** for **"${query}"**, but didn't find an exact keyword match.\n\n` +
      'You can ask me things like:\n' +
      '• *"Best schemes for my profile"* or *"What information am I missing?"*\n' +
      '• *"Compare PMEGP and MUDRA"* or *"Tell me about PM Vishwakarma"*\n' +
      '• *"Schemes for dairy, beekeeping, biotech, women, or SC/ST"*\n' +
      '• *"How do I get Udyam registration or prepare a DPR?"*',
    relatedSchemeIds: enriched.slice(0, 2).map((s) => s.id),
    isGroundedLLM: false,
  };
}

function extractRelatedSchemeIdsFromText(text = '') {
  const lower = text.toLowerCase();
  const matched = [];
  for (const s of DEMO_SCHEMES) {
    if (
      lower.includes(s.id.toLowerCase()) ||
      lower.includes(s.name.toLowerCase()) ||
      (s.id === 'pmegp' && lower.includes('pmegp')) ||
      (s.id === 'pm-mudra-yojana' && lower.includes('mudra')) ||
      (s.id === 'stand-up-india' && lower.includes('stand-up india')) ||
      (s.id === 'pm-vishwakarma' && lower.includes('vishwakarma')) ||
      (s.id === 'pmfme-scheme' && lower.includes('pmfme')) ||
      (s.id === 'cgtmse' && lower.includes('cgtmse')) ||
      (s.id === 'sisfs' && (lower.includes('sisfs') || lower.includes('seed fund'))) ||
      (s.id === 'pm-svanidhi' && lower.includes('svanidhi'))
    ) {
      matched.push(s.id);
    }
    if (matched.length >= 3) break;
  }
  return matched;
}

function parseLLMReply(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  const validIds = new Set(DEMO_SCHEMES.map((s) => s.id));

  try {
    const cleaned = trimmed.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
      const safeIds = Array.isArray(parsed.relatedSchemeIds)
        ? parsed.relatedSchemeIds.filter((id) => validIds.has(id)).slice(0, 3)
        : extractRelatedSchemeIdsFromText(parsed.text);
      return {
        text: parsed.text.trim(),
        relatedSchemeIds: safeIds,
      };
    }
  } catch {
    // Plain markdown response from LLM — still valid and useful
  }

  return {
    text: trimmed,
    relatedSchemeIds: extractRelatedSchemeIdsFromText(trimmed),
  };
}

/**
 * Generates a grounded assistant response for ANY user question (scheme-specific,
 * profile-fit, or general). Uses Live Gemini LLM (if key set) or keyless Live LLM
 * (Pollinations OpenAI endpoint) with strict catalog grounding, falling back to
 * the active local reasoning engine when offline.
 */
export async function generateGroundedAssistantResponse(
  rawInput,
  profile = {},
  contextSchemeId = null,
  conversationHistory = [],
  language = 'English'
) {
  const query = rawInput.trim();
  const apiKey = getConfiguredGeminiKey();

  const enriched = DEMO_SCHEMES.map((s) => ({
    ...s,
    matchInfo: evaluateSchemeMatch(s, profile),
  })).sort((a, b) => b.matchInfo.matchScore - a.matchInfo.matchScore);

  const activeScheme = contextSchemeId
    ? enriched.find((s) => s.id === contextSchemeId) || null
    : null;

  const compactCatalog = enriched.map((s) => ({
    id: s.id,
    name: s.name,
    department: s.department,
    sectors: s.sectors,
    stages: s.stages,
    targetBeneficiaryLabel: s.targetBeneficiaryLabel,
    benefits: s.financialBenefits.summary,
    subsidyRate: s.financialBenefits.subsidyRate,
    criteria: s.eligibilityRules.criteriaList,
    requiredDocuments: s.requiredDocuments,
    officialPortal: s.officialPortalDirectory,
    matchScore: s.matchInfo.matchScore,
    eligibilityStatus: s.matchInfo.eligibilityStatus,
    matchedReasons: s.matchInfo.matchedReasons,
  }));

  const recentHistory = (conversationHistory || [])
    .slice(-6)
    .filter((m) => m && m.text && m.id !== 'welcome-msg' && m.id !== 'float-welcome')
    .map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

  const languageInstruction =
    language && language !== 'English'
      ? `\n6. Respond in ${language} (using natural ${language === 'Hindi' ? 'Devanagari script' : 'Gurmukhi script'} while keeping official scheme names and .gov.in URLs clear).`
      : '';

  const systemPrompt = `You are UdyamSetu's intelligent, active AI Assistant for Indian Entrepreneurs.
RULES:
1. Think carefully and answer ANY question the user asks clearly, conversationally, and accurately — whether about Indian government schemes, eligibility, missing profile information, business registration (Udyam, GST, FSSAI, LLP/Pvt Ltd), project reports (DPR), finance, or any general topic.
2. CRITICAL GROUNDING RULE: When mentioning any government scheme's eligibility criteria, age/income limits, subsidy percentages, loan amounts, or required documents, ONLY state facts explicitly present in SCHEME_CATALOG. NEVER invent scheme eligibility or benefits.
3. If the user asks about "this scheme" and ACTIVE_SCHEME is provided, focus on ACTIVE_SCHEME.
4. Identify missing USER_PROFILE fields whenever relevant to eligibility.
5. Prefer returning JSON: { "text": "helpful markdown reply", "relatedSchemeIds": ["id1", "id2"] } (or clear markdown text).${languageInstruction}`;

  const contextPayload = JSON.stringify({
    USER_QUERY: query,
    USER_PROFILE: profile,
    ACTIVE_SCHEME: activeScheme
      ? { id: activeScheme.id, name: activeScheme.name, matchInfo: activeScheme.matchInfo }
      : null,
    SCHEME_CATALOG: compactCatalog,
  });

  // 1. Try Gemini LLM if user configured an API key
  if (apiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [
              ...recentHistory.map((h) => ({
                role: h.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: h.content }],
              })),
              { role: 'user', parts: [{ text: contextPayload }] },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        const parsed = parseLLMReply(rawText);
        if (parsed) {
          return {
            text: parsed.text,
            relatedSchemeIds: parsed.relatedSchemeIds,
            isGroundedLLM: true,
          };
        }
      }
    } catch {
      // Fall through to keyless live LLM or local reasoning
    }
  }

  // 2. Try keyless Live LLM (Pollinations OpenAI-compatible endpoint) for active general & scheme reasoning
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const response = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'openai',
        messages: [
          { role: 'system', content: systemPrompt },
          ...recentHistory,
          { role: 'user', content: contextPayload },
        ],
        temperature: 0.3,
      }),
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const rawText = data?.choices?.[0]?.message?.content;
      const parsed = parseLLMReply(rawText);
      if (parsed) {
        return {
          text: parsed.text,
          relatedSchemeIds: parsed.relatedSchemeIds,
          isGroundedLLM: true,
        };
      }
    }
  } catch {
    // Fall through to local deterministic reasoning
  }

  // 3. Offline / Fallback Active Reasoning Engine
  const fallback = runActiveReasoningFallback(query, profile, contextSchemeId);
  if (language === 'Hindi') {
    return {
      ...fallback,
      text: `नमस्ते! (हिन्दी सहायता मोड)\n\n${fallback.text}`,
    };
  }
  if (language === 'Punjabi') {
    return {
      ...fallback,
      text: `ਸਤ ਸ੍ਰੀ ਅਕਾਲ! (ਪੰਜਾਬੀ ਸਹਾਇਤਾ ਮੋਡ)\n\n${fallback.text}`,
    };
  }
  return fallback;
}
