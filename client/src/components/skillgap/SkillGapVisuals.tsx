import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Code2,
  FileText,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';

export class SkillGapErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset?: () => void },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode; onReset?: () => void }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected display error.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('[SkillGap ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-2xl rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
          <h2 className="mt-3 text-lg font-black text-slate-900">
            Unable to display Skill Gap right now
          </h2>
          <p className="mt-2 text-xs leading-5 text-slate-600">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset?.();
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reload Skill Gap
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const SkillGapProgressRing: React.FC<{
  value: number | null;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  progressColor?: string;
  labelClassName?: string;
  sublabel?: string;
}> = ({
  value,
  size = 82,
  strokeWidth = 7,
  trackColor = 'rgba(255,255,255,0.2)',
  progressColor = '#38bdf8',
  labelClassName = 'text-white',
  sublabel = 'ready',
}) => {
  const safeVal = typeof value === 'number' && !Number.isNaN(value) ? Math.min(100, Math.max(0, value)) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safeVal / 100);

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={progressColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-base font-black leading-none ${labelClassName}`}>
          {typeof value === 'number' ? `${safeVal}%` : '0%'}
        </span>
        {sublabel && (
          <span className="mt-1 text-[9px] font-bold uppercase tracking-wider opacity-80">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export const SkillGapSegmentedBar: React.FC<{
  strongCount: number;
  mediumCount: number;
  lowCount: number;
  unverifiedCount: number;
}> = ({ strongCount, mediumCount, lowCount, unverifiedCount }) => {
  const total = strongCount + mediumCount + lowCount + unverifiedCount;
  if (!total) {
    return <div className="h-2.5 w-full rounded-full bg-slate-100" />;
  }
  const segments = [
    { key: 'strong', label: 'Strong', count: strongCount, color: 'bg-emerald-500' },
    { key: 'medium', label: 'Medium', count: mediumCount, color: 'bg-blue-500' },
    { key: 'low', label: 'Needs work', count: lowCount, color: 'bg-rose-500' },
    { key: 'unverified', label: 'Unverified', count: unverifiedCount, color: 'bg-slate-300' },
  ];

  return (
    <div
      className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100 p-0.5"
      role="img"
      aria-label={`Strong ${strongCount}, Medium ${mediumCount}, Low ${lowCount}, Unverified ${unverifiedCount}`}
    >
      {segments.map((seg) =>
        seg.count > 0 ? (
          <motion.div
            key={seg.key}
            title={`${seg.label}: ${seg.count}`}
            className={`h-full rounded-full ${seg.color}`}
            initial={{ width: 0 }}
            animate={{ width: `${(seg.count / total) * 100}%` }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          />
        ) : null
      )}
    </div>
  );
};

export const SkillGapSkeleton: React.FC = () => (
  <div className="space-y-5" role="status" aria-live="polite">
    <div className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-white px-5 py-4 text-xs font-bold text-slate-600 shadow-2xs">
      <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
      <span>Evaluating your quizzes, code practice, resume, and mock interviews…</span>
    </div>
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="h-56 animate-pulse rounded-[26px] border border-blue-100 bg-white/80 p-6 lg:col-span-7" />
      <div className="h-56 animate-pulse rounded-[26px] border border-blue-100 bg-white/80 p-6 lg:col-span-5" />
    </div>
    <div className="h-64 animate-pulse rounded-3xl border border-blue-100 bg-white/80 p-6" />
  </div>
);

export const EmptyAnalysisLaunchpad: React.FC<{
  targetRole: string;
  targetCompany: string;
  loading: boolean;
  onAnalyze: () => void;
}> = ({ targetRole, targetCompany, loading, onAnalyze }) => (
  <div className="my-4 overflow-hidden rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/45 to-cyan-50/45 p-7 text-center shadow-sm md:p-10">
    <motion.div
      animate={{ y: [0, -4, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      className="mx-auto flex h-24 w-36 items-center justify-center"
    >
      <svg viewBox="0 0 160 100" className="h-24 w-36" fill="none" aria-hidden="true">
        <rect x="14" y="16" width="90" height="68" rx="14" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
        <rect x="26" y="30" width="46" height="7" rx="3.5" fill="#2563EB" />
        <rect x="26" y="45" width="66" height="5" rx="2.5" fill="#CBD5E1" />
        <rect x="26" y="56" width="52" height="5" rx="2.5" fill="#CBD5E1" />
        <circle cx="122" cy="48" r="24" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
        <circle cx="122" cy="48" r="15" stroke="#38BDF8" strokeWidth="4" strokeDasharray="66 94" strokeLinecap="round" />
        <path d="M117 48l3.5 3.5L127 44" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </motion.div>

    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
      <Target className="h-3.5 w-3.5" /> Ready to benchmark
    </span>
    <h3 className="mt-3 text-xl font-black text-slate-950">
      Let’s map your readiness for {targetRole || 'your target role'}
      {targetCompany ? ` at ${targetCompany}` : ''}
    </h3>
    <p className="mx-auto mt-2 max-w-lg text-xs leading-6 text-slate-600">
      We score skills strictly from real evidence — your quizzes, coding playground, resume, and mock interviews — so you always see an honest starting line and your clearest next step.
    </p>
    <button
      type="button"
      onClick={onAnalyze}
      disabled={loading}
      className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-6 py-3 text-xs font-extrabold text-white shadow-md shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-800 disabled:opacity-60"
    >
      <Sparkles className="h-4 w-4 text-cyan-200" />
      {loading ? 'Analyzing your profile…' : 'Run Skill Gap Analysis'}
      <ArrowRight className="h-3.5 w-3.5" />
    </button>
  </div>
);

export const EarlyEvidenceOnboardingCard: React.FC<{
  targetRole: string;
  totalSkills: number;
  verifiedCount: number;
  firstSkill?: string | null;
  onGoPractice: () => void;
  onGoResume: () => void;
  onStartSkill: (skill: string) => void;
}> = ({
  targetRole,
  totalSkills,
  verifiedCount,
  firstSkill,
  onGoPractice,
  onGoResume,
  onStartSkill,
}) => (
  <motion.section
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    className="overflow-hidden rounded-3xl border border-blue-200/90 bg-gradient-to-br from-blue-50/90 via-white to-cyan-50/80 p-5 shadow-sm md:p-6"
  >
    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-start gap-4">
        <SkillGapProgressRing
          value={0}
          size={72}
          strokeWidth={6}
          trackColor="#DBEAFE"
          progressColor="#2563EB"
          labelClassName="text-slate-900"
          sublabel={`${verifiedCount}/${totalSkills}`}
        />
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-blue-800">
            <Sparkles className="h-3 w-3" /> Fresh baseline · Honest starting point
          </span>
          <h3 className="mt-2 text-lg font-black text-slate-950">
            Let’s build your first verified skills for {targetRole || 'your target role'}
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            SkillBridge only marks a skill verified once it sees real proof — so right now your {totalSkills || 'core'} role skills are simply waiting for your first signal. Complete any one step below and click <strong>Re-analyze</strong> to unlock your live score.
          </p>
        </div>
      </div>
      {firstSkill && (
        <button
          type="button"
          onClick={() => onStartSkill(firstSkill)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-xs font-extrabold text-white shadow-md shadow-blue-900/15 transition hover:bg-blue-800"
        >
          Start with {firstSkill} <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>

    <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
      <button
        type="button"
        onClick={onGoPractice}
        className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-white p-4 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
      >
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
          <CheckCircle2 className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black text-slate-900">1. Take a skill quiz</p>
          <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
            Verify core concepts and get instant accuracy evidence.
          </p>
        </div>
        <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-blue-600" />
      </button>

      <button
        type="button"
        onClick={onGoPractice}
        className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-white p-4 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
      >
        <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700">
          <Code2 className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black text-slate-900">2. Practice coding</p>
          <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
            Solve a hands-on challenge in the coding playground.
          </p>
        </div>
        <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-blue-600" />
      </button>

      <button
        type="button"
        onClick={onGoResume}
        className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-white p-4 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
      >
        <div className="rounded-xl bg-cyan-50 p-2.5 text-cyan-700">
          <FileText className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black text-slate-900">3. Upload resume</p>
          <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
            Fastest way to verify skills from projects you’ve built.
          </p>
        </div>
        <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-blue-600" />
      </button>
    </div>
  </motion.section>
);
