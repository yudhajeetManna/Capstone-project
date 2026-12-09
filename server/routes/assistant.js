import express from 'express';
import Scheme from '../models/Scheme.js';
import { evaluateSchemeMatch } from '../utils/matchingEngine.js';

const router = express.Router();

router.post('/chat', async (req, res, next) => {
  try {
    const { query, profile = {}, language = 'English' } = req.body;
    if (!query || !String(query).trim()) {
      return res.status(400).json({ message: 'Query is required.' });
    }

    const schemes = await Scheme.find({ isActive: { $ne: false } }).lean();
    const evaluated = schemes
      .map((s) => ({ ...s, matchInfo: evaluateSchemeMatch(s, profile) }))
      .sort((a, b) => b.matchInfo.matchScore - a.matchInfo.matchScore);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const top = evaluated.slice(0, 3);
      return res.json({
        mode: 'deterministic-grounded',
        text:
          `Based on the verified scheme database (${top.length} top matches for your profile):\n\n` +
          top
            .map(
              (s) =>
                `• **${s.name}** (${s.matchInfo.matchScore}% Match · ${s.matchInfo.eligibilityStatus}) — ${s.financialBenefits?.summary}`
            )
            .join('\n'),
        relatedSchemeIds: top.map((s) => s.id),
      });
    }

    const compactCatalog = evaluated.map((s) => ({
      id: s.id,
      name: s.name,
      department: s.department,
      benefits: s.financialBenefits?.summary,
      criteria: s.eligibilityRules?.criteriaList,
      matchScore: s.matchInfo.matchScore,
      eligibilityStatus: s.matchInfo.eligibilityStatus,
    }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: `You are UdyamSetu's strictly grounded AI assistant. Respond in ${language}. ONLY state eligibility rules and benefits present in SCHEME_CATALOG. Return JSON: { "text": "markdown", "relatedSchemeIds": ["id"] }`,
              },
            ],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: JSON.stringify({ query, profile, SCHEME_CATALOG: compactCatalog }) }],
            },
          ],
          generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
        }),
      }
    );

    if (!response.ok) {
      return res.status(502).json({ message: 'Upstream LLM service unavailable.' });
    }
    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return res.json({
      mode: 'server-llm-grounded',
      text: parsed.text || 'Please verify details on official government portals.',
      relatedSchemeIds: Array.isArray(parsed.relatedSchemeIds) ? parsed.relatedSchemeIds.slice(0, 3) : [],
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
