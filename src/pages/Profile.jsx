import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Edit3,
  IndianRupee,
  ShieldCheck,
  User,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import {
  ASSISTANCE_TYPES,
  BUSINESS_SECTORS,
  BUSINESS_STAGES,
  FUNDING_BRACKETS,
  INCOME_RANGES,
  INDIAN_STATES,
} from '../data/schemes';
import { schemeApi } from '../services/api';

const STEPS = [
  { id: 1, title: 'Personal Details', icon: User },
  { id: 2, title: 'Business Information', icon: Briefcase },
  { id: 3, title: 'Financial Requirements', icon: IndianRupee },
  { id: 4, title: 'Review and Submit', icon: CheckCircle2 },
];

const BUSINESS_TYPES = [
  'Sole Proprietorship',
  'Partnership',
  'Self-Help Group (SHG) / Cooperative',
  'Private Limited / LLP',
  'Unregistered Micro-Enterprise',
];

const REGISTRATION_STATUSES = [
  'Not Registered Yet',
  'Udyam / MSME Registered',
  'Shop & Establishment Act',
  'Startup India / DPIIT',
  'Other Registration',
];

const SOCIAL_CATEGORIES = [
  'Prefer not to specify',
  'General',
  'Women-Led / Special Category',
  'OBC',
  'SC',
  'ST',
  'Minority',
  'Persons with Disabilities (PwD)',
  'Rural / First-Time Entrepreneur',
];

const FUNDING_PURPOSES = [
  'Business Setup / Seed Capital',
  'Machinery & Equipment Purchase',
  'Working Capital & Inventory',
  'Business Expansion & Scaling',
  'Skill Training & Certification',
  'Digital / Technology Upgrade',
];

const UDYAM_STATUSES = [
  'Registered',
  'Applied / In Progress',
  'Not Registered',
];

const TURNOVER_RANGES = [
  'Not Yet Operational',
  'Up to ₹10 Lakh',
  '₹10 Lakh – ₹1 Crore',
  'Above ₹1 Crore',
];

const OWNERSHIP_OPTIONS = [
  'Individual / Sole Owner',
  'Women-Led (≥51% stake)',
  'SC/ST-Led (≥51% stake)',
  'Joint / Partnership',
  'SHG / Cooperative',
];

const CERTIFICATE_OPTIONS = [
  'SC/ST Caste Certificate',
  'OBC / Minority Certificate',
  'UDID (Disability)',
  'FSSAI Registration',
  'DPIIT Startup Recognition',
];

const DOCUMENT_OPTIONS = [
  'PAN Card',
  'Bank Passbook / Statement',
  'Detailed Project Report (DPR)',
  'Premises Lease / Ownership Proof',
  'Equipment Quotations',
];

