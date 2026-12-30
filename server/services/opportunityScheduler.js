const { dbGet } = require('./opportunityMatcher');
const { ingestAllInternships } = require('./internshipIngestion');
const { ingestAllHackathons } = require('./hackathonIngestion');

let internshipSyncPromise = null;
let hackathonSyncPromise = null;
let lastInternshipRefreshAt = 0;
let lastHackathonRefreshAt = 0;
let schedulerStarted = false;

const STALE_THRESHOLD_MS = 2 * 60 * 60 * 1000; // 2 hours
const MANUAL_COOLDOWN_MS = 60 * 1000; // 60 seconds
const PERIODIC_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

async function runInternshipSync({ force = false } = {}) {
  if (internshipSyncPromise) return internshipSyncPromise;
  if (force && Date.now() - lastInternshipRefreshAt < MANUAL_COOLDOWN_MS) {
    return { skipped: true, reason: 'Recently synced. Please wait a minute before refreshing again.' };
  }

  internshipSyncPromise = (async () => {
    try {
      const result = await ingestAllInternships();
      lastInternshipRefreshAt = Date.now();
      return { skipped: false, ...result };
    } finally {
      internshipSyncPromise = null;
    }
  })();

  return internshipSyncPromise;
}

async function runHackathonSync({ force = false } = {}) {
  if (hackathonSyncPromise) return hackathonSyncPromise;
  if (force && Date.now() - lastHackathonRefreshAt < MANUAL_COOLDOWN_MS) {
    return { skipped: true, reason: 'Recently synced. Please wait a minute before refreshing again.' };
  }

  hackathonSyncPromise = (async () => {
    try {
      const result = await ingestAllHackathons();
      lastHackathonRefreshAt = Date.now();
      return { skipped: false, ...result };
    } finally {
      hackathonSyncPromise = null;
    }
  })();

  return hackathonSyncPromise;
}

async function ensureFreshOpportunitiesIfEmpty() {
  try {
    const intMeta = await dbGet('SELECT COUNT(*) AS cnt, MAX(fetched_at) AS lastFetched FROM internships WHERE is_active = 1');
    const intStale = !intMeta?.cnt || !intMeta?.lastFetched || (Date.now() - new Date(intMeta.lastFetched + 'Z').getTime() > STALE_THRESHOLD_MS);
    if (intStale) {
      runInternshipSync().catch((err) => console.warn('[Internship Ingestion]:', err.message));
    }

    const hackMeta = await dbGet('SELECT COUNT(*) AS cnt, MAX(fetched_at) AS lastFetched FROM hackathons WHERE is_active = 1');
    const hackStale = !hackMeta?.cnt || !hackMeta?.lastFetched || (Date.now() - new Date(hackMeta.lastFetched + 'Z').getTime() > STALE_THRESHOLD_MS);
    if (hackStale) {
      runHackathonSync().catch((err) => console.warn('[Hackathon Ingestion]:', err.message));
    }
  } catch (err) {
    console.warn('[Opportunity Scheduler Check]:', err.message);
  }
}

function startOpportunityScheduler() {
  if (schedulerStarted) return;
  schedulerStarted = true;

  // Initial non-blocking warm-up shortly after server boot
  setTimeout(() => {
    ensureFreshOpportunitiesIfEmpty();
  }, 1500).unref();

  // Periodic background refresh
  setInterval(() => {
    runInternshipSync().catch((err) => console.warn('[Internship Cron]:', err.message));
    runHackathonSync().catch((err) => console.warn('[Hackathon Cron]:', err.message));
  }, PERIODIC_INTERVAL_MS).unref();
}

module.exports = {
  runInternshipSync,
  runHackathonSync,
  ensureFreshOpportunitiesIfEmpty,
  startOpportunityScheduler,
};
