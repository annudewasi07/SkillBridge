const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { 
  findUserByEmailInDb, 
  findUserByIdInDb, 
  createUserInDb, 
  getStudentByUserIdInDb 
} = require('../db/database');
const { JWT_SECRET, authMiddleware } = require('../middleware/authMiddleware');

// 1. POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, role = 'STUDENT', avatarUrl } = req.body;

    if (String(role).toUpperCase() !== 'STUDENT') {
      return res.status(403).json({ success: false, error: 'Public registration is limited to student accounts. Staff access must be provisioned by an administrator.' });
    }
    
    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ success: false, error: 'Email address is required.' });
    }

    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, error: 'Password must be at least 8 characters.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = (typeof name === 'string' && name.trim()) || cleanEmail.split('@')[0];

    const existingUser = await findUserByEmailInDb(cleanEmail);
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'An account with this email address already exists.' });
    }

    const { user, student } = await createUserInDb({
      email: cleanEmail,
      password: password,
      name: cleanName,
      role: 'STUDENT',
      avatarUrl
    });

    const token = jwt.sign(
      { userId: user.id, studentId: student?.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl
      },
      student
    });
  } catch (err) {
    console.error('[Auth Signup Error]:', err);
    return res.status(500).json({ success: false, error: err.message || 'Signup failed' });
  }
});

// 2. POST /api/auth/login
const ALLOWED_ROLES = new Set(['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN']);

router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body || {};

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ success: false, error: 'Email address is required.' });
    }

    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, error: 'Password is required.' });
    }

    const hasRequestedRole = role !== undefined && role !== null && String(role).trim() !== '';
    const requestedRole = hasRequestedRole ? String(role).trim().toUpperCase() : null;
    if (requestedRole && !ALLOWED_ROLES.has(requestedRole)) {
      return res.status(400).json({ success: false, error: `Unsupported operating role: ${requestedRole}.` });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await findUserByEmailInDb(cleanEmail);

    if (!user) {
      return res.status(401).json({ success: false, error: 'No account found with this email address.' });
    }

    if (!user.password_hash) {
      return res.status(401).json({ success: false, error: 'This account was registered via Google/GitHub OAuth.' });
    }

    const valid = bcrypt.compareSync(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Incorrect password. Please try again.' });
    }

    const userRole = String(user.role || 'STUDENT').toUpperCase();
    if (!ALLOWED_ROLES.has(userRole)) {
      return res.status(403).json({ success: false, error: 'Account role is not permitted to sign in.' });
    }

    if (requestedRole && requestedRole !== userRole) {
      return res.status(403).json({
        success: false,
        error: `This account is registered under the ${userRole} role, not ${requestedRole}. Select ${userRole} as your Operating Role to sign in.`
      });
    }

    const student = (userRole === 'STUDENT') ? await getStudentByUserIdInDb(user.id) : null;

    const token = jwt.sign(
      { userId: user.id, studentId: student?.id, email: user.email, role: userRole },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: userRole,
        avatarUrl: user.avatar_url || user.avatarUrl
      },
      student
    });
  } catch (err) {
    console.error('[Auth Login Error]:', err);
    return res.status(500).json({ success: false, error: err.message || 'Login failed' });
  }
});

// 3. GET /api/auth/me
router.get('/me', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    const user = await findUserByIdInDb(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User profile not found' });
    }

    const student = (user.role === 'STUDENT') ? await getStudentByUserIdInDb(user.id) : null;

    return res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatar_url || user.avatarUrl
      },
      student
    });
  } catch (err) {
    console.error('[Auth Me Error]:', err);
    return res.status(500).json({ success: false, error: err.message || 'Profile lookup failed' });
  }
});

// -------------------------------------------------------------
// 4. REAL GOOGLE OAUTH 2.0 ENDPOINTS
// -------------------------------------------------------------
router.get('/google', (req, res) => {
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/auth/google/callback';
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    return res.status(500).send('GOOGLE_CLIENT_ID is not configured in .env file.');
  }

  const googleUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
    new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'select_account'
    }).toString();

  return res.redirect(googleUrl);
});

