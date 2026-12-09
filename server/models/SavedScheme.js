import mongoose from 'mongoose';

const savedSchemeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    schemeId: { type: String, required: true },
    status: {
      type: String,
      enum: ['Saved', 'Preparing Documents', 'Ready to Apply', 'Applied', 'Approved / Rejected'],
      default: 'Saved',
    },
    notes: { type: String, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

savedSchemeSchema.index({ userId: 1, schemeId: 1 }, { unique: true });

export default mongoose.model('SavedScheme', savedSchemeSchema);
