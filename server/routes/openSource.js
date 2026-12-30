/**
 * Open-Source Contribution Navigator Routes (/api/open-source/*)
 * Strictly additive; independent from existing Skill Gap, Roadmap, Forge, and Auth modules.
 */

const express = require('express');
const router = express.Router();
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { getStudentByUserIdInDb, getStudentByIdInDb } = require('../db/database');
const { createRateLimiter, sanitizeUntrustedText } = require('../services/aiClient');
const svc = require('../services/openSourceService');

const osAiLimiter = createRateLimiter({ windowMs: 60000, maxRequests: 20, name: 'open-source navigator' });

async function resolveStudentId(req) {
  const userId = req.user?.id || req.user?.userId;
  if (userId) {
    const s = (await getStudentByUserIdInDb(userId)) || (await getStudentByIdInDb(userId));
    if (s?.id) return s.id;
  }
  return req.user?.studentId || req.studentId || userId;
}

// Public OAuth callback (authenticated via HMAC-signed state bound to studentId/userId)
router.get('/github/callback', async (req, res) => {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5174').replace(/\/$/, '');
  const { code, state, error } = req.query || {};
  if (error || !code || !state) {
    return res.redirect(`${frontendUrl}/?os_github=error&reason=${encodeURIComponent(String(error || 'cancelled'))}`);
  }
  try {
    const result = await svc.completeOAuthCallback({ code, state });
    if (!result.ok) {
      return res.redirect(`${frontendUrl}/?os_github=error&reason=${encodeURIComponent(result.error || 'oauth_failed')}`);
    }
    return res.redirect(`${frontendUrl}/?os_github=connected`);
  } catch (err) {
    console.error('[OpenSource OAuth Callback Error]:', err.message || err);
    return res.redirect(`${frontendUrl}/?os_github=error&reason=server_error`);
  }
});

// All remaining endpoints require an authenticated STUDENT session
router.use(authMiddleware, requireRoles('STUDENT'));

// GET /api/open-source/overview — GitHub status + impact + saved repos + tracked items + profile context
router.get('/overview', async (req, res) => {
  try {
    const studentId = await resolveStudentId(req);
    const [impact, savedRepos, contributions, profileContext, github] = await Promise.all([
      svc.getContributionImpact(studentId),
      svc.listSavedRepos(studentId),
      svc.listContributions(studentId),
      svc.readStudentOpenSourceContext(studentId),
      svc.getGitHubConnectionPublic(studentId)
    ]);
    return res.json({
      success: true,
      github: github || { connected: false },
      impact,
      savedRepos,
      contributions,
      profileContext
    });
  } catch (err) {
    console.error('[OpenSource Overview Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Could not load Open-Source Navigator overview.' });
  }
});

// GET /api/open-source/github/connect — returns official GitHub OAuth authorization URL
router.get('/github/connect', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const userId = req.user?.userId || req.user?.id;
  const authInfo = svc.getOAuthConnectUrl(userId, studentId);
  if (!authInfo.configured) {
    return res.status(501).json({ success: false, configured: false, error: authInfo.error });
  }
  return res.json({ success: true, configured: true, authorizeUrl: authInfo.url });
});

// DELETE /api/open-source/github/disconnect — revoke/remove local GitHub connection cleanly
router.delete('/github/disconnect', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const resInfo = await svc.disconnectGitHub(studentId);
  return res.json({ success: true, ...resInfo });
});

// GET /api/open-source/repositories
router.get('/repositories', osAiLimiter, async (req, res) => {
  const studentId = await resolveStudentId(req);
  const result = await svc.discoverRepositories(studentId, {
    q: req.query.q,
    language: req.query.language,
    sort: req.query.sort,
    limit: req.query.limit,
    ai: req.query.ai !== 'false'
  });
  return res.status(result.success ? 200 : (result.status || 502)).json(result);
});

// GET /api/open-source/issues
router.get('/issues', osAiLimiter, async (req, res) => {
  const studentId = await resolveStudentId(req);
  const result = await svc.discoverGoodFirstIssues(studentId, {
    q: req.query.q,
    language: req.query.language,
    label: req.query.label,
    repo: req.query.repo,
    difficulty: req.query.difficulty,
    issueType: req.query.issueType,
    sort: req.query.sort,
    limit: req.query.limit
  });
  return res.status(result.success ? 200 : (result.status || 502)).json(result);
});

