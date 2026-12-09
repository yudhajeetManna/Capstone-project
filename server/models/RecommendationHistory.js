import mongoose from 'mongoose';

const recommendationHistorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    profileSummary: { type: String, required: true },
    eligibleCount: { type: Number, default: 0 },
    potentialCount: { type: Number, default: 0 },
    topSchemeIds: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model('RecommendationHistory', recommendationHistorySchema);
