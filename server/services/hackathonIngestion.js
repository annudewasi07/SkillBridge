const { dbRun, stripHtml, extractSkillsFromText } = require('./opportunityMatcher');

/**
 * Verified public hackathon endpoints (no auth required, no synthetic events):
 * - Devpost: https://devpost.com/api/hackathons?status[]=open&status[]=upcoming&per_page=24
 * - MLH:     https://mlh.io/seasons/2027/events (Inertia JSON payload inside <script data-page="app">)
 * - Unstop:  https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=24&oppstatus=open
 */

async function fetchJsonWithTimeout(url, timeoutMs = 10000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'SkillBridge-HackathonFinder/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json();
}

async function fetchTextWithTimeout(url, timeoutMs = 10000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'SkillBridge-HackathonFinder/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.text();
}

function classifyRegion(locationText = '', format = 'Online', source = '') {
  const loc = String(locationText || '').toLowerCase();
  if (/\bindia\b|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|ghaziabad|chennai|kolkata|noida|jaipur/.test(loc) || source === 'Unstop') {
    if (source === 'Unstop' && loc === 'online') return 'India';
    if (/\bindia\b|ghaziabad|bengaluru|bangalore|delhi|mumbai|pune|hyderabad|chennai|noida|kolkata/.test(loc)) return 'India';
  }
  if (format === 'Online' && (!loc || loc === 'online' || loc === 'everywhere' || loc === 'global')) {
    return 'Online';
  }
  return 'Global';
}

async function fetchDevpostHackathons() {
  const url = 'https://devpost.com/api/hackathons?status[]=open&status[]=upcoming&per_page=24';
  const data = await fetchJsonWithTimeout(url);
  const list = Array.isArray(data?.hackathons) ? data.hackathons : [];

  return list
    .filter((h) => h.url && h.title)
    .map((h) => {
      const location = h.displayed_location?.location || 'Online';
      const isOnline = /online/i.test(location);
      const format = isOnline ? 'Online' : /hybrid/i.test(location) ? 'Hybrid' : 'In-Person';
      const themes = Array.isArray(h.themes) ? h.themes.map((t) => t.name).filter(Boolean) : [];
      const skills = Array.from(new Set([
        ...extractSkillsFromText(`${h.title} ${themes.join(' ')}`),
        ...themes,
      ]));
      const cleanPrize = h.prize_amount ? stripHtml(h.prize_amount).replace(/\s+/g, '') : null;
      const thumb = h.thumbnail_url
        ? (h.thumbnail_url.startsWith('//') ? `https:${h.thumbnail_url}` : h.thumbnail_url)
        : null;

      return {
        id: `devpost:${h.id}`,
        externalId: String(h.id),
        source: 'Devpost',
        sourceUrl: h.url,
        registerUrl: h.url,
        title: String(h.title).trim(),
        organizer: h.organization_name || 'Devpost Host',
        location,
        regionScope: classifyRegion(location, format, 'Devpost'),
        format,
        status: h.open_state === 'upcoming' ? 'Upcoming' : 'Open',
        startsAt: null,
        endsAt: null,
        registrationDeadline: h.time_left_to_submission || null,
        dateLabel: h.submission_period_dates || null,
        themesJson: JSON.stringify(themes),
        skillsJson: JSON.stringify(skills),
        eligibilityJson: JSON.stringify(h.invite_only ? ['Invite-only'] : ['Open to builders']),
        prizeText: cleanPrize || null,
        teamSize: null,
        registrationsCount: typeof h.registrations_count === 'number' ? h.registrations_count : null,
        bannerUrl: thumb,
        descriptionExcerpt: themes.length ? `Themes: ${themes.join(', ')}` : null,
      };
    });
}

