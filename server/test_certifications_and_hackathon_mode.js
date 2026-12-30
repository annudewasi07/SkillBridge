/**
 * Verification Suite for Additive Enhancements:
 * - Enhancement A: Roadmap Certification Recommendation Engine
 * - Enhancement B: Hackathon Online / Offline / Unspecified Mode & Location Filtering + Expired Deadline Honesty
 */

const assert = require('assert');
const http = require('http');
const express = require('express');

const {
  CERTIFICATION_CATALOG,
  isValidOfficialUrl,
  skillOverlapJaccard,
  computeCertReadiness,
  getCertificationRecommendations,
} = require('./services/certificationEngine');
const { computeHackathonMatch, dbRun } = require('./services/opportunityMatcher');

function httpRequest(port, path, method = 'GET', body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, headers: res.headers, raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (body !== null) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runUnitTests() {
  console.log('\n[1/3] Enhancement A — Certification Catalog, Scoring, Dedupe & Verification Unit Tests...');

  const requiredProviders = [
    'NPTEL',
    'Oracle',
    'Microsoft Learn',
    'AWS',
    'Google',
    'Infosys Springboard',
    'Cisco Networking Academy',
    'MongoDB University',
    'freeCodeCamp',
    'HackerRank',
  ];
  const catalogProviders = new Set(CERTIFICATION_CATALOG.map((c) => c.provider));
  for (const p of requiredProviders) {
    assert(catalogProviders.has(p), `Expected required provider in catalog: ${p}`);
  }

  // Official link verification must enforce HTTPS and official domain allowlist
  assert.strictEqual(isValidOfficialUrl('https://onlinecourses.nptel.ac.in/noc24_cs01', ['nptel.ac.in']), true);
  assert.strictEqual(isValidOfficialUrl('http://onlinecourses.nptel.ac.in/noc24_cs01', ['nptel.ac.in']), false);
  assert.strictEqual(isValidOfficialUrl('https://evil-nptel.example.com/cert', ['nptel.ac.in']), false);

  // Catalog items with null officialUrl must never expose verified links
  const infosysCert = CERTIFICATION_CATALOG.find((c) => c.id === 'infosys-springboard-prog');
  assert(infosysCert, 'Expected Infosys catalog entry');
  assert.strictEqual(infosysCert.officialUrl, null, 'Unverified Infosys portal URL must remain null so CTA is hidden');

  // Role differentiation & stability (Full Stack vs AI/ML vs Cyber)
  const fsRes1 = await getCertificationRecommendations({
    studentId: null,
    targetRole: 'Full Stack Developer',
    priceFilter: 'all',
    limit: 3,
    includeAiBlurbs: false,
  });
  const fsRes2 = await getCertificationRecommendations({
    studentId: null,
    targetRole: 'Full Stack Developer',
    priceFilter: 'all',
    limit: 3,
    includeAiBlurbs: false,
  });
  const aiRes = await getCertificationRecommendations({
    studentId: null,
    targetRole: 'AI / Machine Learning Engineer',
    priceFilter: 'all',
    limit: 3,
    includeAiBlurbs: false,
  });

  assert(fsRes1.items.length >= 2 && fsRes1.items.length <= 3, 'Expected 2-3 recommendations for incomplete profile');
  assert.deepStrictEqual(
    fsRes1.items.map((i) => ({ id: i.id, score: i.careerRelevanceScore })),
    fsRes2.items.map((i) => ({ id: i.id, score: i.careerRelevanceScore })),
    'Relevance scores and ranking must be deterministic across identical calls'
  );
  assert.notDeepStrictEqual(
    fsRes1.items.map((i) => i.id),
    aiRes.items.map((i) => i.id),
    'Different target roles must recommend different relevant certification sets'
  );

  // Java module completion must surface Java-relevant diverse providers without near-duplicate triples
  const javaRes = await getCertificationRecommendations({
    studentId: null,
    targetRole: 'Backend Java Developer',
    moduleTitle: 'Java Programming & Core Foundations',
    priceFilter: 'all',
    limit: 3,
    includeAiBlurbs: false,
  });
  assert.strictEqual(javaRes.items.length, 3);
  const providersShown = javaRes.items.map((i) => i.provider);
  assert(new Set(providersShown).size === 3, 'Top 3 recommendations must avoid duplicate providers');
  assert(
    providersShown.includes('NPTEL') || providersShown.includes('Oracle') || providersShown.includes('HackerRank'),
    'Java module should surface NPTEL/Oracle/HackerRank Java-aligned recommendations'
  );

  // Duplicate Jaccard check
  const jSame = skillOverlapJaccard(['Java', 'OOP'], ['Java', 'OOP']);
  const jDiff = skillOverlapJaccard(['Java', 'Spring Boot'], ['Docker', 'AWS']);
  assert(jSame > 0.7 && jDiff < 0.3);

  // Price filter checks
  const freeOnly = await getCertificationRecommendations({ targetRole: 'Cloud Engineer', priceFilter: 'free', limit: 6, includeAiBlurbs: false });
  const paidOnly = await getCertificationRecommendations({ targetRole: 'Cloud Engineer', priceFilter: 'paid', limit: 6, includeAiBlurbs: false });
  assert(freeOnly.items.length > 0 && freeOnly.items.every((c) => c.pricingTier === 'free'));
  assert(paidOnly.items.length > 0 && paidOnly.items.every((c) => c.pricingTier === 'paid'));

  // Exam readiness check (missing vs real quiz score)
  const noDataReady = computeCertReadiness(CERTIFICATION_CATALOG[0], [], null);
  assert.strictEqual(noDataReady.readinessStatus, 'insufficient_data');
  assert.strictEqual(noDataReady.assessmentScoreUsed, null);

  const highScoreReady = computeCertReadiness(
    CERTIFICATION_CATALOG.find((c) => c.id === 'nptel-programming-java'),
    [{ topic: 'Java', score: 86 }],
    100
  );
  assert.strictEqual(highScoreReady.readinessStatus, 'ready');
  assert.strictEqual(highScoreReady.assessmentScoreUsed, 86);

  console.log('   -> Passed Enhancement A unit tests.');
}

async function runHackathonMatcherUnitTests() {
  console.log('\n[2/3] Enhancement B — Hackathon Location & Mode Matcher Unit Tests...');
  const profile = {
    hasProfileEvidence: true,
    canonicalSkills: ['React', 'Python'],
    rawSkillTerms: ['react', 'python'],
    targetCareer: 'Full Stack Developer',
    projectCount: 1,
  };

  const offlineHack = {
    title: 'Bengaluru AI Builders Hack',
    format: 'In-Person',
    location: 'Bengaluru, India',
    skills_json: JSON.stringify(['Python']),
    themes_json: JSON.stringify(['AI']),
    eligibility_json: JSON.stringify(['Open to all']),
  };
  const onlineHack = {
    title: 'Global Remote AI Hack',
    format: 'Online',
    location: 'Online Worldwide',
    skills_json: JSON.stringify(['Python']),
    themes_json: JSON.stringify(['AI']),
    eligibility_json: JSON.stringify(['Open to all']),
  };

  const offlineMatchedLoc = computeHackathonMatch(offlineHack, profile, { preferredLocation: 'Bengaluru' });
  const offlineUnmatchedLoc = computeHackathonMatch(offlineHack, profile, { preferredLocation: 'Chennai' });
  const onlineWithLoc = computeHackathonMatch(onlineHack, profile, { preferredLocation: 'Online' });

  assert.strictEqual(offlineMatchedLoc.locationMatch, true);
  assert.strictEqual(offlineUnmatchedLoc.locationMatch, false);
  assert(offlineMatchedLoc.score > offlineUnmatchedLoc.score, 'Matching preferred city must boost offline hackathon score');
  assert.strictEqual(onlineWithLoc.locationMatch, false, 'Online event must not falsely claim physical city match');

  console.log('   -> Passed Enhancement B unit tests.');
}

async function runIntegrationTests() {
  console.log('\n[3/3] Live Express + SQLite Integration Tests (Roadmap Certs + Hackathon Mode & Expiry)...');
  const authRoutes = require('./routes/auth');
  const roadmapRoutes = require('./routes/roadmap');
  const hackathonsRoutes = require('./routes/hackathons');

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/roadmap', roadmapRoutes);
  app.use('/api/hackathons', hackathonsRoutes);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;

  const tempHackIds = [
    `test-online-${Date.now()}`,
    `test-offline-blr-${Date.now()}`,
    `test-expired-open-${Date.now()}`,
    `test-unspec-${Date.now()}`,
  ];

  let studentId = null;

  try {
    const email = `enhance_test_${Date.now()}@test.com`;
    const signup = await httpRequest(port, '/api/auth/signup', 'POST', {
      name: 'Enhancement Tester',
      email,
      password: 'StrongPassword123!',
      role: 'STUDENT',
    });
    assert.strictEqual(signup.status, 200);
    studentId = signup.body.student.id;
    const authHdr = { Authorization: `Bearer ${signup.body.token}` };

    // 1. Roadmap certification endpoint & tracker verification
    const certsRes = await httpRequest(
      port,
      '/api/roadmap/certifications?targetCareer=Backend%20Java%20Developer&moduleTitle=Programming%20in%20Java&limit=3',
      'GET',
      null,
      authHdr
    );
    assert.strictEqual(certsRes.status, 200);
    assert.strictEqual(certsRes.body.success, true);
    assert(certsRes.body.items.length >= 2 && certsRes.body.items.length <= 3);
    assert(certsRes.body.items.every((c) => typeof c.careerRelevanceScore === 'number'));
    assert(
      certsRes.body.items.every((c) => (c.officialUrl ? c.linkVerified === true : c.linkVerified === false)),
      'Only domain-verified official URLs can be marked linkVerified=true'
    );

    // Reject unverified credential URL when marking status=verified
    const badVerify = await httpRequest(
      port,
      '/api/roadmap/certifications/nptel-programming-java/track',
      'PUT',
      { status: 'verified', credentialUrl: 'https://fake-cert-site.com/nptel' },
      authHdr
    );
    assert.strictEqual(badVerify.status, 400);

    // Accept official NPTEL URL for verification
    const goodVerify = await httpRequest(
      port,
      '/api/roadmap/certifications/nptel-programming-java/track',
      'PUT',
      { status: 'verified', credentialUrl: 'https://archive.nptel.ac.in/noc/Ecertificate/?q=TEST123' },
      authHdr
    );
    assert.strictEqual(goodVerify.status, 200);
    assert.strictEqual(goodVerify.body.tracker.verified, true);

    // Regression: existing GET /api/roadmap still works
    const rmRes = await httpRequest(port, '/api/roadmap', 'GET', null, authHdr);
    assert.strictEqual(rmRes.status, 200);
    assert(rmRes.body.hasRoadmap === false || Array.isArray(rmRes.body.stages), 'Existing roadmap endpoint contract must stay intact');

    // 2. Seed deterministic hackathon test rows (Online, Offline Bengaluru, Expired ISO deadline, Unspecified)
    const futureDate = '2099-12-31T23:59:59Z';
    const pastDate = '2020-01-01T00:00:00Z';
    const baseInsert = `INSERT INTO hackathons (
      id, external_id, source, source_url, register_url, title, organizer,
      location, region_scope, format, status, starts_at, ends_at, registration_deadline,
      date_label, themes_json, skills_json, eligibility_json, prize_text, team_size,
      registrations_count, banner_url, description_excerpt, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`;

    await dbRun(baseInsert, [
      tempHackIds[0], tempHackIds[0], 'Devpost', 'https://devpost.com/hack1', 'https://devpost.com/hack1/register',
      'UnitTest Online Cloud Hack', 'TestOrg', 'Online', 'Online', 'Online', 'Open',
      null, futureDate, futureDate, 'Open until 2099', '["Cloud"]', '["React"]', '["All Students"]',
      '$5000', '1-4', 100, null, 'Online test hackathon',
    ]);
    await dbRun(baseInsert, [
      tempHackIds[1], tempHackIds[1], 'Unstop', 'https://unstop.com/hack2', 'https://unstop.com/hack2',
      'UnitTest Bengaluru Offline Hack', 'TestOrg', 'Bengaluru, Karnataka, India', 'India', 'In-Person', 'Open',
      null, futureDate, futureDate, 'In-Person Bengaluru', '["AI"]', '["Python"]', '["College Students"]',
      'INR 100000', '2-4', 50, null, 'Offline Bengaluru test hackathon',
    ]);
    await dbRun(baseInsert, [
      tempHackIds[2], tempHackIds[2], 'MLH', 'https://mlh.io/expired', 'https://mlh.io/expired',
      'UnitTest Expired Should Hide Hack', 'OldOrg', 'Delhi, India', 'India', 'In-Person', 'Open',
      null, pastDate, pastDate, 'Jan 2020', '["Web"]', '["JavaScript"]', '["Open"]',
      null, null, 0, null, 'Expired hackathon row must be excluded from active feeds',
    ]);
    await dbRun(baseInsert, [
      tempHackIds[3], tempHackIds[3], 'MLH', 'https://mlh.io/unspec', 'https://mlh.io/unspec',
      'UnitTest Unspecified Mode Hack', 'AnonOrg', 'Location unspecified', 'Global', 'Unspecified', 'Upcoming',
      null, futureDate, futureDate, 'Upcoming 2099', '["Open Innovation"]', '["Git"]', '["Open"]',
      null, null, 0, null, 'Unspecified format must appear in All Modes but not Online-only',
    ]);

    // Filter mode=online
    const onlineOnly = await httpRequest(port, '/api/hackathons?mode=online&q=UnitTest&limit=30', 'GET', null, authHdr);
    assert.strictEqual(onlineOnly.status, 200);
    assert(onlineOnly.body.items.some((h) => h.id === tempHackIds[0]), 'Online filter must include Online test event');
    assert(!onlineOnly.body.items.some((h) => h.id === tempHackIds[1]), 'Online filter must exclude In-Person test event');
    assert(!onlineOnly.body.items.some((h) => h.id === tempHackIds[3]), 'Online filter must exclude Unspecified mode event');
    assert(!onlineOnly.body.items.some((h) => h.id === tempHackIds[2]), 'Expired event must not appear in open Online feed');

    // Filter mode=offline with preferredLocation=Bengaluru
    const offlineOnly = await httpRequest(
      port,
      '/api/hackathons?mode=offline&preferredLocation=Bengaluru&q=UnitTest&limit=30',
      'GET',
      null,
      authHdr
    );
    assert.strictEqual(offlineOnly.status, 200);
    const blrEvent = offlineOnly.body.items.find((h) => h.id === tempHackIds[1]);
    assert(blrEvent, 'Offline filter must include Bengaluru In-Person event');
    assert.strictEqual(blrEvent.match.locationMatch, true, 'Bengaluru location match flag must be true');
    assert(!offlineOnly.body.items.some((h) => h.id === tempHackIds[0]), 'Offline filter must exclude Online event');
    assert(!offlineOnly.body.items.some((h) => h.id === tempHackIds[2]), 'Expired offline event must not appear as open');

    // Filter mode=all includes online, offline, and unspecified, still excluding expired
    const allModes = await httpRequest(port, '/api/hackathons?mode=all&q=UnitTest&limit=30', 'GET', null, authHdr);
    assert.strictEqual(allModes.status, 200);
    assert(allModes.body.items.some((h) => h.id === tempHackIds[0]));
    assert(allModes.body.items.some((h) => h.id === tempHackIds[1]));
    assert(allModes.body.items.some((h) => h.id === tempHackIds[3]));
    assert(!allModes.body.items.some((h) => h.id === tempHackIds[2]), 'Expired deadline must be hidden from active All Modes list');

    console.log('   -> Passed Enhancement A + B integration tests.');
  } finally {
    // Cleanup temporary test rows & student
    for (const id of tempHackIds) {
      await dbRun('DELETE FROM hackathons WHERE id = ?', [id]).catch(() => {});
    }
    if (studentId) {
      await dbRun('DELETE FROM student_certifications WHERE student_id = ?', [studentId]).catch(() => {});
      await dbRun('DELETE FROM students WHERE id = ?', [studentId]).catch(() => {});
    }
    server.close();
  }
}

(async () => {
  try {
    await runUnitTests();
    await runHackathonMatcherUnitTests();
    await runIntegrationTests();
    console.log('\nALL CERTIFICATION & HACKATHON MODE TESTS PASSED.\n');
    process.exit(0);
  } catch (err) {
    console.error('\nTEST FAILURE:', err);
    process.exit(1);
  }
})();
