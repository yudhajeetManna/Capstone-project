import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  Sparkles,
  UserCheck,
  Info,
  FileText,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import StatCard from '../components/StatCard';
import SchemeCard from '../components/SchemeCard';
import { useApp } from '../context/AppContext';
import { ASSISTANCE_TYPES, DEMO_SCHEME_UPDATES } from '../data/schemes';
import { useGsapStagger } from '../hooks/useGsapReveal';

export default function Dashboard() {
  const {
    profileCompletion,
    enrichedSchemes,
    savedSchemes,
    recentlyViewedSchemes,
    recommendationHistory,
  } = useApp();

  const statsRef = useGsapStagger('> div', 0.08);
  const schemesGridRef = useGsapStagger('article', 0.08);

  const eligibleCount = useMemo(
    () => enrichedSchemes.filter((s) => s.matchInfo.eligibilityStatus === 'Eligible').length,
    [enrichedSchemes]
  );

  const potentialCount = useMemo(
    () =>
      enrichedSchemes.filter(
        (s) =>
          s.matchInfo.eligibilityStatus === 'Potential Match' ||
          s.matchInfo.eligibilityStatus === 'Partially Eligible'
      ).length,
    [enrichedSchemes]
  );

  const topRecommendations = useMemo(() => enrichedSchemes.slice(0, 4), [enrichedSchemes]);

  const breakdownRows = useMemo(() => {
    return ASSISTANCE_TYPES.filter((type) => type !== 'Other').map((type) => {
      const total = enrichedSchemes.filter((s) => s.assistanceTypes.includes(type)).length;
      const eligible = enrichedSchemes.filter(
        (s) =>
          s.assistanceTypes.includes(type) &&
          (s.matchInfo.eligibilityStatus === 'Eligible' ||
            s.matchInfo.eligibilityStatus === 'Partially Eligible')
      ).length;
      return {
        name: type,
        eligibleOrPartial: eligible,
        totalDemo: total,
      };
    });
  }, [enrichedSchemes]);

  return (
    <AppLayout
      title="Welcome to UdyamSetu"
      subtitle="Connecting Entrepreneurs with Government Opportunities."
    >
      {/* ── Profile Completion Reminder ── */}
      {profileCompletion.percentage < 100 && (
        <div className="gov-warning-banner mb-6">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97320]" />
          <div className="flex flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#243447]">
                Complete Your Entrepreneur Profile ({profileCompletion.percentage}% complete)
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Fill in {profileCompletion.totalCount - profileCompletion.completedCount} more
                profile fields to unlock more accurate simulated eligibility matching.
              </p>
            </div>
            <Link to="/profile" className="btn-gov-primary shrink-0">
              Update Profile
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {/* ── Summary Stat Cards ── */}
      <section
        ref={statsRef}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Dashboard summary statistics"
      >
        <StatCard
          title="Potential Matches"
          value={potentialCount}
          subtitle="Schemes with missing/unknown info"
          badge="Review"
          icon={Sparkles}
          accentColor="navy"
        />
        <StatCard
          title="Eligible Schemes"
          value={eligibleCount}
          subtitle="Based on profile rule checks"
          badge="Simulated"
          icon={CheckCircle2}
          accentColor="success"
        />
        <StatCard
          title="Saved Schemes"
          value={savedSchemes.length}
          subtitle="Shortlisted in your workspace"
          badge="Shortlist"
          icon={Bookmark}
          accentColor="blue"
        />
        <StatCard
          title="Profile Completion"
          value={`${profileCompletion.percentage}%`}
          subtitle={`${profileCompletion.completedCount} of ${profileCompletion.totalCount} key fields`}
          icon={UserCheck}
          accentColor="orange"
          progressPercent={profileCompletion.percentage}
        />
      </section>

      {/* ── Government Schemes Relevant to Profile ── */}
      <section className="mt-8">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="gov-section-header">
            <h2 className="text-lg font-bold text-[#123B63]">
              Government Schemes Relevant to Your Profile
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              <span className="badge-demo mr-1">Demo</span>
              Structured eligibility summary ranked using your saved profile attributes.
            </p>
          </div>
          <Link to="/recommendations" className="btn-gov-outline shrink-0">
            <Compass className="h-4 w-4 text-[#1B5E91]" />
            Explore All Schemes
          </Link>
        </div>

        <div ref={schemesGridRef} className="grid gap-5 md:grid-cols-2">
          {topRecommendations.map((scheme) => (
            <SchemeCard key={scheme.id} scheme={scheme} variant="dashboard" />
          ))}
        </div>
      </section>

      {/* ── Structured Assistance Breakdown + Recently Viewed ── */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Scheme Availability Table (Formal Citizen Portal Summary) */}
        <div className="gov-card min-w-0 p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="gov-section-header">
              <h2 className="text-base font-bold text-[#123B63]">
                Scheme Availability by Assistance Type
              </h2>
              <p className="text-xs text-[#64748B]">
                Eligible or partially eligible records compared to total catalog
              </p>
            </div>
            <span className="badge-demo">Summary Table</span>
          </div>

          <div className="overflow-x-auto rounded-gov border border-[#DCE3EA]">
            <table className="gov-table">
              <thead>
                <tr>
                  <th scope="col">Assistance Type</th>
                  <th scope="col">Eligible / Partial</th>
                  <th scope="col">Total Listed</th>
                  <th scope="col" className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {breakdownRows.map((row) => (
                  <tr key={row.name}>
                    <td className="font-semibold text-[#123B63]">{row.name}</td>
                    <td>
                      <span className="inline-flex items-center rounded-gov bg-[#E8F5E9] px-2 py-0.5 text-xs font-semibold text-[#138808]">
                        {row.eligibleOrPartial}
                      </span>
                    </td>
                    <td className="text-[#64748B]">{row.totalDemo}</td>
                    <td className="text-right">
                      <Link
                        to={`/recommendations?q=${encodeURIComponent(row.name)}`}
                        className="text-xs font-semibold text-[#1B5E91] hover:underline"
                      >
                        Browse →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recently Viewed */}
        <div className="gov-card flex min-w-0 flex-col p-5 sm:p-6 lg:col-span-5">
          <div>
            <div className="gov-section-header mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#1B5E91]" />
              <h2 className="text-base font-bold text-[#123B63]">Recently Viewed Schemes</h2>
            </div>

            {recentlyViewedSchemes.length === 0 ? (
              <div className="rounded-gov border border-dashed border-[#DCE3EA] bg-[#F5F7FA] p-6 text-center">
                <FileText className="mx-auto mb-2 h-8 w-8 text-[#DCE3EA]" />
                <p className="text-sm font-medium text-[#243447]">No schemes viewed yet</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Click "View Details" on any scheme card to inspect eligibility criteria.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5" role="list">
                {recentlyViewedSchemes.map((scheme) => (
                  <li
                    key={scheme.id}
                    className="flex items-center justify-between gap-3 rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#123B63]">
                        {scheme.name}
                      </p>
                      <p className="truncate text-xs text-[#64748B]">
                        {scheme.matchInfo.eligibilityStatus} ·{' '}
                        {scheme.matchInfo.matchScore}% Match
                      </p>
                    </div>
                    <Link
                      to={`/schemes/${scheme.id}`}
                      className="shrink-0 rounded-gov border border-[#DCE3EA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#123B63] transition-colors hover:bg-[#EAF3FA]"
                    >
                      Open
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-auto border-t border-[#DCE3EA] pt-3">
            <Link
              to="/saved"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E91] hover:underline"
            >
              View Saved Schemes ({savedSchemes.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Scheme Updates ── */}
      <section className="mt-8">
        <div className="gov-card p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="gov-section-header flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#F28C28]" />
              <h2 className="text-base font-bold text-[#123B63]">Important Scheme Updates</h2>
            </div>
            <span className="badge-demo">Illustrative Notices</span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {DEMO_SCHEME_UPDATES.map((update) => (
              <div
                key={update.id}
                className="rounded-gov-lg border border-[#DCE3EA] bg-[#F5F7FA] p-4"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="rounded-gov border border-[#DCE3EA] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#123B63]">
                    {update.tag}
                  </span>
                  <span className="text-[11px] text-[#64748B]">{update.date}</span>
                </div>
                <h3 className="text-sm font-bold text-[#123B63]">{update.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">{update.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Recommendation History ── */}
      <section className="mt-8">
        <div className="gov-card p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="gov-section-header flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#1B5E91]" />
              <h2 className="text-base font-bold text-[#123B63]">Recommendation History</h2>
            </div>
            <span className="text-xs text-[#64748B]">
              {recommendationHistory.length} recorded evaluation(s)
            </span>
          </div>

          {recommendationHistory.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              No recommendation snapshots yet. Save or update your Entrepreneur Profile to record an eligibility evaluation history.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recommendationHistory.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#123B63]">{item.profileSummary}</p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      Evaluated {new Date(item.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge-eligible">{item.eligibleCount} Eligible</span>
                    <span className="badge-partial">{item.potentialCount} Potential</span>
                    <Link
                      to="/recommendations"
                      className="font-semibold text-[#1B5E91] hover:underline"
                    >
                      View →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Info Notice ── */}
      <div className="gov-info-banner mt-8">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#1B5E91]" />
        <p className="text-sm text-[#243447]">
          <strong>Important:</strong> All scheme data shown is illustrative demo content for
          academic prototype purposes. Always verify current eligibility, benefits, and deadlines
          at{' '}
          <a
            href="https://www.myscheme.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#1B5E91] underline"
          >
            myscheme.gov.in
          </a>{' '}
          or the concerned ministry's official website.
        </p>
      </div>
    </AppLayout>
  );
}
