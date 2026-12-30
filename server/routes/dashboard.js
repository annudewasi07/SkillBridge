/**
 * Thin Student Dashboard-supporting read/snooze routes for Skill Revision Alerts.
 * Strictly read-only with respect to proficiency, confidence, and Skill DNA tables.
 */

const express = require('express');
const router = express.Router();
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { getStudentByUserIdInDb, getStudentByIdInDb } = require('../db/database');
const {
  getSkillRevisionAlertsForStudent,
  snoozeSkillRevisionAlert,
  DEFAULT_SNOOZE_DAYS
} = require('../services/skillRevisionService');

router.use(authMiddleware, requireRoles('STUDENT'));

async function resolveStudent(req) {
  const userId = req.user?.id || req.user?.userId;
  let student = userId ? await getStudentByUserIdInDb(userId) : null;
  if (!student && req.user?.studentId) {
    student = await getStudentByIdInDb(req.user.studentId);
  }
  return student;
}

// GET /api/dashboard/skill-revision-alerts
router.get('/skill-revision-alerts', async (req, res) => {
  try {
    const student = await resolveStudent(req);
    if (!student) {
      return res.json({
        success: true,
        alerts: [],
        totalEligible: 0,
        thresholds: { staleDays: 90, recentWindowDays: 21 }
      });
    }
    const result = await getSkillRevisionAlertsForStudent(student.id);
    return res.json({
      success: true,
      ...result
    });
  } catch (err) {
    console.error('[Dashboard Skill Revision Alerts Error]:', err);
    return res.status(500).json({ success: false, error: 'Unable to load skill revision alerts right now.' });
  }
});

// POST /api/dashboard/skill-revision-alerts/snooze
router.post('/skill-revision-alerts/snooze', async (req, res) => {
  try {
    const student = await resolveStudent(req);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student profile not found.' });
    }
    const { skillId, days } = req.body || {};
    if (!skillId || typeof skillId !== 'string') {
      return res.status(400).json({ success: false, error: 'skillId is required.' });
    }
    const snooze = await snoozeSkillRevisionAlert(student.id, skillId, days || DEFAULT_SNOOZE_DAYS);
    return res.json({ success: true, snooze });
  } catch (err) {
    if (err.message && err.message.includes('Unknown skill ID')) {
      return res.status(400).json({ success: false, error: err.message });
    }
    console.error('[Dashboard Snooze Error]:', err);
    return res.status(500).json({ success: false, error: 'Could not snooze skill reminder.' });
  }
});

module.exports = router;
