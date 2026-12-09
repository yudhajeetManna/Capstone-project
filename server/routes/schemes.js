import express from 'express';
import { body, validationResult } from 'express-validator';
import Scheme from '../models/Scheme.js';
import SchemeReport from '../models/SchemeReport.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const schemes = await Scheme.find({ isActive: { $ne: false } }).lean();
    return res.json({ schemes });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const scheme = await Scheme.findOne({ id: req.params.id }).lean();
    if (!scheme) return res.status(404).json({ message: 'Scheme not found.' });
    return res.json({ scheme });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/:id/report',
  [body('reason').trim().notEmpty().withMessage('Report reason is required.')],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }
      const report = await SchemeReport.create({
        schemeId: req.params.id,
        reason: req.body.reason,
        details: req.body.details || '',
      });
      return res.status(201).json({ message: 'Report submitted.', reportId: report._id });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
