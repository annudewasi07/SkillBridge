/**
 * Student Dashboard — Skill Revision Reminder Service (Read-Only Non-Destructive Alerts)
 *
 * CRITICAL INVARIANT:
 * - Never assumes a skill has been forgotten just because time has passed.
 * - Never mutates proficiencyEstimate, evidenceConfidence, skill_score, or employability_score.
 * - Only emits "Revision recommended" alerts for skills that HAVE prior timestamped positive
 *   evidence older than REVISION_STALE_DAYS AND lack practice within RECENT_PRACTICE_WINDOW_DAYS.
 */

const {
  db,
  getStudentByUserIdInDb,
  getStudentByIdInDb,
  getQuizAttemptsFromDb,
  getUserProjectsFromDb,
  getInterviewSessionsFromDb,
  getUserActivitiesFromDb
} = require('../db/database');
const {
  ROLE_SKILL_MAP,
  resolveCanonicalIds,
  getOntologyEntryById,
  skillsMatch
} = require('./skillOntology');

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const REVISION_STALE_DAYS = Math.max(1, parseInt(process.env.SKILL_REVISION_STALE_DAYS || '90', 10) || 90);
const RECENT_PRACTICE_WINDOW_DAYS = Math.max(1, parseInt(process.env.SKILL_RECENT_PRACTICE_DAYS || '21', 10) || 21);
const MIN_POSITIVE_QUIZ_SCORE = 50;
const MIN_POSITIVE_INTERVIEW_SCORE = 60;
const DEFAULT_SNOOZE_DAYS = 14;
const MAX_DASHBOARD_ALERTS = 5;

function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows || [])));
  });
}

