import express from 'express';
import Scheme from '../models/Scheme.js';
import RecommendationHistory from '../models/RecommendationHistory.js';
import { requireAuth } from '../middleware/auth.js';
import { evaluateSchemeMatch } from '../utils/matchingEngine.js';

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    const profile = req.body.profile || {};
    const schemes = await Scheme.find({ isActive: { $ne: false } }).lean();

    const recommendations = schemes
      .map((scheme) => ({
        ...scheme,
        matchInfo: evaluateSchemeMatch(scheme, profile),
      }))
      .sort((a, b) => b.matchInfo.matchScore - a.matchInfo.matchScore);

    return res.json({ recommendations });
  } catch (err) {
    return next(err);
  }
});

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const history = await RecommendationHistory.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    return res.json({ history });
  } catch (err) {
    return next(err);
  }
});

router.post('/history', requireAuth, async (req, res, next) => {
  try {
    const { profileSummary, eligibleCount, potentialCount, topSchemeIds } = req.body;
    const record = await RecommendationHistory.create({
      userId: req.user.id,
      profileSummary: profileSummary || 'Profile Evaluation',
      eligibleCount: Number(eligibleCount) || 0,
      potentialCount: Number(potentialCount) || 0,
      topSchemeIds: Array.isArray(topSchemeIds) ? topSchemeIds.slice(0, 5) : [],
    });
    return res.status(201).json({ record });
  } catch (err) {
    return next(err);
  }
});

export default router;
