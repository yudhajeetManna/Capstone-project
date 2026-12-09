import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Info, Lock, Mail, Phone, User } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useApp } from '../context/AppContext';
import { schemeApi } from '../services/api';
import udyamSetuLogo from '../assets/udyamsetu-logo.png';

function FieldError({ msg }) {
  return msg ? (
    <p className="mt-1 text-xs text-red-600" role="alert">
      {msg}
    </p>
  ) : null;
}

export default function Register() {
  const navigate = useNavigate();
  const { registerUser } = useApp();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [successDone, setSuccessDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2)
      nextErrors.fullName = 'Please enter your full name (minimum 2 characters).';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      nextErrors.email = 'Please enter a valid email address.';
    const digits = form.phone.replace(/\D/g, '');
    if (!form.phone.trim() || digits.length < 10 || digits.length > 12)
      nextErrors.phone = 'Enter a valid 10-digit mobile number.';
    if (!form.password || form.password.length < 6)
      nextErrors.password = 'Password must be at least 6 characters.';
    if (!form.confirmPassword || form.confirmPassword !== form.password)
      nextErrors.confirmPassword = 'Passwords do not match.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await schemeApi.register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      const res = registerUser({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      if (!res.ok) {
        setErrors({ form: res.error });
        return;
      }
      setSuccessDone(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA]">
      <Navbar />

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6" id="main-content">
        <div className="w-full max-w-lg space-y-5">

          {/* Notice */}
          <div className="gov-info-banner">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E91]" />
            <p className="text-xs">
              <strong>Simulated Registration:</strong> Account creation is stored in local browser
              state only. No real backend or encrypted database is active.
            </p>
          </div>

          <div className="gov-card overflow-hidden">
            {successDone ? (
              /* ── Success State ── */
              <div className="p-8 text-center">
                <div className="tricolor-bar mb-6" />
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F5E9]">
                  <CheckCircle2 className="h-9 w-9 text-[#138808]" />
                </div>
                <h1 className="text-2xl font-bold text-[#123B63]">Registration Successful</h1>
                <p className="mt-3 text-sm text-[#64748B]">
                  Welcome, <strong className="text-[#243447]">{form.fullName}</strong>! Your demo
                  account has been initialized. Next, complete your entrepreneur profile to receive
                  personalized scheme recommendations.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={() => navigate('/profile')}
                    className="btn-gov-primary px-6"
                  >
                    Complete Entrepreneur Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="btn-gov-outline px-6"
                  >
                    Go to Dashboard
                  </button>
                </div>
              </div>
            ) : (
              /* ── Registration Form ── */
              <>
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
                  <h1 className="text-xl font-bold text-white">Create Your Account</h1>
                  <p className="mt-1 text-sm text-blue-200">
                    Register to discover government schemes tailored to your business
                  </p>
                </div>

                {/* Simple Progress Indicator */}
                <div className="border-b border-[#DCE3EA] bg-white px-6 py-3.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="flex items-center gap-1.5 text-[#123B63]">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#123B63] text-[10px] font-bold text-white">
                        1
                      </span>
                      Account Registration
                    </span>
                    <span className="h-px flex-1 mx-2 bg-[#DCE3EA]" />
                    <span className="flex items-center gap-1.5 text-[#64748B]">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#DCE3EA] bg-[#F5F7FA] text-[10px] font-bold text-[#64748B]">
                        2
                      </span>
                      <span className="hidden sm:inline">Business Profile</span>
                    </span>
                    <span className="h-px flex-1 mx-2 bg-[#DCE3EA]" />
                    <span className="flex items-center gap-1.5 text-[#64748B]">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#DCE3EA] bg-[#F5F7FA] text-[10px] font-bold text-[#64748B]">
                        3
                      </span>
                      <span className="hidden sm:inline">Scheme Matching</span>
                    </span>
                  </div>
                </div>

                {/* Required note */}
                <div className="border-b border-[#DCE3EA] bg-[#F8FAFB] px-6 py-2 text-xs text-[#64748B]">
                  Fields marked with <span className="font-semibold text-red-600">*</span> are required
                </div>

                <div className="p-6 sm:p-8">
                  {errors.form && (
                    <div role="alert" className="gov-error-banner mb-5">
                      <span>{errors.form}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    {/* Full Name */}
                    <div>
                      <label htmlFor="reg-name" className="gov-label">
                        Full Name <span className="text-red-600">*</span>
                        <span className="gov-label-hint">(as per official records)</span>
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                        <input
                          id="reg-name"
                          type="text"
                          value={form.fullName}
                          onChange={(e) => handleChange('fullName', e.target.value)}
                          placeholder="Enter your full name"
                          autoComplete="name"
                          className={`gov-input pl-10 ${errors.fullName ? 'border-red-400' : ''}`}
                          aria-invalid={!!errors.fullName}
                        />
                      </div>
                      <FieldError msg={errors.fullName} />
                    </div>

                    {/* Email + Phone */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="reg-email" className="gov-label">
                          Email Address <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                          <input
                            id="reg-email"
                            type="email"
                            value={form.email}
                            onChange={(e) => handleChange('email', e.target.value)}
                            placeholder="you@example.com"
                            autoComplete="email"
                            className={`gov-input pl-10 ${errors.email ? 'border-red-400' : ''}`}
                            aria-invalid={!!errors.email}
                          />
                        </div>
                        <FieldError msg={errors.email} />
                      </div>

                      <div>
                        <label htmlFor="reg-phone" className="gov-label">
                          Mobile Number <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                          <input
                            id="reg-phone"
                            type="tel"
                            value={form.phone}
                            onChange={(e) => handleChange('phone', e.target.value)}
                            placeholder="10-digit mobile number"
                            autoComplete="tel"
                            className={`gov-input pl-10 ${errors.phone ? 'border-red-400' : ''}`}
                            aria-invalid={!!errors.phone}
                          />
                        </div>
                        <FieldError msg={errors.phone} />
                      </div>
                    </div>

                    {/* Password */}
                    <div>
                      <label htmlFor="reg-password" className="gov-label">
                        Password <span className="text-red-600">*</span>
                        <span className="gov-label-hint">(minimum 6 characters)</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                        <input
                          id="reg-password"
                          type={showPassword ? 'text' : 'password'}
                          value={form.password}
                          onChange={(e) => handleChange('password', e.target.value)}
                          placeholder="Minimum 6 characters"
                          autoComplete="new-password"
                          className={`gov-input pl-10 pr-10 ${errors.password ? 'border-red-400' : ''}`}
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
                      <FieldError msg={errors.password} />
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label htmlFor="reg-confirm" className="gov-label">
                        Confirm Password <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                        <input
                          id="reg-confirm"
                          type={showConfirm ? 'text' : 'password'}
                          value={form.confirmPassword}
                          onChange={(e) => handleChange('confirmPassword', e.target.value)}
                          placeholder="Re-enter your password"
                          autoComplete="new-password"
                          className={`gov-input pl-10 pr-10 ${errors.confirmPassword ? 'border-red-400' : ''}`}
                          aria-invalid={!!errors.confirmPassword}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm((p) => !p)}
                          aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-gov p-1 text-[#64748B] hover:text-[#243447]"
                        >
                          {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <FieldError msg={errors.confirmPassword} />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-gov-primary w-full py-3"
                    >
                      {submitting ? 'Creating Account…' : 'Create Account'}
                    </button>
                  </form>

                  <p className="mt-6 text-center text-sm text-[#64748B]">
                    Already have an account?{' '}
                    <Link to="/login" className="font-semibold text-[#123B63] hover:underline">
                      Sign In Here
                    </Link>
                  </p>
                </div>
              </>
            )}
          </div>

          <p className="text-center text-[11px] text-[#64748B]">
            UdyamSetu is an independent academic prototype. Not affiliated with any government department.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
