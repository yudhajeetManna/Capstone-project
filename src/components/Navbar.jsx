import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Globe,
  Eye,
  Volume2,
  LogIn,
  UserPlus,
  Home,
  Info,
  Search,
  HelpCircle,
  CheckCircle2,
  LayoutDashboard,
} from 'lucide-react';
import udyamSetuLogo from '../assets/udyamsetu-logo.png';
import udyamSetuEmblem from '../assets/udyamsetu-emblem.png';
import { useApp } from '../context/AppContext';

const NAV_LINKS = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'About Us', to: '/#about-us', isHash: true, icon: Info },
  { label: 'Explore Schemes', to: '/recommendations', icon: Search },
  { label: 'Eligibility Checker', to: '/profile', icon: CheckCircle2 },
  { label: 'How It Works', to: '/#how-it-works', isHash: true, icon: Info },
  { label: 'Help & Support', to: '/assistant', icon: HelpCircle },
];

const LANGUAGES = [
  { code: 'English', label: 'English' },
  { code: 'हिंदी', label: 'हिंदी' },
  { code: 'ਪੰਜਾਬੀ', label: 'ਪੰਜਾਬੀ' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeLang, setActiveLang] = useState('English');
  const { user, settings, updateSettings, notify } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleLangChange = (lang) => {
    setActiveLang(lang);
    updateSettings({ language: lang });
    notify(`Language preference set to ${lang}. Full translation will be enabled after backend integration.`, 'info');
  };

  return (
    <header className={`sticky top-0 z-50 transition-shadow duration-200 ${scrolled ? 'shadow-header' : ''}`}>
      <a href="#main-content" className="skip-to-main">Skip to main content</a>

      {/* ── TOP UTILITY BAR ──────────────────────────── */}
      <div className="bg-[#0C2C4A]">
        <div className="flex w-full items-center justify-between px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-300">
              Government Services Assistance Platform
            </span>
            <span className="hidden text-slate-600 sm:inline">|</span>
            <span className="hidden text-xs font-semibold text-[#F28C28] sm:inline">
              Independent Educational Project
            </span>
          </div>

          <div className="hidden items-center gap-5 sm:flex">
            <button
              type="button"
              onClick={() => notify('Screen reader guidance: Tab through navigation using keyboard.', 'info')}
              className="flex items-center gap-1.5 text-xs text-slate-300 transition-colors hover:text-white"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Screen Reader Access
            </button>
            <button
              type="button"
              onClick={() => notify('High contrast mode will be available in the next release.', 'info')}
              className="flex items-center gap-1.5 text-xs text-slate-300 transition-colors hover:text-white"
            >
              <Eye className="h-3.5 w-3.5" />
              Accessibility
            </button>
            <div className="flex items-center gap-1 text-xs text-slate-300">
              <Globe className="h-3.5 w-3.5" />
              {LANGUAGES.map((lang, idx) => (
                <span key={lang.code} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => handleLangChange(lang.code)}
                    className={`transition-colors hover:text-white ${
                      activeLang === lang.code ? 'font-semibold text-[#F28C28]' : ''
                    }`}
                  >
                    {lang.label}
                  </button>
                  {idx < LANGUAGES.length - 1 && <span className="mx-1.5 text-slate-600">|</span>}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── MAIN HEADER BRAND BAR ─────────────────────── */}
      <div className="border-b border-[#DCE3EA] bg-white">
        <div className="flex w-full items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
          {/* Logo + Brand */}
          <Link to="/" className="flex items-center no-underline">
            <img
              src={udyamSetuLogo}
              alt="UdyamSetu — Connecting Entrepreneurs with Government Opportunities (AI-Powered Scheme Discovery Platform)"
              className="h-12 w-auto object-contain object-left sm:h-14 lg:h-[72px]"
            />
          </Link>

          {/* Auth Buttons — Desktop */}
          <div className="hidden items-center gap-2.5 md:flex">
            {user.isAuthenticated ? (
              <Link to="/dashboard" className="btn-gov-primary">
                <LayoutDashboard className="h-4 w-4" />
                My Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-gov-outline">
                  <LogIn className="h-4 w-4" />
                  Login
                </Link>
                <Link to="/register" className="btn-gov-primary">
                  <UserPlus className="h-4 w-4" />
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="rounded-gov border border-[#DCE3EA] p-2 text-[#123B63] hover:bg-[#EAF3FA] md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* ── NAVY NAVIGATION BAR — Desktop ─────────────── */}
      <nav
        className="hidden bg-[#123B63] md:block"
        aria-label="Primary navigation"
        id="main-nav"
      >
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <ul className="flex" role="list">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.to === '/'
                  ? location.pathname === '/'
                  : !item.isHash && location.pathname.startsWith(item.to);

              const baseClass =
                'flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium text-slate-100 transition-colors duration-150 hover:bg-[#1B5E91] hover:text-white whitespace-nowrap';
              const activeClass = 'bg-[#1B5E91] text-white border-b-2 border-[#F28C28]';

              return (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className={`${baseClass} ${isActive ? activeClass : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* ── MOBILE DRAWER ─────────────────────────────── */}
      {mobileOpen && (
        <div
          id="mobile-nav"
          className="fixed inset-0 z-40 md:hidden"
          aria-modal="true"
          role="dialog"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <div className="absolute right-0 top-0 h-full w-80 max-w-full bg-white shadow-xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-[#DCE3EA] bg-[#123B63] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-gov-lg bg-white p-1 shadow-sm">
                  <img src={udyamSetuEmblem} alt="" className="h-8 w-8 object-contain" />
                </div>
                <div>
                  <span className="block text-sm font-bold leading-tight text-white">UdyamSetu</span>
                  <span className="block text-[10px] font-semibold text-[#F28C28]">AI-Powered Scheme Discovery</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-gov p-1.5 text-blue-200 hover:bg-white/10 hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 px-4">
              {/* Language */}
              <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-[#DCE3EA] pb-4">
                <Globe className="h-4 w-4 text-[#64748B]" />
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleLangChange(lang.code)}
                    className={`rounded-gov px-2.5 py-1 text-xs font-medium transition-colors ${
                      activeLang === lang.code
                        ? 'bg-[#123B63] text-white'
                        : 'border border-[#DCE3EA] text-[#64748B] hover:bg-[#EAF3FA]'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>

              {/* Nav Links */}
              <ul className="space-y-0.5" role="list">
                {NAV_LINKS.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.to === '/'
                      ? location.pathname === '/'
                      : !item.isHash && location.pathname.startsWith(item.to);

                  return (
                    <li key={item.label}>
                      <Link
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 rounded-gov px-3.5 py-3 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-[#EAF3FA] font-semibold text-[#123B63]'
                            : 'text-[#243447] hover:bg-[#EAF3FA] hover:text-[#123B63]'
                        }`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <Icon className="h-4 w-4 shrink-0 text-[#1B5E91]" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {/* Auth Actions */}
              <div className="mt-5 flex flex-col gap-2.5 border-t border-[#DCE3EA] pt-4">
                {user.isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="btn-gov-primary w-full justify-center"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    My Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="btn-gov-secondary w-full justify-center"
                    >
                      <LogIn className="h-4 w-4" />
                      Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="btn-gov-primary w-full justify-center"
                    >
                      <UserPlus className="h-4 w-4" />
                      Register
                    </Link>
                  </>
                )}
              </div>

              {/* Accessibility shortcuts */}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#DCE3EA] pt-4">
                <button
                  type="button"
                  onClick={() => notify('Screen reader guidance: Tab through navigation using keyboard.', 'info')}
                  className="flex items-center gap-1.5 rounded-gov border border-[#DCE3EA] px-2.5 py-1.5 text-xs text-[#64748B] hover:bg-[#F5F7FA]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Screen Reader
                </button>
                <button
                  type="button"
                  onClick={() => notify('High contrast mode will be available in the next release.', 'info')}
                  className="flex items-center gap-1.5 rounded-gov border border-[#DCE3EA] px-2.5 py-1.5 text-xs text-[#64748B] hover:bg-[#F5F7FA]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Accessibility
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
