import { useState } from 'react';
import { Menu, Sparkles, Home, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useApp } from '../context/AppContext';
import udyamSetuEmblem from '../assets/udyamsetu-emblem.png';

export default function AppLayout({ title, subtitle, children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
const { user, loginDemoEntrepreneur, displayName } = useApp();

return (
  <div className="flex min-h-screen overflow-x-hidden bg-[#F5F7FA]">
    <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

    <div className="flex min-w-0 flex-1 flex-col">
      {/* ── App Top Bar ── */}
      <header className="sticky top-0 z-30 border-b border-[#DCE3EA] bg-white shadow-card">
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Left: mobile toggle + page title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="shrink-0 rounded-gov border border-[#DCE3EA] p-2 text-[#243447] hover:bg-[#EAF3FA] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Logo — visible only on mobile */}
            <Link to="/" className="flex items-center gap-2 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-gov border border-[#DCE3EA] bg-white p-1 shadow-sm">
                <img src={udyamSetuEmblem} alt="UdyamSetu" className="h-7 w-7 object-contain" />
              </div>
            </Link>

            <div className="min-w-0">
              {title && (
                <h1 className="truncate text-base font-bold tracking-tight text-[#123B63] sm:text-lg">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="truncate text-xs text-[#64748B]">{subtitle}</p>
              )}
            </div>
          </div>

          {/* Right: actions */}
          <div className="flex shrink-0 items-center gap-2">
            {!user.isAuthenticated && (
              <button
                type="button"
                onClick={loginDemoEntrepreneur}
                className="hidden items-center gap-1.5 rounded-gov border border-[#1B5E91]/30 bg-[#EAF3FA] px-3 py-1.5 text-xs font-semibold text-[#1B5E91] transition-colors hover:bg-[#D6E9F7] sm:inline-flex"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Demo Profile
              </button>
            )}

            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-gov border border-[#DCE3EA] px-3 py-1.5 text-xs font-semibold text-[#243447] transition-colors hover:bg-[#F5F7FA]"
            >
              <Home className="h-3.5 w-3.5 text-[#1B5E91]" />
              <span className="hidden sm:inline">Public Home</span>
            </Link>
          </div>
        </div>

        {/* Tricolor strip at bottom of header */}
        <div className="tricolor-bar" />
      </header>

      {/* ── Main Content ── */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
      >
        {children}
      </main>

      {/* ── App Footer Strip ── */}
      <div className="border-t border-[#DCE3EA] bg-white px-4 py-3 sm:px-6">
        <p className="text-center text-[11px] text-[#64748B]">
          UdyamSetu is an independent academic prototype.
          {' '}
          <Link to="/" className="font-semibold text-[#1B5E91] hover:underline">
            Public Home
          </Link>
          {' · '}
          <a
            href="https://www.myscheme.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#1B5E91] hover:underline"
          >
            MyScheme.gov.in ↗
          </a>
        </p>
      </div>
    </div>
  </div>
);
}
