const { dbRun, stripHtml, extractSkillsFromText } = require('./opportunityMatcher');

/**
 * Verified public ATS boards with live internship postings (no auth required, no synthetic data).
 * - Greenhouse: https://boards-api.greenhouse.io/v1/boards/{board}/jobs
 * - Lever:      https://api.lever.co/v0/postings/{board}?mode=json
 * - Ashby:      https://api.ashbyhq.com/posting-api/job-board/{board}
 */
const GREENHOUSE_BOARDS = [
  { board: 'stripe', company: 'Stripe' },
  { board: 'figma', company: 'Figma' },
  { board: 'rubrik', company: 'Rubrik' },
  { board: 'databricks', company: 'Databricks' },
  { board: 'mongodb', company: 'MongoDB' },
  { board: 'cloudflare', company: 'Cloudflare' },
  { board: 'airbnb', company: 'Airbnb' },
  { board: 'coinbase', company: 'Coinbase' },
];

const LEVER_BOARDS = [
  { board: 'palantir', company: 'Palantir' },
];

const ASHBY_BOARDS = [
  { board: 'notion', company: 'Notion' },
  { board: 'ramp', company: 'Ramp' },
  { board: 'perplexity', company: 'Perplexity' },
];

const INTERN_TITLE_REGEX = /\bintern\b|\binternship\b|\bco-op\b|\bsummer analyst\b/i;

function classifyLocationAndMode(locationText = '', isRemoteFlag = false, workplaceType = '') {
  const loc = String(locationText || '').trim() || 'See official listing';
  const combined = `${loc} ${workplaceType}`.toLowerCase();

  let workMode = 'On-site';
  if (isRemoteFlag || /\bremote\b|distributed|anywhere/.test(combined)) {
    workMode = /\bhybrid\b/.test(combined) ? 'Hybrid' : 'Remote';
  } else if (/\bhybrid\b/.test(combined)) {
    workMode = 'Hybrid';
  }

  let countryScope = 'Global';
  if (/\bindia\b|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|gurugram|gurgaon|noida|chennai|kolkata/.test(combined)) {
    countryScope = 'India';
  } else if (workMode === 'Remote' && !/us|united states|usa|uk|london|canada|europe|san francisco|new york|seattle/.test(combined)) {
    countryScope = 'Remote';
  }

  return { location: loc, countryScope, workMode };
}

function extractStipendIfDisclosed(text = '') {
  if (!text) return null;
  const match = text.match(/(?:compensation|salary|stipend|pay range)[^.:\n]{0,40}((?:\$|₹|€|£)\s?\d[\d,]*(?:\s*[-–to]+\s*(?:\$|₹|€|£)?\s?\d[\d,]*)?(?:\s*\/\s*(?:hr|hour|month|mo|yr|year))?)/i);
  return match ? match[1].trim() : null;
}

