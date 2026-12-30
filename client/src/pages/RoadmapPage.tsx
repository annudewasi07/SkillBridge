import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { RoadmapHero } from '../components/roadmap/RoadmapHero';
import { VerticalTimeline, StageData } from '../components/roadmap/VerticalTimeline';
import { WeeklyPlanner } from '../components/roadmap/WeeklyPlanner';
import { RecruiterReadinessCard } from '../components/roadmap/RecruiterReadinessCard';
import { AIMentorWidget } from '../components/roadmap/AIMentorWidget';
import { PlacementPipeline } from '../components/roadmap/PlacementPipeline';
import {
  CertificationCelebrationModal,
  ModuleCompletionCelebration,
  RecommendedCertificationsSection,
} from '../components/roadmap/CertificationRecommendations';
import { Sparkles, RefreshCw, AlertTriangle, Layers } from 'lucide-react';
import { generateAIRoadmap, getSavedRoadmap, updateRoadmapSubtopic } from '../services/api';

export const RoadmapPage: React.FC = () => {
  const { student } = useAuth();

  // Form / Preference State
  const [careerGoal, setCareerGoal] = useState<string>(() => {
    try {
      return localStorage.getItem('pathfinder_selected_track') || student?.targetCareer || 'Full Stack Developer';
    } catch {
      return 'Full Stack Developer';
    }
  });

  const [skillLevel, setSkillLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [dailyHours, setDailyHours] = useState<number>(2.5);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isLoadingSaved, setIsLoadingSaved] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [hasGeneratedRoadmap, setHasGeneratedRoadmap] = useState<boolean>(false);
  const [stages, setStages] = useState<StageData[]>([]);
  const [serverReadiness, setServerReadiness] = useState<any>(null);
  const [celebrationData, setCelebrationData] = useState<ModuleCompletionCelebration | null>(null);
  const [certRefreshSignal, setCertRefreshSignal] = useState<number>(0);
  const [adaptiveSignals, setAdaptiveSignals] = useState<{
    verifiedSkills?: string[];
    gapSkills?: Array<{ skill: string; score: number | null; confidence: string }>;
    readiness?: number | null;
  } | null>(null);

  // 1. Fetch saved roadmap on mount / track change
  useEffect(() => {
    let isMounted = true;
    const loadRoadmap = async () => {
      setIsLoadingSaved(true);
      setErrorMsg(null);
      try {
        // First check server endpoint
        const serverRes: any = await getSavedRoadmap(careerGoal);
        if (isMounted && serverRes) {
          if (serverRes.readiness) setServerReadiness(serverRes.readiness);
          if (serverRes.adaptiveSignals) setAdaptiveSignals(serverRes.adaptiveSignals);
        }
        if (isMounted && serverRes && serverRes.success && serverRes.hasRoadmap && Array.isArray(serverRes.stages) && serverRes.stages.length > 0) {
          setStages(serverRes.stages);
          setHasGeneratedRoadmap(true);
          setIsLoadingSaved(false);
          return;
        }

        // Check local storage fallback for saved roadmap
        const localSaved = localStorage.getItem(`pathfinder_roadmap_stages_${careerGoal}`);
        if (localSaved && isMounted) {
          const parsed = JSON.parse(localSaved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setStages(parsed);
            setHasGeneratedRoadmap(true);
            setIsLoadingSaved(false);
            return;
          }
        }

        if (isMounted) {
          setStages([]);
          setHasGeneratedRoadmap(false);
        }
      } catch (err) {
        console.warn('Error loading saved roadmap:', err);
        if (isMounted) {
          setStages([]);
          setHasGeneratedRoadmap(false);
        }
      } finally {
        if (isMounted) setIsLoadingSaved(false);
      }
    };

    loadRoadmap();
    return () => { isMounted = false; };
  }, [careerGoal]);

  // Persist track selection
  const handleSelectTrack = (trackName: string) => {
    setCareerGoal(trackName);
    try {
      localStorage.setItem('pathfinder_selected_track', trackName);
    } catch {}
  };

  // Toggle Subtopic Status & Recalculate Stage Progress
  const handleToggleSubtopic = async (stageId: string, subtopicId: string) => {
    const targetStage = stages.find(s => s.id === stageId);
    const targetSub = targetStage?.subtopics.find(st => st.id === subtopicId);
    const newCompletedVal = targetSub ? !targetSub.completed : true;

    setStages((prevStages) =>
      prevStages.map((stg) => {
        if (stg.id !== stageId) return stg;
        const updatedSubtopics = stg.subtopics.map((st) =>
          st.id === subtopicId ? { ...st, completed: newCompletedVal } : st
        );
        const allDone = updatedSubtopics.every((st) => st.completed);
        const nextStatus: StageData['status'] = allDone
          ? 'Completed'
          : stg.status === 'Completed'
          ? 'Current'
          : stg.status;

        return { ...stg, subtopics: updatedSubtopics, status: nextStatus };
      })
    );

    if (targetStage && newCompletedVal && targetStage.subtopics.length > 0) {
      const doneAfterToggle = targetStage.subtopics.filter((st) =>
        st.id === subtopicId ? true : st.completed
      ).length;
      if (doneAfterToggle === targetStage.subtopics.length) {
        setCelebrationData({
          moduleName: targetStage.title,
          completionPct: 100,
          assessmentScore: typeof serverReadiness?.assessmentScore === 'number' && serverReadiness.totalQuizzesCount > 0
            ? serverReadiness.assessmentScore
            : null,
        });
        setCertRefreshSignal((n) => n + 1);
      }
    }

    try {
      const subRes: any = await updateRoadmapSubtopic({
        targetCareer: careerGoal,
        stageId,
        subtopicId,
        completed: newCompletedVal
      });
      if (subRes?.readiness) setServerReadiness(subRes.readiness);
      const updatedLocal = stages.map((stg) => {
        if (stg.id !== stageId) return stg;
        const updatedSubtopics = stg.subtopics.map((st) =>
          st.id === subtopicId ? { ...st, completed: newCompletedVal } : st
        );
        const allDone = updatedSubtopics.every((st) => st.completed);
        const nextStatus: StageData['status'] = allDone ? 'Completed' : stg.status === 'Completed' ? 'Current' : stg.status;
        return { ...stg, subtopics: updatedSubtopics, status: nextStatus };
      });
      localStorage.setItem(`pathfinder_roadmap_stages_${careerGoal}`, JSON.stringify(updatedLocal));
    } catch (e) {
      console.error('Error persisting subtopic update:', e);
    }
  };

  // Complete Quiz & Unlock Next Stage
  const handleCompleteQuiz = (stageId: string, scorePct?: number) => {
    const completedStage = stages.find((s) => s.id === stageId);
    setStages((prevStages) => {
      const idx = prevStages.findIndex((s) => s.id === stageId);
      if (idx === -1) return prevStages;

      const updated = prevStages.map((stg, i) => {
        if (i === idx) {
          return { ...stg, status: 'Completed' as const };
        }
        if (i === idx + 1 && stg.status !== 'Completed') {
          return { ...stg, status: 'Current' as const };
        }
        return stg;
      });
      try {
        localStorage.setItem(`pathfinder_roadmap_stages_${careerGoal}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (completedStage) {
      setCelebrationData({
        moduleName: completedStage.title,
        completionPct: 100,
        assessmentScore: typeof scorePct === 'number' ? scorePct : null,
      });
      setCertRefreshSignal((n) => n + 1);
    }
  };

  // Generate / Regenerate AI Path
  const handleRegenerate = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const realSkills = Array.isArray(student?.skills) ? student.skills : [];
      const response: any = await generateAIRoadmap({
        targetCareer: careerGoal,
        skillLevel: skillLevel,
        weeklyStudyHours: Math.round(dailyHours * 7),
        currentSkills: realSkills,
        experienceLevel: skillLevel,
        studyTimeMinutes: Math.round(dailyHours * 60)
      });

      if (response && response.success && Array.isArray(response.stages) && response.stages.length > 0) {
        setStages(response.stages);
        setHasGeneratedRoadmap(true);
        if (response.readiness) setServerReadiness(response.readiness);
        if (response.adaptiveSignals) setAdaptiveSignals(response.adaptiveSignals);
        try {
          localStorage.setItem(`pathfinder_roadmap_stages_${careerGoal}`, JSON.stringify(response.stages));
          localStorage.setItem('pathfinder_active_roadmap', JSON.stringify({
            targetCareer: careerGoal,
            skillLevel,
            dailyHours,
            stages: response.stages,
            updatedAt: new Date().toISOString()
          }));
        } catch (e) {
          console.error('Error saving active roadmap:', e);
        }
      } else {
        setErrorMsg(response?.error || 'Unable to generate adaptive roadmap. Please check API key configuration and try again.');
      }
    } catch (err: any) {
      console.error('Roadmap AI Generation error:', err);
      setErrorMsg(err.message || 'Failed to generate adaptive roadmap due to server API key error. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Calculate Overall Progress Percentage
  let totalSubtopics = 0;
  let completedSubtopics = 0;
  stages.forEach((stg) => {
    stg.subtopics.forEach((st) => {
      totalSubtopics++;
      if (st.completed) completedSubtopics++;
    });
  });
  const overallProgressPercent = totalSubtopics > 0 ? Math.round((completedSubtopics / totalSubtopics) * 100) : 0;
  const completedStagesCount = stages.filter((s) => s.status === 'Completed').length;
  const currentStageObj = stages.find((s) => s.status === 'Current') || stages[0] || { title: 'Foundations' };
  const remainingStagesHours = stages
    .filter((s) => s.status !== 'Completed')
    .reduce((sum, s) => {
      const parsed = parseInt(String(s.estimatedHours || '12'), 10);
      return sum + (Number.isFinite(parsed) && parsed > 0 ? parsed : 12);
    }, 0);
  const weeklyHrs = Math.max(1, dailyHours * 7);
  const estDaysRemaining = Math.ceil((remainingStagesHours / weeklyHrs) * 7);
  const computedFinishDate = remainingStagesHours === 0
    ? 'Completed'
    : new Date(Date.now() + estDaysRemaining * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const readinessDisplayScore =
    typeof serverReadiness?.overallReadiness === 'number'
      ? serverReadiness.overallReadiness
      : overallProgressPercent;

  return (
    <div className="space-y-8 pb-16 w-full font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
      
      {/* 1. AI PERSONALIZED ROADMAP HERO */}
      <RoadmapHero
        careerGoal={careerGoal}
        setCareerGoal={handleSelectTrack}
        skillLevel={skillLevel}
        setSkillLevel={setSkillLevel}
        dailyHours={dailyHours}
        setDailyHours={setDailyHours}
        overallProgress={hasGeneratedRoadmap ? overallProgressPercent : 0}
        completedStagesCount={hasGeneratedRoadmap ? completedStagesCount : 0}
        totalStagesCount={hasGeneratedRoadmap ? stages.length : 0}
        currentStageTitle={hasGeneratedRoadmap ? currentStageObj.title : 'Not Generated'}
        targetFinishDate={hasGeneratedRoadmap ? computedFinishDate : 'After generation'}
        onGenerate={handleRegenerate}
        isGenerating={isGenerating}
      />

      {adaptiveSignals && (adaptiveSignals.verifiedSkills?.length || adaptiveSignals.gapSkills?.length) ? (
        <div className="rounded-2xl border border-blue-100 bg-blue-50/70 px-5 py-3.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-black uppercase tracking-wider text-blue-900">Skill DNA Adaptive Sync:</span>
            {adaptiveSignals.verifiedSkills && adaptiveSignals.verifiedSkills.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                Verified: {adaptiveSignals.verifiedSkills.slice(0, 4).join(', ')}
              </span>
            )}
            {adaptiveSignals.gapSkills && adaptiveSignals.gapSkills.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                Priority Gaps: {adaptiveSignals.gapSkills.slice(0, 3).map((g) => g.skill).join(', ')}
              </span>
            )}
          </div>
          <span className="text-[11px] text-slate-500 font-semibold">
            Roadmap prioritizes your missing skills deterministically from Skill DNA.
          </span>
        </div>
      ) : null}

      {/* ERROR ALERT CARD */}
      {errorMsg && (
        <div className="bg-rose-50/90 border border-rose-200 text-rose-800 p-5 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-100 text-rose-700 rounded-2xl shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-rose-900">Roadmap Generation Failed</h3>
              <p className="text-xs text-rose-700 mt-0.5">{errorMsg}</p>
            </div>
          </div>
          <button
            onClick={handleRegenerate}
            disabled={isGenerating}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-2xl shadow-xs transition-colors shrink-0 cursor-pointer flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {/* 2. NO PERSONALIZED ROADMAP GENERATED SETUP CARD */}
      {!hasGeneratedRoadmap && !isGenerating && !isLoadingSaved && (
        <div className="bg-white p-8 rounded-3xl border border-blue-100 shadow-sm text-center space-y-5">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
            <Layers className="w-8 h-8" />
          </div>
          <div className="max-w-xl mx-auto space-y-2">
            <h2 className="text-xl font-extrabold text-[#0c1e3d]">No Personalized Adaptive Roadmap Generated Yet</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Configure your target career goal (<strong className="text-blue-900">{careerGoal}</strong>), current skill level, and weekly study time above, then click <strong className="text-blue-900">"Regenerate Adaptive Path"</strong> to build your personalized AI placement curriculum.
            </p>
          </div>
          <button
            onClick={handleRegenerate}
            disabled={isGenerating}
            className="px-8 py-3 bg-[#0c1e3d] hover:bg-blue-900 text-white font-extrabold text-xs rounded-2xl shadow-md transition-all cursor-pointer inline-flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-cyan-300 animate-pulse" />
            <span>Regenerate Adaptive Path</span>
          </button>
        </div>
      )}

      {/* 3. GENERATED ROADMAP CONTENT (Shown only when roadmap has been successfully generated) */}
      {hasGeneratedRoadmap && stages.length > 0 && (
        <>
          {/* RECRUITER READINESS SCORE & AI MENTOR BANNER */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <RecruiterReadinessCard
                score={readinessDisplayScore}
                readiness={serverReadiness ? {
                  overallReadiness: serverReadiness.overallReadiness,
                  skillScore: serverReadiness.skillScore,
                  projectScore: serverReadiness.projectScore,
                  quizScore: serverReadiness.assessmentScore,
                  roadmapScore: serverReadiness.roadmapProgressPct,
                  resumeScore: serverReadiness.resumeScore,
                  interviewScore: serverReadiness.interviewScore
                } : {
                  overallReadiness: overallProgressPercent,
                  skillScore: 0,
                  projectScore: 0,
                  quizScore: 0,
                  roadmapScore: overallProgressPercent,
                  resumeScore: 0,
                  interviewScore: 0
                }}
              />
            </div>
            <div className="lg:col-span-5">
              <AIMentorWidget />
            </div>
          </div>

          {/* SMART WEEKLY PLANNER */}
          <WeeklyPlanner
            dailyHours={dailyHours}
            stages={stages}
            targetCareer={careerGoal}
            onToggleSubtopic={handleToggleSubtopic}
          />

          {/* INTERACTIVE MULTI-STAGE VERTICAL TIMELINE */}
          <VerticalTimeline
            stages={stages}
            onToggleSubtopic={handleToggleSubtopic}
            onCompleteQuiz={handleCompleteQuiz}
          />

          {/* PLACEMENT PIPELINE FLOW */}
          <PlacementPipeline />
        </>
      )}

      {/* DURABLE RECOMMENDED CERTIFICATIONS SECTION (Section 3.1) */}
      <RecommendedCertificationsSection targetCareer={careerGoal} refreshSignal={certRefreshSignal} />

      {/* MODULE COMPLETION CELEBRATION MODAL (Section 3.1) */}
      <CertificationCelebrationModal
        celebration={celebrationData}
        targetCareer={careerGoal}
        onClose={() => setCelebrationData(null)}
      />

    </div>
  );
};

