import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { 
  CheckCircle2, 
  Circle, 
  Lock, 
  ChevronDown, 
  ChevronUp, 
  Clock, 
  Award, 
  BookOpen, 
  Video, 
  Code, 
  FileText, 
  Brain, 
  FolderGit2, 
  HelpCircle, 
  Sparkles,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  CheckSquare
} from 'lucide-react';

export interface StageSubtopic {
  id: string;
  title: string;
  completed: boolean;
}

export interface StageResource {
  id: string;
  title: string;
  type: 'Video' | 'Docs' | 'Practice' | 'Notes' | 'CheatSheet';
  url: string;
  durationOrSize: string;
}

export interface StageProject {
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedHours: string;
  skills: string[];
  deliverables: string[];
  githubBadgeText: string;
}

export interface StageQuiz {
  question: string;
  options: string[];
  answerIndex: number;
}

export interface StageData {
  id: string;
  stageNumber: number;
  title: string;
  status: 'Completed' | 'Current' | 'Upcoming' | 'Locked';
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedHours: string;
  skillsGained: string[];
  prerequisites: string;
  industryRelevance: string;
  whyItMatters: string;
  subtopics: StageSubtopic[];
  resources: StageResource[];
  project: StageProject;
  quiz: StageQuiz[];
}

interface VerticalTimelineProps {
  stages: StageData[];
  onToggleSubtopic: (stageId: string, subtopicId: string) => void;
  onCompleteQuiz: (stageId: string, scorePct?: number) => void;
}

