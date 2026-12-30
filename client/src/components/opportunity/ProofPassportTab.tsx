import React, { useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  LoaderCircle,
  LockKeyhole,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { OpportunityWorkspace } from '../../services/api';
import {
  EffectiveEvidenceState,
  effectiveStateMeta,
  ForgeTab,
  getEffectiveEvidenceState,
  Panel,
  ProgressRing,
  SectionHeading,
  SegmentedProgressBar,
} from './forgeTypes';

export const ProofPassportTab: React.FC<{
  workspace: OpportunityWorkspace | null;
  busy: boolean;
  inProgressIds: string[];
  shareConsent: boolean;
  setShareConsent: (val: boolean) => void;
  passportUrl: string;
  passportExpiresAt: string;
  onShare: () => void;
  onRevoke: () => void;
  onDeleteWorkspace: () => void;
  onCopySuccess: (msg: string) => void;
  onCopyError: (msg: string) => void;
  onSelectTab: (tab: ForgeTab) => void;
}> = ({
  workspace,
  busy,
  inProgressIds,
  shareConsent,
  setShareConsent,
  passportUrl,
  passportExpiresAt,
  onShare,
  onRevoke,
  onDeleteWorkspace,
  onCopySuccess,
  onCopyError,
  onSelectTab,
}) => {
  const [previewPublic, setPreviewPublic] = useState(false);

  const evidenceList = workspace?.evidence || [];
  const submittedMissions = (workspace?.missions || []).filter((m) => m.status === 'submitted');

  const states = evidenceList.map((item) => ({
    item,
    state: getEffectiveEvidenceState(item, workspace, inProgressIds),
  }));

  const provenSkillsCount = states.filter(
    (s) => s.state === 'project-evidence' || s.state === 'submitted-proof'
  ).length;
  const inProgressCount = states.filter((s) => s.state === 'in-progress').length;
  const claimCount = states.filter((s) => s.state === 'profile-claim').length;
  const gapCount = states.filter((s) => s.state === 'gap').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="06 · Share your work"
          title="Proof passport"
          description="Create a clean, honest snapshot of role requirements and the work samples you chose to submit. Partial progress still tells a clear story."
        />
        {workspace && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setPreviewPublic(false)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                !previewPublic ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Manage & share
            </button>
            <button
              type="button"
              onClick={() => setPreviewPublic(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                previewPublic ? 'bg-blue-700 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-3.5 w-3.5" /> Public page preview
            </button>
          </div>
        )}
      </div>

      {!workspace ? (
        <Panel className="border-blue-100 bg-gradient-to-br from-blue-50/50 via-white to-cyan-50/40 p-8 text-center">
          <BadgeCheck className="mx-auto h-8 w-8 text-blue-600" />
          <h3 className="mt-3 font-display text-lg font-black text-slate-900">
            Your Proof Passport builds as you go
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-600">
            Map a target role first. Even before all skills are proven, your passport tracks partial progress clearly and lets you share work samples whenever you choose.
          </p>
          <button
            type="button"
            onClick={() => onSelectTab('map')}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
          >
            Map a target role <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </Panel>
      ) : previewPublic ? (
        /* Clean Public Page Preview Mode mirroring PublicProofPassport.tsx */
        <div className="rounded-3xl bg-slate-950 p-5 sm:p-8 shadow-xl">
          <div className="mx-auto max-w-3xl">
            <div className="mb-4 flex items-center justify-between gap-3 text-white">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-500">
                  <BadgeCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-black">SkillBridge</p>
                  <p className="text-[10px] text-slate-400">Public proof passport preview</p>
                </div>
              </div>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold text-cyan-200">
                Preview mode · Private info hidden
              </span>
            </div>

            <article className="overflow-hidden rounded-3xl bg-white shadow-2xl">
              <div className="bg-gradient-to-r from-[#0b1b43] via-[#143b78] to-cyan-700 p-7 text-white sm:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-cyan-100">
                      <ShieldCheck className="h-4 w-4" /> Evidence snapshot
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-black tracking-tight sm:text-3xl">
                      {workspace.opportunity?.title || 'Target opportunity'}
                    </h2>
                    <p className="mt-1.5 text-xs text-blue-100">
                      Preview · Student-provided job description and evidence submissions
                    </p>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                    <ProgressRing
                      completed={provenSkillsCount}
                      total={Math.max(1, evidenceList.length)}
                      size={56}
                      strokeWidth={6}
                      trackColor="rgba(255,255,255,0.2)"
                      progressColor="#34d399"
                    />
                    <div className="text-xs">
                      <p className="font-black text-white">
                        {provenSkillsCount} of {evidenceList.length}
                      </p>
                      <p className="text-[10px] text-blue-100">skills with proof</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6 p-6 sm:p-8">
                <section>
                  <h3 className="text-base font-black text-slate-900">
                    Role requirements and evidence status
                  </h3>
                  <div className="mt-3 space-y-2">
                    {states.map(({ item, state }) => {
                      const meta = effectiveStateMeta[state as EffectiveEvidenceState];
                      return (
                        <div key={item.key} className="rounded-xl border border-slate-200 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-bold text-slate-900">{item.skill}</p>
                            <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.pillClass}`}>
                              {meta.label}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-5 text-slate-500">{item.note}</p>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section>
                  <h3 className="flex items-center gap-2 text-base font-black text-slate-900">
                    <FileCheck2 className="h-4 w-4 text-blue-700" /> Submitted work samples ({submittedMissions.length})
                  </h3>
                  {submittedMissions.length ? (
                    <div className="mt-3 space-y-2">
                      {submittedMissions.map((proof) => (
                        <div
                          key={proof.id}
                          className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <p className="text-sm font-bold text-slate-900">{proof.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {proof.skill} · {proof.evidenceStatus}
                            </p>
                          </div>
                          {proof.proofUrl && (
                            <a
                              href={proof.proofUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700"
                            >
                              Open work <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      No work samples submitted yet — partial skill states are still displayed clearly.
                    </p>
                  )}
                </section>

                <div className="rounded-xl bg-amber-50 p-4 text-xs leading-5 text-amber-900">
                  This passport shows student-provided information. SkillBridge has not independently verified links or certified skills. Full job description text, email, and private reflections are never included.
                </div>
              </div>
            </article>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <Panel className="p-5 md:p-7">
            {/* Credential Card */}
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-slate-50/70 to-blue-50/40 shadow-sm">
              <div className="bg-gradient-to-r from-[#0b1b43] via-[#143b78] to-[#1769aa] p-6 text-white">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-cyan-200">
                      SkillBridge evidence credential
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-black">
                      {workspace.opportunity?.title || 'Target opportunity'}
                    </h3>
                    <p className="mt-1 text-xs text-blue-100">
                      {provenSkillsCount} of {evidenceList.length} skills proven · {submittedMissions.length} work sample{submittedMissions.length === 1 ? '' : 's'} attached
                    </p>
                  </div>
                  <ProgressRing
                    completed={provenSkillsCount}
                    total={Math.max(1, evidenceList.length)}
                    size={72}
                    strokeWidth={7}
                    trackColor="rgba(255,255,255,0.2)"
                    progressColor="#34d399"
                    sublabel="proven"
                  />
                </div>
                <div className="mt-4">
                  <SegmentedProgressBar
                    height="h-2"
                    segments={[
                      { key: 'proven', label: 'Proven / project', count: provenSkillsCount, colorClass: 'bg-emerald-400' },
                      { key: 'inprog', label: 'In progress', count: inProgressCount, colorClass: 'bg-sky-400' },
                      { key: 'claim', label: 'Profile claim', count: claimCount, colorClass: 'bg-amber-300' },
                      { key: 'gap', label: 'Open', count: gapCount, colorClass: 'bg-white/25' },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-5 p-5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {states.map(({ item, state }) => {
                    const meta = effectiveStateMeta[state as EffectiveEvidenceState];
                    const Icon = meta.icon;
                    return (
                      <div
                        key={item.key}
                        className={`flex items-center justify-between gap-2 rounded-2xl border p-3 ${meta.cardTint}`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-slate-900">{item.skill}</p>
                          <p className="mt-0.5 text-[10px] text-slate-500">{meta.shortDesc}</p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold ${meta.pillClass}`}
                        >
                          <Icon className="h-3 w-3" />
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-slate-900">
                      Submitted work samples ({submittedMissions.length})
                    </p>
                    {submittedMissions.length === 0 && (
                      <button
                        type="button"
                        onClick={() => onSelectTab('missions')}
                        className="text-[11px] font-bold text-blue-700 hover:text-blue-900"
                      >
                        Add your first sample →
                      </button>
                    )}
                  </div>
                  {submittedMissions.length ? (
                    <ul className="mt-2.5 space-y-2">
                      {submittedMissions.map((mission) => (
                        <li
                          key={mission.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs"
                        >
                          <span className="font-bold text-slate-800">{mission.title}</span>
                          {mission.proofUrl ? (
                            <a
                              className="inline-flex shrink-0 items-center gap-1 font-bold text-blue-700 underline"
                              href={mission.proofUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Open work <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="shrink-0 text-slate-500">Reflection submitted</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-500">
                      Your passport is already valid for tracking partial progress—submit a mission in Proof Arena anytime to attach live links here.
                    </p>
                  )}
                </div>

                <p className="flex items-center gap-2 text-[11px] leading-4 text-amber-800">
                  <LockKeyhole className="h-3.5 w-3.5 shrink-0" />
                  Profile claims and submissions are labeled as student-provided until reviewed.
                </p>
              </div>
            </div>

            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 text-xs leading-5 text-slate-700 hover:bg-slate-50/70">
              <input
                type="checkbox"
                checked={shareConsent}
                onChange={(event) => setShareConsent(event.target.checked)}
                className="mt-1 accent-blue-700"
              />
              <span>
                I understand this creates a public link that anyone with the link can open. I have checked the work links and information included in the snapshot.
              </span>
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onShare}
                disabled={busy || !shareConsent}
                className="inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-50"
              >
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
                Create / refresh public link
              </button>
              <button
                type="button"
                onClick={() => setPreviewPublic(true)}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 hover:border-blue-200 hover:text-blue-800"
              >
                <Eye className="h-4 w-4" /> Preview public view
              </button>
            </div>

            {passportUrl && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-emerald-900">Active public link</p>
                  {passportExpiresAt && (
                    <span className="text-[11px] font-medium text-emerald-700">
                      Expires {new Date(passportExpiresAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    readOnly
                    value={passportUrl}
                    className="min-w-0 flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard
                        ?.writeText(passportUrl)
                        .then(() => onCopySuccess('Proof link copied.'))
                        .catch(() =>
                          onCopyError('Could not access the clipboard. Select and copy the link.')
                        )
                    }
                    className="rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100/40"
                  >
                    Copy link
                  </button>
                  <a
                    href={passportUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-white px-3.5 py-2 text-center text-xs font-bold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100/40"
                  >
                    Open live
                  </a>
                </div>
                <button
                  type="button"
                  onClick={onRevoke}
                  className="mt-2.5 text-xs font-bold text-rose-700 underline underline-offset-2"
                >
                  Revoke public link
                </button>
              </div>
            )}
          </Panel>

          <div className="space-y-4">
            <Panel className="p-5">
              <div className="flex gap-3">
                <div className="h-fit rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Consent and control</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    The public page contains skill evidence states and submitted work links. It does not show the full job description, student email, or private reflection text. Revoke the link here to disable access immediately.
                  </p>
                </div>
              </div>
            </Panel>
            <Panel className="p-5">
              <div className="flex gap-3">
                <div className="h-fit rounded-xl bg-amber-50 p-2.5 text-amber-700">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Evidence transparency</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    The passport distinguishes project records, student-submitted samples, profile claims, and evidence gaps. SkillBridge does not independently validate external links or certify skill mastery.
                  </p>
                </div>
              </div>
            </Panel>
            <Panel className="border-rose-100 bg-rose-50/40 p-5">
              <h3 className="text-sm font-black text-slate-900">Reset workspace</h3>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Permanently delete your saved role description, evidence map, missions, simulations, and revoke any public proof link.
              </p>
              <button
                type="button"
                onClick={onDeleteWorkspace}
                disabled={busy}
                className="mt-3 text-xs font-bold text-rose-700 underline underline-offset-2 hover:text-rose-900 disabled:opacity-50"
              >
                Delete this workspace and revoke its public link
              </button>
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
};
