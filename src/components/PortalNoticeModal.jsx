import { AlertTriangle, CheckCircle2, ExternalLink, Globe, ShieldCheck, X } from 'lucide-react';

export default function PortalNoticeModal({ isOpen, onClose, scheme }) {
  if (!isOpen || !scheme) return null;

  const targetUrl = scheme.officialPortalDirectory || 'https://www.india.gov.in';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-modal-title"
    >
      <div className="w-full max-w-lg rounded border border-[#DCE3EA] bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#DCE3EA] bg-[#F5F7FA] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded bg-[#E8F5E9] p-2 text-[#138808]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 id="portal-modal-title" className="text-base font-bold text-[#123B63]">
                External Government Portal Redirect
              </h2>
              <p className="text-xs text-[#64748B]">
                {scheme.lastVerified ? `Verified Official Source · ${scheme.lastVerified}` : 'Official Scheme Record'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1.5 text-[#64748B] hover:bg-[#DCE3EA] hover:text-[#243447]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-sm leading-relaxed text-[#243447]">
          <p>
            You are about to visit the official government website for:
          </p>
          <div className="rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-3.5">
            <p className="font-bold text-[#123B63]">{scheme.name}</p>
            <p className="mt-1 text-xs text-[#64748B]">{scheme.department}</p>
          </div>

          <div className="rounded-gov border border-[#A5D6A7] bg-[#E8F5E9] p-3 text-xs text-[#138808]">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Verified Government Application Portal</span>
            </div>
            <p className="mt-1 text-[#243447] break-all font-mono">
              {targetUrl}
            </p>
          </div>

          {scheme.sourceUrl && (
            <div className="text-xs text-[#64748B]">
              <span>Official Guidelines & Notification Source: </span>
              <a
                href={scheme.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#1B5E91] underline hover:text-[#123B63] break-all"
              >
                {scheme.sourceUrl}
              </a>
            </div>
          )}

          <div className="gov-warning-banner">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97320]" />
            <p className="text-xs">
              Always verify that you are on an official <strong>.gov.in</strong> or <strong>.nic.in</strong> portal
              before submitting sensitive KYC documents, personal details, or fee payments.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-[#DCE3EA] px-5 py-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-gov-outline">
            Stay on Platform
          </button>
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="btn-gov-primary"
          >
            Proceed to Official Portal
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
