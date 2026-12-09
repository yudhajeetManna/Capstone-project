import {
  Bookmark,
  Building2,
  CheckCircle2,
  FileText,
  Info,
  IndianRupee,
  Users,
  ArrowRight,
  AlertCircle,
  MinusCircle,
  MapPin,
  Tag,
  ListChecks,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function getEligibilityBadge(status) {
  switch (status) {
    case 'Eligible':
      return (
        <span className="badge-eligible">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Eligible
        </span>
      );
    case 'Potential Match':
    case 'Partially Eligible':
      return (
        <span className="badge-partial">
          <AlertCircle className="h-3.5 w-3.5" />
          Potential Match
        </span>
      );
    case 'Not Eligible':
      return (
        <span className="badge-not-eligible">
          <MinusCircle className="h-3.5 w-3.5" />
          Not Eligible
        </span>
      );
    default:
      return (
        <span className="badge-not-eligible">
          <Info className="h-3.5 w-3.5" />
          Complete Profile
        </span>
      );
  }
}

export default function SchemeCard({ scheme, variant = 'recommendation' }) {
  const { savedSchemeIds, toggleSaveScheme } = useApp();
  const isSaved = savedSchemeIds.includes(scheme.id);
  const matchInfo = scheme.matchInfo || {
    matchScore: 70,
    eligibilityStatus: 'Complete Profile',
    matchedReasons: [],
  };

  const primaryEligibility = scheme.eligibilityRules?.criteriaList?.[0];
  const firstProcessStep = scheme.applicationProcess?.[0];

  return (
    <article className="gov-card-hover flex h-full min-w-0 flex-col justify-between">
      {/* ── Scheme Header Strip (saffron left border) ── */}
      <div className="border-l-4 border-[#F28C28] px-5 pt-5 pb-3.5">
        {/* Top badges row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {scheme.isDemoData ? (
              <span className="badge-demo">Demo Entry</span>
            ) : (
              <span className="badge-verified">
                <ShieldCheck className="h-3 w-3" />
                Verified Official
              </span>
            )}
            {variant !== 'landing' && getEligibilityBadge(matchInfo.eligibilityStatus)}
          </div>

          {variant !== 'landing' && (
            <div className="group relative flex items-center gap-1 rounded-gov bg-[#EAF3FA] px-2.5 py-1">
              <span className="text-xs font-bold text-[#123B63]">
                {matchInfo.matchScore}% Match
              </span>
              <button
                type="button"
                aria-label="About simulated match score"
                className="text-[#64748B] hover:text-[#123B63]"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
              <div
                role="tooltip"
                className="pointer-events-none invisible absolute right-0 top-full z-20 mt-2 w-72 rounded-gov border border-[#DCE3EA] bg-[#123B63] p-3 text-left text-xs font-normal leading-relaxed text-white opacity-0 shadow-lg transition-all duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
              >
                <p className="font-bold text-[#F59E0B]">Transparent Score: S = 0.55M + 0.30B + 0.15R</p>
                {matchInfo.scoreBreakdown ? (
                  <p className="mt-1 text-[11px] text-blue-100">
                    Criteria (M): {matchInfo.scoreBreakdown.M}% · Benefit (B): {matchInfo.scoreBreakdown.B}% · Freshness (R): {matchInfo.scoreBreakdown.R}%
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-blue-100">
                    Computed from mandatory eligibility checks and weighted profile criteria.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Scheme Name */}
        <h3 className="mt-3 text-base font-bold leading-snug text-[#123B63] sm:text-[17px]">
          {scheme.name}
        </h3>

        {/* Administering Department */}
        <div className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-[#64748B]">
          <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B5E91]" />
          <span>{scheme.department}</span>
        </div>
      </div>

      {/* ── Scheme Body ── */}
      <div className="flex flex-1 flex-col gap-3 px-5 pb-5">
        {/* Description */}
        <p className="text-sm leading-relaxed text-[#64748B] line-clamp-2">
          {scheme.shortDescription}
        </p>

        {/* Beneficiary Category */}
        <div className="flex items-start gap-2 rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] px-3 py-2.5 text-xs text-[#243447]">
          <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#123B63]" />
          <div>
            <span className="font-semibold text-[#243447]">Beneficiary Category: </span>
            <span className="text-[#64748B]">{scheme.targetBeneficiaryLabel}</span>
          </div>
        </div>

        {/* Assistance Type + Eligibility Info */}
        <div className="space-y-2">
          {scheme.assistanceTypes?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-[#243447]">
                <Tag className="h-3.5 w-3.5 text-[#1B5E91]" />
                Assistance Type:
              </span>
              {scheme.assistanceTypes.map((type) => (
                <span key={type} className="badge-category">
                  {type}
                </span>
              ))}
            </div>
          )}

          {primaryEligibility && (
            <div className="flex items-start gap-2 text-xs text-[#243447]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E91]" />
              <div>
                <span className="font-semibold">Eligibility Criteria: </span>
                <span className="text-[#64748B]">{primaryEligibility}</span>
              </div>
            </div>
          )}
        </div>

        {/* Extended Info for recommendation / discovery variant */}
        {variant === 'recommendation' && (
          <div className="space-y-2 border-t border-[#DCE3EA]/70 pt-2.5">
            <div className="flex items-start gap-2 text-xs text-[#243447]">
              <IndianRupee className="mt-0.5 h-4 w-4 shrink-0 text-[#138808]" />
              <div>
                <span className="font-semibold">Financial Assistance: </span>
                <span className="text-[#64748B]">{scheme.financialBenefits?.summary}</span>
              </div>
            </div>

            {firstProcessStep && (
              <div className="flex items-start gap-2 text-xs text-[#243447]">
                <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-[#F28C28]" />
                <div>
                  <span className="font-semibold">Application Process: </span>
                  <span className="text-[#64748B]">{firstProcessStep}</span>
                </div>
              </div>
            )}

            {scheme.requiredDocuments?.length > 0 && (
              <div className="flex items-start gap-2 text-xs text-[#243447]">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
                <div>
                  <span className="font-semibold">Key Documents: </span>
                  <span className="text-[#64748B]">
                    {scheme.requiredDocuments.slice(0, 2).join(', ')}
                    {scheme.requiredDocuments.length > 2 &&
                      ` (+${scheme.requiredDocuments.length - 2} more)`}
                  </span>
                </div>
              </div>
            )}

            {scheme.stateScope && scheme.stateScope.length > 0 && (
              <div className="flex items-start gap-2 text-xs text-[#243447]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E91]" />
                <div>
                  <span className="font-semibold">Scope: </span>
                  <span className="text-[#64748B]">
                    {scheme.stateScope.slice(0, 2).join(', ')}
                    {scheme.stateScope.length > 2 && ` +${scheme.stateScope.length - 2} more`}
                  </span>
                </div>
              </div>
            )}

            {scheme.officialWebsiteLabel && (
              <div className="flex items-start gap-2 text-xs text-[#243447]">
                <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E91]" />
                <div className="space-y-0.5">
                  <div>
                    <span className="font-semibold">Official Portal: </span>
                    <a
                      href={scheme.officialPortalDirectory || 'https://www.india.gov.in'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#1B5E91] underline hover:text-[#123B63]"
                    >
                      {scheme.officialWebsiteLabel}
                    </a>
                  </div>
                  {scheme.lastVerified && (
                    <div className="flex items-center gap-1 text-[11px] text-[#138808]">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Last verified: {scheme.lastVerified}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* ── Action Bar ── */}
        <div className="flex items-center gap-2 border-t border-[#DCE3EA] pt-4">
          <Link
            to={`/schemes/${scheme.id}`}
            className="btn-gov-primary flex-1 justify-center"
          >
            View Details
            <ArrowRight className="h-4 w-4" />
          </Link>

          {variant !== 'landing' && (
            <button
              type="button"
              onClick={() => toggleSaveScheme(scheme.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? `Remove ${scheme.name} from saved` : `Save ${scheme.name}`}
              className={`inline-flex items-center justify-center gap-1.5 rounded-gov border px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 ${
                isSaved
                  ? 'border-[#138808] bg-[#E8F5E9] text-[#138808]'
                  : 'border-[#DCE3EA] bg-white text-[#243447] hover:border-[#123B63]/30 hover:bg-[#F5F7FA]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