// POST /api/open-source/prepare — Grounded AI Contribution Preparation Assistant
router.post('/prepare', osAiLimiter, async (req, res) => {
  const studentId = await resolveStudentId(req);
  const { repoFullName, issueNumber, issueUrl } = req.body || {};
  const result = await svc.prepareIssueGuidance(studentId, { repoFullName, issueNumber, issueUrl });
  return res.status(result.success ? 200 : (result.status || 502)).json(result);
});

// Saved Repositories
router.get('/saved-repos', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const repos = await svc.listSavedRepos(studentId);
  return res.json({ success: true, repos });
});

router.post('/saved-repos', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const body = req.body || {};
  const slug = svc.parseRepoSlug(body.fullName);
  if (!slug || typeof body.repoUrl !== 'string' || !body.repoUrl.startsWith('https://github.com/')) {
    return res.status(400).json({ success: false, error: 'Valid GitHub repository fullName and URL required.' });
  }
  const repos = await svc.upsertSavedRepo(studentId, body);
  return res.status(201).json({ success: true, repos });
});

router.delete('/saved-repos/:id', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const removed = await svc.removeSavedRepo(studentId, req.params.id);
  return res.json({ success: true, removed });
});

// Contribution Tracker
router.get('/contributions', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const contributions = await svc.listContributions(studentId);
  return res.json({ success: true, contributions });
});

router.post('/contributions', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const body = req.body || {};
  const parsedUrl = svc.parseGitHubIssueUrl(body.issueUrl);
  if (!parsedUrl || !body.issueTitle) {
    return res.status(400).json({ success: false, error: 'Valid https://github.com/owner/repo/issues/<number> URL and title required.' });
  }
  const status = svc.CONTRIBUTION_STATUSES.includes(body.status) ? body.status : 'Saved';
  const item = await svc.upsertContribution(studentId, {
    issueUrl: parsedUrl.cleanUrl,
    issueNumber: parsedUrl.issueNumber,
    issueTitle: sanitizeUntrustedText(body.issueTitle, 200),
    issueState: body.issueState === 'closed' ? 'closed' : 'open',
    repoFullName: parsedUrl.repoFullName,
    repoUrl: `https://github.com/${parsedUrl.repoFullName}`,
    labels: Array.isArray(body.labels) ? body.labels.slice(0, 8) : [],
    language: sanitizeUntrustedText(body.language || '', 40),
    difficultyEstimate: sanitizeUntrustedText(body.difficultyEstimate || 'Beginner', 24),
    status,
    verificationSource: 'manual',
    notes: sanitizeUntrustedText(body.notes || '', 800),
    prepSnapshot: body.prepSnapshot || null
  });
  return res.status(201).json({ success: true, contribution: item });
});

router.patch('/contributions/:id', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const body = req.body || {};
  const updates = {};

  if (body.status !== undefined) {
    if (!svc.CONTRIBUTION_STATUSES.includes(body.status)) {
      return res.status(400).json({ success: false, error: `Status must be one of: ${svc.CONTRIBUTION_STATUSES.join(', ')}` });
    }
    updates.status = body.status;
  }
  if (body.notes !== undefined) {
    updates.notes = sanitizeUntrustedText(body.notes, 800);
  }
  if (body.prUrl !== undefined) {
    if (!body.prUrl) {
      updates.prUrl = null;
      updates.prNumber = null;
      updates.prState = null;
      updates.prMerged = false;
      updates.verificationSource = 'manual';
    } else {
      const parsedPr = svc.parseGitHubPrUrl(body.prUrl);
      if (!parsedPr) {
        return res.status(400).json({ success: false, error: 'PR URL must be https://github.com/owner/repo/pull/<number>.' });
      }
      updates.prUrl = parsedPr.cleanUrl;
      updates.prNumber = parsedPr.prNumber;
      updates.verificationSource = 'manual';
    }
  }

  const updated = await svc.updateContributionFields(studentId, req.params.id, updates);
  if (!updated) return res.status(404).json({ success: false, error: 'Contribution not found.' });
  return res.json({ success: true, contribution: updated });
});

router.post('/contributions/:id/sync-pr', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const result = await svc.syncContributionPr(studentId, req.params.id, req.body?.prUrl);
  return res.status(result.success ? 200 : (result.status || 502)).json(result);
});

router.delete('/contributions/:id', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const deleted = await svc.deleteContribution(studentId, req.params.id);
  return res.json({ success: true, deleted });
});

router.get('/impact', async (req, res) => {
  const studentId = await resolveStudentId(req);
  const impact = await svc.getContributionImpact(studentId);
  return res.json(impact);
});

module.exports = router;
