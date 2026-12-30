const express = require('express');
const router = express.Router();
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { mockStudents, mockSkills, mockJobs } = require('../data/mockData');
const {
  db,
  findUserByEmailInDb,
  createUserInDb,
  listUsersFromDb
} = require('../db/database');

const PROVISIONABLE_ROLES = new Set(['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN']);

router.use(authMiddleware, requireRoles('ADMIN'));

// GET /api/admin/overview
router.get('/overview', (req, res) => {
  return res.json({
    totalUsers: 1485,
    activeStudents: mockStudents.length + 1200,
    registeredRecruiters: 84,
    partnerColleges: 32,
    activeRoadmaps: 1120,
    skillsTaxonomyCount: mockSkills.length,
    jobsPostedCount: mockJobs.length + 140,
    systemStatus: "ALL_SYSTEMS_OPERATIONAL"
  });
});

// GET /api/admin/users — list provisioned accounts without exposing password hashes
router.get('/users', async (req, res) => {
  try {
    const users = await listUsersFromDb();
    return res.json({ success: true, users });
  } catch (err) {
    console.error('[Admin Users List Error]:', err);
    return res.status(500).json({ success: false, error: 'Failed to load provisioned users.' });
  }
});

// POST /api/admin/users — provision verified Mentor, Recruiter, College, Student, or Admin accounts
router.post('/users', async (req, res) => {
  try {
    const { name, email, password, role, headline, organization, expertise, availability } = req.body || {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanRole = typeof role === 'string' ? role.trim().toUpperCase() : '';

    if (!cleanEmail) {
      return res.status(400).json({ success: false, error: 'Email address is required.' });
    }
    if (!cleanName) {
      return res.status(400).json({ success: false, error: 'Full name is required.' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, error: 'Password must be at least 8 characters.' });
    }
    if (!PROVISIONABLE_ROLES.has(cleanRole)) {
      return res.status(400).json({ success: false, error: 'Role must be STUDENT, RECRUITER, COLLEGE, MENTOR, or ADMIN.' });
    }

    const existing = await findUserByEmailInDb(cleanEmail);
    if (existing) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    }

    const { user, student } = await createUserInDb({
      email: cleanEmail,
      password,
      name: cleanName,
      role: cleanRole
    });

    if (cleanRole === 'MENTOR') {
      await new Promise((resolve) => {
        db.run(
          `INSERT OR IGNORE INTO mentor_profiles (mentor_user_id, headline, organization, expertise, bio, availability)
           VALUES (?, ?, ?, ?, '', ?)`,
          [
            user.id,
            typeof headline === 'string' ? headline.trim().slice(0, 120) : '',
            typeof organization === 'string' ? organization.trim().slice(0, 120) : '',
            Array.isArray(expertise)
              ? expertise.map((e) => String(e).trim()).filter(Boolean).join(', ')
              : (typeof expertise === 'string' ? expertise.trim().slice(0, 480) : ''),
            typeof availability === 'string' ? availability.trim().slice(0, 180) : ''
          ],
          () => resolve()
        );
      });
    }

    return res.status(201).json({ success: true, user, student });
  } catch (err) {
    console.error('[Admin Provision User Error]:', err);
    return res.status(500).json({ success: false, error: err.message || 'Could not provision user.' });
  }
});

module.exports = router;
