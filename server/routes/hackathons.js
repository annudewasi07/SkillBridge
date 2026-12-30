const express = require('express');
const router = express.Router();
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const {
  dbAll,
  dbGet,
  dbRun,
  parseJsonSafe,
  loadStudentProfileSignals,
  computeHackathonMatch,
} = require('../services/opportunityMatcher');
const { runHackathonSync } = require('../services/opportunityScheduler');

router.use(authMiddleware, requireRoles('STUDENT'));

const VALID_STATUSES = ['discovered', 'saved', 'registered', 'submitted'];

function isHackathonExpired(row) {
  const now = Date.now();
  const candidates = [row.registration_deadline, row.ends_at].filter(Boolean);
  for (const val of candidates) {
    const s = String(val).trim();
    // Parse explicit ISO dates or timestamps safely without misreading relative strings ("12 days left")
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const ts = new Date(s).getTime();
      if (Number.isFinite(ts) && ts < now) {
        return true;
      }
    }
  }
  const label = String(row.date_label || '').toLowerCase();
  if (/\b(closed|ended|expired)\b/.test(label)) return true;
  return false;
}

router.get('/', async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    const profile = await loadStudentProfileSignals(userId, req.studentId);
    const studentId = profile.studentId;

    const existingCount = await dbGet('SELECT COUNT(*) AS cnt FROM hackathons WHERE is_active = 1');
    if (!existingCount?.cnt) {
      await runHackathonSync();
    }

    const q = String(req.query.q || '').trim().toLowerCase();
    const region = String(req.query.region || 'all'); // all | India | Global | Online
    const mode = String(req.query.mode || 'all').toLowerCase(); // all | online | offline
    const format = String(req.query.format || 'all'); // all | Online | In-Person | Hybrid | Unspecified
    const preferredLocation = String(req.query.preferredLocation || '').trim();
    const status = String(req.query.status || 'all'); // all | Open | Upcoming
    const source = String(req.query.source || 'all'); // all | Devpost | MLH | Unstop
    const themeFilter = String(req.query.theme || '').trim().toLowerCase();
    const tab = String(req.query.tab || 'all'); // all | recommended | saved | registered
    const sort = String(req.query.sort || 'match'); // match | soonest
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(30, Math.max(6, parseInt(req.query.limit, 10) || 12));

    const rows = await dbAll(
      `SELECT h.*,
              a.saved AS user_saved,
              a.status AS user_status,
              a.reminder_at AS user_reminder_at,
              a.team_note AS user_team_note,
              a.registered_at AS user_registered_at
       FROM hackathons h
       LEFT JOIN student_hackathon_actions a
         ON a.hackathon_id = h.id AND a.student_id = ?
       WHERE h.is_active = 1`,
      [studentId]
    );

    const enriched = rows.map((row) => {
      const themes = parseJsonSafe(row.themes_json, []);
      const skills = parseJsonSafe(row.skills_json, []);
      const eligibility = parseJsonSafe(row.eligibility_json, []);
      const expired = isHackathonExpired(row);
      const effectiveStatus = expired ? 'Closed' : row.status;
      const match = computeHackathonMatch(row, profile, { preferredLocation });
      const saved = Boolean(row.user_saved);
      const userStatus = row.user_status || (saved ? 'saved' : 'discovered');
      const normalizedFormat = ['Online', 'In-Person', 'Hybrid', 'Unspecified'].includes(row.format)
        ? row.format
        : 'Unspecified';

      return {
        id: row.id,
        externalId: row.external_id,
        source: row.source,
        sourceUrl: row.source_url,
        registerUrl: row.register_url,
        title: row.title,
        organizer: row.organizer,
        location: row.location,
        regionScope: row.region_scope,
        format: normalizedFormat,
        participationMode:
          normalizedFormat === 'Online'
            ? 'online'
            : normalizedFormat === 'In-Person'
            ? 'offline'
            : normalizedFormat === 'Hybrid'
            ? 'hybrid'
            : 'unspecified',
        isExpired: expired,
        status: effectiveStatus,
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        registrationDeadline: row.registration_deadline,
        dateLabel: row.date_label,
        themes,
        skills,
        eligibility,
        prizeText: row.prize_text,
        teamSize: row.team_size,
        registrationsCount: row.registrations_count,
        bannerUrl: row.banner_url,
        descriptionExcerpt: row.description_excerpt,
        fetchedAt: row.fetched_at,
        match,
        interaction: {
          saved,
          status: userStatus,
          reminderAt: row.user_reminder_at || null,
          teamNote: row.user_team_note || '',
          registeredAt: row.user_registered_at || null,
        },
      };
    });

    // Exclude expired hackathons from active open counts so expired deadlines never appear open
    const activeNonExpired = enriched.filter((item) => !item.isExpired);

    const counts = {
      all: activeNonExpired.length,
      recommended: activeNonExpired.filter((item) => item.match.score !== null && item.match.score >= 50).length,
      saved: enriched.filter((item) => item.interaction.saved).length,
      registered: enriched.filter((item) => ['registered', 'submitted'].includes(item.interaction.status)).length,
      online: activeNonExpired.filter((item) => item.format === 'Online' || item.format === 'Hybrid').length,
      offline: activeNonExpired.filter((item) => item.format === 'In-Person' || item.format === 'Hybrid').length,
      unspecified: activeNonExpired.filter((item) => item.format === 'Unspecified').length,
    };

    let filtered = enriched.filter((item) => {
      // Never show expired deadlines inside Open/All/Recommended views (preserve only user's own Saved/Registered tracker if already interacted)
      if (item.isExpired && !['saved', 'registered'].includes(tab)) {
        return false;
      }

      if (tab === 'recommended') {
        if (profile.hasProfileEvidence && (item.match.score === null || item.match.score < 35)) return false;
      } else if (tab === 'saved') {
        if (!item.interaction.saved) return false;
      } else if (tab === 'registered') {
        if (!['registered', 'submitted'].includes(item.interaction.status)) return false;
      }

      if (mode === 'online' && item.format !== 'Online' && item.format !== 'Hybrid') return false;
      if (mode === 'offline' && item.format !== 'In-Person' && item.format !== 'Hybrid') return false;

      if (region !== 'all' && item.regionScope !== region) return false;
      if (format !== 'all' && item.format !== format) return false;
      if (status !== 'all' && item.status !== status) return false;
      if (source !== 'all' && item.source !== source) return false;
      if (themeFilter && ![...item.themes, ...item.skills].some((t) => t.toLowerCase().includes(themeFilter))) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.organizer || ''} ${item.location} ${item.themes.join(' ')} ${item.skills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (preferredLocation) {
        const locDiff = (b.match.locationMatch ? 1 : 0) - (a.match.locationMatch ? 1 : 0);
        if (locDiff !== 0) return locDiff;
      }
      if (sort === 'soonest') {
        const ta = a.startsAt ? new Date(a.startsAt).getTime() : Number.MAX_SAFE_INTEGER;
        const tb = b.startsAt ? new Date(b.startsAt).getTime() : Number.MAX_SAFE_INTEGER;
        if (ta !== tb) return ta - tb;
        return (a.status === 'Open' ? 0 : 1) - (b.status === 'Open' ? 0 : 1);
      }
      const sa = a.match.score ?? -1;
      const sb = b.match.score ?? -1;
      if (sb !== sa) return sb - sa;
      return (b.registrationsCount || 0) - (a.registrationsCount || 0);
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const items = filtered.slice((safePage - 1) * limit, safePage * limit);

    const lastRun = await dbGet(
      `SELECT MAX(ran_at) AS lastSyncedAt FROM opportunity_ingestion_runs WHERE kind = 'hackathons' AND status = 'ok'`
    );
    const availableThemes = Array.from(new Set(enriched.flatMap((h) => [...h.themes, ...h.skills]))).sort();

    return res.json({
      success: true,
      items,
      pagination: { page: safePage, limit, total, totalPages },
      counts,
      availableThemes,
      profile: {
        hasProfileEvidence: profile.hasProfileEvidence,
        skillsCount: profile.canonicalSkills.length,
        skills: profile.canonicalSkills.slice(0, 12),
        targetCareer: profile.targetCareer,
      },
      freshness: {
        lastSyncedAt: lastRun?.lastSyncedAt || null,
        sources: ['Devpost', 'MLH', 'Unstop'],
      },
    });
  } catch (err) {
    console.error('[Hackathons List Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Unable to load live hackathons right now.' });
  }
});

