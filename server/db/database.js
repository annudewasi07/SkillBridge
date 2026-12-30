const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = process.env.SQLITE_DB_PATH && process.env.SQLITE_DB_PATH.trim()
  ? path.resolve(process.env.SQLITE_DB_PATH.trim())
  : path.join(__dirname, '../data/pathfinder.sqlite');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("[Database Error] Failed to connect to SQLite database:", err.message);
  } else {
    console.log("[Database] Connected to SkillBridge SQLite relational database at:", dbPath);
  }
});

const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// Initialize Database Tables
db.serialize(() => {
  // 0. Users Table for Real Authentication
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'STUDENT',
      avatar_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 1. Skill Gap Analyses Table
  db.run(`
    CREATE TABLE IF NOT EXISTS skill_gap_analyses (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      target_role TEXT NOT NULL,
      dream_company TEXT NOT NULL,
      career_compatibility TEXT NOT NULL,
      readiness_prediction TEXT NOT NULL,
      evidence_based_gaps TEXT NOT NULL,
      explainable_recommendation TEXT NOT NULL,
      next_best_action TEXT NOT NULL,
      priority_heatmap TEXT NOT NULL,
      industry_demand TEXT NOT NULL,
      resume_match_skills TEXT NOT NULL,
      priority_notice TEXT,
      company_weights TEXT,
      last_analyzed TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, target_role, dream_company)
    )
  `);

  // 2. Roadmaps Table
  db.run(`
    CREATE TABLE IF NOT EXISTS roadmaps (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      target_role TEXT NOT NULL,
      skill_level TEXT NOT NULL,
      weekly_hours INTEGER DEFAULT 14,
      title TEXT NOT NULL,
      stages TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, target_role)
    )
  `);

  // 3. Student Profiles Table
  db.run(`
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      target_career TEXT DEFAULT 'Full Stack Developer',
      dream_company TEXT DEFAULT 'Google',
      cgpa REAL,
      branch TEXT DEFAULT 'Computer Science & Engineering',
      college_name TEXT DEFAULT 'Vellore Institute of Technology (VIT)',
      graduation_year INTEGER DEFAULT 2026,
      streak_days INTEGER DEFAULT 0,
      weekly_hours REAL DEFAULT 0,
      employability_score INTEGER DEFAULT 0,
      skill_score INTEGER DEFAULT 0,
      project_score INTEGER DEFAULT 0,
      resume_score INTEGER DEFAULT 0,
      interview_score INTEGER DEFAULT 0,
      communication_score INTEGER DEFAULT 0,
      avatar_url TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Add missing columns if students table already existed
  db.run(`ALTER TABLE students ADD COLUMN user_id TEXT`, () => {});
  db.run(`ALTER TABLE students ADD COLUMN college_name TEXT`, () => {});
  db.run(`ALTER TABLE students ADD COLUMN avatar_url TEXT`, () => {});
  db.run(`ALTER TABLE students ADD COLUMN skills TEXT`, () => {});
  db.run(`ALTER TABLE students ADD COLUMN resume_data TEXT`, () => {});
  db.run(`ALTER TABLE students ADD COLUMN current_streak INTEGER DEFAULT 0`, () => {});
  db.run(`ALTER TABLE students ADD COLUMN longest_streak INTEGER DEFAULT 0`, () => {});
  db.run(`ALTER TABLE students ADD COLUMN last_activity_date TEXT`, () => {});
  db.run(`ALTER TABLE students ADD COLUMN github_evidence TEXT`, () => {});
  db.run(`ALTER TABLE students ADD COLUMN skill_vault_json TEXT`, () => {});

  // Mentor directory profiles are authored by provisioned mentor accounts.
  db.run(`
    CREATE TABLE IF NOT EXISTS mentor_profiles (
      mentor_user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      headline TEXT NOT NULL DEFAULT '',
      organization TEXT NOT NULL DEFAULT '',
      expertise TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      availability TEXT NOT NULL DEFAULT '',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Student requests store only the profile fields the student explicitly agreed to share.
  db.run(`
    CREATE TABLE IF NOT EXISTS mentor_requests (
      id TEXT PRIMARY KEY,
      student_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      mentor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      career_goal TEXT NOT NULL,
      context_message TEXT NOT NULL,
      preferred_times TEXT NOT NULL DEFAULT '',
      preferred_format TEXT NOT NULL DEFAULT 'Either',
      shared_profile TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')),
      mentor_response TEXT NOT NULL DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`CREATE INDEX IF NOT EXISTS idx_mentor_requests_mentor_status ON mentor_requests(mentor_user_id, status, created_at)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_mentor_requests_student ON mentor_requests(student_user_id, created_at)`);
  db.run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_mentor_requests_active_pair ON mentor_requests(student_user_id, mentor_user_id) WHERE status IN ('PENDING', 'ACCEPTED')`);

  // 4. Quiz Attempts & MCQ Evidence Table
  db.run(`
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      topic TEXT NOT NULL,
      score INTEGER NOT NULL,
      accuracy REAL NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 5. User Projects Table
  db.run(`
    CREATE TABLE IF NOT EXISTS user_projects (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      technology TEXT,
      domain TEXT,
      level TEXT,
      status TEXT DEFAULT 'NOT_STARTED',
      completed BOOLEAN DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 6. Mock Interview Sessions Table
  db.run(`
    CREATE TABLE IF NOT EXISTS interview_sessions (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      role TEXT NOT NULL,
      mode TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      overall_score INTEGER NOT NULL,
      tech_score INTEGER DEFAULT 0,
      comm_score INTEGER DEFAULT 0,
      hire_signal TEXT,
      summary TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 7. Central User Activities Log Table
  db.run(`
    CREATE TABLE IF NOT EXISTS user_activities (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      module TEXT NOT NULL,
      title TEXT NOT NULL,
      reference_id TEXT,
      score INTEGER DEFAULT 0,
      completed BOOLEAN DEFAULT 1,
      details TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`ALTER TABLE user_activities ADD COLUMN reference_id TEXT`, () => {});
  db.run(`ALTER TABLE user_activities ADD COLUMN completed_at DATETIME`, () => {});

  db.run(`
    CREATE TABLE IF NOT EXISTS learning_module_progress (
      student_id TEXT NOT NULL,
      module_id TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0 CHECK(progress >= 0 AND progress <= 100),
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY(student_id, module_id)
    )
  `);

  // 8. Communication Practice Sessions Table
  db.run(`
    CREATE TABLE IF NOT EXISTS communication_sessions (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      topic TEXT DEFAULT 'General Communication',
      overall_score INTEGER NOT NULL,
      confidence_score INTEGER DEFAULT 0,
      fluency_score INTEGER DEFAULT 0,
      vocabulary_score INTEGER DEFAULT 0,
      clarity_score INTEGER DEFAULT 0,
      feedback TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Enable foreign keys
  db.run(`PRAGMA foreign_keys = ON`);

  // Database Indexes for Fast Relational Performance
  db.run(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_students_user_id ON students(user_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_roadmaps_student_id ON roadmaps(student_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_skill_gap_student_id ON skill_gap_analyses(student_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student_id ON quiz_attempts(student_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_user_projects_student_id ON user_projects(student_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_interview_sessions_student_id ON interview_sessions(student_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_user_activities_student_id ON user_activities(student_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_communication_sessions_student_id ON communication_sessions(student_id)`);

  // 9. AI Internship Finder Tables (Real Public ATS Sources Only)
  db.run(`
    CREATE TABLE IF NOT EXISTS internships (
      id TEXT PRIMARY KEY,
      external_id TEXT NOT NULL,
      source TEXT NOT NULL,
      source_board TEXT NOT NULL,
      source_url TEXT NOT NULL,
      apply_url TEXT NOT NULL,
      company TEXT NOT NULL,
      title TEXT NOT NULL,
      department TEXT,
      location TEXT NOT NULL,
      country_scope TEXT NOT NULL,
      work_mode TEXT NOT NULL,
      description_excerpt TEXT,
      skills_json TEXT NOT NULL DEFAULT '[]',
      stipend TEXT,
      deadline TEXT,
      posted_at TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      fetched_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS student_internship_actions (
      student_id TEXT NOT NULL,
      internship_id TEXT NOT NULL,
      saved INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'discovered',
      reminder_at TEXT,
      notes TEXT,
      applied_at TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (student_id, internship_id)
    )
  `);

  // 10. Global Hackathon Finder Tables (Real Public Event Sources Only)
  db.run(`
    CREATE TABLE IF NOT EXISTS hackathons (
      id TEXT PRIMARY KEY,
      external_id TEXT NOT NULL,
      source TEXT NOT NULL,
      source_url TEXT NOT NULL,
      register_url TEXT NOT NULL,
      title TEXT NOT NULL,
      organizer TEXT,
      location TEXT NOT NULL,
      region_scope TEXT NOT NULL,
      format TEXT NOT NULL,
      status TEXT NOT NULL,
      starts_at TEXT,
      ends_at TEXT,
      registration_deadline TEXT,
      date_label TEXT,
      themes_json TEXT NOT NULL DEFAULT '[]',
      skills_json TEXT NOT NULL DEFAULT '[]',
      eligibility_json TEXT NOT NULL DEFAULT '[]',
      prize_text TEXT,
      team_size TEXT,
      registrations_count INTEGER,
      banner_url TEXT,
      description_excerpt TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      fetched_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS student_hackathon_actions (
      student_id TEXT NOT NULL,
      hackathon_id TEXT NOT NULL,
      saved INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'discovered',
      reminder_at TEXT,
      team_note TEXT,
      registered_at TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (student_id, hackathon_id)
    )
  `);

  // 11. Ingestion Freshness & Audit Log
  db.run(`
    CREATE TABLE IF NOT EXISTS opportunity_ingestion_runs (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      source TEXT NOT NULL,
      status TEXT NOT NULL,
      fetched_count INTEGER NOT NULL DEFAULT 0,
      active_count INTEGER NOT NULL DEFAULT 0,
      error_message TEXT,
      ran_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_internships_active ON internships(is_active, country_scope, work_mode)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_hackathons_active ON hackathons(is_active, region_scope, format, status)`);

  // 12. Student Certification Tracker Table (Additive Enhancement A)
  db.run(`
    CREATE TABLE IF NOT EXISTS student_certifications (
      student_id TEXT NOT NULL,
      cert_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'recommended' CHECK (status IN ('recommended', 'registered', 'in_progress', 'completed', 'verified')),
      credential_url TEXT,
      verified INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (student_id, cert_id)
    )
  `);

  // 13. Student Dashboard Skill Revision Snoozes/Dismissals (Additive only)
  db.run(`
    CREATE TABLE IF NOT EXISTS skill_revision_dismissals (
      student_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      snoozed_until TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (student_id, skill_id)
    )
  `);
});

/**
 * User & Student Auth Database Helpers
 */
function findUserByEmailInDb(email) {
  return new Promise((resolve, reject) => {
    if (!email) return resolve(null);
    db.get(`SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1`, [email.trim()], (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });
}

function findUserByIdInDb(id) {
  return new Promise((resolve, reject) => {
    if (!id) return resolve(null);
    db.get(`SELECT * FROM users WHERE id = ? LIMIT 1`, [id], (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });
}

function createUserInDb({ email, password, name, role = 'STUDENT', avatarUrl }) {
  return new Promise((resolve, reject) => {
    const userId = `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const studentId = `std-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const rawPassword = typeof password === 'string' && password.length >= 1
      ? password
      : crypto.randomBytes(24).toString('hex');
    const passwordHash = bcrypt.hashSync(rawPassword, 10);
    const nowIso = new Date().toISOString();
    const avatar = avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

    const insertUserSql = `
      INSERT INTO users (id, email, password_hash, name, role, avatar_url, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(insertUserSql, [userId, email.trim().toLowerCase(), passwordHash, name.trim(), role.toUpperCase(), avatar, nowIso], function (err) {
      if (err) return reject(err);

      const user = {
        id: userId,
        email: email.trim().toLowerCase(),
        name: name.trim(),
        role: role.toUpperCase(),
        avatarUrl: avatar,
        createdAt: nowIso
      };

      if (role.toUpperCase() === 'STUDENT') {
        const insertStudentSql = `
          INSERT INTO students (id, user_id, name, email, avatar_url, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        db.run(insertStudentSql, [studentId, userId, name.trim(), email.trim().toLowerCase(), avatar, nowIso], function (sErr) {
          if (sErr) return reject(sErr);
          const student = {
            id: studentId,
            userId,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            targetCareer: 'Full Stack Developer',
            dreamCompany: 'Google',
            branch: 'Computer Science & Engineering',
            collegeName: 'Vellore Institute of Technology (VIT)',
            graduationYear: 2026,
            streakDays: 0,
            weeklyHours: 0,
            employabilityScore: 0,
            skillScore: 0,
            projectScore: 0,
            resumeScore: 0,
            interviewScore: 0,
            communicationScore: 0,
            avatarUrl: avatar
          };
          resolve({ user, student });
        });
      } else {
        resolve({ user, student: null });
      }
    });
  });
}

function listUsersFromDb() {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT id, email, name, role, avatar_url, created_at, updated_at FROM users ORDER BY created_at DESC`,
      [],
      (err, rows) => {
        if (err) return reject(err);
        resolve(rows || []);
      }
    );
  });
}

function ensureStudentProfileForUserInDb(user) {
  return new Promise(async (resolve, reject) => {
    try {
      if (!user || String(user.role || '').toUpperCase() !== 'STUDENT') return resolve(null);
      const userId = user.userId || user.id;
      const existing = await getStudentByUserIdInDb(userId);
      if (existing) return resolve(existing);
      const email = String(user.email || '').trim().toLowerCase();
      if (!email) return resolve(null);
      const studentId = `std-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const cleanName = String(user.name || email.split('@')[0] || 'Student').trim();
      const nowIso = new Date().toISOString();
      const avatar = user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';
      db.run(
        `INSERT INTO students (id, user_id, name, email, avatar_url, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [studentId, userId, cleanName, email, avatar, nowIso],
        async (err) => {
          if (err) return reject(err);
          const created = await getStudentByUserIdInDb(userId);
          resolve(created);
        }
      );
    } catch (e) {
      reject(e);
    }
  });
}

function getStudentByUserIdInDb(userId) {
  return new Promise((resolve, reject) => {
    if (!userId) return resolve(null);
    db.get(`SELECT * FROM students WHERE user_id = ? OR id = ? LIMIT 1`, [userId, userId], (err, row) => {
      if (err) return reject(err);
      if (!row) return resolve(null);
      resolve(formatStudentRow(row));
    });
  });
}

function getStudentByIdInDb(studentId) {
  return new Promise((resolve, reject) => {
    if (!studentId) return resolve(null);
    db.get(`SELECT * FROM students WHERE id = ? OR user_id = ? LIMIT 1`, [studentId, studentId], (err, row) => {
      if (err) return reject(err);
      if (!row) return resolve(null);
      resolve(formatStudentRow(row));
    });
  });
}

function updateStudentInDb(studentId, updateData) {
  return new Promise(async (resolve, reject) => {
    try {
      const current = await getStudentByIdInDb(studentId) || await getStudentByUserIdInDb(studentId);
      if (!current) return resolve(null);

      const targetCareer = updateData.targetCareer || updateData.targetRole || updateData.target_career || current.targetCareer;
      const dreamCompany = updateData.dreamCompany || updateData.dream_company || current.dreamCompany;
      const collegeName = updateData.collegeName || updateData.college_name || current.collegeName;
      const branch = updateData.branch !== undefined ? updateData.branch : current.branch;
      const cgpa = updateData.cgpa !== undefined ? updateData.cgpa : current.cgpa;
      const graduationYear = updateData.graduationYear || updateData.graduation_year || current.graduationYear;
      const weeklyHours = updateData.weeklyHours || updateData.weekly_hours || (updateData.studyTimeMinutes ? Math.round((updateData.studyTimeMinutes * 7) / 60) : current.weeklyHours);
      const streakDays = updateData.streakDays !== undefined ? updateData.streakDays : current.streakDays;

      const skillScore = updateData.skillScore !== undefined ? updateData.skillScore : current.skillScore;
      const projectScore = updateData.projectScore !== undefined ? updateData.projectScore : current.projectScore;
      const resumeScore = updateData.resumeScore !== undefined ? updateData.resumeScore : current.resumeScore;
      const interviewScore = updateData.interviewScore !== undefined ? updateData.interviewScore : current.interviewScore;
      const communicationScore = updateData.communicationScore !== undefined ? updateData.communicationScore : current.communicationScore;

      const calculatedScore = Math.round(
        ((skillScore || 0) * 0.3) +
        ((projectScore || 0) * 0.2) +
        ((resumeScore || 0) * 0.2) +
        ((interviewScore || 0) * 0.2) +
        ((communicationScore || 0) * 0.1)
      );

      const skillsStr = updateData.skills !== undefined ? JSON.stringify(updateData.skills) : (current.skills ? JSON.stringify(current.skills) : null);
      const resumeDataStr = updateData.resumeData !== undefined ? JSON.stringify(updateData.resumeData) : (current.resumeData ? JSON.stringify(current.resumeData) : null);

      const currentStreakVal = updateData.current_streak !== undefined ? updateData.current_streak : (updateData.currentStreak !== undefined ? updateData.currentStreak : (updateData.streakDays !== undefined ? updateData.streakDays : (current.streakDays || 0)));
      const longestStreakVal = updateData.longest_streak !== undefined ? updateData.longest_streak : (updateData.longestStreak !== undefined ? updateData.longestStreak : (current.longestStreak || 0));
      const lastActivityDateVal = updateData.last_activity_date !== undefined ? updateData.last_activity_date : (updateData.lastActiveDate !== undefined ? updateData.lastActiveDate : (current.lastActiveDate || null));

      const updated = {
        ...current,
        ...updateData,
        name: updateData.name || current.name,
        targetCareer,
        dreamCompany,
        collegeName,
        branch,
        cgpa,
        graduationYear,
        weeklyHours,
        streakDays: currentStreakVal,
        currentStreak: currentStreakVal,
        current_streak: currentStreakVal,
        longestStreak: longestStreakVal,
        longest_streak: longestStreakVal,
        lastActiveDate: lastActivityDateVal,
        last_activity_date: lastActivityDateVal,
        skillScore,
        projectScore,
        resumeScore,
        interviewScore,
        communicationScore,
        employabilityScore: calculatedScore,
        skills: updateData.skills !== undefined ? updateData.skills : (current.skills || []),
        resumeData: updateData.resumeData !== undefined ? updateData.resumeData : current.resumeData,
        avatarUrl: updateData.avatarUrl || current.avatarUrl
      };

      const nowIso = new Date().toISOString();

      const sql = `
        UPDATE students SET
          name = ?,
          target_career = ?,
          dream_company = ?,
          cgpa = ?,
          branch = ?,
          college_name = ?,
          graduation_year = ?,
          streak_days = ?,
          current_streak = ?,
          longest_streak = ?,
          last_activity_date = ?,
          weekly_hours = ?,
          employability_score = ?,
          skill_score = ?,
          project_score = ?,
          resume_score = ?,
          interview_score = ?,
          communication_score = ?,
          skills = ?,
          resume_data = ?,
          avatar_url = ?,
          updated_at = ?
        WHERE id = ? OR user_id = ?
      `;

      const params = [
        updated.name,
        updated.targetCareer,
        updated.dreamCompany,
        updated.cgpa || null,
        updated.branch,
        updated.collegeName,
        updated.graduationYear,
        updated.streakDays,
        updated.current_streak,
        updated.longest_streak,
        updated.last_activity_date,
        updated.weeklyHours,
        updated.employabilityScore,
        updated.skillScore,
        updated.projectScore,
        updated.resumeScore,
        updated.interviewScore,
        updated.communicationScore,
        skillsStr,
        resumeDataStr,
        updated.avatarUrl,
        nowIso,
        current.id,
        current.userId || current.id
      ];

      db.run(sql, params, function (err) {
        if (err) return reject(err);
        resolve(updated);
      });
    } catch (e) {
      reject(e);
    }
  });
}

function formatStudentRow(row) {
  let parsedSkills = [];
  if (row.skills) {
    try { parsedSkills = JSON.parse(row.skills); } catch (e) { parsedSkills = []; }
  }

  let parsedResume = null;
  if (row.resume_data) {
    try { parsedResume = JSON.parse(row.resume_data); } catch (e) { parsedResume = null; }
  }

  const currentStreak = row.current_streak !== undefined && row.current_streak !== null ? row.current_streak : (row.streak_days || 0);
  const longestStreak = row.longest_streak !== undefined && row.longest_streak !== null ? row.longest_streak : 0;
  const lastActivityDate = row.last_activity_date || null;

  return {
    id: row.id,
    userId: row.user_id || row.id,
    name: row.name,
    email: row.email,
    targetCareer: row.target_career || 'Full Stack Developer',
    dreamCompany: row.dream_company || 'Google',
    cgpa: row.cgpa,
    branch: row.branch || 'Computer Science & Engineering',
    collegeName: row.college_name || 'Vellore Institute of Technology (VIT)',
    graduationYear: row.graduation_year || 2026,
    streakDays: currentStreak,
    currentStreak: currentStreak,
    current_streak: currentStreak,
    longestStreak: longestStreak,
    longest_streak: longestStreak,
    lastActiveDate: lastActivityDate,
    last_activity_date: lastActivityDate,
    weeklyHours: row.weekly_hours || 0,
    employabilityScore: row.employability_score || 0,
    skillScore: row.skill_score || 0,
    projectScore: row.project_score || 0,
    resumeScore: row.resume_score || 0,
    interviewScore: row.interview_score || 0,
    communicationScore: row.communication_score || 0,
    skills: parsedSkills,
    resumeData: parsedResume,
    avatarUrl: row.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    updatedAt: row.updated_at
  };
}

/**
 * Get saved Skill Gap analysis from Database by Student ID, Target Role, and Dream Company.
 */
function getSkillGapAnalysisFromDb(studentId, targetRole, dreamCompany) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT * FROM skill_gap_analyses 
      WHERE student_id = ? AND LOWER(target_role) = LOWER(?) AND LOWER(dream_company) = LOWER(?)
      LIMIT 1
    `;
    db.get(query, [studentId, targetRole, dreamCompany], (err, row) => {
      if (err) return reject(err);
      if (!row) return resolve(null);
      return resolve(parseAnalysisRow(row));
    });
  });
}

/**
 * Save or Update Skill Gap analysis in Database.
 */
function saveSkillGapAnalysisToDb(studentId, targetRole, dreamCompany, analysisData) {
  return new Promise((resolve, reject) => {
    const id = `sga-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const nowIso = new Date().toISOString();

    const sql = `
      INSERT INTO skill_gap_analyses (
        id, student_id, target_role, dream_company,
        career_compatibility, readiness_prediction, evidence_based_gaps,
        explainable_recommendation, next_best_action, priority_heatmap,
        industry_demand, resume_match_skills, priority_notice, company_weights,
        last_analyzed, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(student_id, target_role, dream_company) DO UPDATE SET
        career_compatibility = excluded.career_compatibility,
        readiness_prediction = excluded.readiness_prediction,
        evidence_based_gaps = excluded.evidence_based_gaps,
        explainable_recommendation = excluded.explainable_recommendation,
        next_best_action = excluded.next_best_action,
        priority_heatmap = excluded.priority_heatmap,
        industry_demand = excluded.industry_demand,
        resume_match_skills = excluded.resume_match_skills,
        priority_notice = excluded.priority_notice,
        company_weights = excluded.company_weights,
        last_analyzed = excluded.last_analyzed,
        updated_at = excluded.updated_at
    `;

    const params = [
      id,
      studentId,
      targetRole,
      dreamCompany,
      JSON.stringify(analysisData.careerCompatibility || []),
      JSON.stringify(analysisData.readinessPrediction || {}),
      JSON.stringify(analysisData.evidenceBasedGaps || []),
      JSON.stringify(analysisData.explainableRecommendation || {}),
      JSON.stringify(analysisData.nextBestAction || {}),
      JSON.stringify(analysisData.priorityHeatmap || []),
      JSON.stringify(analysisData.industryDemand || []),
      JSON.stringify(analysisData.resumeMatchSkills || []),
      analysisData.priorityNotice || '',
      JSON.stringify(analysisData.companyWeights || {}),
      analysisData.lastAnalyzed || new Date().toLocaleString(),
      nowIso
    ];

    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ id, studentId, targetRole, dreamCompany });
    });
  });
}

/**
 * Get saved Roadmap from Database by Student ID and Target Role.
 */
function getRoadmapFromDb(studentId, targetRole) {
  return new Promise((resolve, reject) => {
    if (!studentId) return resolve(null);
    const query = targetRole
      ? `SELECT * FROM roadmaps WHERE student_id = ? AND LOWER(target_role) = LOWER(?) ORDER BY updated_at DESC LIMIT 1`
      : `SELECT * FROM roadmaps WHERE student_id = ? ORDER BY updated_at DESC LIMIT 1`;
    const params = targetRole ? [studentId, targetRole] : [studentId];

    db.get(query, params, (err, row) => {
      if (err) return reject(err);
      if (row) return resolve(parseRoadmapRow(row));
      if (!targetRole) return resolve(null);
      db.get(`SELECT * FROM roadmaps WHERE student_id = ? ORDER BY updated_at DESC LIMIT 1`, [studentId], (fErr, fRow) => {
        if (fErr) return reject(fErr);
        if (!fRow) return resolve(null);
        return resolve(parseRoadmapRow(fRow));
      });
    });
  });
}

/**
 * Save or Update Roadmap in Database.
 */
function saveRoadmapToDb(studentId, targetRole, roadmapDataOrSkillLevel, maybeRoadmapData) {
  return new Promise((resolve, reject) => {
    if (!studentId) return resolve(null);
    const data =
      typeof roadmapDataOrSkillLevel === 'object' && roadmapDataOrSkillLevel !== null
        ? roadmapDataOrSkillLevel
        : maybeRoadmapData || {};
    const skillLevel =
      typeof roadmapDataOrSkillLevel === 'string'
        ? roadmapDataOrSkillLevel
        : data.skillLevel || 'Intermediate';
    const role = targetRole || data.targetRole || 'Full Stack Developer';
    const weeklyHours = Number(data.weeklyStudyHours || data.weeklyHours) || 14;
    const id = `rm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const nowIso = new Date().toISOString();

    const sql = `
      INSERT INTO roadmaps (
        id, student_id, target_role, skill_level, weekly_hours,
        title, stages, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(student_id, target_role) DO UPDATE SET
        skill_level = excluded.skill_level,
        weekly_hours = excluded.weekly_hours,
        title = excluded.title,
        stages = excluded.stages,
        updated_at = excluded.updated_at
    `;

    const params = [
      id,
      studentId,
      role,
      skillLevel,
      weeklyHours,
      data.title || `AI Placement Roadmap — ${role}`,
      JSON.stringify(data.stages || []),
      nowIso
    ];

    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ id, studentId, targetRole: role, skillLevel, weeklyStudyHours: weeklyHours, stages: data.stages || [] });
    });
  });
}

/**
 * Update subtopic completion status in Roadmap.
 * Supports (studentId, targetRole, stageId, subtopicId, completed) and legacy 4-arg (studentId, targetRole, subtopicId, completed).
 */
function updateRoadmapSubtopicInDb(studentId, targetRole, stageIdOrSubtopicId, subtopicIdOrCompleted, maybeCompleted) {
  return new Promise(async (resolve, reject) => {
    try {
      const hasExplicitStage = typeof subtopicIdOrCompleted === 'string' && typeof maybeCompleted === 'boolean';
      const stageId = hasExplicitStage ? stageIdOrSubtopicId : null;
      const subtopicId = hasExplicitStage ? subtopicIdOrCompleted : stageIdOrSubtopicId;
      const completed = hasExplicitStage ? Boolean(maybeCompleted) : Boolean(subtopicIdOrCompleted ?? true);

      const roadmap = await getRoadmapFromDb(studentId, targetRole);
      if (!roadmap || !Array.isArray(roadmap.stages)) {
        return resolve(null);
      }

      let found = false;
      roadmap.stages = roadmap.stages.map((stg) => {
        if (stageId && stg.id !== stageId) return stg;
        const updatedSubtopics = (stg.subtopics || []).map((st) => {
          if (st.id === subtopicId) {
            found = true;
            return { ...st, completed };
          }
          return st;
        });
        const allDone = updatedSubtopics.length > 0 && updatedSubtopics.every((st) => st.completed);
        const anyDone = updatedSubtopics.some((st) => st.completed);
        const nextStatus = allDone ? 'Completed' : anyDone ? 'Current' : stg.status === 'Completed' ? 'Current' : stg.status;
        return { ...stg, subtopics: updatedSubtopics, status: nextStatus };
      });

      if (found) {
        await saveRoadmapToDb(studentId, roadmap.targetRole || targetRole, roadmap);
      }
      resolve(roadmap.stages);
    } catch (e) {
      reject(e);
    }
  });
}

function parseAnalysisRow(row) {
  try {
    return {
      success: true,
      hasAnalysis: true,
      id: row.id,
      studentId: row.student_id,
      targetRole: row.target_role,
      dreamCompany: row.dream_company,
      lastAnalyzed: row.last_analyzed,
      priorityNotice: row.priority_notice,
      careerCompatibility: JSON.parse(row.career_compatibility || '[]'),
      readinessPrediction: JSON.parse(row.readiness_prediction || '{}'),
      evidenceBasedGaps: JSON.parse(row.evidence_based_gaps || '[]'),
      explainableRecommendation: JSON.parse(row.explainable_recommendation || '{}'),
      nextBestAction: JSON.parse(row.next_best_action || '{}'),
      priorityHeatmap: JSON.parse(row.priority_heatmap || '[]'),
      industryDemand: JSON.parse(row.industry_demand || '[]'),
      resumeMatchSkills: JSON.parse(row.resume_match_skills || '[]'),
      companyWeights: JSON.parse(row.company_weights || '{}')
    };
  } catch (e) {
    console.error("[Database Parse Error]:", e);
    return null;
  }
}

function parseRoadmapRow(row) {
  try {
    return {
      success: true,
      hasRoadmap: true,
      id: row.id,
      studentId: row.student_id,
      targetRole: row.target_role,
      skillLevel: row.skill_level,
      weeklyStudyHours: row.weekly_hours,
      title: row.title,
      stages: JSON.parse(row.stages || '[]'),
      updatedAt: row.updated_at
    };
  } catch (e) {
    console.error("[Database Roadmap Parse Error]:", e);
    return null;
  }
}

function createStudentProfile({ id, userId, name, email, targetCareer = 'Full Stack Developer', dreamCompany = 'Google', cgpa, branch = 'Computer Science & Engineering', collegeName = 'Vellore Institute of Technology (VIT)', graduationYear = 2026, avatarUrl }) {
  return new Promise((resolve, reject) => {
    const studentId = id || `std-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const nowIso = new Date().toISOString();
    const avatar = avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

    const insertStudentSql = `
      INSERT INTO students (id, user_id, name, email, target_career, dream_company, cgpa, branch, college_name, graduation_year, avatar_url, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(insertStudentSql, [studentId, userId, name.trim(), email.trim().toLowerCase(), targetCareer, dreamCompany, cgpa || null, branch, collegeName, graduationYear, avatar, nowIso], function (sErr) {
      if (sErr) return reject(sErr);
      getStudentByIdInDb(studentId).then(resolve).catch(reject);
    });
  });
}

function saveQuizAttemptInDb(studentId, { topic, score, accuracy, totalQuestions, correctCount }) {
  return new Promise((resolve, reject) => {
    const id = `qa-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const sql = `
      INSERT INTO quiz_attempts (id, student_id, topic, score, accuracy, total_questions, correct_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    db.run(sql, [id, studentId, topic || 'General', score || 0, accuracy || 0, totalQuestions || 0, correctCount || 0], function (err) {
      if (err) return reject(err);
      resolve({ id, studentId, topic, score });
    });
  });
}

function getQuizAttemptsFromDb(studentId) {
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM quiz_attempts WHERE student_id = ? ORDER BY created_at DESC`, [studentId], (err, rows) => {
      if (err) return reject(err);
      resolve(rows || []);
    });
  });
}

function getUserProjectsFromDb(studentId) {
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM user_projects WHERE student_id = ? ORDER BY updated_at DESC`, [studentId], (err, rows) => {
      if (err) return reject(err);
      resolve((rows || []).map(parseProjectRow));
    });
  });
}

function saveUserProjectInDb(studentId, projectData) {
  return new Promise((resolve, reject) => {
    const id = projectData.id || `proj-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const nowIso = new Date().toISOString();
    const sql = `
      INSERT INTO user_projects (id, student_id, title, description, technology, domain, level, status, completed, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        description = excluded.description,
        technology = excluded.technology,
        domain = excluded.domain,
        level = excluded.level,
        status = excluded.status,
        completed = excluded.completed,
        updated_at = excluded.updated_at
    `;
    const params = [
      id,
      studentId,
      projectData.title || 'Untitled Project',
      projectData.description || '',
      projectData.technology || projectData.tech || '',
      projectData.domain || '',
      projectData.level || 'Intermediate',
      projectData.status || (projectData.completed ? 'COMPLETED' : 'IN_PROGRESS'),
      projectData.completed ? 1 : 0,
      nowIso
    ];
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ ...projectData, id, studentId });
    });
  });
}

function completeUserProjectInDb(studentId, projectId) {
  return new Promise((resolve, reject) => {
    const nowIso = new Date().toISOString();
    const sql = `
      UPDATE user_projects SET completed = 1, status = 'COMPLETED', updated_at = ?
      WHERE id = ? AND student_id = ?
    `;
    db.run(sql, [nowIso, projectId, studentId], function (err) {
      if (err) return reject(err);
      resolve({ projectId, studentId, completed: true });
    });
  });
}

function parseProjectRow(row) {
  return {
    id: row.id,
    studentId: row.student_id,
    title: row.title,
    description: row.description,
    technology: row.technology,
    domain: row.domain,
    level: row.level,
    status: row.status,
    completed: Boolean(row.completed),
    updatedAt: row.updated_at
  };
}

/**
 * Interview Sessions Database Helpers
 */
function saveInterviewSessionInDb(studentId, sessionData) {
  return new Promise((resolve, reject) => {
    const id = sessionData.id || `int-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const nowIso = new Date().toISOString();

    const sql = `
      INSERT INTO interview_sessions (
        id, student_id, role, mode, difficulty, overall_score,
        tech_score, comm_score, hire_signal, summary, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      id,
      studentId,
      sessionData.role || 'Full Stack Developer',
      sessionData.mode || 'Technical',
      sessionData.difficulty || 'Medium',
      sessionData.overallScore || 0,
      sessionData.techScore || 0,
      sessionData.commScore || 0,
      sessionData.hireSignal || 'MIXED',
      JSON.stringify(sessionData.summary || sessionData),
      nowIso
    ];

    db.run(sql, params, function (err) {
      if (err) return reject(err);

      // Update student interview score average in students table
      getInterviewSessionsFromDb(studentId).then(sessions => {
        if (sessions.length > 0) {
          const avgScore = Math.round(sessions.reduce((a, b) => a + (b.overallScore || 0), 0) / sessions.length);
          updateStudentInDb(studentId, { interviewScore: avgScore }).catch(() => {});
        }
      });

      resolve({ id, studentId, ...sessionData });
    });
  });
}

function getInterviewSessionsFromDb(studentId) {
  return new Promise((resolve, reject) => {
    if (!studentId) return resolve([]);
    const sql = `SELECT * FROM interview_sessions WHERE student_id = ? ORDER BY created_at DESC`;
    db.all(sql, [studentId], (err, rows) => {
      if (err) return reject(err);
      const sessions = (rows || []).map(r => {
        let parsedSummary = {};
        try { parsedSummary = JSON.parse(r.summary); } catch (e) {}
        return {
          id: r.id,
          studentId: r.student_id,
          role: r.role,
          mode: r.mode,
          difficulty: r.difficulty,
          overallScore: r.overall_score,
          techScore: r.tech_score,
          commScore: r.comm_score,
          hireSignal: r.hire_signal,
          summary: parsedSummary,
          createdAt: r.created_at
        };
      });
      resolve(sessions);
    });
  });
}

/**
 * Resume Data Database Helpers
 */
function saveResumeDataInDb(studentId, resumeData) {
  return new Promise(async (resolve, reject) => {
    try {
      const jsonStr = JSON.stringify(resumeData || {});
      const nowIso = new Date().toISOString();
      const sql = `UPDATE students SET resume_data = ?, updated_at = ? WHERE id = ? OR user_id = ?`;
      db.run(sql, [jsonStr, nowIso, studentId, studentId], function (err) {
        if (err) return reject(err);
        resolve(resumeData);
      });
    } catch (e) {
      reject(e);
    }
  });
}

function getResumeDataFromDb(studentId) {
  return new Promise(async (resolve, reject) => {
    try {
      const student = await getStudentByIdInDb(studentId) || await getStudentByUserIdInDb(studentId);
      if (!student || !student.resumeData) {
        return resolve(null);
      }
      resolve(student.resumeData);
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * Calculate Real Recruitment Readiness from SQLite DB Records
 */
function calculateStudentReadinessFromDb(studentId) {
  return new Promise(async (resolve, reject) => {
    try {
      const student = await getStudentByIdInDb(studentId) || await getStudentByUserIdInDb(studentId);
      if (!student) return resolve(null);

      const projects = await getUserProjectsFromDb(student.id);
      const quizAttempts = await getQuizAttemptsFromDb(student.id);
      const interviews = await getInterviewSessionsFromDb(student.id);
      const roadmap = await getRoadmapFromDb(student.id, student.targetCareer);

      const skillScore = student.skillScore || (student.skills && student.skills.length > 0 ? Math.min(95, student.skills.length * 15) : 0);

      const completedProjects = projects.filter(p => p.completed || p.status === 'COMPLETED').length;
      const projectScore = completedProjects > 0 ? Math.min(100, completedProjects * 30 + 10) : 0;

      const avgQuizScore = quizAttempts.length > 0
        ? Math.round(quizAttempts.reduce((a, b) => a + (b.score || 0), 0) / quizAttempts.length)
        : 0;

      const resumeScore = student.resumeScore || (student.resumeData ? 80 : 0);

      const avgInterviewScore = interviews.length > 0
        ? Math.round(interviews.reduce((a, b) => a + (b.overallScore || 0), 0) / interviews.length)
        : 0;

      let roadmapProgressPct = 0;
      if (roadmap && Array.isArray(roadmap.stages) && roadmap.stages.length > 0) {
        let totalSubtopics = 0;
        let completedSubtopics = 0;
        roadmap.stages.forEach(stg => {
          (stg.subtopics || []).forEach(st => {
            totalSubtopics++;
            if (st.completed) completedSubtopics++;
          });
        });
        if (totalSubtopics > 0) {
          roadmapProgressPct = Math.round((completedSubtopics / totalSubtopics) * 100);
        }
      }

      const hasEnoughData = (projects.length > 0 || quizAttempts.length > 0 || interviews.length > 0 || (student.skills && student.skills.length > 0) || roadmapProgressPct > 0);

      const overallReadiness = hasEnoughData
        ? Math.round(
            (skillScore * 0.25) +
            (projectScore * 0.20) +
            (avgQuizScore * 0.20) +
            (roadmapProgressPct * 0.15) +
            (resumeScore * 0.10) +
            (avgInterviewScore * 0.10)
          )
        : 0;

      resolve({
        hasEnoughData,
        overallReadiness,
        skillScore,
        projectScore,
        assessmentScore: avgQuizScore,
        roadmapProgressPct,
        resumeScore,
        interviewScore: avgInterviewScore,
        completedProjectsCount: completedProjects,
        totalProjectsCount: projects.length,
        totalQuizzesCount: quizAttempts.length,
        totalInterviewsCount: interviews.length
      });
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * Helper to reliably extract YYYY-MM-DD from string date
 */
function parseDateStrToLocalYYYYMMDD(dateStr) {
  if (!dateStr) return null;
  try {
    let cleanStr = String(dateStr).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanStr)) {
      return cleanStr;
    }
    const normalized = cleanStr.includes(' ') && !cleanStr.includes('T') ? cleanStr.replace(' ', 'T') : cleanStr;
    const d = new Date(normalized);
    if (!isNaN(d.getTime())) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
    if (cleanStr.length >= 10 && cleanStr.match(/^\d{4}-\d{2}-\d{2}/)) {
      return cleanStr.substring(0, 10);
    }
  } catch (e) {}
  return null;
}

/**
 * Central User Activity Log Database Helpers
 */
function logUserActivityInDb(studentId, activityType, moduleName, titleOrRef, scoreOrDetails = 0, detailsObj = {}) {
  return new Promise((resolve) => {
    if (!studentId) return resolve(null);
    const actId = `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const title = typeof titleOrRef === 'string' ? titleOrRef : (moduleName || activityType);
    const referenceId = typeof titleOrRef === 'string' ? titleOrRef : actId;

    let score = 0;
    let details = {};

    if (typeof scoreOrDetails === 'number') {
      score = scoreOrDetails;
      details = typeof detailsObj === 'object' && detailsObj !== null ? detailsObj : {};
    } else if (typeof scoreOrDetails === 'object' && scoreOrDetails !== null) {
      details = scoreOrDetails;
      score = details.score || 0;
    }

    const detailsStr = JSON.stringify(details);
    const nowIso = new Date().toISOString();

    console.log('[Before activity save]:', {
      studentId,
      activityType,
      moduleName,
      title,
      referenceId,
      score,
      details
    });

    console.log('[Activity payload]:', {
      actId,
      studentId,
      activityType,
      moduleName,
      title,
      referenceId,
      score,
      detailsStr,
      created_at: nowIso
    });

    const sql = `
      INSERT INTO user_activities (id, student_id, activity_type, module, title, reference_id, score, completed, details, created_at, completed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `;

    console.log(`[Activity Log Fired] Logging activity type="${activityType}" for student="${studentId}" title="${title}"`);

    db.run(sql, [actId, studentId, activityType, moduleName || 'General', title, referenceId, score, detailsStr, nowIso, nowIso], function (err) {
      if (err) {
        console.error('[logUserActivityInDb Error]:', err.message);
        return resolve(null);
      }

      const savedRecord = {
        id: actId,
        student_id: studentId,
        studentId,
        activity_type: activityType,
        activityType,
        module: moduleName || 'General',
        title,
        reference_id: referenceId,
        score,
        completed: 1,
        details: detailsStr,
        created_at: nowIso,
        createdAt: nowIso,
        completed_at: nowIso
      };

      console.log('[After activity save]:', savedRecord);
      console.log('[Activity saved]:', `${activityType} - ${title}`);
      console.log('[Activity date]:', nowIso);

      // Immediately calculate & persist updated streak to database synchronously
      calculateStreakFromDb(studentId).then(async (streakData) => {
        if (streakData) {
          console.log('[Activity Logged]:', { studentId, activityType, title, date: nowIso });
          console.log('[Previous Streak]:', streakData.previousStreak);
          console.log('[New Streak]:', streakData.currentStreak);
          console.log('[Last Activity Date]:', streakData.lastActiveDate);

          try {
            await updateStudentInDb(studentId, {
              current_streak: streakData.currentStreak,
              longest_streak: streakData.longestStreak,
              last_activity_date: streakData.lastActiveDate,
              streakDays: streakData.currentStreak,
              currentStreak: streakData.currentStreak,
              longestStreak: streakData.longestStreak,
              lastActiveDate: streakData.lastActiveDate
            });
          } catch (updateErr) {
            console.error('[Streak update error after activity log]:', updateErr);
          }
        }
      }).catch(err => console.error('[Streak Calculation Error]:', err));

      resolve(savedRecord);
    });
  });
}

function getUserActivitiesFromDb(studentId, limit = 20) {
  return new Promise((resolve, reject) => {
    if (!studentId) return resolve([]);
    const sql = `SELECT * FROM user_activities WHERE student_id = ? ORDER BY created_at DESC LIMIT ?`;
    db.all(sql, [studentId, limit], (err, rows) => {
      if (err) return reject(err);
      const list = (rows || []).map(r => ({
        id: r.id,
        studentId: r.student_id,
        activityType: r.activity_type,
        module: r.module,
        title: r.title,
        referenceId: r.reference_id,
        score: r.score,
        completed: Boolean(r.completed),
        details: r.details,
        createdAt: r.created_at,
        completedAt: r.completed_at
      }));
      resolve(list);
    });
  });
}

function getLearningModuleProgressFromDb(studentId) {
  return new Promise((resolve, reject) => {
    if (!studentId) return resolve({});
    db.all('SELECT module_id, progress FROM learning_module_progress WHERE student_id = ?', [studentId], (err, rows) => {
      if (err) return reject(err);
      resolve(Object.fromEntries((rows || []).map(row => [row.module_id, row.progress])));
    });
  });
}

function saveLearningModuleProgressInDb(studentId, moduleId, progress) {
  return new Promise((resolve, reject) => {
    if (!studentId || !moduleId) return resolve(null);
    const safeProgress = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
    const updatedAt = new Date().toISOString();
    db.get('SELECT progress FROM learning_module_progress WHERE student_id = ? AND module_id = ?', [studentId, moduleId], (readErr, previous) => {
      if (readErr) return reject(readErr);
      db.run(`
        INSERT INTO learning_module_progress (student_id, module_id, progress, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(student_id, module_id) DO UPDATE SET
          progress = excluded.progress,
          updated_at = excluded.updated_at
      `, [studentId, moduleId, safeProgress, updatedAt], function (writeErr) {
        if (writeErr) return reject(writeErr);
        if (safeProgress === 100 && Number(previous?.progress || 0) < 100) {
          logUserActivityInDb(studentId, 'learning', 'Learn', `Completed learning module: ${moduleId}`, 100, { moduleId }).catch(() => {});
        }
        resolve({ moduleId, progress: safeProgress, updatedAt });
      });
    });
  });
}

/**
 * Communication Lab Database Helpers
 */
function saveCommunicationSessionInDb(studentId, sessionData) {
  return new Promise((resolve, reject) => {
    if (!studentId) return resolve(null);
    const id = `comm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const nowIso = new Date().toISOString();
    const {
      topic = 'General Communication',
      overallScore = 80,
      confidenceScore = 80,
      fluencyScore = 80,
      vocabularyScore = 80,
      clarityScore = 80,
      feedback = []
    } = sessionData || {};

    const sql = `
      INSERT INTO communication_sessions (id, student_id, topic, overall_score, confidence_score, fluency_score, vocabulary_score, clarity_score, feedback, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const feedbackStr = Array.isArray(feedback) ? JSON.stringify(feedback) : String(feedback || '');

    db.run(sql, [id, studentId, topic, overallScore, confidenceScore, fluencyScore, vocabularyScore, clarityScore, feedbackStr, nowIso], function (err) {
      if (err) return reject(err);

      // Log activity in central log
      logUserActivityInDb(studentId, 'communication', 'Communication Lab', `Communication Practice — ${topic}`, overallScore, sessionData).catch(() => {});

      // Update student profile communication score average
      getCommunicationSessionsFromDb(studentId).then(sessions => {
        if (sessions.length > 0) {
          const avgScore = Math.round(sessions.reduce((a, b) => a + (b.overallScore || 0), 0) / sessions.length);
          updateStudentInDb(studentId, { communicationScore: avgScore }).catch(() => {});
        }
      });

      resolve({ id, studentId, ...sessionData, createdAt: nowIso });
    });
  });
}

function getCommunicationSessionsFromDb(studentId) {
  return new Promise((resolve, reject) => {
    if (!studentId) return resolve([]);
    const sql = `SELECT * FROM communication_sessions WHERE student_id = ? ORDER BY created_at DESC`;
    db.all(sql, [studentId], (err, rows) => {
      if (err) return reject(err);
      const sessions = (rows || []).map(r => ({
        id: r.id,
        studentId: r.student_id,
        topic: r.topic,
        overallScore: r.overall_score,
        confidenceScore: r.confidence_score,
        fluencyScore: r.fluency_score,
        vocabularyScore: r.vocabulary_score,
        clarityScore: r.clarity_score,
        feedback: r.feedback,
        createdAt: r.created_at
      }));
      resolve(sessions);
    });
  });
}

/**
 * Deterministic Streak Calculation Algorithm
 */
function calculateStreakFromDb(studentIdParam) {
  return new Promise(async (resolve) => {
    if (!studentIdParam) return resolve({ streakDays: 0, currentStreak: 0, current_streak: 0, longestStreak: 0, longest_streak: 0, lastActiveDate: null, last_activity_date: null });

    let student = null;
    try {
      student = await getStudentByIdInDb(studentIdParam) || await getStudentByUserIdInDb(studentIdParam);
    } catch (e) {}

    const previousStreak = student?.current_streak !== undefined && student?.current_streak !== null
      ? student.current_streak
      : (student?.streakDays || 0);

    const stdId = student?.id || studentIdParam;
    const usrId = student?.user_id || student?.userId || studentIdParam;

    const sql = `
      SELECT created_at FROM user_activities WHERE student_id = ? OR student_id = ?
      UNION ALL
      SELECT created_at FROM quiz_attempts WHERE student_id = ? OR student_id = ?
      UNION ALL
      SELECT created_at FROM interview_sessions WHERE student_id = ? OR student_id = ?
      UNION ALL
      SELECT updated_at AS created_at FROM user_projects WHERE (student_id = ? OR student_id = ?) AND (completed = 1 OR status = 'COMPLETED')
      UNION ALL
      SELECT created_at FROM communication_sessions WHERE student_id = ? OR student_id = ?
    `;

    db.all(sql, [stdId, usrId, stdId, usrId, stdId, usrId, stdId, usrId, stdId, usrId], (err, rows) => {
      if (err || !rows || rows.length === 0) {
        return resolve({ streakDays: 0, currentStreak: 0, current_streak: 0, longestStreak: 0, longest_streak: 0, lastActiveDate: null, last_activity_date: null, previousStreak });
      }

      const dateSet = new Set();
      rows.forEach(r => {
        if (r.created_at) {
          const yyyymmdd = parseDateStrToLocalYYYYMMDD(r.created_at);
          if (yyyymmdd) dateSet.add(yyyymmdd);
        }
      });

      if (dateSet.size === 0) {
        return resolve({ streakDays: 0, currentStreak: 0, current_streak: 0, longestStreak: 0, longest_streak: 0, lastActiveDate: null, last_activity_date: null, previousStreak });
      }

      const sortedDates = Array.from(dateSet).sort().reverse();
      const lastActiveDate = sortedDates[0];

      const now = new Date();
      const formatLocalStr = (dt) => {
        const yyyy = dt.getFullYear();
        const mm = String(dt.getMonth() + 1).padStart(2, '0');
        const dd = String(dt.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
      };

      const todayStr = formatLocalStr(now);
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = formatLocalStr(yesterday);

      let currentStreak = 0;
      let checkDate = null;

      if (dateSet.has(todayStr)) {
        checkDate = new Date(now);
      } else if (dateSet.has(yesterdayStr)) {
        checkDate = yesterday;
      }

      if (checkDate) {
        while (true) {
          const ds = formatLocalStr(checkDate);
          if (dateSet.has(ds)) {
            currentStreak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }
      }

      const chronologicalDates = Array.from(dateSet).sort();
      let longestStreak = 0;
      let tempStreak = 0;
      let prevDt = null;

      chronologicalDates.forEach(dStr => {
        const parts = dStr.split('-').map(Number);
        const dt = new Date(parts[0], parts[1] - 1, parts[2]);
        if (!prevDt) {
          tempStreak = 1;
        } else {
          const diffMs = dt.getTime() - prevDt.getTime();
          const diffDays = Math.round(diffMs / (1000 * 3600 * 24));
          if (diffDays === 1) {
            tempStreak++;
          } else if (diffDays > 1) {
            tempStreak = 1;
          }
        }
        prevDt = dt;
        if (tempStreak > longestStreak) {
          longestStreak = tempStreak;
        }
      });

      const resultObj = {
        streakDays: currentStreak,
        currentStreak,
        current_streak: currentStreak,
        longestStreak: Math.max(longestStreak, currentStreak),
        longest_streak: Math.max(longestStreak, currentStreak),
        lastActiveDate,
        last_activity_date: lastActiveDate,
        previousStreak
      };

      console.log('[Streak Calculated]:', { studentId: studentIdParam, stdId, usrId, currentStreak, longestStreak: resultObj.longestStreak, lastActiveDate, todayStr, datesInSet: Array.from(dateSet) });

      resolve(resultObj);
    });
  });
}

/**
 * Master Home Summary Aggregator
 */
function getStudentHomeSummaryFromDb(studentId) {
  return new Promise(async (resolve, reject) => {
    try {
      let student = await getStudentByIdInDb(studentId) || await getStudentByUserIdInDb(studentId);
      if (!student) return resolve(null);

      const [
        projects,
        quizAttempts,
        interviews,
        commSessions,
        roadmap,
        skillGap,
        streakData,
        activitiesList
      ] = await Promise.all([
        getUserProjectsFromDb(student.id),
        getQuizAttemptsFromDb(student.id),
        getInterviewSessionsFromDb(student.id),
        getCommunicationSessionsFromDb(student.id),
        getRoadmapFromDb(student.id, student.target_career || student.targetCareer || "Full Stack Developer"),
        getSkillGapAnalysisFromDb(student.id, student.target_career || student.targetCareer || "Full Stack Developer", student.dream_company || student.dreamCompany || "Google"),
        calculateStreakFromDb(student.id),
        getUserActivitiesFromDb(student.id, 20)
      ]);

      let totalSubtopics = 0;
      let completedSubtopics = 0;
      let roadmapProgressPct = 0;
      if (roadmap && Array.isArray(roadmap.stages)) {
        roadmap.stages.forEach(stg => {
          (stg.subtopics || []).forEach(st => {
            totalSubtopics++;
            if (st.completed) completedSubtopics++;
          });
        });
        if (totalSubtopics > 0) {
          roadmapProgressPct = Math.round((completedSubtopics / totalSubtopics) * 100);
        }
      }

      const completedProjects = projects.filter(p => p.completed || p.status === 'COMPLETED').length;
      const projectScore = completedProjects > 0 ? Math.min(100, completedProjects * 30 + 10) : 0;

      const practiceCount = quizAttempts.length;
      const avgQuizScore = practiceCount > 0
        ? Math.round(quizAttempts.reduce((a, b) => a + (b.score || 0), 0) / practiceCount)
        : 0;

      const mcqAttempts = quizAttempts.filter(q => q.quizType === 'mcq' || q.quiz_type === 'mcq');
      const codingAttempts = quizAttempts.filter(q => q.quizType === 'coding' || q.quiz_type === 'coding');

      const mcqAccuracy = mcqAttempts.length > 0
        ? Math.round(mcqAttempts.reduce((a, b) => a + (b.score || 0), 0) / mcqAttempts.length)
        : (practiceCount > 0 ? avgQuizScore : null);

      const codingAccuracy = codingAttempts.length > 0
        ? Math.round(codingAttempts.reduce((a, b) => a + (b.score || 0), 0) / codingAttempts.length)
        : (practiceCount > 0 ? avgQuizScore : null);

      const overallAccuracy = practiceCount > 0 ? avgQuizScore : null;

      const interviewCount = interviews.length;
      const avgInterviewScore = interviewCount > 0
        ? Math.round(interviews.reduce((a, b) => a + (b.overallScore || 0), 0) / interviewCount)
        : null;

      const commCount = commSessions.length;
      const avgCommScore = commCount > 0
        ? Math.round(commSessions.reduce((a, b) => a + (b.overallScore || 0), 0) / commCount)
        : null;

      const resumeScore = student.resumeScore !== undefined && student.resumeScore !== null
        ? student.resumeScore
        : (student.resumeData ? 80 : null);

      const userSkills = Array.isArray(student.skills) ? student.skills : [];
      const skillScore = student.skillScore || (userSkills.length > 0 ? Math.min(95, userSkills.length * 15) : 0);

      const hasEnoughData = (
        projects.length > 0 ||
        practiceCount > 0 ||
        interviewCount > 0 ||
        commCount > 0 ||
        userSkills.length > 0 ||
        completedSubtopics > 0 ||
        skillGap !== null
      );

      const overallReadiness = hasEnoughData
        ? Math.round(
            (skillScore * 0.25) +
            (projectScore * 0.20) +
            (avgQuizScore * 0.20) +
            (roadmapProgressPct * 0.15) +
            ((resumeScore || 0) * 0.10) +
            ((avgInterviewScore || 0) * 0.10)
          )
        : 0;

      // Calculate actual recorded Weekly Learning Hours in current week
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
      let calcWeeklyMinutes = 0;

      quizAttempts.forEach(q => {
        const qDate = new Date(q.createdAt || q.created_at || 0);
        if (qDate >= sevenDaysAgo) calcWeeklyMinutes += 30;
      });

      interviews.forEach(i => {
        const iDate = new Date(i.createdAt || i.created_at || 0);
        if (iDate >= sevenDaysAgo) calcWeeklyMinutes += 30;
      });

      commSessions.forEach(c => {
        const cDate = new Date(c.createdAt || c.created_at || 0);
        if (cDate >= sevenDaysAgo) calcWeeklyMinutes += 20;
      });

      activitiesList.forEach(act => {
        const actDate = new Date(act.createdAt || act.created_at || 0);
        if (actDate >= sevenDaysAgo) {
          if (act.activityType === 'roadmap') calcWeeklyMinutes += 45;
          else if (act.activityType === 'project') calcWeeklyMinutes += 90;
        }
      });

      const calcWeeklyHours = Number((calcWeeklyMinutes / 60).toFixed(1));

      // Calculate Subject Accuracy Breakdown from quiz_attempts
      const subjectMap = {};
      quizAttempts.forEach(q => {
        const subj = q.topic || 'General Practice';
        if (!subjectMap[subj]) {
          subjectMap[subj] = { subject: subj, total: 0, correct: 0, scoreSum: 0, count: 0 };
        }
        subjectMap[subj].count += 1;
        subjectMap[subj].total += (q.total_questions || q.totalQuestions || 1);
        subjectMap[subj].correct += (q.correct_count || q.correctCount || 0);
        subjectMap[subj].scoreSum += (q.score || 0);
      });

      const subjectAccuracy = Object.values(subjectMap).map(s => {
        const acc = s.count > 0 ? Math.round(s.scoreSum / s.count) : 0;
        let status = 'Needs Practice';
        let color = 'bg-rose-50 text-rose-700 border-rose-200';
        if (acc >= 80) {
          status = 'Strong Mastered';
          color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        } else if (acc >= 60) {
          status = 'Intermediate';
          color = 'bg-blue-50 text-blue-700 border-blue-200';
        }
        return {
          subject: s.subject,
          accuracy: acc,
          totalAttempted: s.total,
          correctAnswers: s.correct,
          status,
          color
        };
      });

      // Calculate Coding Accuracy by Topic from coding attempts
      const topicMap = {};
      codingAttempts.forEach(q => {
        const top = q.topic || 'Algorithms';
        if (!topicMap[top]) {
          topicMap[top] = { name: top, count: 0, scoreSum: 0 };
        }
        topicMap[top].count += 1;
        topicMap[top].scoreSum += (q.score || 0);
      });

      const topicColors = ['#2563eb', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
      const topicAccuracy = Object.values(topicMap).map((t, idx) => ({
        name: t.name,
        value: t.count > 0 ? Math.round(t.scoreSum / t.count) : 0,
        color: topicColors[idx % topicColors.length]
      }));

      // Update student table streakDays & employabilityScore & weeklyHours in background
      updateStudentInDb(student.id, {
        current_streak: streakData.currentStreak,
        longest_streak: streakData.longestStreak,
        last_activity_date: streakData.lastActiveDate,
        streakDays: streakData.currentStreak,
        currentStreak: streakData.currentStreak,
        longestStreak: streakData.longestStreak,
        lastActiveDate: streakData.lastActiveDate,
        employabilityScore: overallReadiness,
        weeklyHours: calcWeeklyHours,
        skillScore,
        projectScore
      }).catch(() => {});

      const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const weeklyActivityMap = {};

      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dayName = daysOfWeek[d.getDay()];
        const dateStr = d.toISOString().split('T')[0];
        weeklyActivityMap[dateStr] = { day: dayName, count: 0, totalScore: 0 };
      }

      quizAttempts.forEach(q => {
        const qDate = q.createdAt || q.created_at;
        if (qDate) {
          const dateStr = qDate.split('T')[0];
          if (weeklyActivityMap[dateStr]) {
            weeklyActivityMap[dateStr].count += 1;
            weeklyActivityMap[dateStr].totalScore += (q.score || 0);
          }
        }
      });

      activitiesList.forEach(act => {
        const actDate = act.createdAt || act.created_at;
        if (actDate) {
          const dateStr = actDate.split('T')[0];
          if (weeklyActivityMap[dateStr] && weeklyActivityMap[dateStr].count === 0) {
            weeklyActivityMap[dateStr].count += 1;
          }
        }
      });

      const weeklyActivityChart = Object.values(weeklyActivityMap).map(item => ({
        day: item.day,
        count: item.count,
        accuracy: item.count > 0 ? (item.totalScore > 0 ? Math.round(item.totalScore / item.count) : Math.min(100, item.count * 25)) : 0
      }));

      // Generate activityHistory & heatmapDetails for 365-day heatmap
      const nowTs = new Date();
      const activityHistory = [];
      const heatmapMap = {};

      const addHeatmapDetail = (rawDateStr, type, title) => {
        const dateStr = parseDateStrToLocalYYYYMMDD(rawDateStr);
        if (!dateStr) return;
        if (!heatmapMap[dateStr]) {
          heatmapMap[dateStr] = { date: dateStr, dateStr, count: 0, coding: 0, mcq: 0, roadmap: 0, interview: 0, comm: 0, details: [] };
        }
        heatmapMap[dateStr].count += 1;
        if (type === 'coding') heatmapMap[dateStr].coding += 1;
        else if (type === 'mcq') heatmapMap[dateStr].mcq += 1;
        else if (type === 'roadmap') heatmapMap[dateStr].roadmap += 1;
        else if (type === 'interview') heatmapMap[dateStr].interview += 1;
        else if (type === 'comm') heatmapMap[dateStr].comm += 1;
        if (title && !heatmapMap[dateStr].details.includes(title) && heatmapMap[dateStr].details.length < 5) {
          heatmapMap[dateStr].details.push(title);
        }
      };

      quizAttempts.forEach(q => {
        addHeatmapDetail(q.createdAt || q.created_at, q.quizType === 'coding' || q.quiz_type === 'coding' ? 'coding' : 'mcq', q.topic || 'Practice Challenge');
      });

      interviews.forEach(i => {
        addHeatmapDetail(i.createdAt || i.created_at, 'interview', `${i.role || 'Mock'} Interview`);
      });

      commSessions.forEach(c => {
        addHeatmapDetail(c.createdAt || c.created_at, 'comm', 'Communication Practice');
      });

      projects.forEach(p => {
        if (p.completed || p.status === 'COMPLETED') {
          addHeatmapDetail(p.updatedAt || p.updated_at, 'project', `Completed Project: ${p.title}`);
        }
      });

      activitiesList.forEach(act => {
        addHeatmapDetail(act.createdAt || act.created_at, act.activityType || 'roadmap', act.title || 'Learning Activity');
      });

      const heatmapList = Object.values(heatmapMap);

      Object.entries(heatmapMap).forEach(([dateStr, detail]) => {
        const actDate = new Date(dateStr);
        const diffTime = Math.abs(nowTs - actDate);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays < 364) {
          const weekFromEnd = Math.floor(diffDays / 7);
          const weekIndex = 51 - weekFromEnd;
          const dayIndex = actDate.getDay();
          activityHistory.push({ week: weekIndex, day: dayIndex, count: detail.count, date: dateStr, dateStr, details: detail.details, detail });
        }
      });

      const updatedStudent = {
        ...student,
        streakDays: streakData.currentStreak,
        currentStreak: streakData.currentStreak,
        current_streak: streakData.currentStreak,
        longestStreak: streakData.longestStreak,
        longest_streak: streakData.longestStreak,
        lastActiveDate: streakData.lastActiveDate,
        last_activity_date: streakData.lastActiveDate,
        weeklyHours: calcWeeklyHours,
        employabilityScore: overallReadiness,
        skillScore,
        projectScore,
        resumeScore,
        interviewScore: avgInterviewScore,
        communicationScore: avgCommScore,
        accuracy: overallAccuracy,
        mcqAccuracy,
        codingAccuracy,
        subjectAccuracy,
        topicAccuracy,
        assessmentCount: practiceCount,
        practiceCount,
        interviewCount,
        communicationCount: commCount,
        courseCount: completedSubtopics,
        trainingCount: projects.length,
        projectCount: projects.length,
        completedProjectsCount: completedProjects,
        completedRoadmapItems: completedSubtopics,
        totalRoadmapItems: totalSubtopics,
        roadmapProgressPct,
        weeklyActivityChart,
        heatmapData: heatmapList,
        heatmapDetails: heatmapList,
        activityHistory,
        recentActivity: activitiesList
      };

      resolve({
        success: true,
        student: updatedStudent,
        readiness: {
          hasEnoughData,
          overallReadiness,
          skillScore,
          projectScore,
          assessmentScore: avgQuizScore,
          roadmapProgressPct,
          resumeScore,
          interviewScore: avgInterviewScore,
          communicationScore: avgCommScore,
          completedProjectsCount: completedProjects,
          totalProjectsCount: projects.length,
          totalQuizzesCount: practiceCount,
          totalInterviewsCount: interviewCount,
          totalCommunicationCount: commCount
        },
        projects,
        roadmap: roadmap ? {
          title: roadmap.title,
          targetRole: roadmap.targetRole,
          skillLevel: roadmap.skillLevel,
          totalSubtopics,
          completedSubtopics,
          progressPct: roadmapProgressPct
        } : null,
        skillGap: skillGap ? {
          targetRole: skillGap.targetRole,
          dreamCompany: skillGap.dreamCompany,
          careerCompatibility: skillGap.careerCompatibility,
          lastAnalyzed: skillGap.lastAnalyzed
        } : null,
        recentActivity: activitiesList,
        weeklyActivityChart,
        streak: streakData
      });

    } catch (e) {
      reject(e);
    }
  });
}

module.exports = {
  db,
  createUser: createUserInDb,
  findUserByEmail: findUserByEmailInDb,
  createStudentProfile,
  getStudentByUserId: getStudentByUserIdInDb,
  getStudentById: getStudentByIdInDb,
  updateStudentProfile: updateStudentInDb,
  findUserByEmailInDb,
  findUserByIdInDb,
  createUserInDb,
  listUsersFromDb,
  ensureStudentProfileForUserInDb,
  getStudentByUserIdInDb,
  getStudentByIdInDb,
  updateStudentInDb,
  saveQuizAttemptInDb,
  getQuizAttemptsFromDb,
  getUserProjectsFromDb,
  saveUserProjectInDb,
  completeUserProjectInDb,
  getSkillGapAnalysisFromDb,
  saveSkillGapAnalysisToDb,
  getRoadmapFromDb,
  saveRoadmapToDb,
  updateRoadmapSubtopicInDb,
  saveInterviewSessionInDb,
  getInterviewSessionsFromDb,
  saveResumeDataInDb,
  getResumeDataFromDb,
  calculateStudentReadinessFromDb,
  logUserActivityInDb,
  getUserActivitiesFromDb,
  saveCommunicationSessionInDb,
  getCommunicationSessionsFromDb,
  calculateStreakFromDb,
  getStudentHomeSummaryFromDb,
  getLearningModuleProgressFromDb,
  saveLearningModuleProgressInDb
};

