import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle2, Clock, Sparkles, RefreshCw } from 'lucide-react';

import { StageData } from './VerticalTimeline';

interface WeeklyPlannerProps {
  dailyHours: number;
  stages?: StageData[];
  targetCareer?: string;
  onToggleSubtopic?: (stageId: string, subtopicId: string) => void;
}

export const WeeklyPlanner: React.FC<WeeklyPlannerProps> = ({
  dailyHours,
  stages = [],
  targetCareer = 'Full Stack Developer',
  onToggleSubtopic
}) => {
  // Dynamically calculate today's index from real local date (0=Mon, 1=Tue, ..., 6=Sun)
  const currentDayNum = new Date().getDay();
  const todayIndex = currentDayNum === 0 ? 6 : currentDayNum - 1;

  // Extract subtopics from current active stage or first stage
  const activeStage = stages.find(s => s.status === 'Current') || stages[0];
  const activeSubtopics = activeStage?.subtopics || [];

  const getTopicTitle = (idx: number, defaultTitle: string) => {
    if (activeSubtopics[idx]?.title) {
      return activeSubtopics[idx].title;
    }
    if (stages[idx]?.title) {
      return `${stages[idx].title} — Practical Application`;
    }
    return defaultTitle;
  };

  const daysOfWeek = [
    { day: 'Monday', shortDay: 'Mon', type: 'Core Concept', badgeColor: 'bg-emerald-100 text-emerald-700' },
    { day: 'Tuesday', shortDay: 'Tue', type: 'Hands-on Lab', badgeColor: 'bg-blue-100 text-blue-700' },
    { day: 'Wednesday', shortDay: 'Wed', type: 'Advanced Patterns', badgeColor: 'bg-indigo-100 text-indigo-700' },
    { day: 'Thursday', shortDay: 'Thu', type: 'Optimization Lab', badgeColor: 'bg-cyan-100 text-cyan-700' },
    { day: 'Friday', shortDay: 'Fri', type: 'Revision & Practice', badgeColor: 'bg-amber-100 text-amber-700' },
    { day: 'Saturday', shortDay: 'Sat', type: 'Mini Project', badgeColor: 'bg-purple-100 text-purple-700' },
    { day: 'Sunday', shortDay: 'Sun', type: 'Stage Assessment', badgeColor: 'bg-rose-100 text-rose-700' },
  ];

  // Generate schedule items dynamically based on daily hours and roadmap stages
  const schedule = daysOfWeek.map((d, idx) => {
    const isToday = idx === todayIndex;
    const subtopic = activeSubtopics[idx];
    const isCompleted = subtopic ? Boolean(subtopic.completed) : false;

    return {
      day: d.day,
      shortDay: d.shortDay,
      topic: getTopicTitle(idx, `${targetCareer} ${d.type}`),
      duration: idx === 5 ? `${(dailyHours * 1.5).toFixed(1)} hrs` : `${dailyHours} hrs`,
      type: isToday ? 'Today Task' : d.type,
      completed: isCompleted,
      isToday,
      subtopicId: subtopic?.id,
      stageId: activeStage?.id,
      badgeColor: isToday ? 'bg-blue-600 text-white' : d.badgeColor,
    };
  });

  return (
    <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-blue-50 text-blue-600">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0c1e3d]">Smart Weekly Study Schedule</h2>
            <p className="text-xs text-slate-500">
              Dynamically calculated for {dailyHours} hours/day study availability.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 bg-blue-50 px-3 py-1.5 rounded-full self-start sm:self-auto">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Auto-Syncs with Stage Progress</span>
        </div>
      </div>

      {/* Monday -> Sunday Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {schedule.map((item) => (
          <motion.div
            key={item.day}
            whileHover={{ y: -3 }}
            onClick={() => {
              if (item.stageId && item.subtopicId && onToggleSubtopic) {
                onToggleSubtopic(item.stageId, item.subtopicId);
              }
            }}
            className={`relative p-4 rounded-2xl border transition-all flex flex-col justify-between cursor-pointer ${
              item.isToday
                ? 'border-blue-500 bg-gradient-to-b from-blue-50/80 to-white shadow-md ring-2 ring-blue-400/30'
                : item.completed
                ? 'border-emerald-200 bg-emerald-50/30'
                : 'border-slate-100 bg-slate-50/50 hover:bg-white hover:border-blue-200'
            }`}
          >
            {item.isToday && (
              <span className="absolute -top-2.5 left-4 px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                Today
              </span>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-[#0c1e3d]">{item.shortDay}</span>
                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {item.duration}
                </span>
              </div>

              <p className="text-xs font-bold text-slate-800 line-clamp-2 min-h-[32px] leading-snug">
                {item.topic}
              </p>
            </div>

            <div className="mt-4 pt-2 border-t border-slate-100/80 flex items-center justify-between">
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${item.badgeColor}`}>
                {item.type}
              </span>

              {item.completed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0 hover:border-blue-500" />
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
