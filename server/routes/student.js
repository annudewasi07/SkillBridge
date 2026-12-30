const express = require('express');
const router = express.Router();
const { 
  db,
  ensureStudentProfileForUserInDb,
  getStudentByUserIdInDb, 
  getStudentByIdInDb, 
  updateStudentInDb, 
  getUserProjectsFromDb,
  saveUserProjectInDb,
  completeUserProjectInDb,
  getStudentHomeSummaryFromDb,
  logUserActivityInDb,
  getLearningModuleProgressFromDb,
  saveLearningModuleProgressInDb
} = require('../db/database');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { mockProjects } = require('../data/mockData');
const { generateProjectRecommendationsAI, generateProjectDetailsAI } = require('../services/aiService');
const { createRateLimiter } = require('../services/aiClient');

const studentAiLimiter = createRateLimiter({ windowMs: 60000, maxRequests: 20, name: 'project AI' });

async function resolveStudentId(req) {
  const userId = req.user?.id || req.user?.userId;
  if (userId) {
    let student = await getStudentByUserIdInDb(userId);
    if (!student) {
      student = await getStudentByIdInDb(userId);
    }
    if (student?.id) return student.id;
    if (req.user?.studentId) return req.user.studentId;
  }
  return req.headers['x-student-id'] || req.query?.studentId || 'default_student';
}

router.get('/learning-progress', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    if (!studentId || studentId === 'default_student') {
      return res.status(404).json({ success: false, error: 'Student profile not found.' });
    }
    const progress = await getLearningModuleProgressFromDb(studentId);
    return res.json({ success: true, progress });
  } catch (err) {
    console.error('[Student Learning Progress Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Could not load learning progress.' });
  }
});

router.put('/learning-progress/:moduleId', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim();
    const progress = Number(req.body?.progress);
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(moduleId)) {
      return res.status(400).json({ success: false, error: 'Invalid module ID.' });
    }
    if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
      return res.status(400).json({ success: false, error: 'Progress must be an integer between 0 and 100.' });
    }
    const studentId = await resolveStudentId(req);
    if (!studentId || studentId === 'default_student') {
      return res.status(404).json({ success: false, error: 'Student profile not found.' });
    }
    const saved = await saveLearningModuleProgressInDb(studentId, moduleId, progress);
    return res.json({ success: true, progress: saved });
  } catch (err) {
    console.error('[Student Learning Progress Save Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Could not save learning progress.' });
  }
});

// GET /api/student/skill-vault & PUT /api/student/skill-vault (Persist SkillVault claims/evidence in SQLite)
router.get('/skill-vault', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    db.get('SELECT skill_vault_json FROM students WHERE id = ? OR user_id = ? LIMIT 1', [studentId, studentId], (err, row) => {
      if (err) return res.status(500).json({ success: false, error: 'Could not load Skill Vault.' });
      let items = [];
      try { items = row?.skill_vault_json ? JSON.parse(row.skill_vault_json) : []; } catch { items = []; }
      return res.json({ success: true, items: Array.isArray(items) ? items : [] });
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Could not load Skill Vault.' });
  }
});

router.put('/skill-vault', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 100) : null;
    if (!items) return res.status(400).json({ success: false, error: 'items must be an array.' });

    const serialized = JSON.stringify(items);
    db.run(
      'UPDATE students SET skill_vault_json = ?, updated_at = ? WHERE id = ? OR user_id = ?',
      [serialized, new Date().toISOString(), studentId, studentId],
      function (err) {
        if (err) return res.status(500).json({ success: false, error: 'Could not save Skill Vault.' });
        return res.json({ success: true, count: items.length });
      }
    );
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Could not save Skill Vault.' });
  }
});

