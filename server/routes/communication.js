const express = require('express');
const router = express.Router();
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const {
  saveCommunicationSessionInDb,
  getCommunicationSessionsFromDb,
  getStudentByUserIdInDb,
  getStudentByIdInDb,
  logUserActivityInDb
} = require('../db/database');

router.use(authMiddleware, requireRoles('STUDENT'));

async function resolveStudentId(req) {
  const userId = req.user?.id || req.user?.userId;
  if (userId) {
    let student = await getStudentByUserIdInDb(userId);
    if (!student) {
      student = await getStudentByIdInDb(userId);
    }
    if (student?.id) return student.id;
    if (req.user?.studentId) return req.user.studentId;
    return userId;
  }
  return null;
}

const clamp = (n, min, max) => Math.max(min, Math.min(max, Math.round(Number(n) || 0)));

const FILLER_WORDS = ['um', 'uh', 'like', 'basically', 'actually', 'you know', 'sort of', 'kind of'];

function analyzeTranscriptDeterministically(transcript, elapsedSeconds = 60) {
  const clean = String(transcript || '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  if (wordCount === 0) {
    return null;
  }
  const lower = clean.toLowerCase();
  let fillerCount = 0;
  for (const filler of FILLER_WORDS) {
    const matches = lower.match(new RegExp(`\\b${filler.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'gi'));
    if (matches) fillerCount += matches.length;
  }

  const uniqueWords = new Set(words.map((w) => w.replace(/[^a-z0-9]/gi, '').toLowerCase()).filter((w) => w.length > 2));
  const wpm = Math.round((wordCount / Math.max(Number(elapsedSeconds) || 30, 5)) * 60);

  const fluencyScore = clamp(90 - fillerCount * 5 - (wordCount < 25 ? 25 : wordCount < 45 ? 10 : 0), 15, 98);
  const confidenceScore = clamp(45 + Math.min(wordCount, 120) * 0.35 - fillerCount * 4, 20, 96);
  const vocabularyScore = clamp(35 + uniqueWords.size * 1.1 + (wordCount > 60 ? 10 : 0), 20, 98);
  const clarityScore = clamp(50 + (/[.!?]/.test(clean) ? 15 : 0) - fillerCount * 3 + (wpm >= 110 && wpm <= 170 ? 15 : 0), 20, 96);
  const overallScore = clamp(fluencyScore * 0.3 + confidenceScore * 0.25 + vocabularyScore * 0.25 + clarityScore * 0.2, 0, 100);

  const feedback = [];
  if (fillerCount > 2) feedback.push(`Detected ${fillerCount} filler words; pause briefly instead.`);
  if (wordCount < 35) feedback.push('Response is short — add a concrete example and clear conclusion.');
  if (uniqueWords.size < 20) feedback.push('Vary technical vocabulary and avoid repeating the same phrases.');
  if (feedback.length === 0) feedback.push('Clear structure, steady pacing, and concise phrasing.');

  return {
    wordCount,
    wordsPerMinute: wpm,
    fillerCount,
    overallScore,
    confidenceScore,
    fluencyScore,
    vocabularyScore,
    clarityScore,
    feedback
  };
}

router.get('/history', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const history = await getCommunicationSessionsFromDb(studentId);
    return res.json({ success: true, history });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/save', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const body = req.body || {};
    const overallScore = clamp(body.overallScore, 0, 100);
    if (!body.topic || typeof body.overallScore !== 'number') {
      return res.status(400).json({ success: false, error: 'topic and numeric overallScore are required.' });
    }
    const payload = {
      topic: String(body.topic).slice(0, 200),
      overallScore,
      confidenceScore: clamp(body.confidenceScore, 0, 100),
      fluencyScore: clamp(body.fluencyScore, 0, 100),
      vocabularyScore: clamp(body.vocabularyScore, 0, 100),
      clarityScore: clamp(body.clarityScore, 0, 100),
      feedback: Array.isArray(body.feedback) ? body.feedback.slice(0, 8) : []
    };
    const session = await saveCommunicationSessionInDb(studentId, payload);
    return res.json({ success: true, session });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/analyze', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const { topic = 'General Communication', transcript = '', elapsedSeconds = 60 } = req.body || {};

    const metrics = analyzeTranscriptDeterministically(transcript, elapsedSeconds);
    if (!metrics) {
      return res.status(400).json({
        success: false,
        error: 'Provide a spoken or typed transcript before requesting communication analysis.'
      });
    }

    const analysis = {
      topic: String(topic).slice(0, 200),
      ...metrics
    };

    await saveCommunicationSessionInDb(studentId, analysis).catch((e) => console.warn('[Comm Save Warning]:', e.message));
    logUserActivityInDb(studentId, 'comm', 'Communication Lab', `Communication Session: ${analysis.topic}`, analysis.overallScore, analysis).catch(() => {});

    return res.json({ success: true, ...analysis });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
