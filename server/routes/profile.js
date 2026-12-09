import express from 'express';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.json({ profile: user.profile, settings: user.settings });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  requireAuth,
  [
    body('age').optional({ checkFalsy: true }).isInt({ min: 18, max: 100 }).withMessage('Age must be 18–100.'),
    body('fullName').optional().trim(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ message: 'User not found.' });

      const allowedFields = [
        'fullName', 'age', 'gender', 'state', 'district', 'socialCategory', 'incomeRange',
        'businessName', 'businessType', 'businessSector', 'registrationStatus', 'udyamStatus',
        'businessStage', 'annualTurnover', 'requiredFunding', 'fundingPurpose', 'assistanceType',
        'ownershipDetails', 'certificates', 'availableDocuments',
      ];

      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          user.profile[field] = req.body[field];
        }
      }
      if (req.body.fullName) {
        user.fullName = req.body.fullName;
      }

      await user.save();
      return res.json({ profile: user.profile, savedAt: new Date().toISOString() });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
