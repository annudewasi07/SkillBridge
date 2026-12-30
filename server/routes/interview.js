const express = require('express');
const router = express.Router();
const {
  generateInterviewQuestions,
  generateOneInterviewQuestion,
  evaluateInterviewResponse,
  generateInterviewSummary,
  compactResumeContext
} = require('../services/aiService');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../services/aiClient');

router.use(authMiddleware, requireRoles('STUDENT'));

const interviewAiLimiter = createRateLimiter({ windowMs: 60000, maxRequests: 35, name: 'interview AI' });

/**
 * Optional high-accuracy transcription via OpenAI Whisper.
 * Requires OPENAI_API_KEY in the server environment.
 * Client sends { audioBase64, mimeType?, language? }.
 */
router.post('/transcribe', authMiddleware, async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Whisper is not configured. Set OPENAI_API_KEY on the server, or use browser STT.'
    });
  }

  const { audioBase64, mimeType = 'audio/webm', language = 'en' } = req.body || {};
  if (!audioBase64 || typeof audioBase64 !== 'string') {
    return res.status(400).json({ error: 'audioBase64 is required.' });
  }

  try {
    const buffer = Buffer.from(audioBase64, 'base64');
    if (buffer.length < 500) {
      return res.status(400).json({ error: 'Audio too short.' });
    }

    const boundary = '----PathfinderBoundary' + Date.now();
    const filename = mimeType.includes('mp4') ? 'answer.m4a' : 'answer.webm';
    const header = Buffer.from(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
      `Content-Type: ${mimeType}\r\n\r\n`
    );
    const footer = Buffer.from(
      `\r\n--${boundary}\r\n` +
      `Content-Disposition: form-data; name="model"\r\n\r\n` +
      `whisper-1\r\n` +
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="language"\r\n\r\n` +
      `${language}\r\n` +
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="response_format"\r\n\r\n` +
      `json\r\n` +
      `--${boundary}--\r\n`
    );
    const body = Buffer.concat([header, buffer, footer]);

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body,
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Whisper API error:', response.status, errText);
      return res.status(502).json({ error: 'Whisper transcription failed.', detail: errText.slice(0, 200) });
    }

    const data = await response.json();
    return res.json({ text: (data.text || '').trim(), engine: 'openai-whisper-1' });
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      return res.status(504).json({ error: 'Transcription request timed out. Please retry or use browser speech input.' });
    }
    console.error('Transcribe route failed:', err.message);
    return res.status(500).json({ error: 'Unable to transcribe audio.' });
  }
});

router.post('/start', authMiddleware, interviewAiLimiter, async (req, res) => {
  const {
    mode = 'Technical',
    role = 'Full Stack Developer',
    difficulty = 'Medium',
    count = 3,
    questionType = 'standard',
    resumeContext = ''
  } = req.body;

  try {
    const questions = await generateInterviewQuestions({
      mode,
      difficulty,
      role,
      count: 1,
      questionType: 'standard',
      resumeContext: compactResumeContext(resumeContext)
    });

    return res.json({
      sessionId: `int-${Date.now()}`,
      mode,
      role,
      difficulty,
      plannedQuestions: Math.max(1, Math.min(Number(count) || 3, 10)),
      totalQuestions: questions.length,
      questions,
      firstQuestion: questions[0]
    });
  } catch (err) {
    console.error('Failed to start interview session:', err.message);
    return res.status(500).json({ error: 'Unable to start interview session. Please try again.' });
  }
});

router.post('/next', authMiddleware, interviewAiLimiter, async (req, res) => {
  const {
    mode = 'Technical',
    role = 'Full Stack Developer',
    difficulty = 'Medium',
    questionType = 'standard',
    history = [],
    questionIndex = 0,
    resumeContext = ''
  } = req.body;

  try {
    const question = await generateOneInterviewQuestion({
      mode,
      difficulty,
      role,
      questionType: 'standard',
      history,
      resumeContext: compactResumeContext(resumeContext),
      questionIndex: Number(questionIndex) || 0
    });
    return res.json(question);
  } catch (err) {
    console.error('Failed to generate next interview question:', err.message);
    return res.status(500).json({ error: 'Unable to generate the next interview question.' });
  }
});

router.post('/evaluate', authMiddleware, interviewAiLimiter, async (req, res) => {
  const {
    question,
    answer,
    mode = 'Technical',
    difficulty = 'Medium',
    role = 'Full Stack Developer',
    questionType = 'standard',
    resumeContext = '',
    previousAnswer = '',
    elapsedSeconds = 0,
    fillerCount = 0,
    isFollowUp = false,
    parentQuestion = '',
    followUpAlreadyAsked = false
  } = req.body;

  if (!question || typeof answer !== 'string') {
    return res.status(400).json({ error: 'A question and answer are required to evaluate a response.' });
  }

  try {
    const evaluation = await evaluateInterviewResponse({
      question,
      answer,
      mode,
      difficulty,
      role,
      questionType: 'standard',
      resumeContext: compactResumeContext(resumeContext),
      previousAnswer,
      elapsedSeconds,
      fillerCount,
      isFollowUp,
      parentQuestion,
      followUpAlreadyAsked
    });
    return res.json(evaluation);
  } catch (err) {
    console.error('Failed to evaluate interview response:', err.message);
    return res.status(500).json({ error: 'Unable to evaluate response right now. Please try again.' });
  }
});

const {
  saveInterviewSessionInDb,
  getInterviewSessionsFromDb,
  getStudentByUserIdInDb,
  getStudentByIdInDb,
  logUserActivityInDb
} = require('../db/database');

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

// GET /api/interview/history (Fetch authenticated student interview history)
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const history = await getInterviewSessionsFromDb(studentId);
    return res.json({ success: true, history });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/summary', authMiddleware, async (req, res) => {
  const { role = 'Full Stack Developer', interviewStyle = 'Single Round', transcript = [], resumeContext = '' } = req.body;
  if (!Array.isArray(transcript)) {
    return res.status(400).json({ error: 'Transcript must be an array.' });
  }

  try {
    const studentId = await resolveStudentId(req);
    const summary = await generateInterviewSummary({
      role,
      interviewStyle,
      transcript,
      resumeContext: compactResumeContext(resumeContext)
    });

    if (summary && summary.overallScore !== undefined) {
      const overallScore = summary.overallScore || 0;
      await saveInterviewSessionInDb(studentId, {
        role,
        mode: interviewStyle,
        difficulty: 'Medium',
        overallScore,
        hireSignal: summary.result || 'MIXED',
        summary
      }).catch(err => console.warn('[Interview Session Save Warning]:', err.message));

      logUserActivityInDb(studentId, 'interview', 'Mock Interview', `Mock Interview: ${role}`, overallScore, { role, overallScore }).catch(() => {});
    }

    return res.json(summary);
  } catch (err) {
    console.error('Failed to generate interview summary:', err.message);
    return res.status(500).json({ error: 'Unable to generate interview summary.' });
  }
});

module.exports = router;
