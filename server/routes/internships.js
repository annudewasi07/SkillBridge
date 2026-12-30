const express = require('express');
const router = express.Router();
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const {
  dbAll,
  dbGet,
  dbRun,
  parseJsonSafe,
  loadStudentProfileSignals,
  computeInternshipMatch,
} = require('../services/opportunityMatcher');
const { runInternshipSync } = require('../services/opportunityScheduler');

router.use(authMiddleware, requireRoles('STUDENT'));

const VALID_STATUSES = ['discovered', 'saved', 'applied', 'interviewing', 'offer'];

router.get('/', async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    const profile = await loadStudentProfileSignals(userId, req.studentId);
    const studentId = profile.studentId;

    // If database has 0 active internships yet, trigger an immediate sync once
    const existingCount = await dbGet('SELECT COUNT(*) AS cnt FROM internships WHERE is_active = 1');
    if (!existingCount?.cnt) {
      await runInternshipSync();
    }

    const q = String(req.query.q || '').trim().toLowerCase();
    const locationScope = String(req.query.locationScope || 'all');
    const workMode = String(req.query.workMode || 'all');
    const source = String(req.query.source || 'all');
    const skillFilter = String(req.query.skill || '').trim().toLowerCase();
    const tab = String(req.query.tab || 'all'); // all | recommended | saved | applied
    const sort = String(req.query.sort || 'match'); // match | recent
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(30, Math.max(6, parseInt(req.query.limit, 10) || 12));

    const rows = await dbAll(
      `SELECT i.*,
              a.saved AS user_saved,
              a.status AS user_status,
              a.reminder_at AS user_reminder_at,
              a.notes AS user_notes,
              a.applied_at AS user_applied_at
       FROM internships i
       LEFT JOIN student_internship_actions a
         ON a.internship_id = i.id AND a.student_id = ?
       WHERE i.is_active = 1`,
      [studentId]
    );

    const enriched = rows.map((row) => {
      const skills = parseJsonSafe(row.skills_json, []);
      const match = computeInternshipMatch(row, profile);
      const saved = Boolean(row.user_saved);
      const userStatus = row.user_status || (saved ? 'saved' : 'discovered');
      return {
        id: row.id,
        externalId: row.external_id,
        source: row.source,
        sourceBoard: row.source_board,
        sourceUrl: row.source_url,
        applyUrl: row.apply_url,
        company: row.company,
        title: row.title,
        department: row.department,
        location: row.location,
        countryScope: row.country_scope,
        workMode: row.work_mode,
        descriptionExcerpt: row.description_excerpt,
        skills,
        stipend: row.stipend,
        deadline: row.deadline,
        postedAt: row.posted_at,
        fetchedAt: row.fetched_at,
        match,
        interaction: {
          saved,
          status: userStatus,
          reminderAt: row.user_reminder_at || null,
          notes: row.user_notes || '',
          appliedAt: row.user_applied_at || null,
        },
      };
    });

    const counts = {
      all: enriched.length,
      recommended: enriched.filter((item) => item.match.score !== null && item.match.score >= 50).length,
      saved: enriched.filter((item) => item.interaction.saved).length,
      applied: enriched.filter((item) => ['applied', 'interviewing', 'offer'].includes(item.interaction.status)).length,
    };

    let filtered = enriched.filter((item) => {
      if (tab === 'recommended') {
        if (profile.hasProfileEvidence && (item.match.score === null || item.match.score < 35)) return false;
      } else if (tab === 'saved') {
        if (!item.interaction.saved) return false;
      } else if (tab === 'applied') {
        if (!['applied', 'interviewing', 'offer'].includes(item.interaction.status)) return false;
      }

      if (locationScope !== 'all' && item.countryScope !== locationScope) return false;
      if (workMode !== 'all' && item.workMode !== workMode) return false;
      if (source !== 'all' && item.source !== source) return false;
      if (skillFilter && !item.skills.some((s) => s.toLowerCase().includes(skillFilter))) return false;
      if (q) {
        const hay = `${item.title} ${item.company} ${item.location} ${item.department || ''} ${item.skills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (sort === 'recent') {
        return new Date(b.postedAt || b.fetchedAt || 0).getTime() - new Date(a.postedAt || a.fetchedAt || 0).getTime();
      }
      const sa = a.match.score ?? -1;
      const sb = b.match.score ?? -1;
      if (sb !== sa) return sb - sa;
      return new Date(b.postedAt || b.fetchedAt || 0).getTime() - new Date(a.postedAt || a.fetchedAt || 0).getTime();
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const items = filtered.slice((safePage - 1) * limit, safePage * limit);

    const lastRun = await dbGet(
      `SELECT MAX(ran_at) AS lastSyncedAt FROM opportunity_ingestion_runs WHERE kind = 'internships' AND status = 'ok'`
    );
    const availableSkills = Array.from(new Set(enriched.flatMap((i) => i.skills))).sort();

    return res.json({
      success: true,
      items,
      pagination: { page: safePage, limit, total, totalPages },
      counts,
      availableSkills,
      profile: {
        hasProfileEvidence: profile.hasProfileEvidence,
        skillsCount: profile.canonicalSkills.length,
        skills: profile.canonicalSkills.slice(0, 12),
        targetCareer: profile.targetCareer,
      },
      freshness: {
        lastSyncedAt: lastRun?.lastSyncedAt || null,
        sources: ['Greenhouse', 'Lever', 'Ashby'],
      },
    });
  } catch (err) {
    console.error('[Internships List Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Unable to load live internships right now.' });
  }
});

router.get('/sources', async (_req, res) => {
  try {
    const runs = await dbAll(
      `SELECT source, status, fetched_count AS fetchedCount, active_count AS activeCount, error_message AS errorMessage, ran_at AS ranAt
       FROM opportunity_ingestion_runs
       WHERE kind = 'internships'
       ORDER BY ran_at DESC LIMIT 20`
    );
    return res.json({ success: true, runs });
  } catch {
    return res.status(500).json({ success: false, error: 'Unable to load source telemetry.' });
  }
});

router.post('/refresh', async (_req, res) => {
  try {
    const result = await runInternshipSync({ force: true });
    if (result.skipped) {
      return res.status(429).json({ success: false, error: result.reason });
    }
    return res.json({ success: true, ...result });
  } catch (err) {
    console.error('[Internships Refresh Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Failed to refresh internship feeds.' });
  }
});

router.put('/:id/action', async (req, res) => {
  try {
    const internshipId = String(req.params.id || '').trim();
    const exists = await dbGet('SELECT id FROM internships WHERE id = ?', [internshipId]);
    if (!exists) {
      return res.status(404).json({ success: false, error: 'Internship listing not found.' });
    }

    const userId = req.user?.id || req.user?.userId;
    const profile = await loadStudentProfileSignals(userId, req.studentId);
    const studentId = profile.studentId;

    const current = await dbGet(
      'SELECT * FROM student_internship_actions WHERE student_id = ? AND internship_id = ?',
      [studentId, internshipId]
    );

    const nextSaved = typeof req.body?.saved === 'boolean' ? (req.body.saved ? 1 : 0) : (current?.saved ?? 0);
    const requestedStatus = req.body?.status ? String(req.body.status) : (current?.status || (nextSaved ? 'saved' : 'discovered'));
    if (!VALID_STATUSES.includes(requestedStatus)) {
      return res.status(400).json({ success: false, error: 'Invalid application status.' });
    }

    const reminderAt = req.body?.reminderAt !== undefined
      ? (req.body.reminderAt ? String(req.body.reminderAt).slice(0, 40) : null)
      : (current?.reminder_at || null);
    const notes = req.body?.notes !== undefined
      ? String(req.body.notes || '').slice(0, 600)
      : (current?.notes || '');
    const appliedAt = ['applied', 'interviewing', 'offer'].includes(requestedStatus)
      ? (current?.applied_at || new Date().toISOString())
      : null;

    await dbRun(
      `INSERT INTO student_internship_actions (student_id, internship_id, saved, status, reminder_at, notes, applied_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(student_id, internship_id) DO UPDATE SET
         saved = excluded.saved,
         status = excluded.status,
         reminder_at = excluded.reminder_at,
         notes = excluded.notes,
         applied_at = excluded.applied_at,
         updated_at = CURRENT_TIMESTAMP`,
      [studentId, internshipId, nextSaved, requestedStatus, reminderAt, notes, appliedAt]
    );

    return res.json({
      success: true,
      interaction: {
        saved: Boolean(nextSaved),
        status: requestedStatus,
        reminderAt,
        notes,
        appliedAt,
      },
    });
  } catch (err) {
    console.error('[Internship Action Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Could not update internship interaction.' });
  }
});

module.exports = router;
