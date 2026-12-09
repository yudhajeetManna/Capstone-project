import { Link } from 'react-router-dom';
import {
  Mail,
  MapPin,
  ExternalLink,
  ShieldAlert,
  X,
  Phone,
  ArrowRight,
  Info,
} from 'lucide-react';
import { useState } from 'react';
import udyamSetuLogo from '../assets/udyamsetu-logo.png';

const LEGAL_MODALS = {
  privacy: {
    title: 'Privacy Policy — Educational Prototype',
    body: 'UdyamSetu stores form inputs and saved scheme preferences locally in your browser (localStorage) for interactive demonstration only. No personal data is transmitted to external servers. Users should not enter sensitive identifiers such as Aadhaar, PAN, or bank account numbers in this prototype.',
  },
  terms: {
    title: 'Terms & Conditions — Educational Prototype',
    body: 'UdyamSetu (Connecting Entrepreneurs with Government Opportunities) is an independent academic frontend prototype for AI-Driven Scheme Matching for Marginalized Entrepreneurs. It is not affiliated with any government ministry or department. All scheme data shown is illustrative and does not constitute official legal, financial, or government advice.',
  },
  disclaimer: {
    title: 'Disclaimer — Important Notice',
    body: 'This platform is an independent student project and is NOT an official government website. It is not affiliated with the Government of India, any state government, or any government department. Always verify active eligibility rules, benefits, and application procedures directly on official .gov.in portals before submitting applications.',
  },
};

const QUICK_LINKS = [
  { label: 'Explore Schemes', to: '/recommendations' },
  { label: 'Check Eligibility', to: '/profile' },
  { label: 'User Dashboard', to: '/dashboard' },
  { label: 'AI Scheme Assistant', to: '/assistant' },
  { label: 'Register / Login', to: '/register' },
  { label: 'Saved Schemes', to: '/saved' },
];

const GOV_PORTALS = [
  { label: 'National Portal of India', href: 'https://www.india.gov.in' },
  { label: 'MyScheme Portal', href: 'https://www.myscheme.gov.in' },
  { label: 'Digital India', href: 'https://www.digitalindia.gov.in' },
  { label: 'Udyam Registration', href: 'https://udyamregistration.gov.in' },
  { label: 'Startup India', href: 'https://www.startupindia.gov.in' },
];

export default function Footer() {
  const [modalKey, setModalKey] = useState(null);
  const activeModal = modalKey ? LEGAL_MODALS[modalKey] : null;

  return (
    <footer className="bg-[#0C2C4A] text-slate-300">
      {/* Tricolor accent */}
      <div className="tricolor-bar-thick" />

      {/* Top section */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">

          {/* ── Brand Column ── */}
          <div className="space-y-4 lg:col-span-1">
            <Link
              to="/"
              className="inline-flex rounded-gov-lg bg-white px-3.5 py-2.5 shadow-sm transition-opacity hover:opacity-95"
            >
              <img
                src={udyamSetuLogo}
                alt="UdyamSetu — Connecting Entrepreneurs with Government Opportunities"
                className="h-12 w-auto object-contain"
              />
            </Link>

            <p className="text-xs leading-relaxed text-slate-400">
              Connecting Entrepreneurs with Government Opportunities — an independent academic
              frontend prototype to simplify government scheme discovery and eligibility checking for
              marginalized entrepreneurs across India.
            </p>

            <div className="rounded-gov border border-[#F28C28]/30 bg-[#F28C28]/10 px-3 py-2.5 text-[11px] leading-relaxed text-[#F28C28]">
              <strong className="block mb-0.5">⚠ NOT an Official Government Website</strong>
              For educational &amp; demonstration purposes only.
            </div>
          </div>

          {/* ── Quick Links ── */}
          <div>
            <h3 className="mb-4 border-b border-white/10 pb-2 text-sm font-bold text-white">
              Quick Links
            </h3>
            <ul className="space-y-2 text-xs">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="flex items-center gap-1.5 text-slate-400 transition-colors hover:text-white"
                  >
                    <ArrowRight className="h-3 w-3 shrink-0 text-[#F28C28]" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* ── Official Government Portals ── */}
          <div>
            <h3 className="mb-4 border-b border-white/10 pb-2 text-sm font-bold text-white">
              Official Government Portals
            </h3>
            <ul className="space-y-2 text-xs">
              {GOV_PORTALS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-slate-400 transition-colors hover:text-white"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#1B5E91]" />
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-slate-500">
              External government portals. UdyamSetu is not affiliated with these sites.
            </p>
          </div>

          {/* ── Project Info ── */}
          <div>
            <h3 className="mb-4 border-b border-white/10 pb-2 text-sm font-bold text-white">
              About This Project
            </h3>
            <ul className="space-y-3 text-xs text-slate-400">
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F28C28]" />
                <span>Academic Demo — No Real Contact</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#138808]" />
                <span>Capstone Project · Frontend Prototype</span>
              </li>
              <li className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B5E91]" />
                <span>Built with React + Tailwind CSS + GSAP</span>
              </li>
            </ul>

            <div className="mt-4 space-y-1.5 text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Legal</p>
              {[
                { key: 'privacy', label: 'Privacy Policy' },
                { key: 'terms', label: 'Terms & Conditions' },
                { key: 'disclaimer', label: 'Important Disclaimer' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setModalKey(item.key)}
                  className="block text-left text-slate-400 transition-colors hover:text-white hover:underline"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom Bar ── */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-5 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#F28C28]" />
            <span className="text-[11px] text-slate-500">
              UdyamSetu is an independent academic prototype. Not affiliated with or endorsed
              by any government body. Always verify scheme details on official portals.
            </span>
          </div>
          <span className="shrink-0 text-[11px] text-slate-600">
            © {new Date().getFullYear()} UdyamSetu · Capstone Project
          </span>
        </div>
      </div>

      {/* ── Legal Modal ── */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div className="w-full max-w-md overflow-hidden rounded-gov-xl border border-[#DCE3EA] bg-white shadow-xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#DCE3EA] bg-[#123B63] px-5 py-4">
              <h4 id="modal-title" className="text-sm font-bold text-white leading-snug">
                {activeModal.title}
              </h4>
              <button
                type="button"
                onClick={() => setModalKey(null)}
                className="shrink-0 rounded-gov p-1 text-blue-200 hover:bg-white/10 hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {/* Modal Body */}
            <div className="px-5 py-5">
              <p className="text-sm leading-relaxed text-[#64748B]">{activeModal.body}</p>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setModalKey(null)}
                  className="btn-gov-primary"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
