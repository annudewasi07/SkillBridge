const express = require('express');
const router = express.Router();
const { generateRoadmap } = require('../services/aiService');
const { getRoadmapFromDb, saveRoadmapToDb, updateRoadmapSubtopicInDb, getStudentByUserIdInDb, calculateStudentReadinessFromDb, logUserActivityInDb } = require('../db/database');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const {
  getStudentAdaptiveRoadmapSignals
} = require('../services/skillDnaService');
const {
  getCertificationRecommendations,
  updateCertificationTracker
} = require('../services/certificationEngine');
const { createRateLimiter } = require('../services/aiClient');

const roadmapAiLimiter = createRateLimiter({ windowMs: 60000, maxRequests: 15, name: 'roadmap AI' });

router.use(authMiddleware, requireRoles('STUDENT'));

async function resolveStudentId(req) {
  if (req.user?.id || req.user?.userId) {
    const student = await getStudentByUserIdInDb(req.user.id || req.user.userId);
    if (student?.id) return student.id;
  }
  return req.studentId || req.user?.studentId || req.user?.id || req.user?.userId || null;
}

// GET /api/roadmap — Returns saved roadmap plus live server-computed readiness & Skill DNA signals
router.get('/', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const targetCareer = req.query.targetCareer || "Full Stack Developer";

    const [dbRoadmap, readiness, adaptiveSignals] = await Promise.all([
      getRoadmapFromDb(studentId, targetCareer),
      calculateStudentReadinessFromDb(studentId).catch(() => null),
      getStudentAdaptiveRoadmapSignals(studentId, targetCareer).catch(() => null)
    ]);

    if (dbRoadmap) {
      return res.json({
        ...dbRoadmap,
        readiness,
        adaptiveSignals
      });
    }

    return res.json({
      success: true,
      hasRoadmap: false,
      readiness,
      adaptiveSignals,
      message: "No personalized adaptive roadmap generated yet for this track."
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/roadmap/generate — Pulls real Skill DNA + current priority gaps from SQLite
router.post('/generate', authMiddleware, roadmapAiLimiter, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const {
      targetCareer,
      targetRole,
      skillLevel,
      weeklyStudyHours,
      currentSkills,
      experienceLevel,
      studyTimeMinutes
    } = req.body || {};

    const role = targetCareer || targetRole || "Full Stack Developer";
    const level = skillLevel || experienceLevel || "Intermediate";
    const hours = Math.max(1, Math.min(80, Number(weeklyStudyHours) || Math.round(((studyTimeMinutes || 60) * 7) / 60) || 14));

    const adaptiveSignals = await getStudentAdaptiveRoadmapSignals(studentId, role).catch(() => ({ verifiedSkills: [], gapSkills: [] }));
    const mergedSkills = adaptiveSignals.verifiedSkills.length > 0
      ? adaptiveSignals.verifiedSkills
      : (Array.isArray(currentSkills) ? currentSkills : []);

    console.log(`[Roadmap API] Generating adaptive roadmap for student="${studentId}", role="${role}", verified=${mergedSkills.length}, gaps=${adaptiveSignals.gapSkills.length}`);

    const stages = await generateRoadmap({
      targetCareer: role,
      skillLevel: level,
      weeklyStudyHours: hours,
      currentSkills: mergedSkills,
      gapSkills: adaptiveSignals.gapSkills,
      experienceLevel: level,
      studyTimeMinutes: Math.round((hours * 60) / 7)
    });

    if (!stages || !Array.isArray(stages) || stages.length === 0) {
      console.error("[Roadmap API] AI returned empty or invalid stage payload");
      return res.status(500).json({
        success: false,
        error: "Unable to generate adaptive roadmap. AI service returned empty stages."
      });
    }

    const roadmapData = {
      title: `AI Adaptive Placement Roadmap — ${role}`,
      targetRole: role,
      skillLevel: level,
      weeklyStudyHours: hours,
      stages
    };

    await saveRoadmapToDb(studentId, role, roadmapData);
    const readiness = await calculateStudentReadinessFromDb(studentId).catch(() => null);

    return res.json({
      success: true,
      hasRoadmap: true,
      ...roadmapData,
      readiness,
      adaptiveSignals
    });
  } catch (err) {
    console.error("[Roadmap API Error]:", err.message || err);
    return res.status(500).json({
      success: false,
      error: err.message || "Failed to generate roadmap due to AI service error."
    });
  }
});

// POST /api/roadmap/subtopic — Updates subtopic + returns recalculated readiness & Skill DNA priorities
router.post('/subtopic', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const { targetCareer, stageId, subtopicId, completed } = req.body || {};
    const role = targetCareer || "Full Stack Developer";

    const updatedStages = await updateRoadmapSubtopicInDb(studentId, role, stageId, subtopicId, completed);
    if (updatedStages) {
      if (completed) {
        logUserActivityInDb(studentId, 'roadmap', 'Roadmap', `Completed Roadmap Topic: ${subtopicId || 'Topic'}`, 10).catch(() => {});
      }
      const readiness = await calculateStudentReadinessFromDb(studentId).catch(() => null);
      return res.json({ success: true, stages: updatedStages, readiness });
    }

    return res.status(404).json({ success: false, message: "Roadmap not found" });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/roadmap/certifications — Personalized curated certification recommendations (Enhancement A)
router.get('/certifications', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const targetCareer = String(req.query.targetCareer || req.query.targetRole || 'Full Stack Developer');
    const moduleTitle = String(req.query.moduleTitle || '');
    const price = String(req.query.price || 'all');
    const limit = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 3));
    const includeAiBlurbs = req.query.ai === 'true';

    const payload = await getCertificationRecommendations({
      studentId,
      targetRole: targetCareer,
      moduleTitle,
      priceFilter: price,
      limit,
      includeAiBlurbs
    });

    return res.json({ success: true, ...payload });
  } catch (error) {
    console.error('[Roadmap Certifications Error]:', error.message || error);
    return res.status(500).json({ success: false, error: 'Unable to load certification recommendations.' });
  }
});

// PUT /api/roadmap/certifications/:certId/track — Save certification tracker state & optional credential URL
router.put('/certifications/:certId/track', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const certId = String(req.params.certId || '').trim();
    const { status, credentialUrl, notes } = req.body || {};

    const result = await updateCertificationTracker(studentId, certId, { status, credentialUrl, notes });
    if (!result.ok) {
      return res.status(result.httpStatus || 400).json({ success: false, error: result.error });
    }

    if (status === 'completed' || status === 'verified') {
      logUserActivityInDb(studentId, 'certification', 'Certifications', `Certification ${status}: ${certId}`, 90).catch(() => {});
    }

    return res.json({ success: true, tracker: result.tracker });
  } catch (error) {
    console.error('[Roadmap Cert Track Error]:', error.message || error);
    return res.status(500).json({ success: false, error: 'Unable to save certification status.' });
  }
});

module.exports = router;

