import mongoose from 'mongoose';

const schemeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    schemeLevel: { type: String, enum: ['Central', 'State', 'Joint'], default: 'Central' },
    stateScope: [{ type: String }],
    sectors: [{ type: String }],
    stages: [{ type: String }],
    assistanceTypes: [{ type: String }],
    beneficiaryCategories: [{ type: String }],
    targetBeneficiaryLabel: { type: String, default: '' },
    shortDescription: { type: String, required: true },
    overview: { type: String, default: '' },
    objectives: [{ type: String }],
    financialBenefits: {
      summary: String,
      maxAmountNumeric: Number,
      subsidyRate: String,
      details: [String],
    },
    eligibilityRules: {
      minAge: { type: Number, default: 18 },
      maxAge: { type: Number, default: 65 },
      allowedCategories: [String],
      preferredCategories: [String],
      maxIncomeBracketIndex: { type: Number, default: 3 },
      requiresRegistered: { type: Boolean, default: false },
      criteriaList: [String],
    },
    requiredDocuments: [{ type: String }],
    applicationProcess: [{ type: String }],
    importantConditions: [{ type: String }],
    applicationDeadline: { type: String, default: '' },
    officialWebsiteLabel: { type: String, default: '' },
    officialPortalDirectory: { type: String, default: '' },
    sourceUrl: { type: String, default: '' },
    lastVerified: { type: String, default: '' },
    verificationStatus: {
      type: String,
      enum: ['Verified Official', 'Demo / Unverified'],
      default: 'Verified Official',
    },
    isActive: { type: Boolean, default: true },
    isDemoData: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Scheme', schemeSchema);
