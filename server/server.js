const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

dotenv.config();

// Non-blocking startup environment readiness summary (never logs secrets)
console.info('[Startup Env Check]', {
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtConfigured: Boolean(process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32),
  geminiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY),
  sandboxedCodeExecEnabled: process.env.ALLOW_UNSANDBOXED_CODE_EXECUTION === 'true'
});

const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const roadmapRoutes = require('./routes/roadmap');
const practiceRoutes = require('./routes/practice');
const resumeRoutes = require('./routes/resume');
const interviewRoutes = require('./routes/interview');
const recruiterRoutes = require('./routes/recruiter');
const collegeRoutes = require('./routes/college');
const mentorRoutes = require('./routes/mentor');
const mentorConnectRoutes = require('./routes/mentorConnect');
const adminRoutes = require('./routes/admin');
const skillGapRoutes = require('./routes/skillGap');
const communicationRoutes = require('./routes/communication');
const aiRoutes = require('./routes/ai');
const opportunityRoutes = require('./routes/opportunity');
const internshipsRoutes = require('./routes/internships');
const hackathonsRoutes = require('./routes/hackathons');
const dashboardRoutes = require('./routes/dashboard');
const openSourceRoutes = require('./routes/openSource');
const { startOpportunityScheduler } = require('./services/opportunityScheduler');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;

const isProduction = process.env.NODE_ENV === 'production';
const configuredOrigins = [
  process.env.CORS_ORIGINS,
  process.env.FRONTEND_URL,
  'https://skillbridge-alpha-five.vercel.app',
  ...(isProduction ? [] : ['http://localhost:5173', 'http://localhost:5174'])
]
  .filter(Boolean)
  .join(',');

const allowedOrigins = new Set(configuredOrigins
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean));

const corsOptionsBase = {
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token']
};

app.use(cors((req, callback) => {
  const origin = req.headers.origin;
  if (!origin) return callback(null, { ...corsOptionsBase, origin: true });
  const normalizedOrigin = origin.replace(/\/$/, '');
  const reqHost = req.headers.host;
  const sameHostOrigin = reqHost && (normalizedOrigin === `http://${reqHost}` || normalizedOrigin === `https://${reqHost}`);
  if (sameHostOrigin || allowedOrigins.has(normalizedOrigin)) {
    return callback(null, { ...corsOptionsBase, origin: true });
  }
  return callback(null, { ...corsOptionsBase, origin: false });
}));
// Larger limit needed for base64 audio payloads sent to /api/interview/transcribe
app.use(express.json({ limit: '25mb' }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/roadmap', roadmapRoutes);
app.use('/api/practice', practiceRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/communication', communicationRoutes);
app.use('/api/recruiter', recruiterRoutes);
app.use('/api/college', collegeRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/mentor-connect', mentorConnectRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/skill-gap', skillGapRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/opportunity', opportunityRoutes);
app.use('/api/internships', internshipsRoutes);
app.use('/api/hackathons', hackathonsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/open-source', openSourceRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'SkillBridge AI (Employability OS)',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

const clientDist = path.resolve(__dirname, '../client/dist');
const clientIndexPath = path.join(clientDist, 'index.html');
if (fs.existsSync(clientIndexPath)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api\/).*/, (req, res, next) => {
    res.sendFile(clientIndexPath, (err) => err && next(err));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      status: 'online',
      app: 'SkillBridge AI API',
      health: '/api/health'
    });
  });
}

app.listen(PORT, () => {
  console.log(`🚀 SkillBridge AI Server running on port ${PORT}`);
  startOpportunityScheduler();
});
