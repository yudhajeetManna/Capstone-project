import {
  Bookmark,
  Bot,
  Compass,
  LayoutDashboard,
  LogOut,
  Settings,
  UserCheck,
  LogIn,
  X,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import udyamSetuLogo from '../assets/udyamsetu-logo.png';
import { useApp } from '../context/AppContext';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Profile', to: '/profile', icon: UserCheck },
  { label: 'Find Schemes', to: '/recommendations', icon: Compass },
  { label: 'Saved Schemes', to: '/saved', icon: Bookmark },
  { label: 'AI Assistant', to: '/assistant', icon: Bot },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, displayName, savedSchemeIds, profileCompletion, logoutUser } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    onClose?.();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-[#123B63]">
      {/* ── Brand Header ── */}
      <div className="border-b border-white/10">
        <div className="flex items-center justify-between gap-2 px-4 py-3.5">
          <Link
            to="/"
            onClick={onClose}
            className="flex min-w-0 flex-1 items-center justify-center rounded-gov-lg bg-white px-2.5 py-1.5 shadow-sm no-underline transition-opacity hover:opacity-95"
          >
            <img
              src={udyamSetuLogo}
              alt="UdyamSetu — AI-Powered Scheme Discovery Platform"
              className="h-10 w-auto max-w-full object-contain"
            />
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-gov p-1.5 text-blue-300 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="tricolor-bar" />
      </div>

      {/* ── User Summary Tile ── */}
      <div className="px-4 pt-4 pb-3">
        <div className="rounded-gov-lg border border-white/10 bg-[#1B5E91]/30 p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-bold text-white">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{displayName}</p>
              <p className="truncate text-xs text-blue-200">
                {user.isAuthenticated ? (user.email || 'Demo Session Active') : 'Guest Preview Mode'}
              </p>
            </div>
          </div>

          {/* Profile Completion */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-blue-200">
              <span>Profile Completion</span>
              <span className="font-bold text-white">{profileCompletion.percentage}%</span>
            </div>
            <div className="gov-progress-bar bg-white/15">
              <div
                className="gov-progress-fill"
                style={{ width: `${profileCompletion.percentage}%` }}
              />
            </div>
          </div>

          {profileCompletion.percentage < 100 && (
            <Link
              to="/profile"
              onClick={onClose}
              className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-[#F28C28] hover:text-orange-300"
            >
              <span>Complete your profile</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto px-3 pb-3" aria-label="Application navigation">
        <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-blue-400">
          Navigation
        </p>
        <ul className="space-y-0.5" role="list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-gov px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'border-l-[3px] border-[#F28C28] bg-white/15 pl-[13px] font-semibold text-white'
                        : 'text-blue-100 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.to === '/saved' && savedSchemeIds.length > 0 && (
                    <span className="rounded-full bg-[#F28C28] px-2 py-0.5 text-[11px] font-bold text-white">
                      {savedSchemeIds.length}
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* ── Bottom: Disclaimer + Logout ── */}
      <div className="border-t border-white/10 px-3 py-3">
        <div className="mb-2 flex items-center gap-2 rounded-gov bg-white/5 px-3 py-2">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#F28C28]" />
          <p className="text-[10px] leading-tight text-blue-300">
            Independent Academic Prototype — Not an Official Gov. Website
          </p>
        </div>

        {user.isAuthenticated ? (
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-gov px-3.5 py-2.5 text-sm font-medium text-blue-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        ) : (
          <Link
            to="/login"
            onClick={onClose}
            className="flex w-full items-center gap-3 rounded-gov px-3.5 py-2.5 text-sm font-medium text-blue-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign In (Demo)</span>
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block" aria-label="Main sidebar">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] overflow-y-auto">
            <SidebarContent />
          </div>
        </div>
      )}
    </>
  );
}
