import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_SCHEMES } from '../data/schemes';
import { calculateProfileCompletion, getEnrichedSchemes } from '../utils/eligibility';

const STORAGE_KEY = 'schemesetu_demo_state_v1';

const DEFAULT_PROFILE = {
  fullName: '',
  age: '',
  gender: '',
  state: '',
  district: '',
  socialCategory: '',
  incomeRange: '',
  businessName: '',
  businessType: '',
  businessSector: '',
  registrationStatus: '',
  udyamStatus: '',
  businessStage: '',
  annualTurnover: '',
  requiredFunding: '',
  fundingPurpose: '',
  assistanceType: '',
  ownershipDetails: '',
  certificates: [],
  availableDocuments: [],
};

const DEFAULT_SETTINGS = {
  language: 'English',
  emailNotifications: true,
  deadlineAlerts: true,
  weeklyDigest: false,
  showMatchBreakdown: true,
  preferredSector: '',
  preferredAssistance: '',
};

const INITIAL_USER = {
  isAuthenticated: false,
  fullName: '',
  email: '',
  phone: '',
};

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const persisted = useMemo(() => loadPersistedState(), []);

  const [user, setUser] = useState(persisted?.user || INITIAL_USER);
  const [registeredAccounts, setRegisteredAccounts] = useState(
    persisted?.registeredAccounts || []
  );
  const [profile, setProfile] = useState(persisted?.profile || DEFAULT_PROFILE);
  const [savedSchemeIds, setSavedSchemeIds] = useState(persisted?.savedSchemeIds || []);
  const [savedSchemeMeta, setSavedSchemeMeta] = useState(persisted?.savedSchemeMeta || {});
  const [recentlyViewedIds, setRecentlyViewedIds] = useState(persisted?.recentlyViewedIds || []);
  const [recommendationHistory, setRecommendationHistory] = useState(
    persisted?.recommendationHistory || []
  );
  const [reportedIssues, setReportedIssues] = useState(persisted?.reportedIssues || []);
  const [settings, setSettings] = useState(persisted?.settings || DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user,
          registeredAccounts,
          profile,
          savedSchemeIds,
          savedSchemeMeta,
          recentlyViewedIds,
          recommendationHistory,
          reportedIssues,
          settings,
        })
      );
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [
    user,
    registeredAccounts,
    profile,
    savedSchemeIds,
    savedSchemeMeta,
    recentlyViewedIds,
    recommendationHistory,
    reportedIssues,
    settings,
  ]);

  const notify = (message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  };

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const registerUser = ({ fullName, email, phone, password }) => {
    const existing = registeredAccounts.find(
      (acc) => acc.email.toLowerCase() === email.toLowerCase()
    );
    if (existing) {
      return { ok: false, error: 'An account with this email is already registered in demo state.' };
    }

    const newAccount = { fullName, email, phone, password };
    setRegisteredAccounts((prev) => [...prev, newAccount]);
    setUser({ isAuthenticated: true, fullName, email, phone });
    setProfile((prev) => ({
      ...prev,
      fullName: prev.fullName || fullName,
    }));
    notify('Demo registration successful! Complete your entrepreneur profile next.', 'success');
    return { ok: true };
  };

  const loginUser = ({ email, password }) => {
    const matched = registeredAccounts.find(
      (acc) => acc.email.toLowerCase() === email.toLowerCase()
    );

    if (matched && matched.password !== password) {
      return { ok: false, error: 'Incorrect password for this registered demo email.' };
    }

    const resolvedName = matched?.fullName || profile.fullName || email.split('@')[0] || 'Entrepreneur';
    setUser({
      isAuthenticated: true,
      fullName: resolvedName,
      email,
      phone: matched?.phone || '',
    });
    notify(`Signed in as ${resolvedName} (frontend demo session).`, 'success');
    return { ok: true };
  };

  const loginDemoEntrepreneur = () => {
    const demoProfile = {
      fullName: 'Asha Devi',
      age: '29',
      gender: 'Female',
      state: 'Maharashtra',
      district: 'Pune',
      socialCategory: 'Women-Led / Special Category',
      incomeRange: '₹1.5 Lakh – ₹3 Lakh',
      businessName: 'Sahyadri Millet Foods',
      businessType: 'Sole Proprietorship',
      businessSector: 'Food Processing',
      registrationStatus: 'Udyam / MSME Registered',
      businessStage: 'Startup',
      requiredFunding: '₹5 Lakh – ₹10 Lakh',
      fundingPurpose: 'Machinery & Equipment',
      assistanceType: 'Subsidy',
    };

    setUser({
      isAuthenticated: true,
      fullName: demoProfile.fullName,
      email: 'asha.demo@entrepreneur.example',
      phone: '9876543210',
    });
    setProfile(demoProfile);
    if (savedSchemeIds.length === 0) {
      setSavedSchemeIds(['pmegp', 'stand-up-india']);
    }
    notify('Loaded sample entrepreneur demo profile.', 'success');
  };

  const logoutUser = () => {
    setUser(INITIAL_USER);
    notify('Signed out of demo session.', 'info');
  };

  const recordRecommendationSnapshot = (nextProfile) => {
    const evaluated = getEnrichedSchemes(DEMO_SCHEMES, nextProfile).sort(
      (a, b) => b.matchInfo.matchScore - a.matchInfo.matchScore
    );
    const eligibleCount = evaluated.filter(
      (s) => s.matchInfo.eligibilityStatus === 'Eligible'
    ).length;
    const potentialCount = evaluated.filter(
      (s) =>
        s.matchInfo.eligibilityStatus === 'Potential Match' ||
        s.matchInfo.eligibilityStatus === 'Partially Eligible'
    ).length;
    const entry = {
      id: `rec-${Date.now()}`,
      timestamp: new Date().toISOString(),
      profileSummary: [
        nextProfile.state || 'All States',
        nextProfile.businessSector || 'Any Sector',
        nextProfile.businessStage || 'Any Stage',
      ].join(' · '),
      eligibleCount,
      potentialCount,
      topSchemeIds: evaluated.slice(0, 3).map((s) => s.id),
    };
    setRecommendationHistory((prev) => [entry, ...prev].slice(0, 10));
  };

  const updateProfile = (newProfile, { silent = false } = {}) => {
    setProfile(newProfile);
    if (newProfile.fullName) {
      setUser((prev) => ({ ...prev, fullName: newProfile.fullName }));
    }
    recordRecommendationSnapshot(newProfile);
    if (!silent) {
      notify('Entrepreneur profile updated! Recommendations refreshed.', 'success');
    }
  };

  const updateSavedSchemeMeta = (schemeId, partial) => {
    setSavedSchemeMeta((prev) => ({
      ...prev,
      [schemeId]: {
        status: prev[schemeId]?.status || 'Saved',
        notes: prev[schemeId]?.notes || '',
        ...partial,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const reportSchemeIssue = (schemeId, reason, details = '') => {
    const entry = {
      id: `rep-${Date.now()}`,
      schemeId,
      reason,
      details,
      reportedAt: new Date().toISOString(),
    };
    setReportedIssues((prev) => [entry, ...prev].slice(0, 20));
    notify('Thank you! Scheme correction report recorded for verification.', 'success');
  };

  const exportUserData = () => {
    return {
      exportedAt: new Date().toISOString(),
      user: { fullName: user.fullName, email: user.email, phone: user.phone },
      profile,
      savedSchemes: savedSchemeIds.map((id) => ({
        schemeId: id,
        tracking: savedSchemeMeta[id] || { status: 'Saved', notes: '' },
      })),
      recommendationHistory,
      settings,
    };
  };

  const deleteUserAccount = () => {
    if (user.email) {
      setRegisteredAccounts((prev) =>
        prev.filter((acc) => acc.email.toLowerCase() !== user.email.toLowerCase())
      );
    }
    setUser(INITIAL_USER);
    setProfile(DEFAULT_PROFILE);
    setSavedSchemeIds([]);
    setSavedSchemeMeta({});
    setRecentlyViewedIds([]);
    setRecommendationHistory([]);
    setReportedIssues([]);
    setSettings(DEFAULT_SETTINGS);
    notify('Account and personal data deleted from this browser.', 'info');
  };

  const toggleSaveScheme = (schemeId) => {
    setSavedSchemeIds((prev) => {
      const exists = prev.includes(schemeId);
      if (exists) {
        notify('Removed scheme from Saved Schemes.', 'info');
        return prev.filter((id) => id !== schemeId);
      }
      notify('Scheme saved to your shortlist.', 'success');
      return [...prev, schemeId];
    });
  };

  const markRecentlyViewed = (schemeId) => {
    setRecentlyViewedIds((prev) => [schemeId, ...prev.filter((id) => id !== schemeId)].slice(0, 4));
  };

  const clearSavedSchemes = () => {
    setSavedSchemeIds([]);
    notify('Cleared all saved schemes.', 'info');
  };

  const updateSettings = (partial) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    notify('Preferences saved.', 'success');
  };

  const resetDemoWorkspace = () => {
    setProfile(DEFAULT_PROFILE);
    setSavedSchemeIds([]);
    setRecentlyViewedIds([]);
    setSettings(DEFAULT_SETTINGS);
    notify('Reset profile and saved demo workspace data.', 'info');
  };

  const enrichedSchemes = useMemo(
    () =>
      getEnrichedSchemes(DEMO_SCHEMES, profile).sort(
        (a, b) => b.matchInfo.matchScore - a.matchInfo.matchScore
      ),
    [profile]
  );

  const profileCompletion = useMemo(() => calculateProfileCompletion(profile), [profile]);

  const savedSchemes = useMemo(
    () => enrichedSchemes.filter((scheme) => savedSchemeIds.includes(scheme.id)),
    [enrichedSchemes, savedSchemeIds]
  );

  const recentlyViewedSchemes = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => enrichedSchemes.find((s) => s.id === id))
        .filter(Boolean),
    [enrichedSchemes, recentlyViewedIds]
  );

  const displayName = profile.fullName?.trim() || user.fullName?.trim() || 'Entrepreneur';

  const value = {
    user,
    displayName,
    profile,
    profileCompletion,
    enrichedSchemes,
    savedSchemeIds,
    savedSchemeMeta,
    savedSchemes,
    recentlyViewedSchemes,
    recommendationHistory,
    reportedIssues,
    settings,
    toasts,
    notify,
    dismissToast,
    registerUser,
    loginUser,
    loginDemoEntrepreneur,
    logoutUser,
    updateProfile,
    toggleSaveScheme,
    updateSavedSchemeMeta,
    markRecentlyViewed,
    clearSavedSchemes,
    reportSchemeIssue,
    exportUserData,
    deleteUserAccount,
    updateSettings,
    resetDemoWorkspace,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}

