import express from 'express';
import { body, validationResult } from 'express-validator';
import SavedScheme from '../models/SavedScheme.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const saved = await SavedScheme.find({ userId: req.user.id }).lean();
    return res.json({ savedSchemes: saved });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  requireAuth,
  [body('schemeId').trim().notEmpty().withMessage('schemeId is required.')],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }
      const doc = await SavedScheme.findOneAndUpdate(
        { userId: req.user.id, schemeId: req.body.schemeId },
        { $setOnInsert: { status: 'Saved', notes: '' } },
        { upsert: true, new: true }
      );
      return res.status(201).json({ savedScheme: doc });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch('/:schemeId', requireAuth, async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.status !== undefined) updates.status = req.body.status;
    if (req.body.notes !== undefined) updates.notes = req.body.notes;

    const doc = await SavedScheme.findOneAndUpdate(
      { userId: req.user.id, schemeId: req.params.schemeId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ message: 'Saved scheme not found.' });
    return res.json({ savedScheme: doc });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:schemeId', requireAuth, async (req, res, next) => {
  try {
    await SavedScheme.findOneAndDelete({
      userId: req.user.id,
      schemeId: req.params.schemeId,
    });
    return res.json({ message: 'Removed from saved schemes.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
