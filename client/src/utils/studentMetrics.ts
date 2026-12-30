import { Student } from '../types';

export interface UnifiedStudentMetrics {
  userName: string;
  targetCareer: string;
  employabilityScore: number | null;
  resumeScore: number | null;
  skillScore: number;
  skillsCompletedCount: number;
  totalTargetSkills: number;
  interviewScore: number | null;
  streakDays: number;
  weeklyHours: number;
  cgpaDisplay: string;
  branchDisplay: string;
  assessmentCount: number;
  practiceCount: number;
  interviewCount: number;
  courseCount: number;
  trainingCount: number;
}

export function calculateUnifiedStudentMetrics(
  user: any,
  student: Student | null
): UnifiedStudentMetrics {
  const rawName = user?.name || student?.name;
  const userName = rawName ? rawName.split(' ')[0] : 'Student';
  const targetCareer = student?.targetCareer ? student.targetCareer : 'Target role not set';

  const resumeScore = student?.resumeScore !== undefined && student?.resumeScore !== null
    ? student.resumeScore
    : null;

  const interviewScore = student?.interviewScore !== undefined && student?.interviewScore !== null
    ? student.interviewScore
    : null;

  const skillScore = student?.skillScore || 0;

  const userSkills = Array.isArray(student?.skills) ? student.skills : [];
  const skillsCompletedCount = userSkills.length > 0 ? userSkills.length : (skillScore > 0 ? Math.round(skillScore / 5) : 0);
  const totalTargetSkills = 10;

  const rawCurrentStreak = (student as any)?.current_streak;
  const rawCurrentStreakCamel = (student as any)?.currentStreak;
  const rawStreakDays = student?.streakDays;

  const streakDays = Math.max(
    typeof rawCurrentStreak === 'number' && !isNaN(rawCurrentStreak) ? rawCurrentStreak : 0,
    typeof rawCurrentStreakCamel === 'number' && !isNaN(rawCurrentStreakCamel) ? rawCurrentStreakCamel : 0,
    typeof rawStreakDays === 'number' && !isNaN(rawStreakDays) ? rawStreakDays : 0
  );
  const weeklyHours = student?.weeklyHours || 0;

  const cgpaDisplay = student?.cgpa ? `${student.cgpa}` : 'CGPA not added';
  const branchDisplay = student?.branch ? `${student.branch}` : 'Branch not added';

  // Calculate Overall Employability Score if not explicitly set
  let employabilityScore: number | null = null;
  if (student?.employabilityScore !== undefined && student?.employabilityScore !== null && student.employabilityScore > 0) {
    employabilityScore = student.employabilityScore;
  } else {
    const hasComponentData = skillScore > 0 || (resumeScore !== null && resumeScore > 0) || (interviewScore !== null && interviewScore > 0);
    if (hasComponentData) {
      const sScore = skillScore || 0;
      const pScore = (student as any)?.projectScore || 0;
      const rScore = resumeScore || 0;
      const iScore = interviewScore || 0;
      const cScore = (student as any)?.communicationScore || 0;
      employabilityScore = Math.round((sScore * 0.3) + (pScore * 0.2) + (rScore * 0.2) + (iScore * 0.2) + (cScore * 0.1));
    }
  }

  const assessmentCount = (student as any)?.assessmentCount || 0;
  const practiceCount = (student as any)?.practiceCount || 0;
  const interviewCount = (student as any)?.interviewCount || 0;
  const courseCount = (student as any)?.courseCount || 0;
  const trainingCount = (student as any)?.trainingCount || 0;

  return {
    userName,
    targetCareer,
    employabilityScore,
    resumeScore,
    skillScore,
    skillsCompletedCount,
    totalTargetSkills,
    interviewScore,
    streakDays,
    weeklyHours,
    cgpaDisplay,
    branchDisplay,
    assessmentCount,
    practiceCount,
    interviewCount,
    courseCount,
    trainingCount
  };
}
