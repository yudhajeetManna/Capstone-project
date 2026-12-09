import { DEMO_SCHEMES } from '../data/schemes';

/**
 * Generates deterministic, accurate mock assistant responses
 * grounded strictly in the verified government schemes catalog.
 */
export function generateAssistantReply(rawInput, profile = {}) {
  const query = rawInput.trim().toLowerCase();

  if (query.includes('new entrepreneur') || query.includes('start') || query.includes('idea')) {
    return {
      text:
        'Based on our verified government schemes catalog, aspiring and first-time entrepreneurs at the Idea Stage or Startup phase commonly explore these flagship programs:\n\n' +
        "1. **Prime Minister's Employment Generation Programme (PMEGP)** — Offers 15%–35% margin money subsidy on project costs up to ₹50 Lakh for manufacturing and ₹20 Lakh for service units.\n" +
        '2. **Pradhan Mantri MUDRA Yojana (PMMY)** — Tiered collateral-free micro loans (Shishu up to ₹50,000, Kishore up to ₹5 Lakh, Tarun up to ₹10 Lakh, and Tarun Plus up to ₹20 Lakh).\n' +
        '3. **Startup India Seed Fund Scheme (SISFS)** — Up to ₹20 Lakh proof-of-concept grant and ₹50 Lakh debt/convertible debenture commercialization assistance.\n\n' +
        'Always verify active cohort deadlines and exact bank guidelines directly through the verified official ministry portals.',
      relatedSchemeIds: ['pmegp', 'pm-mudra-yojana', 'sisfs'],
    };
  }

  if (query.includes('document') || query.includes('paper') || query.includes('loan')) {
    return {
      text:
        'For most business loan and subsidy schemes in our verified catalog, applicants are typically required to prepare:\n\n' +
        '• **Identity & Address Proof** (Aadhaar Card, PAN Card, Voter ID / Driving License)\n' +
        '• **Detailed Project Report (DPR)** outlining proposed plant/machinery, working capital, and projected cash flows\n' +
        '• **Vendor Quotations** from GST-registered suppliers for machinery, tools, or equipment\n' +
        '• **Enterprise Proof** (Udyam Registration Certificate, shop/establishment license, or lease agreement)\n' +
        '• **Special Category Certificates** (Caste Certificate for SC/ST, Minority self-declaration, UDID card for PwD, or Gram Panchayat rural certificate)\n' +
        '• **Bank Statements** (Last 6 months bank statements and cancelled cheque)',
      relatedSchemeIds: ['pmegp', 'pm-mudra-yojana', 'cgtmse'],
    };
  }

  if (query.includes('women') || query.includes('female') || query.includes('mahila') || query.includes('shg')) {
    return {
      text:
        'Several premier central schemes offer exclusive subsidies, lower borrower margins, or preferential interest rates for women entrepreneurs and SHGs:\n\n' +
        '• **Stand-Up India Scheme** — Composite credit between ₹10 Lakh and ₹1 Crore specifically reserved for Women and SC/ST greenfield ventures.\n' +
        '• **DAY-NRLM Women SHG Support** — Collateral-free loans up to ₹20 Lakh with interest subvention reducing borrowing rates to 7% (or 4% on prompt repayment).\n' +
        '• **TREAD Scheme for Women** — Up to 30% Government Grant on project cost (max ₹30 Lakh) through partnering NGOs with 70% bank credit.\n' +
        '• **Mahila Coir Yojana (MCY)** — 75% capital subsidy on motorized spinning equipment and monthly training stipends.\n' +
        '• **PMEGP** — Higher margin money subsidy (up to 35% in rural areas) and lower 5% promoter contribution for women applicants.',
      relatedSchemeIds: ['stand-up-india', 'day-nrlm-shg', 'tread-women', 'pmegp'],
    };
  }

  if (query.includes('eligib') || query.includes('check') || query.includes('match') || query.includes('score')) {
    const profileHint = profile?.fullName
      ? `Your current profile (${profile.businessSector || 'sector not yet set'}, ${profile.businessStage || 'stage not yet set'}) is evaluated automatically across our 30+ scheme catalog.`
      : 'Start by completing the 4-step Entrepreneur Profile form so our rule matcher can evaluate your state, sector, business stage, and demographic category.';

    return {
      text:
        `${profileHint}\n\n` +
        'In this prototype, eligibility badges (`Eligible`, `Partially Eligible`, `Not Eligible`) and match percentages are calculated deterministically against official scheme rules (age limits, social categories, registration status, sector fit, and funding brackets).\n\n' +
        'Click on any scheme card to open its dedicated Details page and inspect the official criteria checklist.',
      relatedSchemeIds: [],
    };
  }

  if (query.includes('manufactur') || query.includes('factory') || query.includes('artisan') || query.includes('craft')) {
    return {
      text:
        'For manufacturing units, workshops, and traditional craftspeople, these schemes provide maximum impact:\n\n' +
        "• **Prime Minister's Employment Generation Programme (PMEGP)** — Margin money subsidy up to 35% on manufacturing projects up to ₹50 Lakh.\n" +
        '• **PM Vishwakarma Scheme** — ₹15,000 modern toolkit incentive, daily skill stipend, and up to ₹3 Lakh collateral-free loan at 5% interest for 18 traditional artisan trades.\n' +
        '• **MSME Champions ZED Certification Scheme** — Up to 80% government subsidy for zero-defect sustainable manufacturing certifications.\n' +
        '• **SFURTI** — Up to ₹2.5 Crore to ₹5 Crore 100% grant for Common Facility Centres (CFC) and shared machinery in artisan clusters.',
      relatedSchemeIds: ['pmegp', 'pm-vishwakarma', 'zed-certification', 'sfurti-scheme'],
    };
  }

  if (query.includes('agri') || query.includes('food') || query.includes('farm') || query.includes('dairy') || query.includes('honey')) {
    return {
      text:
        'For Agriculture, Dairy, and Food Processing ventures, key government support programs include:\n\n' +
        '• **PM Formalisation of Micro food processing Enterprises (PMFME)** — 35% credit-linked capital subsidy up to ₹10 Lakh with ODOP branding.\n' +
        '• **Agriculture Infrastructure Fund (AIF)** — Long-term debt up to ₹2 Crore with 3% interest subvention for 7 years for warehouses and cold chains.\n' +
        '• **Animal Husbandry Infrastructure Development Fund (AHIDF)** — Bank loan up to 90% with 3% interest subvention for dairy and meat processing.\n' +
        '• **National Beekeeping & Honey Mission (NBHM)** — 50% to 75% subsidy for modern bee boxes, extraction equipment, and honey testing labs.',
      relatedSchemeIds: ['pmfme-scheme', 'agri-infrastructure-fund', 'ahidf', 'nbhm-honey-mission'],
    };
  }

  if (query.includes('tech') || query.includes('software') || query.includes('digital') || query.includes('health') || query.includes('biotech')) {
    return {
      text:
        'For Technology, Healthcare, and Deeptech innovation, explore these dedicated central initiatives:\n\n' +
        '• **Startup India Seed Fund Scheme (SISFS)** — Up to ₹20 Lakh validation grant and ₹50 Lakh debt/equity for commercialization.\n' +
        '• **Biotechnology Ignition Grant (BIG)** — BIRAC grant up to ₹50 Lakh for 18 months for proof-of-concept in medtech, diagnostics, and biotech.\n' +
        '• **MeitY TIDE 2.0** — EiR fellowships up to ₹4 Lakh and MVP validation grants up to ₹7 Lakh for AI, IoT, Blockchain, and Robotics startups.',
      relatedSchemeIds: ['sisfs', 'birac-big', 'tide-meity'],
    };
  }

  if (query.includes('sc') || query.includes('st') || query.includes('tribal') || query.includes('minority') || query.includes('disab') || query.includes('pwd')) {
    return {
      text:
        'Targeted affirmative inclusion schemes in our official registry include:\n\n' +
        '• **Stand-Up India Scheme** — Greenfield enterprise loans between ₹10 Lakh and ₹1 Crore for SC/ST and Women founders.\n' +
        '• **National SC-ST Hub (NSSH / SCLCSS)** — 25% capital subsidy on plant and machinery up to ₹25 Lakh for SC/ST MSMEs.\n' +
        '• **NSTFDC Adivasi Mahila Sashaktikaran Yojana (AMSY)** — Concessional loans up to ₹2 Lakh at an ultra-low 4% p.a. interest rate for tribal women.\n' +
        '• **Divyangjan Swavalamban Yojana (NHFDC)** — Concessional self-employment credit up to ₹50 Lakh at 5%–8% interest for PwD entrepreneurs.\n' +
        '• **NMDFC Virasat Scheme** — Low-interest artisan credit at 4%–5% p.a. for notified minority craftspersons.',
      relatedSchemeIds: ['stand-up-india', 'nssh-sclcss', 'nstfdc-amsy', 'nhfdc-swavalamban', 'nmdfc-virasat'],
    };
  }

  // Fallback keyword search across verified schemes
  const matches = DEMO_SCHEMES.filter(
    (s) =>
      s.name.toLowerCase().includes(query) ||
      s.shortDescription.toLowerCase().includes(query) ||
      s.sectors.some((sec) => query.includes(sec.toLowerCase())) ||
      s.assistanceTypes.some((type) => query.includes(type.toLowerCase()))
  ).slice(0, 3);

  if (matches.length > 0) {
    return {
      text:
        `Here are official schemes from our catalog that relate to "${rawInput.trim()}":\n\n` +
        matches.map((m) => `• **${m.name}** — ${m.shortDescription}`).join('\n') +
        '\n\nClick any scheme below to view eligibility criteria, benefits, required documents, and official ministry portals.',
      relatedSchemeIds: matches.map((m) => m.id),
    };
  }

  return {
    text:
      'I am your AI Assistant for Government Schemes. I can guide you through 30+ verified central and state schemes covering:\n\n' +
      '• **First-time entrepreneurs & startups** (PMEGP, MUDRA, Startup India Seed Fund)\n' +
      '• **Targeted support for Women, SC/ST, Artisans & PwD founders** (Stand-Up India, PM Vishwakarma, NSSH, NHFDC, NMDFC)\n' +
      '• **Manufacturing & Quality** (MSME ZED, SFURTI, CLCSS)\n' +
      '• **Agri & Food Processing** (PMFME, AIF, AHIDF, PMMSY, NBHM)\n' +
      '• **Required documents & step-by-step application procedures**\n\n' +
      'Try selecting one of the suggested prompts below or navigate to **Find Schemes** to filter schemes by your profile.',
    relatedSchemeIds: [],
  };
}