async function fetchJsonWithTimeout(url, timeoutMs = 10000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'SkillBridge-InternshipFinder/1.0' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}`);
  }
  return res.json();
}

async function mapWithConcurrency(items, limit, fn) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

async function fetchGreenhouseBoard({ board, company }) {
  const listUrl = `https://boards-api.greenhouse.io/v1/boards/${board}/jobs`;
  const data = await fetchJsonWithTimeout(listUrl);
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
  const internJobs = jobs.filter((j) => INTERN_TITLE_REGEX.test(j.title || '')).slice(0, 20);

  const detailed = await mapWithConcurrency(internJobs, 5, async (job) => {
    let detail = job;
    try {
      detail = await fetchJsonWithTimeout(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${job.id}`, 8000);
    } catch {
      // Fallback cleanly to summary job object if detail fetch times out
    }
    const plainDesc = stripHtml(detail.content || '');
    const skills = extractSkillsFromText(`${detail.title || ''} ${plainDesc}`);
    const { location, countryScope, workMode } = classifyLocationAndMode(detail.location?.name || job.location?.name);
    const dept = Array.isArray(detail.departments) && detail.departments[0]?.name ? detail.departments[0].name : null;

    return {
      id: `gh:${board}:${job.id}`,
      externalId: String(job.id),
      source: 'Greenhouse',
      sourceBoard: board,
      sourceUrl: detail.absolute_url || job.absolute_url,
      applyUrl: detail.absolute_url || job.absolute_url,
      company,
      title: String(detail.title || job.title || '').trim(),
      department: dept,
      location,
      countryScope,
      workMode,
      descriptionExcerpt: plainDesc ? plainDesc.slice(0, 320) : null,
      skillsJson: JSON.stringify(skills),
      stipend: extractStipendIfDisclosed(plainDesc),
      deadline: null,
      postedAt: detail.first_published || detail.updated_at || job.updated_at || null,
    };
  });

  return detailed.filter((item) => item.applyUrl && item.title);
}

async function fetchLeverBoard({ board, company }) {
  const url = `https://api.lever.co/v0/postings/${board}?mode=json`;
  const postings = await fetchJsonWithTimeout(url);
  if (!Array.isArray(postings)) return [];

  const interns = postings
    .filter((p) => INTERN_TITLE_REGEX.test(p.text || '') || /intern/i.test(p.categories?.commitment || ''))
    .slice(0, 25);

  return interns
    .map((p) => {
      const listsText = Array.isArray(p.lists)
        ? p.lists.map((l) => `${l.text || ''} ${stripHtml(l.content || '')}`).join(' ')
        : '';
      const fullText = stripHtml(`${p.descriptionPlain || p.description || ''} ${listsText}`);
      const skills = extractSkillsFromText(`${p.text || ''} ${fullText}`);
      const { location, countryScope, workMode } = classifyLocationAndMode(
        p.categories?.location || '',
        p.workplaceType === 'remote',
        p.workplaceType || ''
      );

      return {
        id: `lever:${board}:${p.id}`,
        externalId: String(p.id),
        source: 'Lever',
        sourceBoard: board,
        sourceUrl: p.hostedUrl,
        applyUrl: p.applyUrl || p.hostedUrl,
        company,
        title: String(p.text || '').trim(),
        department: p.categories?.team || p.categories?.department || null,
        location,
        countryScope,
        workMode,
        descriptionExcerpt: fullText ? fullText.slice(0, 320) : null,
        skillsJson: JSON.stringify(skills),
        stipend: extractStipendIfDisclosed(fullText),
        deadline: null,
        postedAt: p.createdAt ? new Date(p.createdAt).toISOString() : null,
      };
    })
    .filter((item) => item.applyUrl && item.title);
}

async function fetchAshbyBoard({ board, company }) {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${board}`;
  const data = await fetchJsonWithTimeout(url);
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
  const interns = jobs.filter((j) => INTERN_TITLE_REGEX.test(j.title || '')).slice(0, 20);

  return interns
    .map((j) => {
      const plainDesc = stripHtml(j.descriptionPlain || j.descriptionHtml || '');
      const skills = extractSkillsFromText(`${j.title || ''} ${plainDesc}`);
      const { location, countryScope, workMode } = classifyLocationAndMode(
        j.location || '',
        Boolean(j.isRemote),
        j.workplaceType || ''
      );

      return {
        id: `ashby:${board}:${j.id}`,
        externalId: String(j.id),
        source: 'Ashby',
        sourceBoard: board,
        sourceUrl: j.jobUrl || j.applyUrl,
        applyUrl: j.applyUrl || j.jobUrl,
        company,
        title: String(j.title || '').trim(),
        department: j.department || j.team || null,
        location,
        countryScope,
        workMode,
        descriptionExcerpt: plainDesc ? plainDesc.slice(0, 320) : null,
        skillsJson: JSON.stringify(skills),
        stipend: extractStipendIfDisclosed(plainDesc),
        deadline: null,
        postedAt: j.publishedAt || null,
      };
    })
    .filter((item) => item.applyUrl && item.title);
}

async function upsertInternshipsForBoard(source, board, items) {
  const activeIds = [];
  for (const item of items) {
    activeIds.push(item.id);
    await dbRun(
      `INSERT INTO internships (
        id, external_id, source, source_board, source_url, apply_url, company, title,
        department, location, country_scope, work_mode, description_excerpt, skills_json,
        stipend, deadline, posted_at, is_active, fetched_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET
        source_url = excluded.source_url,
        apply_url = excluded.apply_url,
        company = excluded.company,
        title = excluded.title,
        department = excluded.department,
        location = excluded.location,
        country_scope = excluded.country_scope,
        work_mode = excluded.work_mode,
        description_excerpt = excluded.description_excerpt,
        skills_json = excluded.skills_json,
        stipend = excluded.stipend,
        deadline = excluded.deadline,
        posted_at = excluded.posted_at,
        is_active = 1,
        fetched_at = CURRENT_TIMESTAMP`,
      [
        item.id, item.externalId, item.source, item.sourceBoard, item.sourceUrl, item.applyUrl,
        item.company, item.title, item.department, item.location, item.countryScope, item.workMode,
        item.descriptionExcerpt, item.skillsJson, item.stipend, item.deadline, item.postedAt,
      ]
    );
  }

  if (activeIds.length > 0) {
    const placeholders = activeIds.map(() => '?').join(',');
    await dbRun(
      `UPDATE internships SET is_active = 0 WHERE source = ? AND source_board = ? AND id NOT IN (${placeholders})`,
      [source, board, ...activeIds]
    );
  } else {
    await dbRun(
      `UPDATE internships SET is_active = 0 WHERE source = ? AND source_board = ?`,
      [source, board]
    );
  }
}

async function ingestAllInternships() {
  const boards = [
    ...GREENHOUSE_BOARDS.map((b) => ({ ...b, source: 'Greenhouse', fetcher: fetchGreenhouseBoard })),
    ...LEVER_BOARDS.map((b) => ({ ...b, source: 'Lever', fetcher: fetchLeverBoard })),
    ...ASHBY_BOARDS.map((b) => ({ ...b, source: 'Ashby', fetcher: fetchAshbyBoard })),
  ];

  const summary = { totalFetched: 0, sources: [] };

  await mapWithConcurrency(boards, 4, async (cfg) => {
    const runId = `ing-int-${cfg.source}-${cfg.board}-${Date.now()}`;
    try {
      const items = await cfg.fetcher(cfg);
      await upsertInternshipsForBoard(cfg.source, cfg.board, items);
      summary.totalFetched += items.length;
      summary.sources.push({ source: cfg.source, board: cfg.board, company: cfg.company, status: 'ok', count: items.length });
      await dbRun(
        `INSERT INTO opportunity_ingestion_runs (id, kind, source, status, fetched_count, active_count) VALUES (?, 'internships', ?, 'ok', ?, ?)`,
        [runId, `${cfg.source}:${cfg.board}`, items.length, items.length]
      );
    } catch (err) {
      summary.sources.push({ source: cfg.source, board: cfg.board, company: cfg.company, status: 'error', count: 0, error: err.message });
      await dbRun(
        `INSERT INTO opportunity_ingestion_runs (id, kind, source, status, fetched_count, active_count, error_message) VALUES (?, 'internships', ?, 'error', 0, 0, ?)`,
        [runId, `${cfg.source}:${cfg.board}`, String(err.message || err).slice(0, 300)]
      );
    }
  });

  return summary;
}

module.exports = {
  ingestAllInternships,
};
