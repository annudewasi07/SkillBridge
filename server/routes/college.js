const express = require('express');
const router = express.Router();
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { mockCollegeAnalytics } = require('../data/mockData');

router.use(authMiddleware, requireRoles('COLLEGE'));

// GET /api/college/analytics
router.get('/analytics', (req, res) => {
  return res.json(mockCollegeAnalytics);
});

module.exports = router;
