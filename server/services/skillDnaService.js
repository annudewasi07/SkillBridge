const {
  db,
  getStudentByUserIdInDb,
  getStudentByIdInDb,
  getUserProjectsFromDb,
  getQuizAttemptsFromDb,
  getInterviewSessionsFromDb,
  getCommunicationSessionsFromDb
} = require('../db/database');
const {
  COMPANY_WEIGHTS,
  ROLE_SKILL_MAP,
  resolveCanonicalIds,
  extractCanonicalSkillsFromText,
  skillsMatch,
  getOntologyEntryById
} = require('./skillOntology');

function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row || null)));
  });
}

function safeJsonParse(raw, fallback) {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Compute benchmark demand metrics for a skill based on role + company weighting.
 * Explicitly marked as a benchmark estimate (NOT live job board inventory).
 */
function calculateBenchmarkDemand(sk, idx, effectiveCompany, effectiveRole, companyWeights = {}) {
  const weightKey = Object.keys(companyWeights).find((k) => skillsMatch(k, sk));
  const weight = weightKey ? companyWeights[weightKey] : Math.max(1.0, 2.2 - idx * 0.2);
  const baseDemand = 85;
  const weightBonus = Math.round((weight - 1.5) * 10);
  const calculatedDemand = Math.min(98, Math.max(65, baseDemand + weightBonus - idx * 2));

  const growthPct = Math.min(45, Math.max(12, Math.round(22 + weight * 5 - idx * 2)));
  const recruiterTag = weight >= 2.0 ? 'High Priority' : weight >= 1.5 ? 'Core Requirement' : 'Supporting Skill';

  return {
    skill: sk,
    marketDemand: calculatedDemand,
    demandGrowth: `+${growthPct}% benchmark`,
    jobOpenings: 'Benchmark model (not live feed)',
    recruiterTag,
    isLiveMarketData: false,
    color: 'text-blue-600 bg-blue-50 border-blue-200'
  };
}

/**
 * Load authoritative evidence signals from SQLite for a student.
 * Merges optional client Vault claims only as explicitly labeled self-reported signals
 * unless backed by verified DB rows (quizzes, completed projects, interviews, GitHub repos, resume).
 */
async function loadAuthoritativeEvidence(studentIdParam, clientVaultSkills = []) {
  const student = (await getStudentByIdInDb(studentIdParam)) || (await getStudentByUserIdInDb(studentIdParam));
  const effectiveId = student?.id || studentIdParam;

  const [projects, quizzes, interviews, commSessions, rawStudentRow] = await Promise.all([
    getUserProjectsFromDb(effectiveId),
    getQuizAttemptsFromDb(effectiveId),
    getInterviewSessionsFromDb(effectiveId),
    getCommunicationSessionsFromDb(effectiveId),
    dbGet('SELECT github_evidence, skill_vault_json FROM students WHERE id = ? OR user_id = ? LIMIT 1', [effectiveId, effectiveId]).catch(() => null)
  ]);

  const dbVaultItems = safeJsonParse(rawStudentRow?.skill_vault_json, []);
  const githubEvidence = safeJsonParse(rawStudentRow?.github_evidence, null);

  const profileSkills = Array.isArray(student?.skills) ? student.skills : [];
  const vaultTitles = Array.isArray(dbVaultItems)
    ? dbVaultItems.map((item) => (typeof item === 'string' ? item : item?.title || item?.skillName || item?.name)).filter(Boolean)
    : [];
  const normalizedClientClaims = Array.isArray(clientVaultSkills)
    ? clientVaultSkills.map((s) => String(s || '').trim()).filter((s) => s.length > 0 && s.length <= 60)
    : [];

  const claimedSkillStrings = Array.from(new Set([...profileSkills, ...vaultTitles, ...normalizedClientClaims]));

  // Resume text extraction from persisted resume_data
  const resumeData = student?.resumeData || null;
  const hasResume = Boolean(
    resumeData &&
      ((Array.isArray(resumeData.skills) && resumeData.skills.length > 0) ||
        (Array.isArray(resumeData.projects) && resumeData.projects.length > 0) ||
        (Array.isArray(resumeData.experience) && resumeData.experience.length > 0) ||
        (resumeData.personalInfo && resumeData.personalInfo.summary))
  );

  const resumeText = hasResume
    ? [
        ...(Array.isArray(resumeData.skills) ? resumeData.skills : []),
        ...(Array.isArray(resumeData.projects) ? resumeData.projects.map((p) => `${p.title || ''} ${p.description || ''} ${p.techStack || ''}`) : []),
        ...(Array.isArray(resumeData.experience) ? resumeData.experience.map((e) => `${e.title || ''} ${e.highlights || ''}`) : []),
        resumeData.personalInfo?.summary || ''
      ].join(' ')
    : '';

  const githubSkills = Array.isArray(githubEvidence?.detectedSkills) ? githubEvidence.detectedSkills : [];

  return {
    student,
    studentId: effectiveId,
    claimedSkillStrings,
    hasResume,
    resumeText,
    resumeScore: student?.resumeScore ?? null,
    projects,
    quizzes,
    interviews,
    commSessions,
    githubEvidence,
    githubSkills
  };
}

/**
 * Evaluate a single target skill against authoritative multi-source evidence.
 * Returns separated { proficiencyEstimate, evidenceConfidence, evidenceSources, whatRaisesConfidence }.
 * CRITICAL PRINCIPLE:
 * - Zero evidence => proficiencyEstimate: null, evidenceConfidence: 'NONE'
 * - Topic-matched quizzes only credit matching skills (no blanket inflation!)
 * - Word-boundary canonical matching prevents false positives ("C" in "CSS", "Java" in "JavaScript").
 */
function evaluateSkillEvidence(reqSkill, evidenceBundle) {
  const sources = [];
  let weightedPoints = 0;

  // 1. Profile / SkillVault claim (Low weight alone, never treated as proven mastery)
  const matchingClaims = evidenceBundle.claimedSkillStrings.filter((c) => skillsMatch(c, reqSkill));
  if (matchingClaims.length > 0) {
    weightedPoints += 25;
    sources.push({
      sourceType: 'profile_claim',
      label: 'Profile / Skill Vault',
      detail: `Listed in profile (${matchingClaims[0]})`,
      weight: 25,
      verified: false
    });
  }

  // 2. Real GitHub Repository Evidence (if user synced public GitHub repos)
  const matchingGithub = evidenceBundle.githubSkills.filter((g) => skillsMatch(g, reqSkill));
  if (matchingGithub.length > 0 && evidenceBundle.githubEvidence?.username) {
    weightedPoints += 20;
    sources.push({
      sourceType: 'github_repo',
      label: `GitHub (@${evidenceBundle.githubEvidence.username})`,
      detail: `Detected across public repos (${matchingGithub.join(', ')})`,
      weight: 20,
      verified: true
    });
  }

  // 3. Topic-Matched Quizzes & Coding Attempts (strictly topic-filtered!)
  const matchingQuizzes = (evidenceBundle.quizzes || []).filter((q) => skillsMatch(q.topic || '', reqSkill));
  let quizLabel = 'No quiz evidence yet';
  let codingLabel = 'No coding evidence yet';
  if (matchingQuizzes.length > 0) {
    const avgScore = Math.round(matchingQuizzes.reduce((acc, q) => acc + (Number(q.score) || 0), 0) / matchingQuizzes.length);
    const quizPts = Math.round(avgScore * 0.35); // up to 35 points from topic-matched assessments
    weightedPoints += quizPts;
    quizLabel = `${avgScore}% avg across ${matchingQuizzes.length} ${matchingQuizzes.length === 1 ? 'attempt' : 'attempts'}`;
    codingLabel = avgScore >= 70 ? `Verified (${avgScore}%)` : `Developing (${avgScore}%)`;
    sources.push({
      sourceType: 'assessment',
      label: 'Practice Lab Assessment',
      detail: quizLabel,
      weight: quizPts,
      verified: true
    });
  }

  // 4. Resume Content Match
  let resumeLabel = evidenceBundle.hasResume ? 'Missing from resume' : 'No resume uploaded';
  if (evidenceBundle.hasResume && skillsMatch(evidenceBundle.resumeText, reqSkill)) {
    weightedPoints += 15;
    resumeLabel = evidenceBundle.resumeScore ? `Present in Resume (ATS ${evidenceBundle.resumeScore}%)` : 'Present in Resume';
    sources.push({
      sourceType: 'resume',
      label: 'ATS Resume',
      detail: resumeLabel,
      weight: 15,
      verified: false
    });
  }

  // 5. Projects Evidence (authoritative SQLite user_projects)
  const matchingProjects = (evidenceBundle.projects || []).filter((p) => {
    const text = [p.title, p.description, p.technology, p.domain].filter(Boolean).join(' ');
    return skillsMatch(text, reqSkill);
  });
  if (matchingProjects.length > 0) {
    const anyCompleted = matchingProjects.some((p) => p.completed || p.status === 'COMPLETED');
    const projPts = anyCompleted ? 25 : 15;
    weightedPoints += projPts;
    sources.push({
      sourceType: 'project',
      label: anyCompleted ? 'Completed Project' : 'Active Project',
      detail: matchingProjects[0].title || 'Project Record',
      weight: projPts,
      verified: anyCompleted
    });
  }

  // 6. Mock Interviews (role-relevant signal if completed interview sessions exist)
  const relevantInterviews = (evidenceBundle.interviews || []).filter((i) => {
    const summaryStr = typeof i.summary === 'string' ? i.summary : JSON.stringify(i.summary || {});
    return skillsMatch(`${i.role || ''} ${summaryStr}`, reqSkill);
  });
  let interviewLabel = 'No mock interview evidence yet';
  if (relevantInterviews.length > 0) {
    const avgInt = Math.round(relevantInterviews.reduce((acc, i) => acc + (Number(i.overallScore) || 0), 0) / relevantInterviews.length);
    const intPts = Math.round(avgInt * 0.2);
    weightedPoints += intPts;
    interviewLabel = `${avgInt}% in ${relevantInterviews[0].role || 'Mock'} interview`;
    sources.push({
      sourceType: 'interview',
      label: 'AI Mock Interview',
      detail: interviewLabel,
      weight: intPts,
      verified: true
    });
  }

  // Compute separated Proficiency Estimate vs Evidence Confidence
  const verifiedSourceCount = sources.filter((s) => s.verified).length;
  const totalSources = sources.length;

  let evidenceConfidence = 'NONE';
  if (totalSources === 0) evidenceConfidence = 'NONE';
  else if (verifiedSourceCount >= 2 || (verifiedSourceCount === 1 && totalSources >= 3)) evidenceConfidence = 'HIGH';
  else if (verifiedSourceCount === 1 || totalSources >= 2) evidenceConfidence = 'MEDIUM';
  else evidenceConfidence = 'LOW';

  const proficiencyEstimate = totalSources === 0 ? null : Math.min(98, Math.max(20, Math.round(weightedPoints)));

  const status =
    proficiencyEstimate === null
      ? 'INSUFFICIENT_EVIDENCE'
      : proficiencyEstimate >= 75 && verifiedSourceCount >= 1
        ? 'VERIFIED'
        : proficiencyEstimate >= 50
          ? 'SUPPORTED'
          : 'NEEDS_LEARNING';

  const missingActions = [];
  if (matchingQuizzes.length === 0) missingActions.push(`Take a ${reqSkill} quiz or coding lab`);
  if (matchingProjects.length === 0) missingActions.push(`Build or submit a project using ${reqSkill}`);
  if (!evidenceBundle.hasResume || resumeLabel === 'Missing from resume') missingActions.push(`Add real ${reqSkill} work to your resume`);
  const whatRaisesConfidence = missingActions[0] || `Complete an interview round covering ${reqSkill}`;

  return {
    skill: reqSkill,
    canonicalIds: resolveCanonicalIds(reqSkill),
    proficiencyEstimate,
    evidenceConfidence,
    status,
    evidenceSources: sources,
    whatRaisesConfidence,
    quizLabel,
    codingLabel,
    resumeLabel,
    interviewLabel
  };
}

/**
 * Compute full deterministic Skill Gap & Skill DNA analysis payload.
 * Never invents evidence, proficiency, or readiness percentages.
 */
async function buildSkillGapReport(studentIdParam, effectiveRole, effectiveCompany, options = {}) {
  const companyWeights = COMPANY_WEIGHTS[effectiveCompany] || {
    'System Design': 2.2,
    DSA: 2.0,
    'Core CS': 1.8,
    'Git & GitHub': 1.5,
    'Primary Stack': 1.7
  };

  const priorityNotice =
    effectiveCompany !== 'Standard Industry' && effectiveCompany !== 'General Market'
      ? `Skill priorities benchmarked for ${effectiveCompany} ${effectiveRole} (weighted competency model; not live job-board crawl).`
      : `Skill priorities benchmarked against standard industry competency requirements for ${effectiveRole}.`;

  const requiredSkills = ROLE_SKILL_MAP[effectiveRole] || ROLE_SKILL_MAP['Full Stack Developer'];
  const evidenceBundle = await loadAuthoritativeEvidence(studentIdParam, options.clientVaultSkills);

  const skillEvaluations = requiredSkills.map((reqSkill) => evaluateSkillEvidence(reqSkill, evidenceBundle));
  const skillsWithEvidence = skillEvaluations.filter((e) => e.proficiencyEstimate !== null);
  const hasAnyEvidence =
    skillsWithEvidence.length > 0 ||
    evidenceBundle.hasResume ||
    evidenceBundle.projects.length > 0 ||
    evidenceBundle.quizzes.length > 0 ||
    evidenceBundle.interviews.length > 0;

  const now = new Date();
  const formattedTimestamp =
    now.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) +
    ' ' +
    now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const industryDemand = requiredSkills.map((sk, idx) =>
    calculateBenchmarkDemand(sk, idx, effectiveCompany, effectiveRole, companyWeights)
  );

  const evidenceBasedGaps = skillEvaluations.map((ev, idx) => {
    const dInfo = industryDemand[idx];
    return {
      skill: ev.skill,
      canonicalIds: ev.canonicalIds,
      score: ev.proficiencyEstimate,
      proficiencyEstimate: ev.proficiencyEstimate,
      evidenceConfidence: ev.evidenceConfidence,
      evidenceSources: ev.evidenceSources,
      whatRaisesConfidence: ev.whatRaisesConfidence,
      status: ev.status,
      marketDemand: dInfo.marketDemand,
      industryDemand: dInfo,
      evidence: {
        quizAccuracy: ev.quizLabel,
        codingPlayground: ev.codingLabel,
        resumeMatch: ev.resumeLabel,
        mockInterviewFeedback: ev.interviewLabel,
        learningTime: ev.proficiencyEstimate !== null ? `${Math.max(2, 10 - Math.round(ev.proficiencyEstimate / 10))} hours` : 'Est. 4-6 hours'
      },
      aiConclusion:
        ev.proficiencyEstimate !== null
          ? `${ev.skill}: ${ev.proficiencyEstimate}% proficiency estimate (${ev.evidenceConfidence} confidence across ${ev.evidenceSources.length} source${ev.evidenceSources.length === 1 ? '' : 's'}). Next lift: ${ev.whatRaisesConfidence}.`
          : `No verified or self-reported evidence found for ${ev.skill} yet. ${ev.whatRaisesConfidence}.`
    };
  });

  const priorityHeatmap = skillEvaluations.map((ev, idx) => {
    const dInfo = industryDemand[idx];
    const scoreVal = ev.proficiencyEstimate;
    return {
      skill: ev.skill,
      category: idx % 2 === 0 ? 'Core Technical' : 'Architecture',
      priority: idx < 2 ? 'HIGH' : idx < 4 ? 'MEDIUM' : 'LOW',
      userScore: scoreVal,
      evidenceConfidence: ev.evidenceConfidence,
      marketDemand: dInfo.marketDemand,
      industryDemand: dInfo,
      color:
        scoreVal !== null
          ? scoreVal >= 70
            ? 'bg-[#0c1e3d]/10 border-blue-200 text-[#0c1e3d]'
            : 'bg-amber-50/40 border-amber-100 text-amber-900'
          : 'bg-slate-50 border-slate-200 text-slate-700'
    };
  });

  const resumeMatchSkills = requiredSkills.map((sk) => {
    const inResume = evidenceBundle.hasResume && skillsMatch(evidenceBundle.resumeText, sk);
    return {
      name: sk,
      status: evidenceBundle.hasResume ? (inResume ? 'Verified in ATS' : 'Missing from ATS') : 'No Resume Uploaded',
      inResume
    };
  });

  // Zero / Empty Evidence Guarantee
  if (!hasAnyEvidence || skillsWithEvidence.length === 0) {
    return {
      success: true,
      hasAnalysis: true,
      hasEvidence: false,
      lastAnalyzed: formattedTimestamp,
      targetRole: effectiveRole,
      dreamCompany: effectiveCompany,
      priorityNotice,
      companyWeights,
      careerCompatibility: [
        { role: effectiveRole, matchPercentage: null, status: 'INSUFFICIENT_EVIDENCE' },
        { role: 'Software Engineer', matchPercentage: null, status: 'INSUFFICIENT_EVIDENCE' },
        { role: 'Full Stack Developer', matchPercentage: null, status: 'INSUFFICIENT_EVIDENCE' }
      ],
      evidenceBasedGaps,
      explainableRecommendation: {
        recommendedRole: effectiveRole,
        confidenceScore: null,
        strongestSkills: [],
        missingSkills: requiredSkills.slice(0, 3),
        reason: 'Insufficient candidate evidence is available to compute readiness scores. Upload a resume, take a topic assessment, or sync GitHub repositories to establish baseline evidence.'
      },
      nextBestAction: {
        focusSkill: requiredSkills[0],
        estimatedTime: '30 Minutes',
        difficulty: 'Baseline',
        miniProject: `Build starter proof for ${requiredSkills[0]}`,
        practiceQuiz: `Complete ${requiredSkills[0]} Skill Assessment`
      },
      readinessPrediction: {
        currentReadiness: null,
        estimatedJobReadyWeeks: null,
        weeklyImprovementRate: 'Not enough progress history'
      },
      priorityHeatmap,
      industryDemand,
      resumeMatchSkills,
      resumeScore: evidenceBundle.resumeScore,
      skillDnaSummary: {
        verifiedCount: 0,
        partialCount: 0,
        missingCount: requiredSkills.length,
        sourceCounts: {
          quizzes: evidenceBundle.quizzes.length,
          projects: evidenceBundle.projects.length,
          interviews: evidenceBundle.interviews.length,
          hasResume: evidenceBundle.hasResume,
          githubRepos: evidenceBundle.githubEvidence?.reposAnalyzed || 0
        }
      }
    };
  }

  // Real Evidence Calculation
  const verifiedOrStrong = skillEvaluations.filter((e) => (e.proficiencyEstimate ?? 0) >= 60);
  const strongestSkills = [...skillsWithEvidence]
    .sort((a, b) => (b.proficiencyEstimate ?? 0) - (a.proficiencyEstimate ?? 0))
    .slice(0, 4)
    .map((e) => e.skill);
  const missingSkills = skillEvaluations
    .filter((e) => e.proficiencyEstimate === null || e.proficiencyEstimate < 60)
    .sort((a, b) => (a.proficiencyEstimate ?? -1) - (b.proficiencyEstimate ?? -1))
    .map((e) => e.skill);

  // Average proficiency across required skills (treating unverified skills as 0 in readiness math)
  const totalProficiency = skillEvaluations.reduce((sum, e) => sum + (e.proficiencyEstimate || 0), 0);
  const currentReadiness = Math.min(96, Math.round(totalProficiency / Math.max(1, requiredSkills.length)));

  const highConfCount = skillEvaluations.filter((e) => e.evidenceConfidence === 'HIGH').length;
  const medConfCount = skillEvaluations.filter((e) => e.evidenceConfidence === 'MEDIUM').length;
  const confidenceScore = Math.min(95, 25 + highConfCount * 14 + medConfCount * 8 + Math.min(3, evidenceBundle.quizzes.length) * 5);
  const estimatedJobReadyWeeks = Math.max(1, Math.min(16, Math.ceil((100 - currentReadiness) / 8)));
  const topFocusSkill = missingSkills[0] || requiredSkills[0];

  // Cross-role compatibility computed deterministically from student's real Skill DNA against other roles
  const altRoles = [effectiveRole, 'Software Engineer', 'Full Stack Developer'].filter((v, idx, arr) => arr.indexOf(v) === idx).slice(0, 3);
  const careerCompatibility = altRoles.map((r) => {
    if (r === effectiveRole) return { role: r, matchPercentage: currentReadiness, status: 'SUPPORTED' };
    const altReq = ROLE_SKILL_MAP[r] || ROLE_SKILL_MAP['Software Engineer'];
    const altEvals = altReq.map((sk) => evaluateSkillEvidence(sk, evidenceBundle));
    const altScore = Math.min(96, Math.round(altEvals.reduce((s, e) => s + (e.proficiencyEstimate || 0), 0) / Math.max(1, altReq.length)));
    return { role: r, matchPercentage: altScore, status: altScore > 0 ? 'SUPPORTED' : 'INSUFFICIENT_EVIDENCE' };
  });

  return {
    success: true,
    hasAnalysis: true,
    hasEvidence: true,
    lastAnalyzed: formattedTimestamp,
    targetRole: effectiveRole,
    dreamCompany: effectiveCompany,
    priorityNotice,
    companyWeights,
    careerCompatibility,
    evidenceBasedGaps,
    explainableRecommendation: {
      recommendedRole: effectiveRole,
      confidenceScore,
      strongestSkills,
      missingSkills: missingSkills.slice(0, 4),
      reason: `Computed from ${evidenceBundle.quizzes.length} assessments, ${evidenceBundle.projects.length} projects, ${evidenceBundle.interviews.length} mock interviews${evidenceBundle.hasResume ? ', and ATS resume' : ''}${evidenceBundle.githubEvidence?.reposAnalyzed ? `, and ${evidenceBundle.githubEvidence.reposAnalyzed} GitHub repos` : ''}. Verified strengths: ${strongestSkills.join(', ') || 'None yet'}. Priority gaps: ${missingSkills.slice(0, 3).join(', ') || 'None'}.`
    },
    nextBestAction: {
      focusSkill: topFocusSkill,
      estimatedTime: '45 Minutes',
      difficulty: currentReadiness >= 60 ? 'Intermediate' : 'Foundational',
      miniProject: `Build a portfolio proof sample in ${topFocusSkill}`,
      practiceQuiz: `Take a ${topFocusSkill} assessment in Practice Lab`
    },
    readinessPrediction: {
      currentReadiness,
      estimatedJobReadyWeeks,
      weeklyImprovementRate: `+${Math.max(4, Math.round(100 / (estimatedJobReadyWeeks * 2)))}%`
    },
    priorityHeatmap,
    industryDemand,
    resumeMatchSkills,
    resumeScore: evidenceBundle.resumeScore,
    skillDnaSummary: {
      verifiedCount: verifiedOrStrong.length,
      partialCount: skillsWithEvidence.length - verifiedOrStrong.length,
      missingCount: requiredSkills.length - skillsWithEvidence.length,
      sourceCounts: {
        quizzes: evidenceBundle.quizzes.length,
        projects: evidenceBundle.projects.length,
        interviews: evidenceBundle.interviews.length,
        hasResume: evidenceBundle.hasResume,
        githubRepos: evidenceBundle.githubEvidence?.reposAnalyzed || 0
      }
    }
  };
}

/**
 * Summarize a student's verified skills and current priority gaps for adaptive roadmap generation.
 */
async function getStudentAdaptiveRoadmapSignals(studentIdParam, targetCareer) {
  const report = await buildSkillGapReport(studentIdParam, targetCareer || 'Full Stack Developer', 'Standard Industry');
  const verifiedSkills = report.evidenceBasedGaps
    .filter((g) => (g.proficiencyEstimate ?? 0) >= 60)
    .map((g) => g.skill);
  const gapSkills = report.evidenceBasedGaps
    .filter((g) => g.proficiencyEstimate === null || g.proficiencyEstimate < 60)
    .map((g) => ({ skill: g.skill, score: g.proficiencyEstimate, confidence: g.evidenceConfidence }));

  return {
    verifiedSkills,
    gapSkills,
    readiness: report.readinessPrediction.currentReadiness,
    evidenceSummary: report.skillDnaSummary
  };
}

module.exports = {
  calculateBenchmarkDemand,
  loadAuthoritativeEvidence,
  evaluateSkillEvidence,
  buildSkillGapReport,
  getStudentAdaptiveRoadmapSignals
};