async function fetchMlhHackathons() {
  const seasonUrl = 'https://mlh.io/seasons/2027/events';
  const html = await fetchTextWithTimeout(seasonUrl);
  const match = html.match(/<script data-page="app" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) return [];

  const parsed = JSON.parse(match[1]);
  const upcoming = Array.isArray(parsed?.props?.upcomingEvents) ? parsed.props.upcomingEvents : [];

  return upcoming
    .filter((ev) => ev.name && (ev.websiteUrl || ev.url))
    .map((ev) => {
      const mlhPage = ev.url ? (ev.url.startsWith('http') ? ev.url : `https://mlh.io${ev.url}`) : seasonUrl;
      const registerUrl = ev.websiteUrl || mlhPage;
    const formats = Array.isArray(ev.formatTypes) ? ev.formatTypes : [];
    const format =
      ev.formatType === 'digital'
        ? 'Online'
        : ev.formatType === 'hybrid'
        ? 'Hybrid'
        : ev.formatType === 'physical' || ev.formatType === 'in_person' || ev.formatType === 'in-person' || Boolean(ev.location && !/online|digital|anywhere/i.test(ev.location))
        ? 'In-Person'
        : 'Unspecified';
    const location = ev.location || ev.venueAddress?.country || (format === 'Online' ? 'Online' : format === 'Unspecified' ? 'Location unspecified' : 'Global');
      const focusTags = Array.isArray(ev.customFields?.hackathon_focus) ? ev.customFields.hackathon_focus : [];
      const skills = extractSkillsFromText(`${ev.name} ${focusTags.join(' ')}`);

      return {
        id: `mlh:${ev.id || ev.slug}`,
        externalId: String(ev.id || ev.slug),
        source: 'MLH',
        sourceUrl: mlhPage,
        registerUrl,
        title: String(ev.name).trim(),
        organizer: ev.organizationName || 'Major League Hacking Member Event',
        location,
        regionScope: classifyRegion(location, format, 'MLH'),
        format,
        status: ev.status === 'open' ? 'Open' : 'Upcoming',
        startsAt: ev.startsAt || null,
        endsAt: ev.endsAt || null,
        registrationDeadline: ev.startsAt || null,
        dateLabel: ev.dateRange || null,
        themesJson: JSON.stringify(focusTags),
        skillsJson: JSON.stringify(skills),
        eligibilityJson: JSON.stringify(['Students & recent grads', ...focusTags]),
        prizeText: null,
        teamSize: null,
        registrationsCount: null,
        bannerUrl: ev.logoUrl || ev.backgroundUrl || null,
        descriptionExcerpt: `${ev.formatLabel || format} MLH Season event${location ? ` in ${location}` : ''}.`,
      };
    });
}

async function fetchUnstopHackathons() {
  const url = 'https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=24&oppstatus=open';
  const data = await fetchJsonWithTimeout(url);
  const list = Array.isArray(data?.data?.data) ? data.data.data : [];

  return list
    .filter((item) => item.public_url && item.title)
    .map((item) => {
      const officialUrl = item.public_url.startsWith('http')
        ? item.public_url
        : `https://unstop.com/${item.public_url.replace(/^\/+/, '')}`;
      const plainDetails = stripHtml(item.details || '');
      const regionRaw = String(item.region || '').toLowerCase();
      const format =
        regionRaw === 'online'
          ? 'Online'
          : regionRaw === 'hybrid'
          ? 'Hybrid'
          : regionRaw === 'offline' || regionRaw === 'in-person' || regionRaw === 'in_person'
          ? 'In-Person'
          : 'Unspecified';
      const locationList = Array.isArray(item.locations) ? item.locations.map((l) => l.city || l.location || l).filter(Boolean) : [];
      const location = locationList[0] || (format === 'Online' ? 'Online (India & Global)' : format === 'In-Person' ? 'India' : 'Location unspecified');

      const eligibility = Array.isArray(item.filters)
        ? item.filters.filter((f) => f.type === 'eligible' && f.name).map((f) => f.name)
        : [];
      const minTeam = item.regnRequirements?.min_team_size;
      const maxTeam = item.regnRequirements?.max_team_size;
      const teamSize = minTeam && maxTeam
        ? (minTeam === maxTeam ? `${minTeam} member(s)` : `${minTeam}–${maxTeam} members`)
        : maxTeam
        ? `Up to ${maxTeam} members`
        : null;

      const skills = extractSkillsFromText(`${item.title} ${plainDetails}`);
      const prizeText = Array.isArray(item.prizes) && item.prizes.length > 0
        ? String(item.prizes[0]?.cash || item.prizes[0]?.title || '').trim() || null
        : null;

      return {
        id: `unstop:${item.id}`,
        externalId: String(item.id),
        source: 'Unstop',
        sourceUrl: officialUrl,
        registerUrl: officialUrl,
        title: String(item.title).trim(),
        organizer: item.organisation?.name || 'Unstop Host',
        location,
        regionScope: classifyRegion(`${location} ${plainDetails}`, format, 'Unstop'),
        format,
        status: item.regn_open ? 'Open' : 'Upcoming',
        startsAt: item.regnRequirements?.start_regn_dt || null,
        endsAt: item.end_date || item.regnRequirements?.end_regn_dt || null,
        registrationDeadline: item.regnRequirements?.end_regn_dt || item.end_date || null,
        dateLabel: item.regnRequirements?.remain_days || null,
        themesJson: JSON.stringify([]),
        skillsJson: JSON.stringify(skills),
        eligibilityJson: JSON.stringify(eligibility.length ? eligibility : ['Students']),
        prizeText,
        teamSize,
        registrationsCount: typeof item.registerCount === 'number' ? item.registerCount : null,
        bannerUrl: item.logoUrl2 || item.thumb || null,
        descriptionExcerpt: plainDetails ? plainDetails.slice(0, 320) : null,
      };
    });
}

