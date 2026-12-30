import React from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  CircleDashed,
  Clock3,
  FileCheck2,
  Flame,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { OpportunityRequirement, OpportunityWorkspace, ProofMission } from '../../services/api';

export type ForgeTab =
  | 'map'
  | 'missions'
  | 'graph'
  | 'radar'
  | 'outcomes'
  | 'simulation'
  | 'time'
  | 'passport';

export type EvidenceFilter = 'all' | 'gap' | 'in-progress' | 'profile-claim' | 'project-evidence';
export type Notice = { kind: 'error' | 'success'; text: string } | null;

export interface ForgeLocalState {
  inProgressIds: string[];
  missionOrder: string[];
  privateReflections: Record<string, string>;
}

const DEFAULT_LOCAL_STATE: ForgeLocalState = {
  inProgressIds: [],
  missionOrder: [],
  privateReflections: {},
};

export function forgeStorageKey(opportunityTitle?: string) {
  const slug = (opportunityTitle || 'default').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
  return `pathfinder_forge_ui_${slug}`;
}

export function loadForgeLocalState(opportunityTitle?: string): ForgeLocalState {
  try {
    const raw = localStorage.getItem(forgeStorageKey(opportunityTitle));
    if (!raw) return DEFAULT_LOCAL_STATE;
    const parsed = JSON.parse(raw);
    return {
      inProgressIds: Array.isArray(parsed.inProgressIds) ? parsed.inProgressIds : [],
      missionOrder: Array.isArray(parsed.missionOrder) ? parsed.missionOrder : [],
      privateReflections:
        parsed.privateReflections && typeof parsed.privateReflections === 'object'
          ? parsed.privateReflections
          : {},
    };
  } catch {
    return DEFAULT_LOCAL_STATE;
  }
}

export function saveForgeLocalState(opportunityTitle: string | undefined, state: ForgeLocalState) {
  try {
    localStorage.setItem(forgeStorageKey(opportunityTitle), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export type EffectiveEvidenceState = 'project-evidence' | 'submitted-proof' | 'in-progress' | 'profile-claim' | 'gap';

export function getEffectiveEvidenceState(
  item: OpportunityRequirement,
  workspace: OpportunityWorkspace | null,
  inProgressIds: string[]
): EffectiveEvidenceState {
  if (item.state === 'project-evidence') return 'project-evidence';
  const linkedMission = (workspace?.missions || []).find(
    (m) => m.id === `mission-${item.key}` || m.skill.toLowerCase() === item.skill.toLowerCase()
  );
  if (linkedMission?.status === 'submitted') return 'submitted-proof';
  if (linkedMission && inProgressIds.includes(linkedMission.id)) return 'in-progress';
  if (item.state === 'profile-claim') return 'profile-claim';
  return 'gap';
}

export const effectiveStateMeta: Record<
  EffectiveEvidenceState,
  {
    label: string;
    shortDesc: string;
    pillClass: string;
    cardTint: string;
    dotClass: string;
    icon: React.ElementType;
  }
> = {
  'project-evidence': {
    label: 'Project record',
    shortDesc: 'Matched in your projects',
    pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    cardTint: 'border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/35',
    dotClass: 'bg-emerald-500',
    icon: FileCheck2,
  },
  'submitted-proof': {
    label: 'Proven sample',
    shortDesc: 'Student-submitted work sample',
    pillClass: 'border-teal-200 bg-teal-50 text-teal-800',
    cardTint: 'border-teal-200/80 bg-gradient-to-br from-white to-teal-50/35',
    dotClass: 'bg-teal-500',
    icon: CheckCircle2,
  },
  'in-progress': {
    label: 'In progress',
    shortDesc: 'Actively building proof',
    pillClass: 'border-blue-200 bg-blue-50 text-blue-700',
    cardTint: 'border-blue-200/90 bg-gradient-to-br from-white to-blue-50/40',
    dotClass: 'bg-blue-500',
    icon: Clock3,
  },
  'profile-claim': {
    label: 'Profile claim',
    shortDesc: 'Listed in profile or resume',
    pillClass: 'border-amber-200 bg-amber-50 text-amber-800',
    cardTint: 'border-amber-200/75 bg-gradient-to-br from-white to-amber-50/30',
    dotClass: 'bg-amber-500',
    icon: UserCheck,
  },
  gap: {
    label: 'Evidence gap',
    shortDesc: 'Ready for a quick work sample',
    pillClass: 'border-slate-200 bg-slate-100 text-slate-600',
    cardTint: 'border-slate-200 bg-white',
    dotClass: 'bg-slate-400',
    icon: CircleDashed,
  },
};

export function getMissionImpact(mission: ProofMission): {
  label: string;
  difficulty: string;
  badgeClass: string;
  icon: React.ElementType;
} {
  if (mission.priority === 'High') {
    return {
      label: 'High impact',
      difficulty: mission.estimatedHours >= 5 ? 'Deep build' : 'Focused build',
      badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
      icon: Flame,
    };
  }
  if (mission.estimatedHours <= 3) {
    return {
      label: 'Quick win',
      difficulty: 'Light lift',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      icon: Sparkles,
    };
  }
  return {
    label: 'Core proof',
    difficulty: 'Moderate build',
    badgeClass: 'border-cyan-200 bg-cyan-50 text-cyan-800',
    icon: Sparkles,
  };
}

export function sortMissionsByOrder(missions: ProofMission[], order: string[]): ProofMission[] {
  if (!order.length) return missions;
  const rank = new Map(order.map((id, idx) => [id, idx]));
  return [...missions].sort((a, b) => {
    const ra = rank.has(a.id) ? (rank.get(a.id) as number) : 9999;
    const rb = rank.has(b.id) ? (rank.get(b.id) as number) : 9999;
    return ra - rb;
  });
}

export function Panel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-3xl border border-slate-200/90 bg-white shadow-sm transition-shadow duration-200 ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="max-w-3xl">
      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-blue-600">
        {eyebrow}
      </p>
      <h2 className="mt-1.5 font-display text-2xl font-black tracking-tight text-slate-900">
        {title}
      </h2>
      <p className="mt-1.5 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

export function ProgressRing({
  completed,
  total,
  size = 76,
  strokeWidth = 7,
  trackColor = 'rgba(255,255,255,0.2)',
  progressColor = '#38bdf8',
  labelClassName = 'text-white',
  sublabel,
}: {
  completed: number;
  total: number;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  progressColor?: string;
  labelClassName?: string;
  sublabel?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, Math.max(0, completed / total)) : 0;
  const offset = circumference * (1 - ratio);

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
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
        <span className={`text-sm font-black leading-none ${labelClassName}`}>
          {completed}/{total}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider opacity-80">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

export function SegmentedProgressBar({
  segments,
  height = 'h-2.5',
}: {
  segments: Array<{ key: string; label: string; count: number; colorClass: string }>;
  height?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.count, 0);
  if (!total) {
    return (
      <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${height}`}>
        <div className="h-full w-0 rounded-full bg-blue-500" />
      </div>
    );
  }

  return (
    <div
      className={`flex w-full gap-0.5 overflow-hidden rounded-full bg-slate-100 p-0.5 ${height}`}
      role="img"
      aria-label={segments.map((s) => `${s.label}: ${s.count}`).join(', ')}
    >
      {segments.map((seg) => {
        if (!seg.count) return null;
        const widthPct = (seg.count / total) * 100;
        return (
          <motion.div
            key={seg.key}
            title={`${seg.label}: ${seg.count}`}
            className={`h-full rounded-full ${seg.colorClass}`}
            initial={{ width: 0 }}
            animate={{ width: `${widthPct}%` }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}