function parseTimestampMs(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;
  // Normalize SQLite CURRENT_TIMESTAMP "YYYY-MM-DD HH:MM:SS" as UTC
  const isoCandidate = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s) ? `${s.replace(' ', 'T')}Z` : s;
  const ms = new Date(isoCandidate).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function formatRelativeAge(days) {
  if (days >= 365) {
    const yrs = Math.floor(days / 365);
    return yrs === 1 ? '1 year ago' : `${yrs} years ago`;
  }
  if (days >= 30) {
    const months = Math.floor(days / 30);
    return months === 1 ? '1 month ago' : `${months} months ago`;
  }
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

/**
 * Pure deterministic alert computation from timestamped evidence records.
 * Never mutates input objects or database state.
 */
function evaluateSkillRevisionAlertsFromRecords({
  targetCareer = '',
  quizzes = [],
  projects = [],
  interviews = [],
  activities = [],
  dismissals = [],
  nowMs = Date.now(),
  staleDays = REVISION_STALE_DAYS,
  recentWindowDays = RECENT_PRACTICE_WINDOW_DAYS,
  limit = MAX_DASHBOARD_ALERTS
}) {
  const roleTargets = ROLE_SKILL_MAP[targetCareer] || [];
  const roleTargetIds = new Set(roleTargets.flatMap((s) => resolveCanonicalIds(s)));

  const snoozedSet = new Set();
  for (const d of dismissals) {
    const untilMs = parseTimestampMs(d.snoozed_until || d.snoozedUntil);
    if (untilMs !== null && untilMs > nowMs && d.skill_id) {
      snoozedSet.add(String(d.skill_id));
    }
  }

  // Track per-canonical-skill events:
  // positiveEvents: dated demonstrations showing prior capability
  // anyRecentEvents: any dated practice/quiz/project/interview in the recent practice window
  const skillMap = new Map();

  function ensureSkillBucket(skillId) {
    if (!skillMap.has(skillId)) {
      skillMap.set(skillId, {
        skillId,
        positiveEvents: [],
        quizRecords: [],
        recentActivityCount: 0
      });
    }
    return skillMap.get(skillId);
  }

  // 1. Quiz / coding attempts (strict topic match via skillOntology)
  for (const q of quizzes) {
    const ts = parseTimestampMs(q.createdAt || q.created_at);
    if (ts === null) continue;
    const score = Number(q.score ?? q.accuracy ?? 0);
    const ids = resolveCanonicalIds(q.topic || '');
    const daysAgo = (nowMs - ts) / MS_PER_DAY;

    for (const id of ids) {
      const bucket = ensureSkillBucket(id);
      bucket.quizRecords.push({
        ts,
        score,
        correctCount: q.correctCount ?? q.correct_count ?? null,
        totalQuestions: q.totalQuestions ?? q.total_questions ?? null
      });
      if (daysAgo <= recentWindowDays) {
        bucket.recentActivityCount += 1;
      }
      if (score >= MIN_POSITIVE_QUIZ_SCORE) {
        bucket.positiveEvents.push({
          ts,
          source: 'Practice Lab assessment',
          score
        });
      }
    }
  }

  // 2. Completed Projects
  for (const p of projects) {
    if (!p.completed && p.status !== 'COMPLETED') continue;
    const ts = parseTimestampMs(p.updatedAt || p.updated_at);
    if (ts === null) continue;
    const text = [p.title, p.description, p.technology, p.domain].filter(Boolean).join(' ');
    const ids = resolveCanonicalIds(text);
    const daysAgo = (nowMs - ts) / MS_PER_DAY;

    for (const id of ids) {
      const bucket = ensureSkillBucket(id);
      if (daysAgo <= recentWindowDays) {
        bucket.recentActivityCount += 1;
      }
      bucket.positiveEvents.push({
        ts,
        source: 'Completed project',
        score: null
      });
    }
  }

  // 3. Positive Mock Interviews
  for (const i of interviews) {
    const score = Number(i.overallScore ?? i.overall_score ?? 0);
    const ts = parseTimestampMs(i.createdAt || i.created_at);
    if (ts === null) continue;
    const summaryStr = typeof i.summary === 'string' ? i.summary : JSON.stringify(i.summary || {});
    const ids = resolveCanonicalIds(`${i.role || ''} ${summaryStr}`);
    const daysAgo = (nowMs - ts) / MS_PER_DAY;

    for (const id of ids) {
      const bucket = ensureSkillBucket(id);
      if (daysAgo <= recentWindowDays && score >= MIN_POSITIVE_QUIZ_SCORE) {
        bucket.recentActivityCount += 1;
      }
      if (score >= MIN_POSITIVE_INTERVIEW_SCORE) {
        bucket.positiveEvents.push({
          ts,
          source: 'AI Mock Interview',
          score
        });
      }
    }
  }

  // 4. Verified / Completed Activities mentioning a skill (roadmap stage/cert/etc.)
  for (const a of activities) {
    if (a.completed === 0 || a.completed === false) continue;
    const ts = parseTimestampMs(a.completedAt || a.completed_at || a.createdAt || a.created_at);
    if (ts === null) continue;
    const text = [a.title, a.module, a.reference_id].filter(Boolean).join(' ');
    const ids = resolveCanonicalIds(text);
    const daysAgo = (nowMs - ts) / MS_PER_DAY;
    const score = Number(a.score ?? 0);

    for (const id of ids) {
      const bucket = ensureSkillBucket(id);
      if (daysAgo <= recentWindowDays) {
        bucket.recentActivityCount += 1;
      }
      if (score >= MIN_POSITIVE_QUIZ_SCORE || a.activityType === 'project' || a.activity_type === 'project' || a.activityType === 'certification' || a.activity_type === 'certification') {
        bucket.positiveEvents.push({
          ts,
          source: a.module ? `${a.module} activity` : 'Verified learning activity',
          score: score > 0 ? score : null
        });
      }
    }
  }

  const alerts = [];

  for (const [skillId, bucket] of skillMap.entries()) {
    if (snoozedSet.has(skillId)) continue;
    if (bucket.positiveEvents.length === 0) continue; // Never demonstrated positively -> do not emit revision reminder
    if (bucket.recentActivityCount > 0) continue; // Practiced/reassessed within recent window -> suppress

    bucket.positiveEvents.sort((a, b) => b.ts - a.ts);
    const latest = bucket.positiveEvents[0];
    const daysSinceLast = Math.floor((nowMs - latest.ts) / MS_PER_DAY);

    if (daysSinceLast < staleDays) continue;

    const entry = getOntologyEntryById(skillId);
    if (!entry) continue;

    // Prioritize prior assessment data when stating what to review (never invent topics)
    bucket.quizRecords.sort((a, b) => b.ts - a.ts);
    const latestQuiz = bucket.quizRecords[0] || null;
    let mistakeReviewAction = 'Review weak areas after your short revision assessment';
    if (latestQuiz && (latestQuiz.score < 75 || (latestQuiz.totalQuestions && latestQuiz.correctCount !== null && latestQuiz.correctCount < latestQuiz.totalQuestions))) {
      const qCount = latestQuiz.totalQuestions ? ` (${latestQuiz.correctCount}/${latestQuiz.totalQuestions} correct)` : '';
      mistakeReviewAction = `Review missed concepts from your last assessment (${latestQuiz.score}%${qCount})`;
    }

    const isRoleRelevant = roleTargetIds.has(skillId) || roleTargets.some((rt) => skillsMatch(entry.label, rt));

    alerts.push({
      skillId,
      skill: entry.label,
      practiceTopic: entry.roadmapTopic || entry.label,
      status: 'Revision recommended',
      lastDemonstratedAt: new Date(latest.ts).toISOString(),
      lastDemonstratedRelative: formatRelativeAge(daysSinceLast),
      daysSinceLastDemonstrated: daysSinceLast,
      evidenceSource: latest.source,
      priorScore: latestQuiz ? latestQuiz.score : latest.score,
      roleRelevant: isRoleRelevant,
      evidenceCount: bucket.positiveEvents.length,
      mistakeReviewAction,
      recommendedActions: [
        'Complete a short revision assessment',
        mistakeReviewAction,
        'Update skill evidence after reassessment'
      ]
    });
  }

  // Deterministic sort: oldest last-demonstrated first, then target-role relevance, then stronger prior evidence count
  alerts.sort((a, b) => {
    if (b.daysSinceLastDemonstrated !== a.daysSinceLastDemonstrated) {
      return b.daysSinceLastDemonstrated - a.daysSinceLastDemonstrated;
    }
    if (a.roleRelevant !== b.roleRelevant) return a.roleRelevant ? -1 : 1;
    if (b.evidenceCount !== a.evidenceCount) return b.evidenceCount - a.evidenceCount;
    return a.skillId.localeCompare(b.skillId);
  });

  return {
    alerts: alerts.slice(0, limit),
    totalEligible: alerts.length,
    thresholds: {
      staleDays,
      recentWindowDays
    }
  };
}

/**
 * Load student evidence read-only from SQLite and return Skill Revision Alerts.
 */
async function getSkillRevisionAlertsForStudent(studentIdParam, options = {}) {
  const student = (await getStudentByIdInDb(studentIdParam)) || (await getStudentByUserIdInDb(studentIdParam));
  if (!student) {
    return {
      alerts: [],
      totalEligible: 0,
      thresholds: {
        staleDays: options.staleDays || REVISION_STALE_DAYS,
        recentWindowDays: options.recentWindowDays || RECENT_PRACTICE_WINDOW_DAYS
      }
    };
  }

  const [quizzes, projects, interviews, activities, dismissals] = await Promise.all([
    getQuizAttemptsFromDb(student.id),
    getUserProjectsFromDb(student.id),
    getInterviewSessionsFromDb(student.id),
    getUserActivitiesFromDb(student.id),
    dbAll('SELECT skill_id, snoozed_until FROM skill_revision_dismissals WHERE student_id = ?', [student.id]).catch(() => [])
  ]);

  return evaluateSkillRevisionAlertsFromRecords({
    targetCareer: student.targetCareer || '',
    quizzes,
    projects,
    interviews,
    activities,
    dismissals,
    staleDays: options.staleDays || REVISION_STALE_DAYS,
    recentWindowDays: options.recentWindowDays || RECENT_PRACTICE_WINDOW_DAYS,
    limit: options.limit || MAX_DASHBOARD_ALERTS
  });
}

function snoozeSkillRevisionAlert(studentId, skillId, days = DEFAULT_SNOOZE_DAYS) {
  return new Promise((resolve, reject) => {
    const cleanSkillId = String(skillId || '').trim().slice(0, 64);
    const entry = getOntologyEntryById(cleanSkillId);
    if (!entry) {
      return reject(new Error('Unknown skill ID for reminder snooze.'));
    }
    const safeDays = Math.min(90, Math.max(1, parseInt(days, 10) || DEFAULT_SNOOZE_DAYS));
    const snoozedUntil = new Date(Date.now() + safeDays * MS_PER_DAY).toISOString();
    const nowIso = new Date().toISOString();

    db.run(
      `INSERT INTO skill_revision_dismissals (student_id, skill_id, snoozed_until, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(student_id, skill_id) DO UPDATE SET
         snoozed_until = excluded.snoozed_until,
         updated_at = excluded.updated_at`,
      [studentId, cleanSkillId, snoozedUntil, nowIso],
      function (err) {
        if (err) return reject(err);
        resolve({ studentId, skillId: cleanSkillId, snoozedUntil, snoozeDays: safeDays });
      }
    );
  });
}

module.exports = {
  REVISION_STALE_DAYS,
  RECENT_PRACTICE_WINDOW_DAYS,
  MIN_POSITIVE_QUIZ_SCORE,
  DEFAULT_SNOOZE_DAYS,
  MAX_DASHBOARD_ALERTS,
  evaluateSkillRevisionAlertsFromRecords,
  getSkillRevisionAlertsForStudent,
  snoozeSkillRevisionAlert
};
