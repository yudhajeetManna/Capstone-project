import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Info, Lock, Mail } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useApp } from '../context/AppContext';
import { schemeApi } from '../services/api';
import udyamSetuLogo from '../assets/udyamsetu-logo.png';

export default function Login() {
  const navigate = useNavigate();
  const { loginUser, loginDemoEntrepreneur, notify } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [forgotOpen, setForgotOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await schemeApi.login({ email: email.trim(), password, rememberMe });
      const res = loginUser({ email: email.trim(), password });
      if (!res.ok) {
        setErrors({ form: res.error });
        return;
      }
      navigate('/dashboard');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = () => {
    loginDemoEntrepreneur();
    navigate('/dashboard');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA]">
      <Navbar />

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6" id="main-content">
        <div className="w-full max-w-md space-y-5">

          {/* Demo Notice */}
          <div className="gov-info-banner">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E91]" />
            <p className="text-xs">
              <strong>Frontend Demo Simulation:</strong> Login uses local browser state only.
              No backend authentication server is connected at this stage.
            </p>
          </div>

          {/* Card */}
          <div className="gov-card overflow-hidden">
            {/* Card Header */}
            <div className="border-b border-[#DCE3EA] bg-[#123B63] px-6 py-6 text-center">
              <div className="tricolor-bar mb-5" />
              <div className="mb-3 flex justify-center">
                <div className="inline-flex items-center justify-center rounded-gov-lg bg-white px-4 py-2 shadow-sm">
                  <img
                    src={udyamSetuLogo}
                    alt="UdyamSetu — AI-Powered Scheme Discovery Platform"
                    className="h-11 w-auto object-contain"
                  />
                </div>
              </div>
              <h1 className="text-xl font-bold text-white">Sign In to UdyamSetu</h1>
              <p className="mt-1 text-sm text-blue-200">
                Connecting Entrepreneurs with Government Opportunities
              </p>
            </div>

            <div className="p-6 sm:p-8">
              {/* Form error */}
              {errors.form && (
                <div
                  role="alert"
                  className="gov-error-banner mb-5"
                >
                  <span>{errors.form}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* Email */}
                <div>
                  <label htmlFor="login-email" className="gov-label">
                    Email Address <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className={`gov-input pl-10 ${errors.email ? 'border-red-400 focus:ring-red-200' : ''}`}
                      aria-describedby={errors.email ? 'login-email-error' : undefined}
                      aria-invalid={!!errors.email}
                    />
                  </div>
                  {errors.email && (
                    <p id="login-email-error" className="mt-1 text-xs text-red-600" role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="login-password" className="gov-label">
                    Password <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className={`gov-input pl-10 pr-10 ${errors.password ? 'border-red-400 focus:ring-red-200' : ''}`}
                      aria-describedby={errors.password ? 'login-password-error' : undefined}
                      aria-invalid={!!errors.password}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-gov p-1 text-[#64748B] hover:text-[#243447]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p id="login-password-error" className="mt-1 text-xs text-red-600" role="alert">
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Remember Me / Forgot */}
                <div className="flex items-center justify-between text-xs">
                  <label className="flex cursor-pointer items-center gap-2 text-[#243447]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#DCE3EA] accent-[#123B63]"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen((p) => !p);
                      notify('Password reset is simulated in this frontend prototype.', 'info');
                    }}
                    className="font-semibold text-[#1B5E91] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                {forgotOpen && (
                  <div className="rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] p-3 text-xs text-[#64748B]">
                    In this frontend prototype, password recovery emails are not sent. You can
                    register a new demo account or load the sample entrepreneur profile below.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gov-primary w-full py-3"
                >
                  {submitting ? 'Signing In…' : 'Sign In'}
                </button>
              </form>

              {/* Divider */}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#DCE3EA]" />
                <span className="text-xs font-semibold text-[#64748B]">OR</span>
                <div className="h-px flex-1 bg-[#DCE3EA]" />
              </div>

              {/* Demo Login */}
              <button
                type="button"
                onClick={handleDemoLogin}
                className="btn-gov-outline w-full border-[#1B5E91]/40 text-[#1B5E91] hover:bg-[#EAF3FA]"
              >
                Continue with Demo Entrepreneur Account
              </button>

              <p className="mt-6 text-center text-sm text-[#64748B]">
                New to UdyamSetu?{' '}
                <Link to="/register" className="font-semibold text-[#123B63] hover:underline">
                  Create a Free Account
                </Link>
              </p>
            </div>
          </div>

          {/* Footer note */}
          <p className="text-center text-[11px] text-[#64748B]">
            UdyamSetu is an independent academic prototype. Not affiliated with any government department.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