export const VerticalTimeline: React.FC<VerticalTimelineProps> = ({
  stages,
  onToggleSubtopic,
  onCompleteQuiz,
}) => {
  const [expandedStageId, setExpandedStageId] = useState<string>('stage-3'); // Stage 3 open by default
  const [activeQuizStageId, setActiveQuizStageId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizPassed, setQuizPassed] = useState<boolean | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedStageId((prev) => (prev === id ? '' : id));
  };

  const handleTriggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });
  };

  const handleQuizSubmit = (stageId: string, questions: StageQuiz[]) => {
    let score = 0;
    questions.forEach((q, idx) => {
      if (quizAnswers[idx] === q.answerIndex) score++;
    });

    const isPass = score >= Math.ceil(questions.length * 0.5);
    const scorePct = questions.length > 0 ? Math.round((score / questions.length) * 100) : null;
    setQuizPassed(isPass);

    if (isPass) {
      handleTriggerConfetti();
      onCompleteQuiz(stageId, scorePct ?? undefined);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-6 rounded-3xl border border-blue-100 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-[#0c1e3d]">Placement Roadmap</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-black uppercase">
              Adaptive Curriculum
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Click any stage to expand detailed topics, vertical resource hub, portfolio mini project, and stage quiz.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Done</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" /> Active</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Upcoming</span>
        </div>
      </div>

      {/* 11 Stages Timeline */}
      <div className="relative pl-6 sm:pl-10 space-y-6 before:absolute before:left-3 sm:before:left-5 before:top-4 before:bottom-4 before:w-1 before:bg-blue-100/80">
        {stages.map((stg) => {
          const isExpanded = expandedStageId === stg.id;
          const completedCount = stg.subtopics.filter((s) => s.completed).length;
          const totalSub = stg.subtopics.length;
          const stageProgress = totalSub > 0 ? Math.round((completedCount / totalSub) * 100) : 0;

          return (
            <motion.div
              key={stg.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="relative"
            >
              {/* Timeline Node Badge */}
              <div
                className={`absolute -left-[27px] sm:-left-[35px] top-4 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border-2 transition-all ${
                  stg.status === 'Completed'
                    ? 'border-emerald-500 bg-emerald-500 text-white shadow-xs'
                    : stg.status === 'Current'
                    ? 'border-blue-600 bg-blue-600 text-white shadow-md ring-4 ring-blue-100'
                    : stg.status === 'Locked'
                    ? 'border-slate-300 bg-slate-100 text-slate-400'
                    : 'border-slate-300 bg-white text-slate-400'
                }`}
              >
                {stg.status === 'Completed' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : stg.status === 'Locked' ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <span className="text-xs font-black">{stg.stageNumber}</span>
                )}
              </div>

              {/* Stage Card */}
              <div
                className={`rounded-3xl border transition-all overflow-hidden ${
                  stg.status === 'Current'
                    ? 'border-blue-300 bg-white shadow-md ring-1 ring-blue-200/50'
                    : 'border-blue-100 bg-white shadow-2xs hover:border-blue-200'
                }`}
              >
                {/* Header Bar */}
                <div
                  onClick={() => toggleExpand(stg.id)}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none bg-gradient-to-r from-white via-slate-50/40 to-blue-50/30"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="text-xs font-black text-blue-600 bg-blue-50 px-2.5 py-1 rounded-xl">
                      Stage {stg.stageNumber}
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#0c1e3d] tracking-tight">{stg.title}</h3>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{stg.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                        stg.difficulty === 'Beginner'
                          ? 'bg-emerald-100 text-emerald-800'
                          : stg.difficulty === 'Intermediate'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {stg.difficulty}
                    </span>

                    <div className="text-right text-xs">
                      <p className="font-extrabold text-[#0c1e3d]">{stageProgress}%</p>
                      <p className="text-[10px] text-slate-400 font-medium">{stg.estimatedHours}</p>
                    </div>

                    <div className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </div>

                {/* Progress Mini Bar */}
                <div className="h-1.5 w-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      stg.status === 'Completed' ? 'bg-emerald-500' : 'bg-blue-600'
                    }`}
                    style={{ width: `${stageProgress}%` }}
                  />
                </div>

                {/* Expanded Learning Panel */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="p-6 border-t border-slate-100 space-y-6 bg-slate-50/20"
                    >
                      {/* Meta Information Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="p-3.5 rounded-2xl bg-white border border-blue-100">
                          <p className="font-bold text-slate-400 uppercase text-[10px]">Skills Gained</p>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {stg.skillsGained.map((sk) => (
                              <span key={sk} className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-[10px]">
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-white border border-blue-100">
                          <p className="font-bold text-slate-400 uppercase text-[10px]">Prerequisites</p>
                          <p className="font-semibold text-slate-700 mt-1">{stg.prerequisites}</p>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-white border border-blue-100">
                          <p className="font-bold text-slate-400 uppercase text-[10px]">Why This Matters</p>
                          <p className="font-semibold text-slate-700 mt-1">{stg.whyItMatters}</p>
                        </div>
                      </div>

                      {/* Subtopic Interactive Checklist with Vertical Resources */}
                      <div className="bg-white p-5 rounded-2xl border border-blue-100 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-extrabold text-[#0c1e3d] flex items-center gap-1.5">
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                            Subtopic Learning Checklist ({completedCount}/{totalSub})
                          </h4>
                          <span className="text-[10px] font-bold text-slate-400">Click topic to toggle completion</span>
                        </div>

                        <div className="flex flex-col space-y-4">
                          {stg.subtopics.map((st, sIdx) => {
                            const subResources = stg.resources.filter((_, rIdx) => rIdx % Math.max(1, stg.subtopics.length) === sIdx);
                            const resourcesToDisplay = subResources.length > 0 ? subResources : stg.resources;

                            return (
                              <div key={st.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/30 space-y-3">
                                {/* Subtopic Header / Toggle */}
                                <div
                                  onClick={() => {
                                    onToggleSubtopic(stg.id, st.id);
                                    if (!st.completed && completedCount + 1 === totalSub) {
                                      handleTriggerConfetti();
                                    }
                                  }}
                                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                                    st.completed
                                      ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                                      : 'border-slate-200 bg-white hover:bg-blue-50/40 text-slate-800 shadow-2xs'
                                  }`}
                                >
                                  <span className="text-xs font-bold">{st.title}</span>
                                  {st.completed ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                                  )}
                                </div>

                                {/* Vertical Column of Learning Resources beneath subtopic */}
                                <div className="pl-3 border-l-2 border-blue-200 space-y-2">
                                  <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">
                                    Learning Resources
                                  </p>
                                  <div className="flex flex-col space-y-2">
                                    {resourcesToDisplay.map((res) => (
                                      <div
                                        key={res.id + '-' + st.id}
                                        className="p-3 rounded-xl border border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs hover:border-blue-200"
                                      >
                                        <div className="flex items-center gap-2">
                                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 uppercase shrink-0">
                                            {res.type}
                                          </span>
                                          <p className="text-xs font-bold text-[#0c1e3d]">{res.title}</p>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0 text-[10px]">
                                          <span className="text-slate-400 font-semibold">{res.durationOrSize}</span>
                                          <a
                                            href={res.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 font-bold hover:underline flex items-center gap-1"
                                          >
                                            View Resource <ExternalLink className="w-3 h-3" />
                                          </a>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Portfolio Mini Project Card */}
                      <div className="bg-gradient-to-r from-blue-900 to-[#0c1e3d] p-5 rounded-2xl text-white space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <FolderGit2 className="w-5 h-5 text-cyan-400" />
                            <h4 className="text-xs font-extrabold">Stage Portfolio Mini Project</h4>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 text-[10px] font-extrabold border border-cyan-400/30">
                            {stg.project.githubBadgeText}
                          </span>
                        </div>

                        <div>
                          <h5 className="text-sm font-black text-white">{stg.project.title}</h5>
                          <p className="text-xs text-blue-200 mt-0.5">Estimated Time: {stg.project.estimatedHours}</p>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {stg.project.skills.map((sk) => (
                            <span key={sk} className="px-2 py-0.5 rounded-md bg-white/10 text-cyan-200 text-[10px] font-bold">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Stage Assessment Modal Trigger / Panel */}
                      <div className="bg-white p-5 rounded-2xl border border-blue-100 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Brain className="w-4 h-4 text-blue-600" />
                            <h4 className="text-xs font-extrabold text-[#0c1e3d]">Stage Knowledge Assessment</h4>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveQuizStageId(activeQuizStageId === stg.id ? null : stg.id);
                              setQuizAnswers({});
                              setQuizPassed(null);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            {activeQuizStageId === stg.id ? 'Close Quiz' : 'Take Quiz & Unlock Next'}
                          </button>
                        </div>

                        {/* Quiz Drawer */}
                        {activeQuizStageId === stg.id && (
                          <div className="pt-3 border-t border-slate-100 space-y-4">
                            {stg.quiz.map((q, qIdx) => (
                              <div key={qIdx} className="space-y-2">
                                <p className="text-xs font-bold text-slate-800">
                                  {qIdx + 1}. {q.question}
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {q.options.map((opt, oIdx) => (
                                    <button
                                      key={oIdx}
                                      type="button"
                                      onClick={() => setQuizAnswers({ ...quizAnswers, [qIdx]: oIdx })}
                                      className={`p-2.5 rounded-xl text-xs text-left border transition-all cursor-pointer ${
                                        quizAnswers[qIdx] === oIdx
                                          ? 'border-blue-600 bg-blue-50 text-blue-800 font-bold'
                                          : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-700'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ))}

                            <div className="flex items-center justify-between pt-2">
                              <button
                                type="button"
                                onClick={() => handleQuizSubmit(stg.id, stg.quiz)}
                                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                              >
                                Submit Quiz
                              </button>

                              {quizPassed === true && (
                                <span className="text-xs font-extrabold text-emerald-600 flex items-center gap-1">
                                  <ShieldCheck className="w-4 h-4" /> Passed! Stage Unlocked 🎉
                                </span>
                              )}
                              {quizPassed === false && (
                                <span className="text-xs font-extrabold text-rose-600">
                                  Try again! Score at least 50% to pass.
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>

    </div>
  );
};
