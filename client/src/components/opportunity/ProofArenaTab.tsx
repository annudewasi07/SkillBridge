import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock3,
  EyeOff,
  GitBranch,
  GripVertical,
  LayoutGrid,
  ListChecks,
  LockKeyhole,
  Maximize2,
  Minimize2,
  Play,
  RefreshCw,
  Rocket,
  Sparkles,
  Users,
} from 'lucide-react';
import { OpportunityForgeData, OpportunityWorkspace, ProofMission } from '../../services/api';
import { EmptyFirstStepBanner } from './ForgeEmptyStates';
import {
  ForgeTab,
  getMissionImpact,
  Panel,
  ProgressRing,
  SectionHeading,
  sortMissionsByOrder,
} from './forgeTypes';

export const ProofArenaTab: React.FC<{
  data: OpportunityForgeData | null;
  workspace: OpportunityWorkspace | null;
  busy: boolean;
  proofForms: Record<string, { proofUrl: string; reflection: string }>;
  onUpdateProofField: (missionId: string, field: 'proofUrl' | 'reflection', value: string) => void;
  reviewLinks: Record<string, string>;
  inProgressIds: string[];
  missionOrder: string[];
  privateReflections: Record<string, string>;
  focusMissionId: string | null;
  setFocusMissionId: (id: string | null) => void;
  onToggleInProgress: (missionId: string) => void;
  onReorderMissions: (nextOrder: string[]) => void;
  onUpdatePrivateReflection: (missionId: string, value: string) => void;
  onSubmitProof: (mission: ProofMission) => Promise<boolean>;
  onCreateReviewLink: (mission: ProofMission) => void;
  onStartBrief: (briefId: string) => void;
  onCopySuccess: (msg: string) => void;
  onCopyError: (msg: string) => void;
  onSelectTab: (tab: ForgeTab) => void;
}> = ({
  data,
  workspace,
  busy,
  proofForms,
  onUpdateProofField,
  reviewLinks,
  inProgressIds,
  missionOrder,
  privateReflections,
  focusMissionId,
  setFocusMissionId,
  onToggleInProgress,
  onReorderMissions,
  onUpdatePrivateReflection,
  onSubmitProof,
  onCreateReviewLink,
  onStartBrief,
  onCopySuccess,
  onCopyError,
  onSelectTab,
}) => {
  const [viewMode, setViewMode] = useState<'cards' | 'queue'>('cards');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [recentlySubmittedId, setRecentlySubmittedId] = useState<string | null>(null);
  const [checkedRubric, setCheckedRubric] = useState<Record<string, boolean>>({});

  const orderedMissions = sortMissionsByOrder(workspace?.missions || [], missionOrder);
  const openMissionsList = orderedMissions.filter((m) => m.status !== 'submitted');
  const submittedCount = orderedMissions.filter((m) => m.status === 'submitted').length;
  const totalCount = orderedMissions.length;
  const remainingHours = openMissionsList.reduce((sum, m) => sum + (m.estimatedHours || 0), 0);
  const weeklyHours = workspace?.weeklyHours || 5;
  const suggestedWeeks = remainingHours > 0 ? Math.max(1, Math.ceil(remainingHours / weeklyHours)) : 0;

  const recommendedMission =
    openMissionsList.find((m) => inProgressIds.includes(m.id)) || openMissionsList[0];

  const focusedMission = focusMissionId
    ? orderedMissions.find((m) => m.id === focusMissionId) || null
    : null;

  const triggerSubmit = async (mission: ProofMission) => {
    const ok = await onSubmitProof(mission);
    if (ok) {
      setRecentlySubmittedId(mission.id);
      try {
        const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!reducedMotion) {
          confetti({
            particleCount: 55,
            spread: 65,
            origin: { y: 0.7 },
            colors: ['#2563EB', '#0EA5E9', '#10B981', '#38BDF8'],
          });
        }
      } catch {
        // Ignore confetti failures
      }
    }
  };

  const moveMission = (missionId: string, direction: -1 | 1) => {
    const ids = orderedMissions.map((m) => m.id);
    const idx = ids.indexOf(missionId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ids.length) return;
    const next = [...ids];
    const [removed] = next.splice(idx, 1);
    next.splice(targetIdx, 0, removed);
    onReorderMissions(next);
  };

  const handleDropOn = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const ids = orderedMissions.map((m) => m.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...ids];
    const [removed] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, removed);
    onReorderMissions(next);
    setDraggedId(null);
  };

  const renderMissionForm = (mission: ProofMission, isFocus = false) => {
    const form = proofForms[mission.id] || {
      proofUrl: mission.proofUrl || '',
      reflection: mission.reflection || '',
    };
    const isSubmitted = mission.status === 'submitted';
    const isInProgress = !isSubmitted && inProgressIds.includes(mission.id);
    const impact = getMissionImpact(mission);
    const ImpactIcon = impact.icon;
    const justCompleted = recentlySubmittedId === mission.id;

    return (
      <Panel
        key={mission.id}
        className={`relative overflow-hidden p-5 transition duration-200 md:p-6 ${
          isSubmitted
            ? 'border-emerald-200 bg-gradient-to-br from-white via-white to-emerald-50/40'
            : isInProgress
            ? 'border-blue-300 bg-gradient-to-br from-white via-white to-blue-50/45 shadow-md shadow-blue-900/5'
            : 'hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                {mission.skill}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold ${impact.badgeClass}`}
              >
                <ImpactIcon className="h-3 w-3" />
                {impact.label} · {impact.difficulty}
              </span>
              {isSubmitted ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" /> Proven sample
                </span>
              ) : isInProgress ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-100/70 px-2.5 py-1 text-[10px] font-bold text-blue-800">
                  <Clock3 className="h-3 w-3" /> In progress
                </span>
              ) : (
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                  Planned
                </span>
              )}
            </div>
            <h3 className="mt-3 font-display text-lg font-black text-slate-900">
              {mission.title}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
              <Clock3 className="h-3.5 w-3.5 text-slate-500" />~{mission.estimatedHours}h
            </span>
            {!isFocus ? (
              <button
                type="button"
                onClick={() => setFocusMissionId(mission.id)}
                title="Open in Focus mode"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:border-blue-200 hover:text-blue-700"
              >
                <Maximize2 className="h-3.5 w-3.5" /> Focus
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFocusMissionId(null)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <Minimize2 className="h-3.5 w-3.5" /> Exit focus mode
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-600">{mission.deliverable}</p>

        <div className="mt-4 rounded-2xl border border-slate-200/70 bg-slate-50/90 p-3.5">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
            {isFocus ? 'Interactive rubric checklist' : 'Review rubric'}
          </p>
          <ul className="mt-2 space-y-1.5">
            {(mission.rubric || []).map((item, idx) => {
              const checkKey = `${mission.id}-${idx}`;
              const checked = Boolean(checkedRubric[checkKey]);
              return (
                <li key={item}>
                  {isFocus ? (
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-slate-700">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedRubric((prev) => ({ ...prev, [checkKey]: !prev[checkKey] }))
                        }
                        className="mt-1 accent-emerald-600"
                      />
                      <span className={checked ? 'line-through opacity-65' : ''}>{item}</span>
                    </label>
                  ) : (
                    <div className="flex gap-2 text-xs leading-5 text-slate-700">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {justCompleted && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900"
          >
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="font-black">Nice work — evidence saved!</p>
              <p className="mt-0.5 text-[11px] text-emerald-800">
                Your Opportunity Map, Evidence Graph, and Proof Passport updated immediately. You can invite an anonymous reviewer below or jot down a quick private note.
              </p>
            </div>
          </motion.div>
        )}

        <p className="mt-3 text-[11px] font-semibold text-slate-500">{mission.evidenceStatus}</p>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <input
            value={form.proofUrl}
            onChange={(event) => onUpdateProofField(mission.id, 'proofUrl', event.target.value)}
            placeholder="Work sample URL (https://github.com/...)"
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
          />
          <input
            value={form.reflection}
            onChange={(event) => onUpdateProofField(mission.id, 'reflection', event.target.value)}
            placeholder="What did you build or learn? (min 30 chars if no URL)"
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
          />
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => triggerSubmit(mission)}
            disabled={busy}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isSubmitted
                ? 'bg-slate-900 hover:bg-blue-800'
                : 'bg-blue-700 hover:bg-blue-800'
            }`}
          >
            {isSubmitted ? <RefreshCw className="h-4 w-4" /> : <GitBranch className="h-4 w-4" />}
            {isSubmitted ? 'Submit a rematch' : 'Submit evidence'}
          </button>

          {!isSubmitted && (
            <button
              type="button"
              onClick={() => onToggleInProgress(mission.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                isInProgress
                  ? 'border-blue-300 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:text-blue-700'
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              {isInProgress ? 'In progress' : 'Mark in progress'}
            </button>
          )}
        </div>

        {isSubmitted && (
          <div className="mt-4 space-y-3 rounded-2xl border border-cyan-100 bg-cyan-50/50 p-3.5">
            {/* Optional Private Reflection Field */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-3">
              <label className="block">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <LockKeyhole className="h-3 w-3 text-slate-500" />
                  Private reflection (optional · never shared)
                </span>
                <textarea
                  rows={2}
                  value={privateReflections[mission.id] || ''}
                  onChange={(e) => onUpdatePrivateReflection(mission.id, e.target.value)}
                  placeholder="Optional private note for yourself: what felt smooth, what would you improve next time?"
                  className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 outline-none focus:border-blue-400 focus:bg-white"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-black text-slate-900">
                  Attempt history · {mission.attempts?.length || 1} submission
                  {(mission.attempts?.length || 1) === 1 ? '' : 's'}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-600">
                  Each rematch is kept. Inviting a reviewer shares this attempt’s work URL and rubric only.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCreateReviewLink(mission)}
                disabled={busy || !form.proofUrl.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11px] font-bold text-cyan-900 ring-1 ring-cyan-200 transition hover:bg-cyan-50 disabled:opacity-50"
              >
                <Users className="h-3.5 w-3.5" /> Invite a reviewer
              </button>
            </div>

            {reviewLinks[mission.id] && (
              <div className="flex gap-2">
                <input
                  readOnly
                  value={reviewLinks[mission.id]}
                  className="min-w-0 flex-1 rounded-lg border border-cyan-200 bg-white px-2.5 py-2 text-[11px] text-slate-600"
                />
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(reviewLinks[mission.id])
                      .then(() => onCopySuccess('Review link copied.'))
                      .catch(() => onCopyError('Select and copy the review link.'))
                  }
                  className="rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-cyan-900 ring-1 ring-cyan-200"
                >
                  Copy
                </button>
              </div>
            )}

            {(mission.attempts || []).map((attempt, attemptIndex) => (
              <div key={attempt.id} className="border-t border-cyan-100 pt-3">
                <p className="text-[11px] font-bold text-slate-700">
                  Attempt {attemptIndex + 1} · {new Date(attempt.submittedAt).toLocaleDateString()}
                  {attempt.reviews?.length
                    ? ' · anonymous feedback received'
                    : ' · awaiting reviewer'}
                </p>
                {attempt.reviews?.map((review) => (
                  <div key={review.id} className="mt-2 rounded-xl bg-white p-3">
                    <div className="flex flex-wrap gap-1.5">
                      {review.scores.map((score) => (
                        <span
                          key={score.label}
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-700"
                        >
                          {score.label}: {score.score}/4
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-xs leading-5 text-slate-700">{review.feedback}</p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Anonymous self-reported review · reviewer identity is not verified
                    </p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </Panel>
    );
  };

  // Focus Mode View
  if (focusedMission) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-3xl space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
            <EyeOff className="h-4 w-4 text-blue-600" />
            <span>Focus mode active · Everything else is tucked away so you can ship this sample</span>
          </div>
          <button
            type="button"
            onClick={() => setFocusMissionId(null)}
            className="text-xs font-extrabold text-blue-700 underline underline-offset-2 hover:text-blue-950"
          >
            Back to Proof Arena
          </button>
        </div>
        {renderMissionForm(focusedMission, true)}
      </motion.div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="03 · Build evidence"
          title="Proof Arena"
          description="Ship a small, role-aligned work sample, invite an anonymous reviewer, then use rubric feedback to improve and rematch."
        />
        {workspace && totalCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('queue')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  viewMode === 'queue' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" /> Mission queue
              </button>
            </div>
            {recommendedMission && (
              <button
                type="button"
                onClick={() => setFocusMissionId(recommendedMission.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800"
              >
                <Maximize2 className="h-3.5 w-3.5" /> Focus on next mission
              </button>
            )}
          </div>
        )}
      </div>

      {workspace && totalCount > 0 && (
        <Panel className="border-blue-100 bg-gradient-to-r from-white via-blue-50/40 to-cyan-50/40 p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <ProgressRing
                completed={submittedCount}
                total={totalCount}
                size={64}
                strokeWidth={6}
                trackColor="#DBEAFE"
                progressColor="#10B981"
                labelClassName="text-slate-900"
                sublabel="done"
              />
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700">
                  Your mission momentum
                </p>
                <p className="mt-0.5 font-display text-lg font-black text-slate-900">
                  {submittedCount === 0
                    ? `0 of ${totalCount} completed — pick one to start`
                    : `${submittedCount} of ${totalCount} missions proven`}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {remainingHours > 0
                    ? `~${remainingHours}h remaining · Gentle plan: ~${suggestedWeeks} week${suggestedWeeks === 1 ? '' : 's'} at ${weeklyHours}h/week.`
                    : 'Every active mission has submitted evidence — great consistency!'}
                </p>
              </div>
            </div>
            {recommendedMission && (
              <button
                type="button"
                onClick={() => setFocusMissionId(recommendedMission.id)}
                className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-extrabold text-blue-800 shadow-xs transition hover:bg-blue-50"
              >
                <Rocket className="h-4 w-4 text-blue-600" />
                Best next: {recommendedMission.title}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </Panel>
      )}

      {workspace && totalCount > 0 && submittedCount === 0 && (
        <EmptyFirstStepBanner
          totalMissions={totalCount}
          completedMissions={0}
          nextMissionTitle={recommendedMission?.title}
          onStartFirst={() => recommendedMission && setFocusMissionId(recommendedMission.id)}
        />
      )}

      {workspace && totalCount > 0 && (
        <AnimatePresence mode="wait">
          {viewMode === 'queue' ? (
            <motion.div
              key="queue-view"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
            >
              <Panel className="p-5 md:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-black text-slate-900">
                      Priority mission queue
                    </h3>
                    <p className="text-xs text-slate-500">
                      Drag rows or use the arrows to set your build order. Mark one as in progress or open Focus mode.
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600">
                    {openMissionsList.length} open · {submittedCount} done
                  </span>
                </div>
                <div className="space-y-2.5">
                  {orderedMissions.map((mission, idx) => {
                    const isDone = mission.status === 'submitted';
                    const isInProg = !isDone && inProgressIds.includes(mission.id);
                    const impact = getMissionImpact(mission);
                    return (
                      <div
                        key={mission.id}
                        draggable
                        onDragStart={() => setDraggedId(mission.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropOn(mission.id)}
                        onDragEnd={() => setDraggedId(null)}
                        className={`flex flex-col gap-3 rounded-2xl border p-3.5 transition sm:flex-row sm:items-center sm:justify-between ${
                          draggedId === mission.id
                            ? 'border-blue-400 bg-blue-50/70 opacity-75'
                            : isDone
                            ? 'border-emerald-200 bg-emerald-50/35'
                            : isInProg
                            ? 'border-blue-200 bg-blue-50/40'
                            : 'border-slate-200 bg-white hover:border-blue-200'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="cursor-grab text-slate-400 hover:text-slate-600" title="Drag to reorder">
                            <GripVertical className="h-4 w-4" />
                          </span>
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-slate-100 text-[10px] font-black text-slate-600">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className={`truncate text-sm font-extrabold ${isDone ? 'text-emerald-900 line-through' : 'text-slate-900'}`}>
                                {mission.title}
                              </p>
                              <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${impact.badgeClass}`}>
                                {impact.label}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {mission.skill} · ~{mission.estimatedHours}h · {isDone ? 'Submitted' : isInProg ? 'In progress' : 'Planned'}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveMission(mission.id, -1)}
                            disabled={idx === 0}
                            aria-label={`Move ${mission.title} up`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveMission(mission.id, 1)}
                            disabled={idx === orderedMissions.length - 1}
                            aria-label={`Move ${mission.title} down`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          {!isDone && (
                            <button
                              type="button"
                              onClick={() => onToggleInProgress(mission.id)}
                              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
                                isInProg
                                  ? 'border-blue-300 bg-blue-100 text-blue-800'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200'
                              }`}
                            >
                              {isInProg ? 'In progress' : 'Start'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setFocusMissionId(mission.id)}
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-800"
                          >
                            {isDone ? 'View' : 'Focus'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            </motion.div>
          ) : (
            <motion.div
              key="cards-view"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="grid gap-5 xl:grid-cols-2"
            >
              {orderedMissions.map((mission) => renderMissionForm(mission, false))}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {!workspace && (
        <Panel className="border-blue-100 bg-gradient-to-br from-blue-50/50 via-white to-cyan-50/50 p-7 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-blue-600" />
          <h3 className="mt-3 font-display text-lg font-black text-slate-900">
            Ready to build role-aligned proof?
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-xs leading-5 text-slate-600">
            Map a target role description first to generate tailored missions, or add one of the curated practice briefs below right away.
          </p>
          <button
            type="button"
            onClick={() => onSelectTab('map')}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
          >
            Map a target role <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </Panel>
      )}

      <div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-cyan-700">
              Open practice briefs
            </p>
            <h3 className="mt-1 font-display text-xl font-black text-slate-900">
              Community-style missions
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">
            Curated practice scenarios; no employer sponsorship implied
          </span>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {(data?.openMissions || []).map((brief) => {
            const alreadyAdded = Boolean(
              (workspace?.missions || []).some((m) => m.id === `mission-${brief.id}`)
            );
            return (
              <Panel
                key={brief.id}
                className="p-5 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-200 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-[10px] font-bold text-cyan-800">
                    {brief.area}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    ~{brief.hours}h · practice brief
                  </span>
                </div>
                <h4 className="mt-3 font-display text-base font-black text-slate-900">
                  {brief.title}
                </h4>
                <p className="mt-2 text-xs leading-5 text-slate-600">{brief.brief}</p>
                <p className="mt-2.5 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-700">
                  <strong>Output:</strong> {brief.output}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {brief.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-600"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onStartBrief(brief.id)}
                  disabled={busy || alreadyAdded}
                  className="mt-4 inline-flex items-center gap-2 text-xs font-extrabold text-cyan-800 transition hover:text-cyan-950 disabled:opacity-50"
                >
                  {alreadyAdded ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Added to your missions
                    </>
                  ) : (
                    <>
                      Add to my missions <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </Panel>
            );
          })}
        </div>
      </div>
    </div>
  );
};
