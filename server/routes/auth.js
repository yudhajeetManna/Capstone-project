import express from 'express';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';
import SavedScheme from '../models/SavedScheme.js';
import RecommendationHistory from '../models/RecommendationHistory.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured.');
  return jwt.sign({ sub: user._id.toString(), email: user.email }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

router.post(
  '/register',
  [
    body('fullName').trim().isLength({ min: 2 }).withMessage('Full name is required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('phone').optional().trim(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const { fullName, email, phone, password } = req.body;
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }

      const passwordHash = await User.hashPassword(password);
      const user = await User.create({
        fullName,
        email,
        phone: phone || '',
        passwordHash,
        profile: { fullName },
      });

      const token = signToken(user);
      return res.status(201).json({
        token,
        user: { id: user._id, fullName: user.fullName, email: user.email, phone: user.phone },
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const { email, password } = req.body;
      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      const token = signToken(user);
      return res.json({
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          profile: user.profile,
          settings: user.settings,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post('/logout', requireAuth, (req, res) => {
  return res.json({ message: 'Logged out successfully. Discard client token.' });
});

router.put(
  '/password',
  requireAuth,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters.'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const user = await User.findById(req.user.id).select('+passwordHash');
      if (!user || !(await user.comparePassword(req.body.currentPassword))) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
      }

      user.passwordHash = await User.hashPassword(req.body.newPassword);
      await user.save();
      return res.json({ message: 'Password updated successfully.' });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/export', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const [savedSchemes, recommendationHistory] = await Promise.all([
      SavedScheme.find({ userId: req.user.id }).lean(),
      RecommendationHistory.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean(),
    ]);

    return res.json({
      exportedAt: new Date().toISOString(),
      user: { fullName: user.fullName, email: user.email, phone: user.phone },
      profile: user.profile,
      savedSchemes,
      recommendationHistory,
      settings: user.settings,
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/account', requireAuth, async (req, res, next) => {
  try {
    await Promise.all([
      SavedScheme.deleteMany({ userId: req.user.id }),
      RecommendationHistory.deleteMany({ userId: req.user.id }),
      User.findByIdAndDelete(req.user.id),
    ]);
    return res.json({ message: 'Account and associated user data deleted.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
