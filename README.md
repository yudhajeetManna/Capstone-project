# SchemeSetu — AI-Driven Scheme Matching for Marginalized Entrepreneurs (Frontend)

A modern, responsive React frontend prototype designed to help marginalized and aspiring entrepreneurs discover relevant government schemes, subsidies, grants, loans, and financial assistance programs.

> **Prototype Disclaimer:** This repository implements **only the frontend** using illustrative demo scheme records, deterministic client-side matching rules, and simulated authentication/assistant interactions. Always verify active scheme details, eligibility criteria, and official URLs on authorized government portals before applying.

---

## Features Implemented

- **Landing Page (`/`)**: Responsive navigation bar, hero overview with custom illustration, clearly labeled demo platform statistics, 4-step workflow guide, featured demo schemes, and footer with policy/disclaimer modals.
- **Simulated Authentication (`/login`, `/register`)**: Client-side validated Login and Registration forms with password visibility toggles, 1-click demo entrepreneur profile loader, and session state persisted in `localStorage`.
- **4-Step Entrepreneur Profile (`/profile`)**: Progress-tracked multi-step wizard collecting Personal Information, Business Information, Financial Requirements, and Profile Review before navigating to the Dashboard.
- **User Dashboard (`/dashboard`)**: Personalized greeting, summary cards (Recommended, Saved, Eligible, Profile Completion), Recharts coverage overview chart, recently viewed schemes, demo scheme updates, and responsive sidebar navigation.
- **Scheme Recommendations (`/recommendations`)**: Real-time search, multi-criteria filtering (state, business sector, beneficiary category, assistance type, business stage), sorting, loading skeleton states, and transparent tooltips noting simulated match scores.
- **Scheme Details (`/schemes/:id`)**: Complete 10-section breakdown (overview, department, objectives, beneficiaries, eligibility criteria, financial benefits, required documents, application steps, conditions, and safe portal redirect notice modal).
- **Saved Schemes (`/saved`)**: Shortlist management persisted in `localStorage`.
- **Scheme Assistant (`/assistant`)**: Chatbot-style Q&A interface with suggested questions and deterministic mock guidance grounded in the demo dataset.
- **User Settings (`/settings`)**: Editable profile defaults, matching preferences, UI language demonstration selector (English / Hindi / Punjabi), notification toggles, and workspace reset controls.

---

## Tech Stack

- **React 18** + **Vite**
- **JavaScript (JSX)**
- **Tailwind CSS**
- **React Router DOM**
- **Lucide React** (icons)
- **Recharts** (dashboard bar chart)
- **Axios** (prepared API client in `src/services/api.js`)

---

## Folder Structure

```text
├── public/
│   └── assets/
│       └── hero-illustration.svg
├── src/
│   ├── assets/
│   │   └── logo.svg
│   ├── components/
│   │   ├── AppLayout.jsx
│   │   ├── ChatMessage.jsx
│   │   ├── EmptyState.jsx
│   │   ├── FilterPanel.jsx
│   │   ├── Footer.jsx
│   │   ├── Navbar.jsx
│   │   ├── PortalNoticeModal.jsx
│   │   ├── SchemeCard.jsx
│   │   ├── SearchBar.jsx
│   │   ├── Sidebar.jsx
│   │   ├── StatCard.jsx
│   │   └── ToastContainer.jsx
│   ├── context/
│   │   └── AppContext.jsx
│   ├── data/
│   │   └── schemes.js
│   ├── hooks/
│   │   └── useSchemeFilters.js
│   ├── pages/
│   │   ├── Assistant.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── Profile.jsx
│   │   ├── Recommendations.jsx
│   │   ├── Register.jsx
│   │   ├── SavedSchemes.jsx
│   │   ├── SchemeDetails.jsx
│   │   └── Settings.jsx
│   ├── services/
│   │   └── api.js
│   ├── utils/
│   │   ├── assistantMock.js
│   │   └── eligibility.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

---

## Getting Started Locally

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm**

### Installation & Run Commands

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Build for production
npm run build

# 4. Preview production build locally
npm run preview
```

---

## Backend Integration Preparation

API interactions are isolated inside `src/services/api.js` using an Axios client configured for the following placeholder endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/profile`
- `GET /api/schemes`
- `POST /api/recommendations`
- `GET /api/schemes/:id`

To switch from local demo mock data to a live backend server once developed, set the following environment variables in `.env`:

```env
VITE_USE_LIVE_API=true
VITE_API_BASE_URL=http://localhost:5000
```

