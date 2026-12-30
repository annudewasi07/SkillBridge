import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Target, Clock, Calendar, Award, CheckCircle, TrendingUp } from 'lucide-react';

interface RoadmapHeroProps {
  careerGoal: string;
  setCareerGoal: (goal: string) => void;
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  setSkillLevel: (level: 'Beginner' | 'Intermediate' | 'Advanced') => void;
  dailyHours: number;
  setDailyHours: (hours: number) => void;
  overallProgress: number;
  completedStagesCount: number;
  totalStagesCount: number;
  currentStageTitle: string;
  targetFinishDate: string;
  onGenerate: () => void;
  isGenerating: boolean;
}

export const RoadmapHero: React.FC<RoadmapHeroProps> = ({
  careerGoal,
  setCareerGoal,
  skillLevel,
  setSkillLevel,
  dailyHours,
  setDailyHours,
  overallProgress,
  completedStagesCount,
  totalStagesCount,
  currentStageTitle,
  targetFinishDate,
  onGenerate,
  isGenerating,
}) => {
  // SVG Circular progress math
  const radius = 54;
  const strokeWidth = 10;
  const normalizedRadius = radius - strokeWidth * 0.5;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (overallProgress / 100) * circumference;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-blue-100/80 bg-gradient-to-br from-white via-blue-50/50 to-cyan-50/30 p-6 sm:p-8 shadow-sm backdrop-blur-xl">
      {/* Soft floating background glow */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* Left Column: Form & Goal controls */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 text-blue-800 text-xs font-bold border border-blue-200 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
            <span>AI Placement Roadmap Engine v2.5</span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0c1e3d] tracking-tight">
              AI Personalized Placement Roadmap
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-xl leading-relaxed">
              Adaptive 11-stage learning journey tailored to your target role, skill proficiency, and study availability.
            </p>
          </div>

          {/* Goal & Preferences Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            
            {/* Career Goal */}
            <div className="space-y-1.5 bg-white/80 p-3 rounded-2xl border border-blue-100 shadow-2xs">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-blue-600" /> Target Role
              </label>
              <select
                value={careerGoal}
                onChange={(e) => setCareerGoal(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-[#0c1e3d] focus:outline-none cursor-pointer"
              >
                <optgroup label="Programming Languages">
                  <option value="C">C</option>
                  <option value="C++">C++</option>
                  <option value="Java">Java</option>
                  <option value="Python">Python</option>
                  <option value="JavaScript">JavaScript</option>
                  <option value="TypeScript">TypeScript</option>
                  <option value="SQL">SQL</option>
                  <option value="Git & GitHub">Git & GitHub</option>
                </optgroup>
                <optgroup label="Career & Technology Tracks">
                  <option value="Frontend Development">Frontend Development</option>
                  <option value="Backend Development">Backend Development</option>
                  <option value="Full Stack Development">Full Stack Development</option>
                  <option value="AI / Machine Learning">AI / Machine Learning</option>
                  <option value="Generative AI & LLMs">Generative AI & LLMs</option>
                  <option value="Data Engineering">Data Engineering</option>
                  <option value="DevOps & Cloud Computing">DevOps & Cloud Computing</option>
                  <option value="Cybersecurity & Ethical Hacking">Cybersecurity & Ethical Hacking</option>
                  <option value="Mobile App Development">Mobile App Development</option>
                  <option value="Blockchain & Web3">Blockchain & Web3</option>
                  <option value="System Design & Architecture">System Design & Architecture</option>
                  <option value="UI/UX & Design Systems">UI/UX & Design Systems</option>
                  <option value="QA & Automation Testing">QA & Automation Testing</option>
                </optgroup>
              </select>
            </div>

            {/* Skill Level */}
            <div className="space-y-1.5 bg-white/80 p-3 rounded-2xl border border-blue-100 shadow-2xs">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-blue-600" /> Skill Level
              </label>
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as any)}
                className="w-full bg-transparent text-xs font-bold text-[#0c1e3d] focus:outline-none cursor-pointer"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            {/* Daily Hours */}
            <div className="space-y-1.5 bg-white/80 p-3 rounded-2xl border border-blue-100 shadow-2xs">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-600" /> Study Hours
              </label>
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#0c1e3d]">{dailyHours} hrs / day</span>
                <input
                  type="range"
                  min="1"
                  max="8"
                  step="0.5"
                  value={dailyHours}
                  onChange={(e) => setDailyHours(parseFloat(e.target.value))}
                  className="w-20 accent-blue-600 cursor-pointer"
                />
              </div>
            </div>

          </div>

          {/* Action row */}
          <div className="flex items-center gap-4 pt-1">
            <motion.button
              type="button"
              onClick={onGenerate}
              disabled={isGenerating}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#0c1e3d] text-white font-bold text-xs shadow-md hover:bg-[#152a4d] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className={`w-4 h-4 text-amber-400 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Regenerating Roadmap...' : 'Regenerate Adaptive Path'}</span>
            </motion.button>
            <span className="text-xs text-slate-500 font-medium hidden sm:inline-block">
              ✨ Updates weekly schedule &amp; stage milestones automatically.
            </span>
          </div>

        </div>

        {/* Right Column: Circular Progress Ring & Key Metrics */}
        <div className="lg:col-span-5 flex flex-col sm:flex-row items-center justify-center gap-6 bg-white/70 p-6 rounded-3xl border border-blue-100/90 shadow-sm">
          
          {/* Circular Progress Ring */}
          <div className="relative flex items-center justify-center shrink-0">
            <svg height={radius * 2} width={radius * 2} className="transform -rotate-90">
              <circle
                stroke="#E2E8F0"
                fill="transparent"
                strokeWidth={strokeWidth}
                r={normalizedRadius}
                cx={radius}
                cy={radius}
              />
              <circle
                stroke="url(#progressGradient)"
                fill="transparent"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference + ' ' + circumference}
                style={{ strokeDashoffset, transition: 'stroke-dashoffset 0.8s ease' }}
                strokeLinecap="round"
                r={normalizedRadius}
                cx={radius}
                cy={radius}
              />
              <defs>
                <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-black text-[#0c1e3d]">{overallProgress}%</span>
              <span className="text-[10px] font-bold uppercase text-slate-400">Complete</span>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="space-y-2.5 w-full sm:w-auto">
            <div className="flex items-center gap-3 text-xs">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 shrink-0">
                <CheckCircle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Current Stage</p>
                <p className="font-extrabold text-[#0c1e3d] truncate max-w-[170px]">{currentStageTitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <div className="p-2 rounded-xl bg-cyan-50 text-cyan-600 shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Stage Progress</p>
                <p className="font-extrabold text-[#0c1e3d]">
                  {completedStagesCount} of {totalStagesCount} Stages Done
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600 shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Target Placement</p>
                <p className="font-extrabold text-[#0c1e3d]">{targetFinishDate}</p>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
