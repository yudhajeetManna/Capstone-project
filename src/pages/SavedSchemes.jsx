import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  IndianRupee,
  Info,
  MinusCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import EmptyState from '../components/EmptyState';
import { useApp } from '../context/AppContext';

const TRACKING_STAGES = [
  'Saved',
  'Preparing Documents',
  'Ready to Apply',
  'Applied',
  'Approved / Rejected',
];

function getStatusBadge(status) {
  switch (status) {
    case 'Eligible':
      return (
        <span className="badge-eligible">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {status}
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
    default:
      return (
        <span className="badge-not-eligible">
          <MinusCircle className="h-3.5 w-3.5" />
          {status}
        </span>
      );
  }
}

export default function SavedSchemes() {
  const navigate = useNavigate();
  const {
    savedSchemes,
    savedSchemeMeta,
    updateSavedSchemeMeta,
    toggleSaveScheme,
    clearSavedSchemes,
  } = useApp();

  return (
    <AppLayout
      title="Saved Schemes"
      subtitle="Track your application progress, personal notes, deadlines, and verification status for shortlisted schemes."
    >
      {savedSchemes.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No Saved Schemes Yet"
          description="Browse scheme recommendations and click Save on programs you want to review later."
          actionLabel="Explore Recommended Schemes"
          onAction={() => navigate('/recommendations')}
        />
      ) : (
        <div className="space-y-5">
          {/* Tracking Disclosure */}
          <div className="gov-info-banner">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E91]" />
            <p className="text-xs leading-relaxed text-[#243447]">
              <strong>User-Managed Application Tracker:</strong> Progress stages and personal notes
              below are self-managed by you for personal organization and do not represent verified
              government application outcomes. Always check official portal dashboards for live
              application status.
            </p>
          </div>

          {/* Header row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE3EA] pb-4">
            <p className="text-sm text-[#64748B]">
              You have <strong className="text-[#243447]">{savedSchemes.length}</strong> saved{' '}
              {savedSchemes.length === 1 ? 'scheme' : 'schemes'}
            </p>
            <button
              type="button"
              onClick={clearSavedSchemes}
              className="inline-flex items-center gap-1.5 rounded border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Saved List
            </button>
          </div>

          {/* Scheme list */}
          <div className="grid gap-4">
            {savedSchemes.map((scheme) => {
              const meta = savedSchemeMeta[scheme.id] || { status: 'Saved', notes: '' };

              return (
                <div
                  key={scheme.id}
                  className="gov-card space-y-4 p-5 transition-shadow duration-200 hover:shadow-card-hover sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1 space-y-2">
                      {/* Badges */}
                      <div className="flex flex-wrap items-center gap-2">
                        {scheme.isDemoData ? (
                          <span className="badge-demo">Demo Entry</span>
                        ) : (
                          <span className="badge-verified">
                            <ShieldCheck className="h-3 w-3" />
                            Verified Official {scheme.lastVerified ? `· ${scheme.lastVerified}` : ''}
                          </span>
                        )}
                        {getStatusBadge(scheme.matchInfo.eligibilityStatus)}
                        <span className="rounded bg-[#EAF3FA] px-2.5 py-0.5 text-xs font-semibold text-[#1B5E91]">
                          {scheme.matchInfo.matchScore}% Match
                        </span>
                      </div>

                      {/* Name */}
                      <h2 className="text-base font-bold text-[#123B63] sm:text-lg">
                        {scheme.name}
                      </h2>

                      {/* Meta info */}
                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#64748B]">
                        <span className="flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 text-[#1B5E91]" />
                          {scheme.department}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <IndianRupee className="h-3.5 w-3.5 text-[#138808]" />
                          {scheme.financialBenefits?.summary}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#F28C28]" />
                          Deadline: {scheme.applicationDeadline || 'Open / Rolling (Verify on Portal)'}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex shrink-0 items-center gap-2.5">
                      <Link to={`/schemes/${scheme.id}`} className="btn-gov-primary">
                        View Details
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleSaveScheme(scheme.id)}
                        className="inline-flex items-center gap-1.5 rounded border border-[#DCE3EA] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#64748B] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remove ${scheme.name} from saved schemes`}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  </div>

                  {/* Progress Tracker & Personal Notes */}
                  <div className="grid gap-4 border-t border-[#DCE3EA] pt-4 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <label
                        htmlFor={`status-${scheme.id}`}
                        className="block text-xs font-semibold text-[#123B63]"
                      >
                        My Application Progress (User-Managed)
                      </label>
                      <select
                        id={`status-${scheme.id}`}
                        value={meta.status}
                        onChange={(e) =>
                          updateSavedSchemeMeta(scheme.id, { status: e.target.value })
                        }
                        className="gov-select mt-1.5 text-xs"
                      >
                        {TRACKING_STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-7">
                      <label
                        htmlFor={`notes-${scheme.id}`}
                        className="block text-xs font-semibold text-[#123B63]"
                      >
                        Personal Notes &amp; Document Checklist Reminders
                      </label>
                      <input
                        id={`notes-${scheme.id}`}
                        type="text"
                        value={meta.notes || ''}
                        onChange={(e) =>
                          updateSavedSchemeMeta(scheme.id, { notes: e.target.value })
                        }
                        placeholder="e.g., Need DPR quotation from machinery vendor before applying..."
                        className="gov-input mt-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
