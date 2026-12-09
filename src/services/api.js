import axios from 'axios';
import { DEMO_SCHEMES } from '../data/schemes';
import { getEnrichedSchemes } from '../utils/eligibility';

/**
 * Frontend API Service Layer
 * ------------------------------------------------------------
 * Prepared for future backend integration.
 * Set VITE_USE_LIVE_API=true and configure VITE_API_BASE_URL
 * when connecting the actual backend server.
 */

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:5000';
const USE_LIVE_API = import.meta.env?.VITE_USE_LIVE_API === 'true';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('udyamsetu_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage access issues
  }
  return config;
});

export const API_ENDPOINTS = {
  REGISTER: '/api/auth/register',
  LOGIN: '/api/auth/login',
  LOGOUT: '/api/auth/logout',
  EXPORT_DATA: '/api/auth/export',
  DELETE_ACCOUNT: '/api/auth/account',
  PROFILE: '/api/profile',
  SCHEMES: '/api/schemes',
  SCHEME_BY_ID: (id) => `/api/schemes/${id}`,
  SCHEME_REPORT: (id) => `/api/schemes/${id}/report`,
  RECOMMENDATIONS: '/api/recommendations',
  RECOMMENDATION_HISTORY: '/api/recommendations/history',
  SAVED: '/api/saved',
  SAVED_BY_ID: (schemeId) => `/api/saved/${schemeId}`,
  ASSISTANT_CHAT: '/api/assistant/chat',
};

export const schemeApi = {
  /**
   * POST /api/auth/register
   */
  async register(payload) {
    if (USE_LIVE_API) {
      const { data } = await apiClient.post(API_ENDPOINTS.REGISTER, payload);
      return data;
    }

    return {
      mode: 'frontend-simulation',
      user: {
        id: `demo-user-${Date.now()}`,
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
      },
      message: 'Account created in frontend demo state.',
    };
  },

  /**
   * POST /api/auth/login
   */
  async login(payload) {
    if (USE_LIVE_API) {
      const { data } = await apiClient.post(API_ENDPOINTS.LOGIN, payload);
      return data;
    }

    return {
      mode: 'frontend-simulation',
      user: {
        email: payload.email,
      },
      message: 'Logged in using simulated frontend session.',
    };
  },

  /**
   * POST /api/profile
   */
  async saveProfile(profilePayload) {
    if (USE_LIVE_API) {
      const { data } = await apiClient.post(API_ENDPOINTS.PROFILE, profilePayload);
      return data;
    }

    return {
      mode: 'frontend-simulation',
      profile: profilePayload,
      savedAt: new Date().toISOString(),
    };
  },

  /**
   * GET /api/schemes
   */
  async getSchemes() {
    if (USE_LIVE_API) {
      const { data } = await apiClient.get(API_ENDPOINTS.SCHEMES);
      return data;
    }

    return {
      mode: 'frontend-demo-data',
      schemes: DEMO_SCHEMES,
    };
  },

  /**
   * POST /api/recommendations
   */
  async getRecommendations(profile) {
    if (USE_LIVE_API) {
      const { data } = await apiClient.post(API_ENDPOINTS.RECOMMENDATIONS, { profile });
      return data;
    }

    const recommendations = getEnrichedSchemes(DEMO_SCHEMES, profile).sort(
      (a, b) => b.matchInfo.matchScore - a.matchInfo.matchScore
    );

    return {
      mode: 'frontend-rule-simulation',
      recommendations,
    };
  },

  /**
   * GET /api/schemes/:id
   */
  async getSchemeById(id) {
    if (USE_LIVE_API) {
      const { data } = await apiClient.get(API_ENDPOINTS.SCHEME_BY_ID(id));
      return data;
    }

    const scheme = DEMO_SCHEMES.find((item) => item.id === id) || null;
    return {
      mode: 'frontend-demo-data',
      scheme,
    };
  },

  async reportScheme(id, payload) {
    if (USE_LIVE_API) {
      const { data } = await apiClient.post(API_ENDPOINTS.SCHEME_REPORT(id), payload);
      return data;
    }
    return { mode: 'frontend-local', message: 'Report recorded locally.' };
  },

  async getSavedSchemes() {
    if (USE_LIVE_API) {
      const { data } = await apiClient.get(API_ENDPOINTS.SAVED);
      return data;
    }
    return { mode: 'frontend-local', savedSchemes: [] };
  },

  async updateSavedScheme(schemeId, payload) {
    if (USE_LIVE_API) {
      const { data } = await apiClient.patch(API_ENDPOINTS.SAVED_BY_ID(schemeId), payload);
      return data;
    }
    return { mode: 'frontend-local', savedScheme: { schemeId, ...payload } };
  },

  async deleteAccount() {
    if (USE_LIVE_API) {
      const { data } = await apiClient.delete(API_ENDPOINTS.DELETE_ACCOUNT);
      return data;
    }
    return { mode: 'frontend-local', message: 'Account cleared locally.' };
  },
};

