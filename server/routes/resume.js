const express = require('express');
const router = express.Router();
const { evaluateResume } = require('../services/aiService');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { 
  getResumeDataFromDb, 
  saveResumeDataInDb, 
  getStudentByUserIdInDb, 
  getStudentByIdInDb, 
  updateStudentInDb,
  getUserProjectsFromDb,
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

// GET /api/resume (Load Saved Resume Data from SQLite)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    let resumeData = await getResumeDataFromDb(studentId);

    if (!resumeData) {
      const student = await getStudentByIdInDb(studentId) || await getStudentByUserIdInDb(studentId);
      const projects = await getUserProjectsFromDb(studentId);
      
      resumeData = {
        personalInfo: {
          fullName: student?.name || '',
          email: student?.email || '',
          phone: '',
          location: student?.collegeName || '',
          linkedin: '',
          github: ''
        },
        education: [
          {
            degree: student?.branch || 'Bachelor of Technology in CSE',
            institution: student?.collegeName || 'Vellore Institute of Technology',
            location: '',
            graduationYear: String(student?.graduationYear || 2026),
            gpa: student?.cgpa ? String(student.cgpa) : ''
          }
        ],
        skills: Array.isArray(student?.skills) ? student.skills : ['React.js', 'Node.js', 'TypeScript', 'SQL', 'Git & GitHub'],
        projects: projects.length > 0 ? projects.map(p => ({
          title: p.title,
          description: p.description || '',
          technologies: p.technology ? [p.technology] : ['JavaScript', 'Node.js'],
          link: ''
        })) : [],
        experience: []
      };
    }

    return res.json({ success: true, resumeData });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/resume/save (Persist Resume Data into SQLite)
router.post('/save', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const { resumeData } = req.body;
    if (!resumeData) {
      return res.status(400).json({ success: false, error: 'resumeData is required' });
    }
    await saveResumeDataInDb(studentId, resumeData);
    logUserActivityInDb(studentId, 'resume', 'ATS Resume', 'Updated ATS Resume Data', 50).catch(() => {});
    return res.json({ success: true, resumeData });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/resume/analyze (ATS Evaluate Resume & Update Student Score in SQLite)
router.post('/analyze', authMiddleware, async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const { personalInfo, education, skills, projects, experience, targetRole } = req.body || {};
    const resumeData = { personalInfo, education, skills, projects, experience };
    const student = (await getStudentByIdInDb(studentId)) || (await getStudentByUserIdInDb(studentId));
    const role = targetRole || student?.targetCareer || 'Full Stack Developer';

    await saveResumeDataInDb(studentId, resumeData);

    const analysis = await evaluateResume({ ...resumeData, targetRole: role });
    const atsScore = typeof analysis?.atsScore === 'number' ? analysis.atsScore : 0;

    await updateStudentInDb(studentId, {
      resumeScore: atsScore,
      ...(Array.isArray(skills) && skills.length > 0 ? { skills } : {})
    }).catch(() => {});
    logUserActivityInDb(studentId, 'resume', 'ATS Resume', `ATS Resume Evaluation (${role}: ${atsScore}%)`, atsScore).catch(() => {});

    return res.json(analysis);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
