import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, default: '' },
    age: { type: Number, min: 18, max: 100 },
    gender: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    district: { type: String, trim: true, default: '' },
    socialCategory: { type: String, trim: true, default: '' },
    incomeRange: { type: String, trim: true, default: '' },
    businessName: { type: String, trim: true, default: '' },
    businessType: { type: String, trim: true, default: '' },
    businessSector: { type: String, trim: true, default: '' },
    registrationStatus: { type: String, trim: true, default: '' },
    udyamStatus: { type: String, trim: true, default: '' },
    businessStage: { type: String, trim: true, default: '' },
    annualTurnover: { type: String, trim: true, default: '' },
    requiredFunding: { type: String, trim: true, default: '' },
    fundingPurpose: { type: String, trim: true, default: '' },
    assistanceType: { type: String, trim: true, default: '' },
    ownershipDetails: { type: String, trim: true, default: '' },
    certificates: [{ type: String }],
    availableDocuments: [{ type: String }],
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    passwordHash: { type: String, required: true, select: false },
    profile: { type: profileSchema, default: () => ({}) },
    settings: {
      language: { type: String, default: 'English' },
      emailNotifications: { type: Boolean, default: true },
      deadlineAlerts: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: false },
      showMatchBreakdown: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = async function comparePassword(plainText) {
  return bcrypt.compare(plainText, this.passwordHash);
};

userSchema.statics.hashPassword = async function hashPassword(plainText) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plainText, salt);
};

export default mongoose.model('User', userSchema);
