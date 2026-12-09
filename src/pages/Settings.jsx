import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Download,
  Globe,
  Info,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ASSISTANCE_TYPES, BUSINESS_SECTORS, INDIAN_STATES } from '../data/schemes';
import { getConfiguredGeminiKey, setConfiguredGeminiKey } from '../services/schemeExplainer';

const LANGUAGES = [
  { code: 'English', label: 'English', native: 'English' },
  { code: 'Hindi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'Punjabi', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
];

function SectionCard({ icon: Icon, title, children }) {
  return (
    <div className="gov-card p-5 sm:p-6">
      <div className="mb-4 border-b border-[#DCE3EA] pb-3">
        <div className="gov-section-header flex items-center gap-2">
          <Icon className="h-4 w-4 text-[#1B5E91]" />
          <h2 className="text-base font-bold text-[#123B63]">{title}</h2>
        </div>
      </div>
      {children}
    </div>
  );
}

export default function Settings() {
  const {
    user,
    profile,
    settings,
    updateProfile,
    updateSettings,
    resetDemoWorkspace,
    exportUserData,
    deleteUserAccount,
    notify,
  } = useApp();

  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDownloadData = () => {
    const data = exportUserData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `udyamsetu-user-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Downloaded your UdyamSetu profile and saved scheme data.', 'success');
  };

  const [personalForm, setPersonalForm] = useState({
    fullName: profile.fullName || user.fullName || '',
    state: profile.state || '',
    district: profile.district || '',
  });

  const [passwordForm, setPasswordForm] = useState({ current: '', next: '' });
  const [geminiKey, setGeminiKey] = useState(() => getConfiguredGeminiKey());

  const handleSaveGeminiKey = (e) => {
    e.preventDefault();
    setConfiguredGeminiKey(geminiKey);
    notify(
      geminiKey.trim()
        ? 'Gemini API key saved locally. Live LLM explanations with grounding guardrail enabled.'
        : 'Gemini API key cleared. Using deterministic zero-hallucination engine.',
      'success'
    );
  };

  const handleSavePersonal = (e) => {
    e.preventDefault();
    updateProfile({
      ...profile,
      fullName: personalForm.fullName.trim(),
      state: personalForm.state,
      district: personalForm.district.trim(),
    });
  };

  const handlePasswordDemo = (e) => {
    e.preventDefault();
    if (!passwordForm.current || passwordForm.next.length < 6) {
      notify('Enter current password and a new password (min 6 characters).', 'error');
      return;
    }
    setPasswordForm({ current: '', next: '' });
    notify('Password update simulated in frontend demo mode.', 'success');
  };

  return (
    <AppLayout
      title="Settings"
      subtitle="Manage personal defaults, language preview, notification preferences, and demo workspace."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-7">

          {/* Personal Info */}
          <SectionCard icon={User} title="Personal Information">
            <form onSubmit={handleSavePersonal} className="space-y-4">
              <div>
                <label htmlFor="set-name" className="gov-label">Display Name</label>
                <input
                  id="set-name"
                  type="text"
                  value={personalForm.fullName}
                  onChange={(e) => setPersonalForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="Your full name"
                  className="gov-input"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="set-state" className="gov-label">Default State</label>
                  <select
                    id="set-state"
                    value={personalForm.state}
                    onChange={(e) => setPersonalForm((p) => ({ ...p, state: e.target.value }))}
                    className="gov-select"
                  >
                    <option value="">Select state</option>
                    {INDIAN_STATES.filter((s) => s !== 'All India').map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="set-district" className="gov-label">District</label>
                  <input
                    id="set-district"
                    type="text"
                    value={personalForm.district}
                    onChange={(e) => setPersonalForm((p) => ({ ...p, district: e.target.value }))}
                    placeholder="Your district"
                    className="gov-input"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button type="submit" className="btn-gov-primary">
                  <Save className="h-4 w-4" />
                  Save Personal Info
                </button>
              </div>
            </form>
          </SectionCard>

          {/* Profile Preferences */}
          <SectionCard icon={Sliders} title="Profile & Matching Preferences">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pref-sector" className="gov-label">Default Sector Filter</label>
                  <select
                    id="pref-sector"
                    value={settings.preferredSector}
                    onChange={(e) => updateSettings({ preferredSector: e.target.value })}
                    className="gov-select"
                  >
                    <option value="">All Sectors</option>
                    {BUSINESS_SECTORS.map((sec) => (
                      <option key={sec} value={sec}>{sec}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="pref-assist" className="gov-label">Default Assistance Filter</label>
                  <select
                    id="pref-assist"
                    value={settings.preferredAssistance}
                    onChange={(e) => updateSettings({ preferredAssistance: e.target.value })}
                    className="gov-select"
                  >
                    <option value="">All Assistance Types</option>
                    {ASSISTANCE_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded border border-[#DCE3EA] bg-[#F5F7FA] p-3.5">
                <div>
                  <span className="block text-sm font-semibold text-[#243447]">
                    Show Match Breakdown on Scheme Details
                  </span>
                  <span className="text-xs text-[#64748B]">
                    Display matched factors and unmet rules on scheme pages.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showMatchBreakdown}
                  onChange={(e) => updateSettings({ showMatchBreakdown: e.target.checked })}
                  className="h-4 w-4 rounded border-[#DCE3EA] accent-[#123B63]"
                />
              </label>
            </div>
          </SectionCard>

          {/* Account Settings */}
          <SectionCard icon={Shield} title="Account Settings (Demo)">
            <form onSubmit={handlePasswordDemo} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cur-pass" className="gov-label">Current Password</label>
                <input
                  id="cur-pass"
                  type="password"
                  value={passwordForm.current}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, current: e.target.value }))}
                  placeholder="••••••••"
                  className="gov-input"
                />
              </div>
              <div>
                <label htmlFor="new-pass" className="gov-label">New Password</label>
                <input
                  id="new-pass"
                  type="password"
                  value={passwordForm.next}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, next: e.target.value }))}
                  placeholder="Min 6 characters"
                  className="gov-input"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 sm:col-span-2">
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className="btn-gov-outline">
                    Update Password (Simulated)
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadData}
                    className="btn-gov-outline"
                  >
                    <Download className="h-3.5 w-3.5 text-[#1B5E91]" />
                    Download My Data
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={resetDemoWorkspace}
                    className="inline-flex items-center gap-1.5 rounded border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Demo Data
                  </button>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 rounded border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Account
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 rounded border border-red-400 bg-red-50 px-3 py-1.5">
                      <span className="text-xs font-semibold text-red-700">Confirm delete?</span>
                      <button
                        type="button"
                        onClick={() => {
                          deleteUserAccount();
                          setConfirmDelete(false);
                        }}
                        className="rounded bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-700"
                      >
                        Yes, Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="text-xs font-semibold text-[#64748B] hover:underline"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </form>
          </SectionCard>

          {/* AI / LLM Explanation Settings */}
          <SectionCard icon={Sparkles} title="AI Scheme Explanation (LLM & Guardrails)">
            <div className="gov-info-banner mb-4">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E91]" />
              <p className="text-xs">
                By default, explanations run on a <strong>deterministic grounded engine</strong> with
                zero hallucination. Optionally add a Gemini API key (stored only in your browser) to
                enable live LLM natural-language explanations verified by our anti-hallucination
                guardrail.
              </p>
            </div>
            <form onSubmit={handleSaveGeminiKey} className="space-y-3">
              <div>
                <label htmlFor="gemini-key" className="gov-label">
                  Gemini API Key (Optional)
                </label>
                <input
                  id="gemini-key"
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="AIza..."
                  className="gov-input"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button type="submit" className="btn-gov-primary text-xs py-2 px-4">
                  <Save className="h-3.5 w-3.5" />
                  Save AI Key
                </button>
                {geminiKey && (
                  <button
                    type="button"
                    onClick={() => {
                      setGeminiKey('');
                      setConfiguredGeminiKey('');
                      notify('Cleared Gemini API key.', 'info');
                    }}
                    className="btn-gov-outline text-xs py-2 px-3"
                  >
                    Clear Key
                  </button>
                )}
              </div>
            </form>
          </SectionCard>
        </div>

        {/* Right column */}
        <div className="space-y-6 lg:col-span-5">

          {/* Language Selection */}
          <SectionCard icon={Globe} title="Language Selection">
            <div className="gov-info-banner mb-4">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E91]" />
              <p className="text-xs">
                UI demonstration only — full multilingual translation will be integrated in a future release.
              </p>
            </div>

            <div className="space-y-2.5">
              {LANGUAGES.map((lang) => {
                const selected = settings.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => updateSettings({ language: lang.code })}
                    className={`flex w-full items-center justify-between rounded border px-4 py-3 text-left transition-colors ${
                      selected
                        ? 'border-[#1B5E91] bg-[#EAF3FA] text-[#123B63]'
                        : 'border-[#DCE3EA] bg-white text-[#243447] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <div>
                      <span className="block text-sm font-semibold">{lang.label}</span>
                      <span className="block text-xs text-[#64748B]">{lang.native}</span>
                    </div>
                    {selected && <CheckCircle2 className="h-4 w-4 text-[#138808]" />}
                  </button>
                );
              })}
            </div>

            {settings.language !== 'English' && (
              <div className="gov-info-banner mt-3">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B5E91]" />
                <p className="text-xs">
                  Selected <strong>{settings.language}</strong> as preferred UI language. Interface
                  text remains in English until translation packs are integrated.
                </p>
              </div>
            )}
          </SectionCard>

          {/* Notification Preferences */}
          <SectionCard icon={Bell} title="Notification Preferences">
            <div className="space-y-3">
              {[
                {
                  key: 'emailNotifications',
                  label: 'New Matching Scheme Alerts',
                  desc: 'Receive simulated alerts when relevant schemes are added.',
                },
                {
                  key: 'deadlineAlerts',
                  label: 'Application Deadline Reminders',
                  desc: 'Get notified ahead of closing dates for saved schemes.',
                },
                {
                  key: 'weeklyDigest',
                  label: 'Weekly MSME Support Digest',
                  desc: 'Summary of documentation guides and regional opportunities.',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-start justify-between gap-3 rounded border border-[#DCE3EA] bg-[#F5F7FA] p-3.5"
                >
                  <div>
                    <span className="block text-sm font-semibold text-[#243447]">{item.label}</span>
                    <span className="mt-0.5 block text-xs text-[#64748B]">{item.desc}</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[item.key])}
                    onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
                    className="mt-1 h-4 w-4 rounded border-[#DCE3EA] accent-[#123B63]"
                  />
                </label>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </AppLayout>
  );
}
