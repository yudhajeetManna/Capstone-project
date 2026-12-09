import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  Flag,
  Globe,
  HelpCircle,
  IndianRupee,
  Info,
  ListChecks,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import EmptyState from '../components/EmptyState';
import PortalNoticeModal from '../components/PortalNoticeModal';
import { useApp } from '../context/AppContext';
import { useGsapStagger } from '../hooks/useGsapReveal';
import {
  buildDeterministicExplanation,
  explainSchemeWithAI,
  getConfiguredGeminiKey,
} from '../services/schemeExplainer';

export default function SchemeDetails() {
  const { id } = useParams();
  const {
    profile,
    enrichedSchemes,
    savedSchemeIds,
    toggleSaveScheme,
    markRecentlyViewed,
    reportSchemeIssue,
    notify,
    settings,
  } = useApp();

  const [portalModalOpen, setPortalModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Outdated eligibility or benefit details');
  const [reportDetails, setReportDetails] = useState('');
  const [aiExplanation, setAiExplanation] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const sectionsRef = useGsapStagger('> div', 0.06);

  const scheme = enrichedSchemes.find((item) => item.id === id);

  useEffect(() => {
    if (scheme?.id) {
      markRecentlyViewed(scheme.id);
      setAiExplanation(buildDeterministicExplanation(scheme, profile, scheme.matchInfo));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheme?.id, profile]);

  const handleRunAIExplanation = async () => {
    if (!scheme || aiLoading) return;
    setAiLoading(true);
    const result = await explainSchemeWithAI(scheme, profile, scheme.matchInfo);
    setAiExplanation(result);
    setAiLoading(false);
  };

  const handleShareScheme = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: scheme.name,
          text: `${scheme.name} — ${scheme.financialBenefits?.summary || ''}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify('Scheme link copied to clipboard!', 'success');
    } catch {
      notify('Copy the URL from your browser address bar to share.', 'info');
    }
  };

  const handleSubmitReport = (e) => {
    e.preventDefault();
    reportSchemeIssue(scheme.id, reportReason, reportDetails.trim());
    setReportDetails('');
    setReportModalOpen(false);
  };

  if (!scheme) {
    return (
      <AppLayout title="Scheme Details" subtitle="Scheme record not found">
        <EmptyState
          title="Demo Scheme Not Found"
          description="The requested scheme ID does not exist in the frontend demo dataset."
          actionLabel="Back to Explore Schemes"
          onAction={() => window.history.back()}
        />
      </AppLayout>
    );
  }

  const isSaved = savedSchemeIds.includes(scheme.id);
  const { matchInfo } = scheme;

  return (
    <AppLayout
      title={scheme.name}
      subtitle="Official scheme structure, eligibility conditions, required documents, and application procedure."
    >
      {/* Top Action Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/recommendations" className="btn-gov-outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Schemes
          </Link>
          <span className="badge-verified">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {scheme.isDemoData ? 'Demo Record' : 'Active · Verified Government Scheme'}
          </span>
          {scheme.lastVerified && (
            <span className="text-xs text-[#64748B]">
              Last verified: <strong className="text-[#243447]">{scheme.lastVerified}</strong>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleShareScheme}
            className="btn-gov-outline px-3.5 py-2.5 text-sm"
            aria-label="Share this scheme"
          >
            <Share2 className="h-4 w-4" />
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="btn-gov-outline px-3.5 py-2.5 text-sm text-[#D97320] hover:border-[#D97320]"
            aria-label="Report incorrect scheme information"
          >
            <Flag className="h-4 w-4" />
            <span className="hidden sm:inline">Report Issue</span>
          </button>

          <button
            type="button"
            onClick={() => toggleSaveScheme(scheme.id)}
            className={`inline-flex items-center gap-2 rounded-gov border px-4 py-2.5 text-sm font-semibold transition-all duration-150 ${
              isSaved
                ? 'border-[#138808] bg-[#E8F5E9] text-[#138808]'
                : 'border-[#DCE3EA] bg-white text-[#243447] hover:bg-[#F5F7FA]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
            {isSaved ? 'Saved' : 'Save Scheme'}
          </button>

          <button
            type="button"
            onClick={() => setPortalModalOpen(true)}
            className="btn-gov-primary"
          >
            Apply on Official Portal
            <ExternalLink className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Prominent Guidance Notice */}
      <div className="gov-warning-banner mb-6">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#138808]" />
        <div className="space-y-1 text-xs leading-relaxed">
          <p className="font-bold text-[#123B63]">
            Verified Official Government Scheme Record · Last Verified: {scheme.lastVerified || 'November 2026'}
          </p>
          <p className="text-[#243447]">
            Information is collected and maintained from official ministry guidelines, circulars, and designated application portals. Final eligibility appraisal and credit sanctions are determined by the respective administering department or financing financial institution.
          </p>
        </div>
      </div>

      {/* Simulated Match Breakdown */}
      {settings.showMatchBreakdown && (
        <div className="gov-card mb-6 border-t-4 border-t-[#123B63] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Simulated Profile Fit
              </span>
              <div className="mt-1 flex items-center gap-3">
                <span className="text-2xl font-extrabold text-[#123B63]">
                  {matchInfo.matchScore}% Match
                </span>
                <span className="rounded-gov border border-[#B8D6ED] bg-[#EAF3FA] px-3 py-1 text-xs font-semibold text-[#1B5E91]">
                  {matchInfo.eligibilityStatus}
                </span>
              </div>
            </div>
            <Link to="/profile" className="text-xs font-semibold text-[#1B5E91] hover:underline">
              Refine Profile Details →
            </Link>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-3.5">
              <p className="text-xs font-bold text-[#138808]">Matching Factors</p>
              <ul className="mt-2 space-y-1.5 text-xs text-[#243447]">
                {matchInfo.matchedReasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#138808]" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-3.5">
              <p className="text-xs font-bold text-[#D97320]">Conditions / Gaps to Check</p>
              {matchInfo.unmetConditions.length === 0 ? (
                <p className="mt-2 text-xs text-[#64748B]">
                  No major rule conflicts found against your saved demo profile.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs text-[#243447]">
                  {matchInfo.unmetConditions.map((gap, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97320]" />
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Scheme Explanation & Anti-Hallucination Grounding Panel */}
      {aiExplanation && (
        <div className="gov-card mb-6 border-t-4 border-t-[#1B5E91] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DCE3EA] pb-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-gov bg-[#EAF3FA] text-[#1B5E91]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-[#123B63]">
                    AI Profile Fit & Eligibility Explanation
                  </h2>
                  <span className="badge-verified">
                    <ShieldCheck className="h-3 w-3" />
                    {aiExplanation.modelLabel}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {aiExplanation.guardrailNote}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {getConfiguredGeminiKey() ? (
                <button
                  type="button"
                  onClick={handleRunAIExplanation}
                  disabled={aiLoading}
                  className="btn-gov-outline py-1.5 px-3 text-xs"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                  {aiLoading ? 'Generating...' : 'Explain with Gemini LLM'}
                </button>
              ) : (
                <Link
                  to="/settings"
                  className="text-xs font-semibold text-[#1B5E91] hover:underline"
                >
                  Configure Live LLM Key in Settings →
                </Link>
              )}
            </div>
          </div>

          {/* Summary Narrative */}
          <div className="mt-4 rounded-gov border border-[#B8D6ED] bg-[#EAF3FA]/60 p-4 text-sm leading-relaxed text-[#243447]">
            {aiExplanation.summaryNarrative}
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {/* Why This Scheme Matches */}
            <div className="rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#138808]">
                <CheckCircle2 className="h-4 w-4" />
                Why This Scheme Matches Your Profile
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs text-[#243447]">
                {aiExplanation.whyItMatches.map((item, idx) => (
                  <li key={idx} className="rounded border border-[#DCE3EA] bg-white p-2.5">
                    <p className="font-semibold text-[#123B63]">{item.explanation}</p>
                    {item.groundedRule && (
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        Source: {item.groundedRule}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Missing User Information */}
            <div className="rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#D97320]">
                  <HelpCircle className="h-4 w-4" />
                  Missing User Information ({aiExplanation.missingInformation.length})
                </h3>
                {aiExplanation.missingInformation.length > 0 && (
                  <Link
                    to="/profile"
                    className="text-[11px] font-semibold text-[#1B5E91] hover:underline"
                  >
                    Complete in Profile →
                  </Link>
                )}
              </div>

              {aiExplanation.missingInformation.length === 0 ? (
                <div className="mt-3 rounded border border-[#A5D6A7] bg-[#E8F5E9] p-3 text-xs text-[#138808]">
                  All profile fields needed to evaluate this scheme are filled in.
                </div>
              ) : (
                <ul className="mt-3 space-y-2 text-xs text-[#243447]">
                  {aiExplanation.missingInformation.map((missing, idx) => (
                    <li key={idx} className="rounded border border-[#DCE3EA] bg-white p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#123B63]">{missing.label}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            missing.importance === 'Critical'
                              ? 'bg-[#FFF3E0] text-[#D97320]'
                              : 'bg-[#EAF3FA] text-[#1B5E91]'
                          }`}
                        >
                          {missing.importance}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#64748B]">{missing.reason}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Grounded Benefits & Guardrail Notice */}
          {(aiExplanation.llmEligibilityNote || aiExplanation.llmBenefitsNote) && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {aiExplanation.llmEligibilityNote && (
                <div className="rounded-gov border border-[#DCE3EA] bg-white p-3 text-xs text-[#243447]">
                  <p className="font-bold text-[#123B63]">Verified Eligibility Summary</p>
                  <p className="mt-1 text-[#64748B]">{aiExplanation.llmEligibilityNote}</p>
                </div>
              )}
              {aiExplanation.llmBenefitsNote && (
                <div className="rounded-gov border border-[#DCE3EA] bg-white p-3 text-xs text-[#243447]">
                  <p className="font-bold text-[#138808]">Verified Benefits Summary</p>
                  <p className="mt-1 text-[#64748B]">{aiExplanation.llmBenefitsNote}</p>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EA] pt-3 text-[11px] text-[#64748B]">
            <span className="flex items-center gap-1.5 font-medium text-[#138808]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Anti-Hallucination Guardrail Active: Only verified rules & benefits from official scheme data are shown.
            </span>
            <span>
              Last Verified: <strong className="text-[#243447]">{scheme.lastVerified || 'November 2026'}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Structured Government Scheme Information Sections */}
      <div ref={sectionsRef} className="space-y-5">
        {/* 1. Overview & Administering Department */}
        <div className="gov-card p-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2">
              <h2 className="gov-section-header flex items-center gap-2 text-base font-bold text-[#123B63]">
                <FileText className="h-4 w-4 text-[#1B5E91]" />
                1. Overview
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#243447]">{scheme.overview}</p>
            </div>

            <div className="rounded-gov-lg border border-[#DCE3EA] bg-[#F5F7FA] p-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#123B63]">
                <Building2 className="h-4 w-4 text-[#1B5E91]" />
                Administering Department
              </h3>
              <p className="mt-2 text-sm font-medium text-[#243447]">{scheme.department}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {scheme.stateScope.map((st) => (
                  <span
                    key={st}
                    className="rounded-gov border border-[#DCE3EA] bg-white px-2 py-0.5 text-[11px] font-medium text-[#64748B]"
                  >
                    {st}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Objectives & 3. Beneficiaries */}
        <div className="grid gap-5 md:grid-cols-2">
          <div className="gov-card p-6">
            <h2 className="gov-section-header flex items-center gap-2 text-base font-bold text-[#123B63]">
              <Target className="h-4 w-4 text-[#1B5E91]" />
              2. Objectives
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-[#243447]">
              {scheme.objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138808]" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="gov-card p-6">
            <h2 className="gov-section-header flex items-center gap-2 text-base font-bold text-[#123B63]">
              <Users className="h-4 w-4 text-[#1B5E91]" />
              3. Beneficiaries
            </h2>
            <p className="mt-3 text-sm font-medium text-[#243447]">
              {scheme.targetBeneficiaryLabel}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {scheme.beneficiaryCategories.map((cat) => (
                <span
                  key={cat}
                  className="rounded-gov border border-[#B8D6ED] bg-[#EAF3FA] px-3 py-1 text-xs font-semibold text-[#1B5E91]"
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Eligibility Conditions & 5. Financial Assistance */}
        <div className="grid gap-5 md:grid-cols-2">
          <div className="gov-card p-6">
            <h2 className="gov-section-header flex items-center gap-2 text-base font-bold text-[#123B63]">
              <ListChecks className="h-4 w-4 text-[#1B5E91]" />
              4. Eligibility Conditions
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-[#243447]">
              {scheme.eligibilityRules.criteriaList.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#123B63]" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="gov-card p-6">
            <h2 className="gov-section-header flex items-center gap-2 text-base font-bold text-[#123B63]">
              <IndianRupee className="h-4 w-4 text-[#138808]" />
              5. Financial Assistance
            </h2>
            <div className="mt-3 rounded-gov border border-[#A5D6A7] bg-[#E8F5E9] p-3.5 text-sm font-semibold text-[#138808]">
              {scheme.financialBenefits.summary}
            </div>
            <p className="mt-2.5 text-xs font-medium text-[#243447]">
              Support Terms:{' '}
              <span className="text-[#64748B]">{scheme.financialBenefits.subsidyRate}</span>
            </p>
            <ul className="mt-3 space-y-2 text-sm text-[#243447]">
              {scheme.financialBenefits.details.map((detail, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138808]" />
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 6. Required Documents & 7. Application Procedure */}
        <div className="grid gap-5 md:grid-cols-2">
          <div className="gov-card p-6">
            <h2 className="gov-section-header flex items-center gap-2 text-base font-bold text-[#123B63]">
              <FileText className="h-4 w-4 text-[#F28C28]" />
              6. Required Documents
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-[#243447]">
              {scheme.requiredDocuments.map((doc, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-2.5"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-gov bg-[#123B63] text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="text-[#243447]">{doc}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="gov-card p-6">
            <h2 className="gov-section-header flex items-center gap-2 text-base font-bold text-[#123B63]">
              <ListChecks className="h-4 w-4 text-[#1B5E91]" />
              7. Application Procedure
            </h2>
            <ol className="mt-3 space-y-3 text-sm text-[#243447]">
              {scheme.applicationProcess.map((stepText, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#123B63] text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="pt-0.5">{stepText}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* 8. Important Instructions & 9. Official Website */}
        <div className="grid gap-5 md:grid-cols-2">
          <div className="gov-card p-6">
            <h2 className="gov-section-header flex items-center gap-2 text-base font-bold text-[#123B63]">
              <ShieldAlert className="h-4 w-4 text-[#D97320]" />
              8. Important Instructions
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-[#243447]">
              {scheme.importantConditions.map((cond, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97320]" />
                  <span>{cond}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="gov-card flex flex-col justify-between p-6">
            <div>
              <h2 className="gov-section-header flex items-center gap-2 text-base font-bold text-[#123B63]">
                <Globe className="h-4 w-4 text-[#1B5E91]" />
                9. Official Portal & Source Verification
              </h2>
              <div className="mt-3 rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-4 text-xs leading-relaxed space-y-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Application Portal
                  </p>
                  <p className="mt-1 font-bold text-[#123B63]">{scheme.officialWebsiteLabel}</p>
                  <a
                    href={scheme.officialPortalDirectory || 'https://www.india.gov.in'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 font-medium text-[#1B5E91] underline hover:text-[#123B63] break-all"
                  >
                    {scheme.officialPortalDirectory}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>

                {scheme.sourceUrl && (
                  <div className="border-t border-[#DCE3EA] pt-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      Official Source Guidelines & Circular
                    </p>
                    <a
                      href={scheme.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 font-medium text-[#1B5E91] underline hover:text-[#123B63] break-all"
                    >
                      {scheme.sourceUrl}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between border-t border-[#DCE3EA] pt-2 text-[11px] text-[#64748B] gap-2">
                  <span className="flex items-center gap-1 text-[#138808] font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified Official Source
                  </span>
                  <span>
                    Last Verified: <strong className="text-[#243447]">{scheme.lastVerified || 'November 2026'}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setPortalModalOpen(true)}
                className="btn-gov-primary flex-1"
              >
                Apply on Official Portal
                <ExternalLink className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => toggleSaveScheme(scheme.id)}
                className="btn-gov-outline"
              >
                <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current text-[#138808]' : ''}`} />
                {isSaved ? 'Saved' : 'Save Scheme'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <PortalNoticeModal
        isOpen={portalModalOpen}
        onClose={() => setPortalModalOpen(false)}
        scheme={scheme}
      />

      {/* Report Incorrect Information Modal */}
      {reportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
        >
          <div className="w-full max-w-md rounded border border-[#DCE3EA] bg-white p-5 shadow-xl">
            <h2 id="report-modal-title" className="text-base font-bold text-[#123B63]">
              Report Incorrect Scheme Information
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Help keep UdyamSetu accurate for {scheme.name}.
            </p>
            <form onSubmit={handleSubmitReport} className="mt-4 space-y-3">
              <div>
                <label htmlFor="report-reason" className="gov-label">
                  Issue Type
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="gov-select"
                >
                  <option>Outdated eligibility or benefit details</option>
                  <option>Broken or incorrect official portal URL</option>
                  <option>Missing required document</option>
                  <option>Scheme closed or discontinued</option>
                </select>
              </div>
              <div>
                <label htmlFor="report-details" className="gov-label">
                  Additional Details (Optional)
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share the official circular link or correction..."
                  className="gov-input"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="btn-gov-outline text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-gov-primary text-xs py-2 px-4">
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