// GET /api/student/dashboard
router.get('/dashboard', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    let student = userId ? await getStudentByUserIdInDb(userId) : null;
    if (!student && userId) {
      student = await getStudentByIdInDb(userId);
    }
    if (!student && req.user?.studentId) {
      student = await getStudentByIdInDb(req.user.studentId);
    }

    if (!student && req.user) {
      student = await ensureStudentProfileForUserInDb(req.user);
    }
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student profile not found.' });
    }

    const summary = await getStudentHomeSummaryFromDb(student.id);
    if (!summary) {
      return res.status(404).json({ success: false, error: 'Student dashboard summary not found.' });
    }
    return res.json(summary);
  } catch (err) {
    console.error('[Student Dashboard Error]:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/profile
router.get('/profile', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    let student = userId ? await getStudentByUserIdInDb(userId) : null;
    if (!student && userId) {
      student = await getStudentByIdInDb(userId);
    }
    if (!student && req.user?.studentId) {
      student = await getStudentByIdInDb(req.user.studentId);
    }

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student profile not found' });
    }

    const calculatedScore = Math.round(
      ((student.skillScore || 0) * 0.3) +
      ((student.projectScore || 0) * 0.2) +
      ((student.resumeScore || 0) * 0.2) +
      ((student.interviewScore || 0) * 0.2) +
      ((student.communicationScore || 0) * 0.1)
    );

    return res.json({ success: true, student: { ...student, employabilityScore: calculatedScore } });
  } catch (err) {
    console.error('[Student Profile GET Error]:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/student/profile (Update Student Profile in SQLite DB)
router.put('/profile', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const updated = await updateStudentInDb(studentId, req.body);
    return res.json({ success: true, student: updated });
  } catch (err) {
    console.error('[Student Profile PUT Error]:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/profile (Update Student Profile compatibility)
router.post('/profile', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const updated = await updateStudentInDb(studentId, req.body);
    return res.json({ success: true, student: updated });
  } catch (err) {
    console.error('[Student Profile POST Error]:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/student/projects
router.get('/projects', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const dbProjects = await getUserProjectsFromDb(studentId);
    const projects = dbProjects.length > 0 ? dbProjects : mockProjects;
    return res.json({ projects });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/projects/generate-recommendations (3-4 Project Recommendations)
router.post('/projects/generate-recommendations', authMiddleware, requireRoles('STUDENT'), studentAiLimiter, async (req, res) => {
  try {
    const { tech = "React & TypeScript", domain = "Web Development", difficulty = "Intermediate", searchQuery = "", previousProjects = [] } = req.body;
    
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      console.error("[Project Library API Error] GEMINI_API_KEY environment variable is not configured in server environment.");
      return res.json({
        success: false,
        error: "GEMINI_API_KEY environment variable is not configured on the server. Please add GEMINI_API_KEY to server/.env and restart server."
      });
    }

    const recommendations = await generateProjectRecommendationsAI({ tech, domain, difficulty, searchQuery, previousProjects });
    if (recommendations && recommendations.length >= 3) {
      return res.json({ success: true, recommendations });
    }
    return res.json({ success: false, error: "Unable to generate recommendations. Please try again." });
  } catch (err) {
    console.error("[Project Library API Error]", err);
    return res.status(500).json({ success: false, error: err.message || "Unable to generate recommendations. Please try again." });
  }
});

// POST /api/student/projects/generate-details (Deep Expansion for selected project recommendation)
router.post('/projects/generate-details', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const { recommendation } = req.body;
    if (!recommendation) {
      return res.status(400).json({ success: false, error: "Missing recommendation object" });
    }
    const project = await generateProjectDetailsAI(recommendation);
    if (project) {
      await saveUserProjectInDb(studentId, project);
      const dbProjects = await getUserProjectsFromDb(studentId);
      return res.json({ success: true, project, projects: dbProjects });
    }
    return res.json({ success: false, error: "Unable to generate project details. Please try again." });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/student/projects/submit
router.post('/projects/submit', authMiddleware, requireRoles('STUDENT'), async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const { projectId } = req.body;
    
    if (projectId) {
      await completeUserProjectInDb(studentId, projectId);
      logUserActivityInDb(studentId, 'project', 'Projects', `Completed Project`, 100).catch(() => {});
    }

    const projects = await getUserProjectsFromDb(studentId);
    const target = projects.find(p => p.id === projectId) || null;
    return res.json({ success: true, project: target, projects });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;