router.get('/sources', async (_req, res) => {
  try {
    const runs = await dbAll(
      `SELECT source, status, fetched_count AS fetchedCount, active_count AS activeCount, error_message AS errorMessage, ran_at AS ranAt
       FROM opportunity_ingestion_runs
       WHERE kind = 'hackathons'
       ORDER BY ran_at DESC LIMIT 20`
    );
    return res.json({ success: true, runs });
  } catch {
    return res.status(500).json({ success: false, error: 'Unable to load source telemetry.' });
  }
});

router.post('/refresh', async (_req, res) => {
  try {
    const result = await runHackathonSync({ force: true });
    if (result.skipped) {
      return res.status(429).json({ success: false, error: result.reason });
    }
    return res.json({ success: true, ...result });
  } catch (err) {
    console.error('[Hackathons Refresh Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Failed to refresh hackathon feeds.' });
  }
});

router.put('/:id/action', async (req, res) => {
  try {
    const hackathonId = String(req.params.id || '').trim();
    const exists = await dbGet('SELECT id FROM hackathons WHERE id = ?', [hackathonId]);
    if (!exists) {
      return res.status(404).json({ success: false, error: 'Hackathon not found.' });
    }

    const userId = req.user?.id || req.user?.userId;
    const profile = await loadStudentProfileSignals(userId, req.studentId);
    const studentId = profile.studentId;

    const current = await dbGet(
      'SELECT * FROM student_hackathon_actions WHERE student_id = ? AND hackathon_id = ?',
      [studentId, hackathonId]
    );

    const nextSaved = typeof req.body?.saved === 'boolean' ? (req.body.saved ? 1 : 0) : (current?.saved ?? 0);
    const requestedStatus = req.body?.status ? String(req.body.status) : (current?.status || (nextSaved ? 'saved' : 'discovered'));
    if (!VALID_STATUSES.includes(requestedStatus)) {
      return res.status(400).json({ success: false, error: 'Invalid registration status.' });
    }

    const reminderAt = req.body?.reminderAt !== undefined
      ? (req.body.reminderAt ? String(req.body.reminderAt).slice(0, 40) : null)
      : (current?.reminder_at || null);
    const teamNote = req.body?.teamNote !== undefined
      ? String(req.body.teamNote || '').slice(0, 600)
      : (current?.team_note || '');
    const registeredAt = ['registered', 'submitted'].includes(requestedStatus)
      ? (current?.registered_at || new Date().toISOString())
      : null;

    await dbRun(
      `INSERT INTO student_hackathon_actions (student_id, hackathon_id, saved, status, reminder_at, team_note, registered_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(student_id, hackathon_id) DO UPDATE SET
         saved = excluded.saved,
         status = excluded.status,
         reminder_at = excluded.reminder_at,
         team_note = excluded.team_note,
         registered_at = excluded.registered_at,
         updated_at = CURRENT_TIMESTAMP`,
      [studentId, hackathonId, nextSaved, requestedStatus, reminderAt, teamNote, registeredAt]
    );

    return res.json({
      success: true,
      interaction: {
        saved: Boolean(nextSaved),
        status: requestedStatus,
        reminderAt,
        teamNote,
        registeredAt,
      },
    });
  } catch (err) {
    console.error('[Hackathon Action Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Could not update hackathon interaction.' });
  }
});

module.exports = router;
