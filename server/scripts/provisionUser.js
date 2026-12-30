/**
 * CLI Provisioning Utility for SkillBridge Roles (MENTOR, RECRUITER, COLLEGE, ADMIN, STUDENT)
 *
 * Usage:
 *   node scripts/provisionUser.js --role MENTOR --email mentor@org.com --name "Dr. Rajesh Kumar" --password "<secret>"
 *   node scripts/provisionUser.js --role RECRUITER --email recruiter@company.com --name "Sara Jenkins" --password "<secret>"
 *   node scripts/provisionUser.js --from-env
 *
 * Zero credentials are hardcoded in this script. In --from-env mode, it reads optional variables
 * (DEV_MENTOR_EMAIL/DEV_MENTOR_PASSWORD, DEV_RECRUITER_EMAIL/DEV_RECRUITER_PASSWORD,
 *  DEV_ADMIN_EMAIL/DEV_ADMIN_PASSWORD, DEV_COLLEGE_EMAIL/DEV_COLLEGE_PASSWORD) from server/.env.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { db, findUserByEmailInDb, createUserInDb } = require('../db/database');

const ALLOWED_ROLES = new Set(['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN']);

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--from-env') {
      args.fromEnv = true;
    } else if (token.startsWith('--') && i + 1 < argv.length) {
      const key = token.slice(2);
      args[key] = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

async function provisionOne({ email, password, name, role, headline, organization, expertise, availability }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanRole = String(role || '').trim().toUpperCase();
  const cleanName = String(name || cleanEmail.split('@')[0] || cleanRole).trim();

  if (!cleanEmail || !ALLOWED_ROLES.has(cleanRole) || typeof password !== 'string' || password.length < 8) {
    throw new Error(`Invalid provisioning input for ${cleanEmail || cleanRole}: require valid email, supported role, and >=8 char password.`);
  }

  const existing = await findUserByEmailInDb(cleanEmail);
  if (existing) {
    console.log(`[Provision] Skipped existing user ${cleanEmail} (${existing.role})`);
    return existing;
  }

  const { user } = await createUserInDb({
    email: cleanEmail,
    password,
    name: cleanName,
    role: cleanRole
  });

  if (cleanRole === 'MENTOR') {
    await new Promise((resolve) => {
      db.run(
        `INSERT OR IGNORE INTO mentor_profiles (mentor_user_id, headline, organization, expertise, bio, availability)
         VALUES (?, ?, ?, ?, '', ?)`,
        [
          user.id,
          headline || 'Industry Career Mentor',
          organization || 'SkillBridge Partner Network',
          expertise || 'Full Stack, System Design, Interview Prep',
          availability || 'Weekday evenings'
        ],
        () => resolve()
      );
    });
  }

  console.log(`[Provision] Created ${user.role} account: ${user.email} (${user.id})`);
  return user;
}

(async () => {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (args.fromEnv) {
      const envEntries = [
        ['MENTOR', process.env.DEV_MENTOR_EMAIL, process.env.DEV_MENTOR_PASSWORD, process.env.DEV_MENTOR_NAME || 'SkillBridge Mentor'],
        ['RECRUITER', process.env.DEV_RECRUITER_EMAIL, process.env.DEV_RECRUITER_PASSWORD, process.env.DEV_RECRUITER_NAME || 'SkillBridge Recruiter'],
        ['COLLEGE', process.env.DEV_COLLEGE_EMAIL, process.env.DEV_COLLEGE_PASSWORD, process.env.DEV_COLLEGE_NAME || 'College Placement Cell'],
        ['ADMIN', process.env.DEV_ADMIN_EMAIL, process.env.DEV_ADMIN_PASSWORD, process.env.DEV_ADMIN_NAME || 'SkillBridge Admin'],
      ];
      let provisioned = 0;
      for (const [role, email, password, name] of envEntries) {
        if (email && password) {
          await provisionOne({ role, email, password, name });
          provisioned += 1;
        }
      }
      if (provisioned === 0) {
        console.log('[Provision] No DEV_<ROLE>_EMAIL / DEV_<ROLE>_PASSWORD pairs configured in server/.env.');
      }
    } else {
      await provisionOne(args);
    }
    process.exit(0);
  } catch (err) {
    console.error('[Provision Error]:', err.message || err);
    process.exit(1);
  }
})();
