import { Component, useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import FloatingAssistant from './components/FloatingAssistant';
import ToastContainer from './components/ToastContainer';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Dashboard from './pages/Dashboard';
import Recommendations from './pages/Recommendations';
import SchemeDetails from './pages/SchemeDetails';
import SavedSchemes from './pages/SavedSchemes';
import Assistant from './pages/Assistant';
import Settings from './pages/Settings';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      setTimeout(() => {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FA] px-4 text-center">
      <div className="gov-card max-w-md border-t-4 border-t-[#123B63] p-8">
        <span className="text-xs font-bold uppercase tracking-wider text-[#1B5E91]">Error 404</span>
        <h1 className="mt-2 text-2xl font-bold text-[#123B63]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          The page you requested does not exist in this portal.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/" className="btn-gov-primary">
            Go to Home
          </Link>
          <Link to="/recommendations" className="btn-gov-outline">
            Explore Schemes
          </Link>
        </div>
      </div>
    </div>
  );
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FA] px-4 text-center">
          <div className="gov-card max-w-md border-t-4 border-t-[#123B63] p-8">
            <h1 className="text-xl font-bold text-[#123B63]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#64748B]">
              A rendering error occurred. Resetting your browser session data usually resolves this.
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem('schemesetu_demo_state_v1');
                } catch {
                  // ignore
                }
                window.location.href = '/';
              }}
              className="btn-gov-primary mt-5"
            >
              Reset Session &amp; Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/schemes/:id" element={<SchemeDetails />} />
            <Route path="/saved" element={<SavedSchemes />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <FloatingAssistant />
          <ToastContainer />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
