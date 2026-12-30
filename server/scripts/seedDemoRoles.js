/**
 * Idempotent Faculty / Local Demo Roles Seeder (MENTOR & RECRUITER)
 *
 * Usage:
 *   npm run seed:demo-roles          (inside server/)
 *   node scripts/seedDemoRoles.js    (inside server/)
 *
 * Security & Safety Guarantees:
 * - Refuses to execute in NODE_ENV=production unless ALLOW_DEMO_SEED=true.
 * - Never wipes tables or deletes existing Student, Mentor, or Recruiter records.
 * - Idempotent: running repeatedly preserves existing accounts without duplication.
 * - Uses createUserInDb (bcrypt password hashing); passwords never stored plaintext in DB.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { db, findUserByEmailInDb, createUserInDb } = require('../db/database');

const DEMO_ACCOUNTS = [
  {
    role: 'MENTOR',
    name: 'Dr. Priya Nair (Demo Mentor)',
    email: (process.env.DEMO_MENTOR_EMAIL || 'demo.mentor@skillbridge.local').trim().toLowerCase(),
    password: process.env.DEMO_MENTOR_PASSWORD || 'MentorDemo#2026',
    mentorProfile: {
      headline: 'Staff Platform Engineer & Faculty Career Mentor',
      organization: 'SkillBridge Industry Mentor Network',
      expertise: 'Backend Systems, System Design, Interview Prep, Cloud Architecture',
      bio: 'Demo mentor account provisioned for faculty review of Mentor Portal workflows, student mentorship requests, and profile management.',
      availability: 'Mon / Wed / Fri · 6:00 PM – 8:00 PM IST'
    }
  },
  {
    role: 'RECRUITER',
    name: 'Rohan Mehta (Demo Recruiter)',
    email: (process.env.DEMO_RECRUITER_EMAIL || 'demo.recruiter@skillbridge.local').trim().toLowerCase(),
    password: process.env.DEMO_RECRUITER_PASSWORD || 'RecruiterDemo#2026'
  }
];

function waitForSchemaInit() {
  return new Promise((resolve) => {
    db.serialize(() => resolve());
  });
}

function upsertDemoMentorProfile(mentorUserId, profile) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO mentor_profiles (mentor_user_id, headline, organization, expertise, bio, availability, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(mentor_user_id) DO NOTHING`,
      [
        mentorUserId,
        profile.headline,
        profile.organization,
        profile.expertise,
        profile.bio,
        profile.availability
      ],
      (err) => (err ? reject(err) : resolve())
    );
  });
}

async function seedDemoRoles({ allowInProd = false } = {}) {
  const isProd = String(process.env.NODE_ENV || '').toLowerCase() === 'production';
  const prodOverride = String(process.env.ALLOW_DEMO_SEED || '').toLowerCase() === 'true';

  if (isProd && !prodOverride && !allowInProd) {
    throw new Error('Refusing to seed demo accounts when NODE_ENV=production (set ALLOW_DEMO_SEED=true only for staging demos).');
  }

  await waitForSchemaInit();

  const summary = [];

  for (const spec of DEMO_ACCOUNTS) {
    const existing = await findUserByEmailInDb(spec.email);
    if (existing) {
      if (String(existing.role || '').toUpperCase() !== spec.role) {
        throw new Error(`Account ${spec.email} already exists with role=${existing.role} instead of ${spec.role}.`);
      }
      if (spec.role === 'MENTOR' && spec.mentorProfile) {
        await upsertDemoMentorProfile(existing.id, spec.mentorProfile);
      }
      summary.push({ email: spec.email, role: existing.role, status: 'already_exists', id: existing.id });
      continue;
    }

    const { user } = await createUserInDb({
      email: spec.email,
      password: spec.password,
      name: spec.name,
      role: spec.role
    });

    if (spec.role === 'MENTOR' && spec.mentorProfile) {
      await upsertDemoMentorProfile(user.id, spec.mentorProfile);
    }

    summary.push({ email: user.email, role: user.role, status: 'created', id: user.id });
  }

  return summary;
}

if (require.main === module) {
  seedDemoRoles()
    .then((summary) => {
      console.log('[Demo Roles Seed] Completed idempotently:');
      for (const item of summary) {
        console.log(`  - ${item.role} | ${item.email} | ${item.status} (${item.id})`);
      }
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Demo Roles Seed Error]:', err.message || err);
      process.exit(1);
    });
}

module.exports = {
  DEMO_ACCOUNTS,
  seedDemoRoles
};