router.get('/google/callback', async (req, res) => {
  const { code, error } = req.query;
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

  if (error || !code) {
    console.error('[Google OAuth Error]:', error || 'No authorization code');
    return res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error || 'Google authorization was cancelled')}`);
  }

  try {
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/auth/google/callback';
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    // Exchange authorization code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      }).toString()
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error('[Google Token Exchange Error]:', tokenData);
      return res.redirect(`${frontendUrl}/login?error=google_token_failed`);
    }

    // Fetch Google user profile
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });

    const profile = await profileRes.json();
    if (!profileRes.ok || !profile.email) {
      console.error('[Google Profile Error]:', profile);
      return res.redirect(`${frontendUrl}/login?error=google_profile_failed`);
    }

    // Find or create user in SQLite DB
    const cleanEmail = profile.email.toLowerCase().trim();
    let user = await findUserByEmailInDb(cleanEmail);

    if (!user) {
      const created = await createUserInDb({
        email: cleanEmail,
        password: `oauth_google_${Date.now()}_${Math.random()}`,
        name: profile.name || cleanEmail.split('@')[0],
        role: 'STUDENT',
        avatarUrl: profile.picture
      });
      user = created.user;
    }

    const student = user.role === 'STUDENT' ? await getStudentByUserIdInDb(user.id) : null;

    // Generate signed JWT
    const token = jwt.sign(
      { userId: user.id, studentId: student?.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.redirect(`${frontendUrl}/login?token=${token}&role=${user.role}`);
  } catch (err) {
    console.error('[Google OAuth Exception]:', err);
    return res.redirect(`${frontendUrl}/login?error=google_auth_failed`);
  }
});

// -------------------------------------------------------------
// 5. REAL GITHUB OAUTH 2.0 ENDPOINTS
// -------------------------------------------------------------
router.get('/github', (req, res) => {
  const redirectUri = process.env.GITHUB_REDIRECT_URI || 'http://localhost:5000/api/auth/github/callback';
  const clientId = process.env.GITHUB_CLIENT_ID;

  if (!clientId) {
    return res.status(500).send('GITHUB_CLIENT_ID is not configured in .env file.');
  }

  const githubUrl = `https://github.com/login/oauth/authorize?` +
    new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: 'user:email'
    }).toString();

  return res.redirect(githubUrl);
});

router.get('/github/callback', async (req, res) => {
  const { code, error } = req.query;
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

  if (error || !code) {
    console.error('[GitHub OAuth Error]:', error || 'No authorization code');
    return res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error || 'GitHub authorization was cancelled')}`);
  }

  try {
    const redirectUri = process.env.GITHUB_REDIRECT_URI || 'http://localhost:5000/api/auth/github/callback';
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    // Exchange authorization code for GitHub access token
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code: String(code),
        redirect_uri: redirectUri
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error('[GitHub Token Exchange Error]:', tokenData);
      return res.redirect(`${frontendUrl}/login?error=github_token_failed`);
    }

    // Fetch GitHub user profile
    const profileRes = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'User-Agent': 'SkillBridge-App'
      }
    });

    const profile = await profileRes.json();
    let email = profile.email;

    // If GitHub email is private, fetch primary email from /user/emails
    if (!email) {
      const emailRes = await fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'User-Agent': 'SkillBridge-App'
        }
      });
      const emails = await emailRes.json();
      if (Array.isArray(emails)) {
        const primary = emails.find(e => e.primary && e.verified) || emails[0];
        if (primary) email = primary.email;
      }
    }

    if (!email) {
      email = `${profile.login}@github.com`;
    }

    const cleanEmail = email.toLowerCase().trim();
    let user = await findUserByEmailInDb(cleanEmail);

    if (!user) {
      const created = await createUserInDb({
        email: cleanEmail,
        password: `oauth_github_${Date.now()}_${Math.random()}`,
        name: profile.name || profile.login || cleanEmail.split('@')[0],
        role: 'STUDENT',
        avatarUrl: profile.avatar_url
      });
      user = created.user;
    }

    const student = user.role === 'STUDENT' ? await getStudentByUserIdInDb(user.id) : null;

    // Generate signed JWT
    const token = jwt.sign(
      { userId: user.id, studentId: student?.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.redirect(`${frontendUrl}/login?token=${token}&role=${user.role}`);
  } catch (err) {
    console.error('[GitHub OAuth Exception]:', err);
    return res.redirect(`${frontendUrl}/login?error=github_auth_failed`);
  }
});

module.exports = router;
