import mongoose from 'mongoose';

const schemeReportSchema = new mongoose.Schema(
  {
    schemeId: { type: String, required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reason: { type: String, required: true, trim: true },
    details: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('SchemeReport', schemeReportSchema);
