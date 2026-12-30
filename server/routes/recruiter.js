const express = require('express');
const router = express.Router();
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { mockCandidates, mockJobDrives, VALID_STATUSES } = require('../data/recruiterData');

router.use(authMiddleware, requireRoles('RECRUITER'));

function findCandidate(id) {
  return mockCandidates.find((c) => c.id === id);
}

// GET /api/recruiter/candidates
// Supports: search, branch, skill, status, minRoleMatch, minAtsScore, minCodingScore, minCommunicationScore
router.get('/candidates', (req, res) => {
  const {
    search,
    branch,
    skill,
    status,
    minRoleMatch,
    minAtsScore,
    minCodingScore,
    minCommunicationScore
  } = req.query;

  let candidates = [...mockCandidates];

  if (search) {
    const term = search.toLowerCase();
    candidates = candidates.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.targetCareer.toLowerCase().includes(term) ||
        c.collegeName.toLowerCase().includes(term)
    );
  }
  if (branch && branch !== 'All') {
    candidates = candidates.filter((c) => c.branch.toLowerCase().includes(String(branch).toLowerCase()));
  }
  if (skill) {
    const term = String(skill).toLowerCase();
    candidates = candidates.filter((c) => c.skills.some((s) => s.toLowerCase().includes(term)));
  }
  if (status && status !== 'All Candidates') {
    candidates = candidates.filter((c) => c.status === status);
  }
  if (minRoleMatch) candidates = candidates.filter((c) => c.roleMatchScore >= Number(minRoleMatch));
  if (minAtsScore) candidates = candidates.filter((c) => c.atsScore >= Number(minAtsScore));
  if (minCodingScore) candidates = candidates.filter((c) => c.codingScore >= Number(minCodingScore));
  if (minCommunicationScore) candidates = candidates.filter((c) => c.communicationScore >= Number(minCommunicationScore));

  return res.json({ total: candidates.length, candidates });
});

// GET /api/recruiter/candidates/:id
router.get('/candidates/:id', (req, res) => {
  const candidate = findCandidate(req.params.id);
  if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found' });
  return res.json({ success: true, candidate });
});

// PATCH /api/recruiter/candidates/:id/status
router.patch('/candidates/:id/status', (req, res) => {
  const { status } = req.body || {};
  if (!status || !VALID_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `status must be one of: ${VALID_STATUSES.join(', ')}`
    });
  }

  const candidate = findCandidate(req.params.id);
  if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found' });

  candidate.status = status;
  return res.json({ success: true, message: `Candidate status updated to "${status}"`, candidate });
});

// POST /api/recruiter/candidates/:id/schedule-interview
router.post('/candidates/:id/schedule-interview', (req, res) => {
  const { date, time, round } = req.body || {};
  if (!date || !time) {
    return res.status(400).json({ success: false, message: 'date and time are required' });
  }

  const candidate = findCandidate(req.params.id);
  if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found' });

  candidate.status = 'Interview Scheduled';
  candidate.scheduledInterview = { date, time, round: round || 'Technical Interview' };

  return res.json({ success: true, message: 'Interview scheduled', candidate });
});

// POST /api/recruiter/candidates/:id/notes
router.post('/candidates/:id/notes', (req, res) => {
  const { note, author } = req.body || {};
  if (!note || !note.trim()) {
    return res.status(400).json({ success: false, message: 'note text is required' });
  }

  const candidate = findCandidate(req.params.id);
  if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found' });

  const newNote = {
    id: `note-${Date.now()}`,
    text: note.trim(),
    author: author || 'Recruiter',
    createdAt: new Date().toISOString()
  };
  candidate.notes = [newNote, ...(candidate.notes || [])];

  return res.json({ success: true, candidate });
});

// GET /api/recruiter/jobs
router.get('/jobs', (req, res) => {
  return res.json({ jobs: mockJobDrives });
});

// POST /api/recruiter/jobs
router.post('/jobs', (req, res) => {
  const { jobTitle, jobDescription } = req.body || {};
  if (!jobTitle || !jobTitle.trim() || !jobDescription || !jobDescription.trim()) {
    return res.status(400).json({ success: false, message: 'jobTitle and jobDescription are required' });
  }

  const newDrive = {
    id: `job-drive-${Date.now()}`,
    status: 'Published',
    createdAt: new Date().toISOString(),
    aiRecommendedCandidates: mockCandidates.filter((c) => c.atsScore >= 80).map((c) => c.id),
    ...req.body
  };
  mockJobDrives.unshift(newDrive);
  return res.json({ success: true, job: newDrive });
});

module.exports = router;