async function upsertHackathonsForSource(source, items) {
  const activeIds = [];
  for (const item of items) {
    activeIds.push(item.id);
    await dbRun(
      `INSERT INTO hackathons (
        id, external_id, source, source_url, register_url, title, organizer, location,
        region_scope, format, status, starts_at, ends_at, registration_deadline, date_label,
        themes_json, skills_json, eligibility_json, prize_text, team_size, registrations_count,
        banner_url, description_excerpt, is_active, fetched_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET
        source_url = excluded.source_url,
        register_url = excluded.register_url,
        title = excluded.title,
        organizer = excluded.organizer,
        location = excluded.location,
        region_scope = excluded.region_scope,
        format = excluded.format,
        status = excluded.status,
        starts_at = excluded.starts_at,
        ends_at = excluded.ends_at,
        registration_deadline = excluded.registration_deadline,
        date_label = excluded.date_label,
        themes_json = excluded.themes_json,
        skills_json = excluded.skills_json,
        eligibility_json = excluded.eligibility_json,
        prize_text = excluded.prize_text,
        team_size = excluded.team_size,
        registrations_count = excluded.registrations_count,
        banner_url = excluded.banner_url,
        description_excerpt = excluded.description_excerpt,
        is_active = 1,
        fetched_at = CURRENT_TIMESTAMP`,
      [
        item.id, item.externalId, item.source, item.sourceUrl, item.registerUrl, item.title,
        item.organizer, item.location, item.regionScope, item.format, item.status,
        item.startsAt, item.endsAt, item.registrationDeadline, item.dateLabel,
        item.themesJson, item.skillsJson, item.eligibilityJson, item.prizeText,
        item.teamSize, item.registrationsCount, item.bannerUrl, item.descriptionExcerpt,
      ]
    );
  }

  if (activeIds.length > 0) {
    const placeholders = activeIds.map(() => '?').join(',');
    await dbRun(
      `UPDATE hackathons SET is_active = 0 WHERE source = ? AND id NOT IN (${placeholders})`,
      [source, ...activeIds]
    );
  } else {
    await dbRun(`UPDATE hackathons SET is_active = 0 WHERE source = ?`, [source]);
  }
}

async function ingestAllHackathons() {
  const sources = [
    { source: 'Devpost', fetcher: fetchDevpostHackathons },
    { source: 'MLH', fetcher: fetchMlhHackathons },
    { source: 'Unstop', fetcher: fetchUnstopHackathons },
  ];

  const summary = { totalFetched: 0, sources: [] };

  await Promise.all(
    sources.map(async ({ source, fetcher }) => {
      const runId = `ing-hack-${source}-${Date.now()}`;
      try {
        const items = await fetcher();
        await upsertHackathonsForSource(source, items);
        summary.totalFetched += items.length;
        summary.sources.push({ source, status: 'ok', count: items.length });
        await dbRun(
          `INSERT INTO opportunity_ingestion_runs (id, kind, source, status, fetched_count, active_count) VALUES (?, 'hackathons', ?, 'ok', ?, ?)`,
          [runId, source, items.length, items.length]
        );
      } catch (err) {
        summary.sources.push({ source, status: 'error', count: 0, error: err.message });
        await dbRun(
          `INSERT INTO opportunity_ingestion_runs (id, kind, source, status, fetched_count, active_count, error_message) VALUES (?, 'hackathons', ?, 'error', 0, 0, ?)`,
          [runId, source, String(err.message || err).slice(0, 300)]
        );
      }
    })
  );

  return summary;
}

module.exports = {
  ingestAllHackathons,
};
