const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');

router.use(authMiddleware, requireRoles('MENTOR'));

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
      resolve({ changes: this.changes });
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
    studentName: sharedProfile.name || 'SkillBridge student',
    sharedProfile,
    careerGoal: row.career_goal,
    contextMessage: row.context_message,
    preferredTimes: row.preferred_times,
    preferredFormat: row.preferred_format,
    status: row.status,
    mentorResponse: row.mentor_response,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function loadRequests(mentorUserId) {
  const rows = await queryAll(`
    SELECT * FROM mentor_requests
    WHERE mentor_user_id = ?
    ORDER BY CASE status WHEN 'PENDING' THEN 0 WHEN 'ACCEPTED' THEN 1 WHEN 'REJECTED' THEN 2 ELSE 3 END,
             updated_at DESC
  `, [mentorUserId]);
  return rows.map(serializeRequest);
}

// GET /api/mentor/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const [profile, requests] = await Promise.all([
      queryGet(`SELECT * FROM mentor_profiles WHERE mentor_user_id = ?`, [req.user.userId]),
      loadRequests(req.user.userId),
    ]);
    return res.json({
      success: true,
      profile: {
        headline: profile?.headline || '',
        organization: profile?.organization || '',
        expertise: parseExpertise(profile?.expertise),
        bio: profile?.bio || '',
        availability: profile?.availability || '',
      },
      requests,
      stats: {
        pending: requests.filter((request) => request.status === 'PENDING').length,
        accepted: requests.filter((request) => request.status === 'ACCEPTED').length,
        completed: 0,
      },
    });
  } catch (error) {
    console.error('[Mentor Portal] Could not load dashboard:', error.message);
    return res.status(500).json({ success: false, error: 'Could not load the mentor dashboard right now.' });
  }
});

// GET /api/mentor/profile
router.get('/profile', async (req, res) => {
  try {
    const profile = await queryGet(`SELECT * FROM mentor_profiles WHERE mentor_user_id = ?`, [req.user.userId]);
    return res.json({
      success: true,
      profile: {
        headline: profile?.headline || '',
        organization: profile?.organization || '',
        expertise: parseExpertise(profile?.expertise),
        bio: profile?.bio || '',
        availability: profile?.availability || '',
      },
    });
  } catch (error) {
    console.error('[Mentor Portal] Could not load profile:', error.message);
    return res.status(500).json({ success: false, error: 'Could not load your mentor profile.' });
  }
});

// PUT /api/mentor/profile — mentor-authored information shown in the student directory.
router.put('/profile', async (req, res) => {
  try {
    const headline = cleanText(req.body?.headline, 120);
    const organization = cleanText(req.body?.organization, 120);
    const bio = cleanText(req.body?.bio, 600);
    const availability = cleanText(req.body?.availability, 180);
    const expertise = Array.isArray(req.body?.expertise)
      ? req.body.expertise.map((item) => cleanText(item, 40)).filter(Boolean).slice(0, 12).join(', ')
      : cleanText(req.body?.expertise, 480);

    if (headline.length < 5) return res.status(400).json({ success: false, error: 'Add a short professional headline.' });
    if (!parseExpertise(expertise).length) return res.status(400).json({ success: false, error: 'Add at least one area of expertise.' });
    if (availability.length < 3) return res.status(400).json({ success: false, error: 'Add a short availability note.' });

    await queryRun(`
      INSERT INTO mentor_profiles (mentor_user_id, headline, organization, expertise, bio, availability, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(mentor_user_id) DO UPDATE SET
        headline = excluded.headline,
        organization = excluded.organization,
        expertise = excluded.expertise,
        bio = excluded.bio,
        availability = excluded.availability,
        updated_at = CURRENT_TIMESTAMP
    `, [req.user.userId, headline, organization, expertise, bio, availability]);

    return res.json({ success: true, profile: { headline, organization, expertise: parseExpertise(expertise), bio, availability } });
  } catch (error) {
    console.error('[Mentor Portal] Could not save profile:', error.message);
    return res.status(500).json({ success: false, error: 'Could not save your mentor profile right now.' });
  }
});

// GET /api/mentor/requests — only requests addressed to this mentor.
router.get('/requests', async (req, res) => {
  try {
    return res.json({ success: true, requests: await loadRequests(req.user.userId) });
  } catch (error) {
    console.error('[Mentor Portal] Could not load requests:', error.message);
    return res.status(500).json({ success: false, error: 'Could not load mentor requests right now.' });
  }
});

// PATCH /api/mentor/requests/:id — accept or reject a pending request owned by this mentor.
router.patch('/requests/:id', async (req, res) => {
  try {
    const action = String(req.body?.action || '').toUpperCase();
    const response = cleanText(req.body?.response, 500);
    if (!['ACCEPT', 'REJECT'].includes(action)) {
      return res.status(400).json({ success: false, error: 'Choose accept or reject for this request.' });
    }

    const status = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
    const result = await queryRun(`
      UPDATE mentor_requests SET status = ?, mentor_response = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND mentor_user_id = ? AND status = 'PENDING'
    `, [status, response, cleanText(req.params.id, 120), req.user.userId]);
    if (!result.changes) {
      const existing = await queryGet(`SELECT status FROM mentor_requests WHERE id = ? AND mentor_user_id = ?`, [cleanText(req.params.id, 120), req.user.userId]);
      if (!existing) return res.status(404).json({ success: false, error: 'Request not found.' });
      return res.status(409).json({ success: false, error: 'This request has already been handled.' });
    }

    const requests = await loadRequests(req.user.userId);
    return res.json({ success: true, message: `Request ${action.toLowerCase()}ed.`, requests });
  } catch (error) {
    console.error('[Mentor Portal] Could not decide request:', error.message);
    return res.status(500).json({ success: false, error: 'Could not update this request right now.' });
  }
});

module.exports = router;