export default function Profile() {
  const navigate = useNavigate();
  const { profile, updateProfile, notify } = useApp();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ ...profile });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateStep = (targetStep) => {
    const nextErrors = {};

    if (targetStep === 1) {
      if (!formData.fullName?.trim()) nextErrors.fullName = 'Full name is required.';
      const ageNum = Number(formData.age);
      if (!formData.age) {
        nextErrors.age = 'Age is required.';
      } else if (Number.isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
        nextErrors.age = 'Applicant age must be between 18 and 100.';
      }
      if (!formData.state) nextErrors.state = 'Please select your state or UT.';
      if (!formData.district?.trim()) nextErrors.district = 'District name is required.';
      if (!formData.incomeRange) nextErrors.incomeRange = 'Please select an annual income range.';
    }

    if (targetStep === 2) {
      if (!formData.businessName?.trim()) {
        nextErrors.businessName = 'Business or venture name is required.';
      }
      if (!formData.businessType) nextErrors.businessType = 'Please select your business type.';
      if (!formData.businessSector) nextErrors.businessSector = 'Please select a business sector.';
      if (!formData.registrationStatus) {
        nextErrors.registrationStatus = 'Please select your registration status.';
      }
      if (!formData.businessStage) nextErrors.businessStage = 'Please select your business stage.';
    }

    if (targetStep === 3) {
      if (!formData.requiredFunding) {
        nextErrors.requiredFunding = 'Please select required funding amount range.';
      }
      if (!formData.fundingPurpose) {
        nextErrors.fundingPurpose = 'Please select the primary purpose of funding.';
      }
      if (!formData.assistanceType) {
        nextErrors.assistanceType = 'Please select your preferred assistance type.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) {
      notify('Please complete all required fields before proceeding.', 'error');
      return;
    }
    setStep((prev) => Math.min(4, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProgress = async () => {
    setSubmitting(true);
    try {
      await schemeApi.saveProfile(formData);
      updateProfile(formData, { silent: true });
      notify('Profile progress saved! Unanswered fields remain marked as Unknown.', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleArrayField = (field, item) => {
    const current = Array.isArray(formData[field]) ? formData[field] : [];
    const next = current.includes(item)
      ? current.filter((v) => v !== item)
      : [...current, item];
    handleChange(field, next);
  };

  const handleSubmitProfile = async () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      notify('Some required fields are missing. Please review earlier steps.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await schemeApi.saveProfile(formData);
      updateProfile(formData);
      navigate('/dashboard');
    } finally {
      setSubmitting(false);
    }
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <AppLayout
      title="Entrepreneur Profile"
      subtitle="Provide business and basic eligibility details to personalize scheme recommendations."
    >
      {/* Privacy Notice */}
      <div className="gov-info-banner mb-6">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1B5E91]" />
        <div>
          <strong className="font-semibold text-[#123B63]">Minimal Data Policy:</strong>{' '}
          <span className="text-sm">We only collect details needed to check scheme eligibility.
          Do not enter sensitive personal identifiers such as Aadhaar, PAN, or bank account numbers.</span>
        </div>
      </div>

      {/* Stepper Progress Indicator */}
      <div className="gov-card mb-6 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            const isActive = step === item.id;
            const isCompleted = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id < step) {
                    setErrors({});
                    setStep(item.id);
                  }
                }}
                disabled={item.id > step}
                className={`flex items-center gap-3 rounded-gov-lg border p-3 text-left transition-colors ${
                  isActive
                    ? 'border-[#1B5E91] bg-[#EAF3FA]'
                    : isCompleted
                    ? 'border-[#138808]/30 bg-[#E8F5E9]/60 hover:bg-[#E8F5E9]'
                    : 'border-[#DCE3EA] bg-[#F5F7FA] opacity-60'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-gov ${
                    isActive
                      ? 'bg-[#123B63] text-white'
                      : isCompleted
                      ? 'bg-[#138808] text-white'
                      : 'bg-[#DCE3EA] text-[#64748B]'
                  }`}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#64748B]">
                    Step {item.id} of 4
                  </span>
                  <span className="block truncate text-xs font-bold text-[#243447] sm:text-sm">
                    {item.title}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Form Card */}
      <div className="gov-card p-6 sm:p-8">
        {hasErrors && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-gov border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Please fix the highlighted required fields below before continuing.</span>
          </div>
        )}

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="gov-section-header">
              <h2 className="text-lg font-bold text-[#123B63]">Step 1: Personal Details</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Helps identify state-level programs and targeted beneficiary categories.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="fullName" className="label-text">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleChange('fullName', e.target.value)}
                  placeholder="Enter your full name"
                  className={`input-field ${errors.fullName ? 'border-red-400' : ''}`}
                />
                {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
              </div>

              <div>
                <label htmlFor="age" className="label-text">
                  Age <span className="text-red-500">*</span>
                </label>
                <input
                  id="age"
                  type="number"
                  min="18"
                  max="100"
                  value={formData.age}
                  onChange={(e) => handleChange('age', e.target.value)}
                  placeholder="e.g., 28"
                  className={`input-field ${errors.age ? 'border-red-400' : ''}`}
                />
                {errors.age && <p className="mt-1 text-xs text-red-600">{errors.age}</p>}
              </div>

              <div>
                <label htmlFor="gender" className="label-text">
                  Gender <span className="text-xs font-normal text-[#64748B]">(Optional)</span>
                </label>
                <select
                  id="gender"
                  value={formData.gender}
                  onChange={(e) => handleChange('gender', e.target.value)}
                  className="input-field"
                >
                  <option value="">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-binary / Other">Non-binary / Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="state" className="label-text">
                  State / Union Territory <span className="text-red-500">*</span>
                </label>
                <select
                  id="state"
                  value={formData.state}
                  onChange={(e) => handleChange('state', e.target.value)}
                  className={`input-field ${errors.state ? 'border-red-400' : ''}`}
                >
                  <option value="">Select State / UT</option>
                  {INDIAN_STATES.filter((s) => s !== 'All India').map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {errors.state && <p className="mt-1 text-xs text-red-600">{errors.state}</p>}
              </div>

              <div>
                <label htmlFor="district" className="label-text">
                  District <span className="text-red-500">*</span>
                </label>
                <input
                  id="district"
                  type="text"
                  value={formData.district}
                  onChange={(e) => handleChange('district', e.target.value)}
                  placeholder="e.g., Pune, Ludhiana, Madurai"
                  className={`input-field ${errors.district ? 'border-red-400' : ''}`}
                />
                {errors.district && <p className="mt-1 text-xs text-red-600">{errors.district}</p>}
              </div>

              <div>
                <label htmlFor="socialCategory" className="label-text">
                  Social Category{' '}
                  <span className="text-xs font-normal text-[#64748B]">
                    (Only where relevant to scheme eligibility)
                  </span>
                </label>
                <select
                  id="socialCategory"
                  value={formData.socialCategory}
                  onChange={(e) => handleChange('socialCategory', e.target.value)}
                  className="input-field"
                >
                  <option value="">Select category (optional)</option>
                  {SOCIAL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="incomeRange" className="label-text">
                  Annual Family Income Range <span className="text-red-500">*</span>
                </label>
                <select
                  id="incomeRange"
                  value={formData.incomeRange}
                  onChange={(e) => handleChange('incomeRange', e.target.value)}
                  className={`input-field ${errors.incomeRange ? 'border-red-400' : ''}`}
                >
                  <option value="">Select annual household income range</option>
                  {INCOME_RANGES.map((range) => (
                    <option key={range} value={range}>
                      {range}
                    </option>
                  ))}
                </select>
                {errors.incomeRange && (
                  <p className="mt-1 text-xs text-red-600">{errors.incomeRange}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="gov-section-header">
              <h2 className="text-lg font-bold text-[#123B63]">Step 2: Business Information</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Tell us about your enterprise sector, legal form, and current stage.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="businessName" className="label-text">
                  Business / Venture Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="businessName"
                  type="text"
                  value={formData.businessName}
                  onChange={(e) => handleChange('businessName', e.target.value)}
                  placeholder="e.g., Sahyadri Millet Foods (or Proposed Venture Name)"
                  className={`input-field ${errors.businessName ? 'border-red-400' : ''}`}
                />
                {errors.businessName && (
                  <p className="mt-1 text-xs text-red-600">{errors.businessName}</p>
                )}
              </div>

              <div>
                <label htmlFor="businessType" className="label-text">
                  Business Type <span className="text-red-500">*</span>
                </label>
                <select
                  id="businessType"
                  value={formData.businessType}
                  onChange={(e) => handleChange('businessType', e.target.value)}
                  className={`input-field ${errors.businessType ? 'border-red-400' : ''}`}
                >
                  <option value="">Select business type</option>
                  {BUSINESS_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {errors.businessType && (
                  <p className="mt-1 text-xs text-red-600">{errors.businessType}</p>
                )}
              </div>

              <div>
                <label htmlFor="businessSector" className="label-text">
                  Business Sector <span className="text-red-500">*</span>
                </label>
                <select
                  id="businessSector"
                  value={formData.businessSector}
                  onChange={(e) => handleChange('businessSector', e.target.value)}
                  className={`input-field ${errors.businessSector ? 'border-red-400' : ''}`}
                >
                  <option value="">Select business sector</option>
                  {BUSINESS_SECTORS.map((sector) => (
                    <option key={sector} value={sector}>
                      {sector}
                    </option>
                  ))}
                </select>
                {errors.businessSector && (
                  <p className="mt-1 text-xs text-red-600">{errors.businessSector}</p>
                )}
              </div>

              <div>
                <label htmlFor="registrationStatus" className="label-text">
                  Business Registration Status <span className="text-red-500">*</span>
                </label>
                <select
                  id="registrationStatus"
                  value={formData.registrationStatus}
                  onChange={(e) => handleChange('registrationStatus', e.target.value)}
                  className={`input-field ${errors.registrationStatus ? 'border-red-400' : ''}`}
                >
                  <option value="">Select registration status</option>
                  {REGISTRATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                {errors.registrationStatus && (
                  <p className="mt-1 text-xs text-red-600">{errors.registrationStatus}</p>
                )}
              </div>

              <div>
                <label htmlFor="udyamStatus" className="label-text">
                  Udyam Registration Status
                </label>
                <select
                  id="udyamStatus"
                  value={formData.udyamStatus || ''}
                  onChange={(e) => handleChange('udyamStatus', e.target.value)}
                  className="input-field"
                >
                  <option value="">Select Udyam status (optional)</option>
                  {UDYAM_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="businessStage" className="label-text">
                  Business Stage <span className="text-red-500">*</span>
                </label>
                <select
                  id="businessStage"
                  value={formData.businessStage}
                  onChange={(e) => handleChange('businessStage', e.target.value)}
                  className={`input-field ${errors.businessStage ? 'border-red-400' : ''}`}
                >
                  <option value="">Select business stage</option>
                  {BUSINESS_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
                {errors.businessStage && (
                  <p className="mt-1 text-xs text-red-600">{errors.businessStage}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="gov-section-header">
              <h2 className="text-lg font-bold text-[#123B63]">Step 3: Financial Requirements</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Share your capital requirement and preferred support structure.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="requiredFunding" className="label-text">
                  Required Funding Amount <span className="text-red-500">*</span>
                </label>
                <select
                  id="requiredFunding"
                  value={formData.requiredFunding}
                  onChange={(e) => handleChange('requiredFunding', e.target.value)}
                  className={`input-field ${errors.requiredFunding ? 'border-red-400' : ''}`}
                >
                  <option value="">Select funding range</option>
                  {FUNDING_BRACKETS.map((b) => (
                    <option key={b.label} value={b.label}>
                      {b.label}
                    </option>
                  ))}
                </select>
                {errors.requiredFunding && (
                  <p className="mt-1 text-xs text-red-600">{errors.requiredFunding}</p>
                )}
              </div>

              <div>
                <label htmlFor="fundingPurpose" className="label-text">
                  Purpose of Funding <span className="text-red-500">*</span>
                </label>
                <select
                  id="fundingPurpose"
                  value={formData.fundingPurpose}
                  onChange={(e) => handleChange('fundingPurpose', e.target.value)}
                  className={`input-field ${errors.fundingPurpose ? 'border-red-400' : ''}`}
                >
                  <option value="">Select purpose</option>
                  {FUNDING_PURPOSES.map((purpose) => (
                    <option key={purpose} value={purpose}>
                      {purpose}
                    </option>
                  ))}
                </select>
                {errors.fundingPurpose && (
                  <p className="mt-1 text-xs text-red-600">{errors.fundingPurpose}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="label-text">
                  Preferred Assistance Type <span className="text-red-500">*</span>
                </label>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {ASSISTANCE_TYPES.map((type) => {
                    const selected = formData.assistanceType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleChange('assistanceType', type)}
                        className={`rounded-gov border px-4 py-3 text-left text-sm font-medium transition-colors ${
                          selected
                            ? 'border-[#1B5E91] bg-[#EAF3FA] text-[#123B63] font-semibold'
                            : 'border-[#DCE3EA] bg-white text-[#243447] hover:bg-[#F5F7FA]'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
                {errors.assistanceType && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.assistanceType}</p>
                )}
              </div>

              <div>
                <label htmlFor="annualTurnover" className="label-text">
                  Annual Business Turnover
                </label>
                <select
                  id="annualTurnover"
                  value={formData.annualTurnover || ''}
                  onChange={(e) => handleChange('annualTurnover', e.target.value)}
                  className="input-field"
                >
                  <option value="">Select turnover range (optional)</option>
                  {TURNOVER_RANGES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ownershipDetails" className="label-text">
                  Business Ownership Details
                </label>
                <select
                  id="ownershipDetails"
                  value={formData.ownershipDetails || ''}
                  onChange={(e) => handleChange('ownershipDetails', e.target.value)}
                  className="input-field"
                >
                  <option value="">Select ownership structure (optional)</option>
                  {OWNERSHIP_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <span className="label-text">Relevant Certificates Held (Optional)</span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {CERTIFICATE_OPTIONS.map((cert) => {
                    const active = (formData.certificates || []).includes(cert);
                    return (
                      <button
                        key={cert}
                        type="button"
                        onClick={() => toggleArrayField('certificates', cert)}
                        className={`rounded-gov border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#138808] bg-[#E8F5E9] text-[#138808] font-semibold'
                            : 'border-[#DCE3EA] bg-white text-[#64748B] hover:bg-[#F5F7FA]'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {cert}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <span className="label-text">Available Supporting Documents (Optional)</span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {DOCUMENT_OPTIONS.map((doc) => {
                    const active = (formData.availableDocuments || []).includes(doc);
                    return (
                      <button
                        key={doc}
                        type="button"
                        onClick={() => toggleArrayField('availableDocuments', doc)}
                        className={`rounded-gov border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#1B5E91] bg-[#EAF3FA] text-[#123B63] font-semibold'
                            : 'border-[#DCE3EA] bg-white text-[#64748B] hover:bg-[#F5F7FA]'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {doc}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-[#64748B]">
                  Note: We never ask for or store Aadhaar numbers or sensitive identity document files.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="gov-section-header">
              <h2 className="text-lg font-bold text-[#123B63]">Step 4: Review and Submit</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Verify your details before submitting to view personalized scheme recommendations.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {/* Personal Card */}
              <div className="rounded-gov-lg border border-[#DCE3EA] bg-[#F5F7FA] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[#DCE3EA] pb-2">
                  <h3 className="text-sm font-bold text-[#123B63]">Personal Details</h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E91] hover:underline"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                </div>
                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-[#64748B]">Full Name</dt>
                    <dd className="font-semibold text-[#243447]">{formData.fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Age &amp; Gender</dt>
                    <dd className="font-semibold text-[#243447]">
                      {formData.age} yrs · {formData.gender || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Location</dt>
                    <dd className="font-semibold text-[#243447]">
                      {formData.district}, {formData.state}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Social Category</dt>
                    <dd className="font-semibold text-[#243447]">
                      {formData.socialCategory || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Income Range</dt>
                    <dd className="font-semibold text-[#243447]">{formData.incomeRange}</dd>
                  </div>
                </dl>
              </div>

              {/* Business Card */}
              <div className="rounded-gov-lg border border-[#DCE3EA] bg-[#F5F7FA] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[#DCE3EA] pb-2">
                  <h3 className="text-sm font-bold text-[#123B63]">Business Information</h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E91] hover:underline"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                </div>
                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-[#64748B]">Business Name</dt>
                    <dd className="font-semibold text-[#243447]">{formData.businessName}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Business Type</dt>
                    <dd className="font-semibold text-[#243447]">{formData.businessType}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Sector</dt>
                    <dd className="font-semibold text-[#243447]">{formData.businessSector}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Registration Status</dt>
                    <dd className="font-semibold text-[#243447]">{formData.registrationStatus}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Business Stage</dt>
                    <dd className="font-semibold text-[#243447]">{formData.businessStage}</dd>
                  </div>
                </dl>
              </div>

              {/* Financial Card */}
              <div className="rounded-gov-lg border border-[#DCE3EA] bg-[#F5F7FA] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[#DCE3EA] pb-2">
                  <h3 className="text-sm font-bold text-[#123B63]">Financial Requirements</h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E91] hover:underline"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                </div>
                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-[#64748B]">Required Funding</dt>
                    <dd className="font-semibold text-[#243447]">{formData.requiredFunding}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Purpose</dt>
                    <dd className="font-semibold text-[#243447]">{formData.fundingPurpose}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Preferred Assistance</dt>
                    <dd className="font-semibold text-[#243447]">{formData.assistanceType}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[#DCE3EA] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {step > 1 && (
              <button type="button" onClick={handleBack} className="btn-gov-outline w-full sm:w-auto">
                <ArrowLeft className="h-4 w-4" />
                {step === 4 ? 'Edit Information' : 'Previous Step'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSaveProgress}
              disabled={submitting}
              className="btn-gov-outline w-full sm:w-auto"
            >
              Save Progress
            </button>
            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="btn-gov-primary w-full px-6 sm:w-auto"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitProfile}
                disabled={submitting}
                className="btn-gov-green w-full px-6 sm:w-auto"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Saving Profile...' : 'Submit Profile'}
              </button>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

