/**
 * Isolated Persistence Layer for Open-Source Contribution Navigator (Add-Only)
 * Reuses the existing SQLite connection from ../db/database without modifying database.js.
 */

const crypto = require('crypto');
const { db } = require('../db/database');
const { JWT_SECRET } = require('../middleware/authMiddleware');

const SCHEMA_READY = new Promise((resolve) => {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS open_source_github_connections (
        student_id TEXT PRIMARY KEY,
        github_user_id TEXT,
        github_username TEXT NOT NULL,
        avatar_url TEXT,
        profile_url TEXT,
        access_token_enc TEXT NOT NULL,
        scopes TEXT DEFAULT '',
        connected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS open_source_saved_repos (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        repo_full_name TEXT NOT NULL,
        repo_url TEXT NOT NULL,
        description TEXT DEFAULT '',
        primary_language TEXT DEFAULT '',
        stars INTEGER DEFAULT 0,
        forks INTEGER DEFAULT 0,
        topics_json TEXT DEFAULT '[]',
        contributing_url TEXT,
        pushed_at TEXT,
        saved_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(student_id, repo_full_name)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS open_source_contributions (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        issue_url TEXT NOT NULL,
        issue_number INTEGER,
        issue_title TEXT NOT NULL,
        issue_state TEXT DEFAULT 'open',
        repo_full_name TEXT NOT NULL,
        repo_url TEXT NOT NULL,
        labels_json TEXT DEFAULT '[]',
        language TEXT DEFAULT '',
        difficulty_estimate TEXT DEFAULT 'Beginner',
        status TEXT NOT NULL DEFAULT 'Saved' CHECK (
          status IN (
            'Saved',
            'Planning',
            'In Progress',
            'Pull Request Opened',
            'Changes Requested',
            'Merged',
            'Closed',
            'Completed'
          )
        ),
        pr_url TEXT,
        pr_number INTEGER,
        pr_state TEXT,
        pr_merged INTEGER NOT NULL DEFAULT 0,
        verification_source TEXT NOT NULL DEFAULT 'manual' CHECK (verification_source IN ('manual', 'github_verified')),
        notes TEXT DEFAULT '',
        prep_snapshot_json TEXT,
        github_synced_at TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(student_id, issue_url)
      )
    `);

    db.run(`CREATE INDEX IF NOT EXISTS idx_os_saved_repos_student ON open_source_saved_repos(student_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_os_contribs_student ON open_source_contributions(student_id, status)`, () => resolve());
  });
});

function deriveEncKey() {
  return crypto.createHash('sha256').update(String(JWT_SECRET || 'skillbridge-os-key')).digest();
}

function encryptToken(plainToken) {
  const key = deriveEncKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plainToken), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptToken(payload) {
  try {
    const [ivHex, tagHex, dataHex] = String(payload || '').split(':');
    if (!ivHex || !tagHex || !dataHex) return null;
    const key = deriveEncKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

async function dbAll(sql, params = []) {
  await SCHEMA_READY;
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows || [])));
  });
}

async function dbGet(sql, params = []) {
  await SCHEMA_READY;
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row || null)));
  });
}

async function dbRun(sql, params = []) {
  await SCHEMA_READY;
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ changes: this.changes, lastID: this.lastID });
    });
  });
}

async function saveGitHubConnection(studentId, { githubUserId, githubUsername, avatarUrl, profileUrl, accessToken, scopes }) {
  const enc = encryptToken(accessToken);
  const nowIso = new Date().toISOString();
  await dbRun(
    `INSERT INTO open_source_github_connections
      (student_id, github_user_id, github_username, avatar_url, profile_url, access_token_enc, scopes, connected_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(student_id) DO UPDATE SET
      github_user_id = excluded.github_user_id,
      github_username = excluded.github_username,
      avatar_url = excluded.avatar_url,
      profile_url = excluded.profile_url,
      access_token_enc = excluded.access_token_enc,
      scopes = excluded.scopes,
      updated_at = excluded.updated_at`,
    [studentId, String(githubUserId || ''), githubUsername, avatarUrl || null, profileUrl || null, enc, scopes || '', nowIso, nowIso]
  );
  return getGitHubConnectionPublic(studentId);
}

async function getGitHubConnectionPublic(studentId) {
  const row = await dbGet(
    `SELECT student_id, github_user_id, github_username, avatar_url, profile_url, scopes, connected_at, updated_at
     FROM open_source_github_connections WHERE student_id = ? LIMIT 1`,
    [studentId]
  );
  if (!row) return null;
  return {
    connected: true,
    githubUsername: row.github_username,
    avatarUrl: row.avatar_url,
    profileUrl: row.profile_url,
    scopes: row.scopes ? row.scopes.split(/[\s,]+/).filter(Boolean) : [],
    connectedAt: row.connected_at,
    updatedAt: row.updated_at
  };
}

async function getGitHubAccessToken(studentId) {
  const row = await dbGet(
    `SELECT access_token_enc FROM open_source_github_connections WHERE student_id = ? LIMIT 1`,
    [studentId]
  );
  if (!row?.access_token_enc) return null;
  return decryptToken(row.access_token_enc);
}

async function deleteGitHubConnection(studentId) {
  const res = await dbRun(`DELETE FROM open_source_github_connections WHERE student_id = ?`, [studentId]);
  return res.changes > 0;
}

async function upsertSavedRepo(studentId, repo) {
  const id = `osrepo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  await dbRun(
    `INSERT INTO open_source_saved_repos
      (id, student_id, repo_full_name, repo_url, description, primary_language, stars, forks, topics_json, contributing_url, pushed_at, saved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(student_id, repo_full_name) DO UPDATE SET
      description = excluded.description,
      primary_language = excluded.primary_language,
      stars = excluded.stars,
      forks = excluded.forks,
      topics_json = excluded.topics_json,
      contributing_url = excluded.contributing_url,
      pushed_at = excluded.pushed_at`,
    [
      id,
      studentId,
      repo.fullName,
      repo.repoUrl,
      repo.description || '',
      repo.primaryLanguage || '',
      Number(repo.stars) || 0,
      Number(repo.forks) || 0,
      JSON.stringify(Array.isArray(repo.topics) ? repo.topics : []),
      repo.contributingUrl || null,
      repo.pushedAt || null,
      nowIso
    ]
  );
  return listSavedRepos(studentId);
}

async function listSavedRepos(studentId) {
  const rows = await dbAll(
    `SELECT * FROM open_source_saved_repos WHERE student_id = ? ORDER BY saved_at DESC`,
    [studentId]
  );
  return rows.map((r) => {
    let topics = [];
    try { topics = JSON.parse(r.topics_json || '[]'); } catch {}
    return {
      id: r.id,
      fullName: r.repo_full_name,
      repoUrl: r.repo_url,
      description: r.description,
      primaryLanguage: r.primary_language,
      stars: r.stars,
      forks: r.forks,
      topics,
      contributingUrl: r.contributing_url,
      pushedAt: r.pushed_at,
      savedAt: r.saved_at
    };
  });
}

async function removeSavedRepo(studentId, repoId) {
  const res = await dbRun(`DELETE FROM open_source_saved_repos WHERE student_id = ? AND id = ?`, [studentId, repoId]);
  return res.changes > 0;
}

function serializeContribution(r) {
  let labels = [];
  let prepSnapshot = null;
  try { labels = JSON.parse(r.labels_json || '[]'); } catch {}
  try { prepSnapshot = r.prep_snapshot_json ? JSON.parse(r.prep_snapshot_json) : null; } catch {}
  return {
    id: r.id,
    issueUrl: r.issue_url,
    issueNumber: r.issue_number,
    issueTitle: r.issue_title,
    issueState: r.issue_state,
    repoFullName: r.repo_full_name,
    repoUrl: r.repo_url,
    labels,
    language: r.language || '',
    difficultyEstimate: r.difficulty_estimate || 'Beginner',
    status: r.status,
    prUrl: r.pr_url || null,
    prNumber: r.pr_number || null,
    prState: r.pr_state || null,
    prMerged: Boolean(r.pr_merged),
    verificationSource: r.verification_source || 'manual',
    notes: r.notes || '',
    prepSnapshot,
    githubSyncedAt: r.github_synced_at || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

async function listContributions(studentId) {
  const rows = await dbAll(
    `SELECT * FROM open_source_contributions WHERE student_id = ? ORDER BY updated_at DESC, created_at DESC`,
    [studentId]
  );
  return rows.map(serializeContribution);
}

async function getContributionById(studentId, id) {
  const row = await dbGet(
    `SELECT * FROM open_source_contributions WHERE student_id = ? AND id = ? LIMIT 1`,
    [studentId, id]
  );
  return row ? serializeContribution(row) : null;
}

async function upsertContribution(studentId, item) {
  const id = `oscontrib-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  await dbRun(
    `INSERT INTO open_source_contributions
      (id, student_id, issue_url, issue_number, issue_title, issue_state, repo_full_name, repo_url,
       labels_json, language, difficulty_estimate, status, pr_url, pr_number, pr_state, pr_merged,
       verification_source, notes, prep_snapshot_json, github_synced_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(student_id, issue_url) DO UPDATE SET
      issue_title = excluded.issue_title,
      issue_state = excluded.issue_state,
      labels_json = excluded.labels_json,
      language = COALESCE(NULLIF(excluded.language, ''), open_source_contributions.language),
      difficulty_estimate = excluded.difficulty_estimate,
      updated_at = excluded.updated_at`,
    [
      id,
      studentId,
      item.issueUrl,
      item.issueNumber ?? null,
      item.issueTitle,
      item.issueState || 'open',
      item.repoFullName,
      item.repoUrl,
      JSON.stringify(Array.isArray(item.labels) ? item.labels : []),
      item.language || '',
      item.difficultyEstimate || 'Beginner',
      item.status || 'Saved',
      item.prUrl || null,
      item.prNumber ?? null,
      item.prState || null,
      item.prMerged ? 1 : 0,
      item.verificationSource || 'manual',
      item.notes || '',
      item.prepSnapshot ? JSON.stringify(item.prepSnapshot) : null,
      item.githubSyncedAt || null,
      nowIso,
      nowIso
    ]
  );
  const row = await dbGet(
    `SELECT * FROM open_source_contributions WHERE student_id = ? AND issue_url = ? LIMIT 1`,
    [studentId, item.issueUrl]
  );
  return row ? serializeContribution(row) : null;
}

async function updateContributionFields(studentId, id, fields) {
  const existing = await getContributionById(studentId, id);
  if (!existing) return null;
  const nowIso = new Date().toISOString();
  await dbRun(
    `UPDATE open_source_contributions
     SET status = ?, pr_url = ?, pr_number = ?, pr_state = ?, pr_merged = ?,
         verification_source = ?, notes = ?, github_synced_at = ?, updated_at = ?
     WHERE student_id = ? AND id = ?`,
    [
      fields.status !== undefined ? fields.status : existing.status,
      fields.prUrl !== undefined ? fields.prUrl : existing.prUrl,
      fields.prNumber !== undefined ? fields.prNumber : existing.prNumber,
      fields.prState !== undefined ? fields.prState : existing.prState,
      fields.prMerged !== undefined ? (fields.prMerged ? 1 : 0) : (existing.prMerged ? 1 : 0),
      fields.verificationSource !== undefined ? fields.verificationSource : existing.verificationSource,
      fields.notes !== undefined ? fields.notes : existing.notes,
      fields.githubSyncedAt !== undefined ? fields.githubSyncedAt : existing.githubSyncedAt,
      nowIso,
      studentId,
      id
    ]
  );
  return getContributionById(studentId, id);
}

async function deleteContribution(studentId, id) {
  const res = await dbRun(`DELETE FROM open_source_contributions WHERE student_id = ? AND id = ?`, [studentId, id]);
  return res.changes > 0;
}

module.exports = {
  SCHEMA_READY,
  encryptToken,
  decryptToken,
  saveGitHubConnection,
  getGitHubConnectionPublic,
  getGitHubAccessToken,
  deleteGitHubConnection,
  upsertSavedRepo,
  listSavedRepos,
  removeSavedRepo,
  listContributions,
  getContributionById,
  upsertContribution,
  updateContributionFields,
  deleteContribution
};
