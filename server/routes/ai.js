const express = require('express');
const router = express.Router();
const { generateAssistantResponseAI, searchLearningModulesAI } = require('../services/aiService');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../services/aiClient');

const aiRouteLimiter = createRateLimiter({ windowMs: 60000, maxRequests: 25, name: 'AI assistant' });

router.use(authMiddleware, requireRoles('STUDENT'));

router.post('/learning-search', authMiddleware, aiRouteLimiter, async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 400) : '';
    const targetRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole.trim().slice(0, 120) : '';
    if (!query) return res.status(400).json({ success: false, error: 'Describe what you want to learn first.' });
    if (!Array.isArray(req.body?.modules)) return res.status(400).json({ success: false, error: 'Learning catalog is unavailable.' });

    const result = await searchLearningModulesAI({
      query,
      targetRole,
      modules: req.body.modules
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    console.error('[AI Learning Search Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Learning search is unavailable right now. Please try again.' });
  }
});

router.post('/assistant', authMiddleware, aiRouteLimiter, async (req, res) => {
  try {
    const { message, history, studentContext } = req.body || {};
    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Message cannot be empty' });
    }
    if (message.trim().length > 4000) {
      return res.status(400).json({ success: false, error: 'Message cannot exceed 4000 characters.' });
    }

    const answer = await generateAssistantResponseAI({
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
      studentContext: studentContext || {}
    });

    return res.json({ success: true, text: answer, answer });
  } catch (err) {
    console.error('[AI Assistant Route Error]:', err.message || err);
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return res.json({ success: false, error: 'Gemini API is not configured.' });
    }
    return res.json({
      success: false,
      error: 'SkillBridge AI is temporarily unavailable. Please try again.'
    });
  }
});

module.exports = router;
