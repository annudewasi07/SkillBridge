const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { db, getStudentByUserIdInDb } = require('../db/database');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');

router.use(authMiddleware, requireRoles('STUDENT'));

function queryAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => error ? reject(error) : resolve(rows || []));
  });
}

function queryGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => error ? reject(error) : resolve(row || null));
  });
}

function queryRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (error) {
      if (error) return reject(error);
      resolve({ changes: this.changes, lastID: this.lastID });
    });
  });
}

function cleanText(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function parseExpertise(value) {
  return String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
}

function serializeRequest(row) {
  let sharedProfile = {};
  try { sharedProfile = JSON.parse(row.shared_profile || '{}'); } catch {}
  return {
    id: row.id,
    mentorUserId: row.mentor_user_id,
    mentorName: row.mentor_name || '',
    mentorAvatarUrl: row.mentor_avatar_url || null,
    mentorHeadline: row.mentor_headline || '',
    mentorOrganization: row.mentor_organization || '',
    studentName: sharedProfile.name || 'SkillBridge student',
    careerGoal: row.career_goal,
    contextMessage: row.context_message,
    preferredTimes: row.preferred_times,
    preferredFormat: row.preferred_format,
    sharedProfile,
    status: row.status,
    mentorResponse: row.mentor_response,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// GET /api/mentor-connect/mentors
router.get('/mentors', async (req, res) => {
  try {
    const rows = await queryAll(`
      SELECT u.id, u.name, u.avatar_url, p.headline, p.organization, p.expertise, p.bio, p.availability
      FROM users u
      LEFT JOIN mentor_profiles p ON p.mentor_user_id = u.id
      WHERE UPPER(u.role) = 'MENTOR'
      ORDER BY u.name COLLATE NOCASE ASC
    `);
    return res.json({
      success: true,
      mentors: rows.map((row) => ({
        id: row.id,
        name: row.name,
        avatarUrl: row.avatar_url || null,
        headline: row.headline || '',
        organization: row.organization || '',
        expertise: parseExpertise(row.expertise),
        bio: row.bio || '',
        availability: row.availability || '',
      })),
    });
  } catch (error) {
    console.error('[Mentor Connect] Could not load mentor directory:', error.message);
    return res.status(500).json({ success: false, error: 'Could not load mentors right now.' });
  }
});

// GET /api/mentor-connect/requests
router.get('/requests', async (req, res) => {
  try {
    const rows = await queryAll(`
      SELECT r.*, u.name AS mentor_name, u.avatar_url AS mentor_avatar_url,
             p.headline AS mentor_headline, p.organization AS mentor_organization
      FROM mentor_requests r
      JOIN users u ON u.id = r.mentor_user_id
      LEFT JOIN mentor_profiles p ON p.mentor_user_id = u.id
      WHERE r.student_user_id = ?
      ORDER BY CASE r.status WHEN 'PENDING' THEN 0 WHEN 'ACCEPTED' THEN 1 WHEN 'REJECTED' THEN 2 ELSE 3 END,
               r.updated_at DESC
    `, [req.user.userId]);
    return res.json({ success: true, requests: rows.map(serializeRequest) });
  } catch (error) {
    console.error('[Mentor Connect] Could not load student requests:', error.message);
    return res.status(500).json({ success: false, error: 'Could not load your mentor requests right now.' });
  }
});

// POST /api/mentor-connect/requests
router.post('/requests', async (req, res) => {
  try {
    const mentorUserId = cleanText(req.body?.mentorUserId, 100);
    const careerGoal = cleanText(req.body?.careerGoal, 120);
    const contextMessage = cleanText(req.body?.contextMessage, 1200);
    const preferredTimes = cleanText(req.body?.preferredTimes, 240);
    const preferredFormat = ['Video call', 'Chat / async', 'Either'].includes(req.body?.preferredFormat)
      ? req.body.preferredFormat
      : 'Either';
    const sharedFields = Array.isArray(req.body?.sharedFields) ? req.body.sharedFields : [];

    if (!mentorUserId) return res.status(400).json({ success: false, error: 'Choose a mentor before sending a request.' });
    if (careerGoal.length < 3) return res.status(400).json({ success: false, error: 'Add a short mentoring goal.' });
    if (contextMessage.length < 15) return res.status(400).json({ success: false, error: 'Add a little more detail about what you would like help with.' });
    if (req.body?.consent !== true) return res.status(400).json({ success: false, error: 'Please confirm the details you want to share with this mentor.' });
    if (!sharedFields.includes('name')) return res.status(400).json({ success: false, error: 'Your name is required for a one-to-one mentoring request.' });

    const mentor = await queryGet(`SELECT id FROM users WHERE id = ? AND UPPER(role) = 'MENTOR'`, [mentorUserId]);
    if (!mentor) return res.status(404).json({ success: false, error: 'That mentor account is no longer available.' });

    const student = await getStudentByUserIdInDb(req.user.userId);
    if (!student?.id) return res.status(404).json({ success: false, error: 'Complete your student profile before requesting a mentor.' });

    const alreadyActive = await queryGet(`
      SELECT id, status FROM mentor_requests
      WHERE student_user_id = ? AND mentor_user_id = ? AND status IN ('PENDING', 'ACCEPTED')
      LIMIT 1
    `, [req.user.userId, mentorUserId]);
    if (alreadyActive) {
      return res.status(409).json({ success: false, error: alreadyActive.status === 'ACCEPTED'
        ? 'You already have an active mentoring connection with this mentor.'
        : 'You already have a pending request with this mentor.' });
    }

    const availableFields = {
      name: student.name || req.user.email?.split('@')[0] || 'Student',
      careerGoal: student.targetCareer || '',
      college: student.collegeName || '',
      program: student.branch || '',
      skills: Array.isArray(student.skills) ? student.skills : [],
    };
    const allowedFields = new Set(Object.keys(availableFields));
    const sharedProfile = {};
    for (const field of sharedFields) {
      if (!allowedFields.has(field)) continue;
      const value = availableFields[field];
      if (Array.isArray(value) ? value.length > 0 : Boolean(value)) sharedProfile[field] = value;
    }
    if (!sharedProfile.name) return res.status(400).json({ success: false, error: 'Your name is required for a one-to-one mentoring request.' });

    const id = `mentor-request-${crypto.randomUUID()}`;
    await queryRun(`
      INSERT INTO mentor_requests (
        id, student_user_id, student_id, mentor_user_id, career_goal, context_message,
        preferred_times, preferred_format, shared_profile, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `, [id, req.user.userId, student.id, mentorUserId, careerGoal, contextMessage, preferredTimes, preferredFormat, JSON.stringify(sharedProfile)]);

    return res.status(201).json({ success: true, message: 'Your mentor request has been sent.', requestId: id });
  } catch (error) {
    if (String(error.message || '').includes('UNIQUE constraint failed')) {
      return res.status(409).json({ success: false, error: 'You already have an active request with this mentor.' });
    }
    console.error('[Mentor Connect] Could not create request:', error.message);
    return res.status(500).json({ success: false, error: 'Could not send your request right now.' });
  }
});

// DELETE /api/mentor-connect/requests/:id (only the owning student can withdraw a pending request)
router.delete('/requests/:id', async (req, res) => {
  try {
    const result = await queryRun(`
      UPDATE mentor_requests SET status = 'WITHDRAWN', updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND student_user_id = ? AND status = 'PENDING'
    `, [cleanText(req.params.id, 120), req.user.userId]);
    if (!result.changes) return res.status(404).json({ success: false, error: 'Pending request not found.' });
    return res.json({ success: true, message: 'Your request was withdrawn.' });
  } catch (error) {
    console.error('[Mentor Connect] Could not withdraw request:', error.message);
    return res.status(500).json({ success: false, error: 'Could not withdraw the request right now.' });
  }
});

module.exports = router;
