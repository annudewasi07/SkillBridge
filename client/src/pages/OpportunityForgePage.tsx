import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, LoaderCircle, LockKeyhole, RefreshCw } from 'lucide-react';
import {
  analyzeOpportunity,
  compareOpportunityPaths,
  createMissionReviewLink,
  deleteOpportunityOutcomes,
  deleteOpportunityWorkspace,
  getOpportunityForge,
  getProofPassportLink,
  OpportunityForgeData,
  OpportunityWorkspace,
  ProofMission,
  revokeProofPassport,
  shareProofPassport,
  startOpenMission,
  submitOpportunityOutcome,
  submitProofMission,
  submitRoleSimulation,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  EvidenceFilter,
  ForgeLocalState,
  ForgeTab,
  getEffectiveEvidenceState,
  loadForgeLocalState,
  Notice,
  saveForgeLocalState,
} from '../components/opportunity/forgeTypes';
import { ForgeHeaderAndNav } from '../components/opportunity/ForgeHeaderAndNav';
import { OpportunityMapTab } from '../components/opportunity/OpportunityMapTab';
import { ProofArenaTab } from '../components/opportunity/ProofArenaTab';
import { EvidenceGraphTab } from '../components/opportunity/EvidenceGraphTab';
import { ProofPassportTab } from '../components/opportunity/ProofPassportTab';
import {
  OutcomeLoopTab,
  RoleSimulationTab,
  SkillRadarTab,
  TimeMachineTab,
} from '../components/opportunity/ForgeInsightTabs';

class ForgeErrorBoundary extends React.Component<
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
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('[OpportunityForge ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-2xl rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
          <h2 className="mt-3 font-display text-xl font-black text-slate-900">
            Something went wrong loading Opportunity Forge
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
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const OpportunityForgePage: React.FC = () => {
  const { setCurrentView } = useAuth();
  const [data, setData] = useState<OpportunityForgeData | null>(null);
  const [workspace, setWorkspace] = useState<OpportunityWorkspace | null>(null);
  const [tab, setTab] = useState<ForgeTab>('map');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [weeklyHours, setWeeklyHours] = useState(5);
  const [proofForms, setProofForms] = useState<
    Record<string, { proofUrl: string; reflection: string }>
  >({});

  const [simulationId, setSimulationId] = useState('');
  const [simulationAnswer, setSimulationAnswer] = useState('');
  const [simulationResult, setSimulationResult] = useState<
    Awaited<ReturnType<typeof submitRoleSimulation>> | null
  >(null);

  const [roleInputs, setRoleInputs] = useState([
    { title: 'Role A', description: '' },
    { title: 'Role B', description: '' },
  ]);
  const [comparison, setComparison] = useState<
    Awaited<ReturnType<typeof compareOpportunityPaths>> | null
  >(null);

  const [passportUrl, setPassportUrl] = useState('');
  const [passportExpiresAt, setPassportExpiresAt] = useState('');
  const [shareConsent, setShareConsent] = useState(false);
  const [reviewLinks, setReviewLinks] = useState<Record<string, string>>({});

  const [outcomeFamily, setOutcomeFamily] = useState('Software engineering');
  const [outcomeSignal, setOutcomeSignal] = useState('interview');
  const [outcomeConsent, setOutcomeConsent] = useState(false);

  const [graphQuery, setGraphQuery] = useState('');
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [evidenceFilter, setEvidenceFilter] = useState<EvidenceFilter>('all');

  // Lightweight client-persisted Opportunity Forge workflow state
  const [localState, setLocalState] = useState<ForgeLocalState>({
    inProgressIds: [],
    missionOrder: [],
    privateReflections: {},
  });
  const [focusMissionId, setFocusMissionId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getOpportunityForge().then((result) => {
      if (!active) return;
      if (result) {
        setData(result);
        setWorkspace(result.workspace);
        setShowRoleForm(!result.workspace);
        setWeeklyHours(result.workspace?.weeklyHours || 5);
        setJobTitle(result.workspace?.opportunity?.title || '');
        setJobDescription(result.workspace?.opportunity?.description || '');
        if (result.workspace) {
          setLocalState(loadForgeLocalState(result.workspace.opportunity?.title));
          const initialForms: Record<string, { proofUrl: string; reflection: string }> = {};
          (result.workspace.missions || []).forEach((m) => {
            initialForms[m.id] = { proofUrl: m.proofUrl || '', reflection: m.reflection || '' };
          });
          setProofForms(initialForms);
        }
        if (Array.isArray(result.simulations) && result.simulations.length) {
          setSimulationId(result.simulations[0].id);
        }
        getProofPassportLink().then((share) => {
          if (active && share?.active && share.url) {
            setPassportUrl(share.url);
            setPassportExpiresAt(share.expiresAt || '');
          }
        });
      } else {
        setNotice({
          kind: 'error',
          text: 'Could not load Opportunity Forge. Check the server connection and try again.',
        });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const updateLocalState = (updater: (prev: ForgeLocalState) => ForgeLocalState) => {
    setLocalState((prev) => {
      const next = updater(prev);
      saveForgeLocalState(workspace?.opportunity?.title, next);
      return next;
    });
  };

  const applyWorkspace = (next: OpportunityWorkspace) => {
    setWorkspace(next);
    setData((current) => (current ? { ...current, workspace: next } : current));
    setProofForms((current) => {
      const merged = { ...current };
      (next.missions || []).forEach((mission) => {
        if (!merged[mission.id]) {
          merged[mission.id] = {
            proofUrl: mission.proofUrl || '',
            reflection: mission.reflection || '',
          };
        }
      });
      return merged;
    });
  };

  const currentSimulation =
    (data?.simulations || []).find((item) => item.id === simulationId) ||
    (data?.simulations || [])[0];

  const effectiveStates = useMemo(
    () =>
      (workspace?.evidence || []).map((item) =>
        getEffectiveEvidenceState(item, workspace, localState.inProgressIds)
      ),
    [workspace, localState.inProgressIds]
  );

  const provenCount = effectiveStates.filter(
    (s) => s === 'project-evidence' || s === 'submitted-proof'
  ).length;
  const inProgressCount = effectiveStates.filter((s) => s === 'in-progress').length;
  const profileClaimCount = effectiveStates.filter((s) => s === 'profile-claim').length;
  const gapCount = effectiveStates.filter((s) => s === 'gap').length;

  const submittedMissionsCount = (workspace?.missions || []).filter(
    (m) => m.status === 'submitted'
  ).length;
  const totalMissionsCount = (workspace?.missions || []).length;
  const remainingHours = (workspace?.missions || [])
    .filter((m) => m.status !== 'submitted')
    .reduce((sum, m) => sum + (m.estimatedHours || 0), 0);

  const recurringPatterns = useMemo(() => {
    const counts = new Map<string, number>();
    (workspace?.simulations || []).forEach((item) =>
      (item.patternsToPractice || []).forEach((pattern) =>
        counts.set(pattern, (counts.get(pattern) || 0) + 1)
      )
    );
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [workspace]);

  const savedJobSignals = useMemo(
    () => workspace?.savedJobSignals || [],
    [workspace?.savedJobSignals]
  );

  const skillRadar = useMemo(() => {
    const bySkill = new Map<
      string,
      { key: string; skill: string; roles: number; latest: string; mentions: number }
    >();
    savedJobSignals.forEach((role) =>
      role.skills.forEach((item) => {
        const current = bySkill.get(item.key) || {
          key: item.key,
          skill: item.skill,
          roles: 0,
          latest: role.observedAt,
          mentions: 0,
        };
        current.roles += 1;
        current.mentions += item.mentions;
        if (new Date(role.observedAt) > new Date(current.latest)) current.latest = role.observedAt;
        bySkill.set(item.key, current);
      })
    );
    return [...bySkill.values()]
      .sort((a, b) => b.roles - a.roles || b.mentions - a.mentions)
      .slice(0, 12);
  }, [savedJobSignals]);

  const handleAnalyze = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    const result = await analyzeOpportunity({ title: jobTitle, description: jobDescription, weeklyHours });
    if (result?.success && result.workspace) {
      applyWorkspace(result.workspace);
      setLocalState(loadForgeLocalState(result.workspace.opportunity?.title));
      setShowRoleForm(false);
      setTab('map');
      setNotice({
        kind: 'success',
        text: 'Opportunity mapped. The analysis uses only the job description and evidence available in your account.',
      });
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not analyze this job description.' });
    }
    setBusy(false);
  };

  const handleStartBrief = async (missionId: string) => {
    setBusy(true);
    setNotice(null);
    const result = await startOpenMission(missionId);
    if (result?.success) {
      applyWorkspace(result.workspace);
      setNotice({
        kind: 'success',
        text: result.message || 'Practice brief added to your mission list.',
      });
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not add that practice brief.' });
    }
    setBusy(false);
  };

  const handleSubmitProof = async (mission: ProofMission): Promise<boolean> => {
    const form = proofForms[mission.id] || { proofUrl: '', reflection: '' };
    setBusy(true);
    setNotice(null);
    const result = await submitProofMission(mission.id, form);
    if (result?.success) {
      applyWorkspace(result.workspace);
      updateLocalState((prev) => ({
        ...prev,
        inProgressIds: prev.inProgressIds.filter((id) => id !== mission.id),
      }));
      setNotice({ kind: 'success', text: result.message });
      setBusy(false);
      return true;
    }
    setNotice({ kind: 'error', text: result?.error || 'Could not save the evidence.' });
    setBusy(false);
    return false;
  };

  const handleReviewLink = async (mission: ProofMission) => {
    setBusy(true);
    setNotice(null);
    const result = await createMissionReviewLink(mission.id);
    if (result?.success) {
      const url = new URL(result.url, window.location.origin).toString();
      setReviewLinks((current) => ({ ...current, [mission.id]: url }));
      const refreshed = await getOpportunityForge();
      if (refreshed?.workspace) applyWorkspace(refreshed.workspace);
      setNotice({
        kind: 'success',
        text: 'One-time anonymous review link created. It expires in 14 days.',
      });
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not create a review link.' });
    }
    setBusy(false);
  };

  const handleOutcomeSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    const result = await submitOpportunityOutcome({
      roleFamily: outcomeFamily,
      signal: outcomeSignal,
      consent: outcomeConsent,
    });
    if (result?.success) {
      const refreshed = await getOpportunityForge();
      if (refreshed) {
        setData(refreshed);
        setWorkspace(refreshed.workspace);
      }
      setOutcomeConsent(false);
      setNotice({
        kind: 'success',
        text: 'Your signal is saved. Cohort patterns appear only after 10 distinct students contribute to the same group.',
      });
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not save your outcome signal.' });
    }
    setBusy(false);
  };

  const handleDeleteOutcomes = async () => {
    setBusy(true);
    setNotice(null);
    const result = await deleteOpportunityOutcomes();
    if (result?.success) {
      const refreshed = await getOpportunityForge();
      if (refreshed) {
        setData(refreshed);
        setWorkspace(refreshed.workspace);
      }
      setNotice({ kind: 'success', text: 'Your outcome signals have been removed.' });
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not remove your outcome signals.' });
    }
    setBusy(false);
  };

  const handleSimulation = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!currentSimulation) return;
    setBusy(true);
    setNotice(null);
    setSimulationResult(null);
    const result = await submitRoleSimulation(currentSimulation.id, simulationAnswer);
    if (result?.success) {
      setSimulationResult(result);
      const nextWorkspace: OpportunityWorkspace = {
        opportunity: workspace?.opportunity || {
          title: 'Role practice',
          description: '',
          analyzedAt: new Date().toISOString(),
          source: 'role simulation practice',
        },
        requirements: workspace?.requirements || [],
        evidence: workspace?.evidence || [],
        missions: workspace?.missions || [],
        simulations: [result.result, ...(workspace?.simulations || [])],
        weeklyHours: workspace?.weeklyHours || weeklyHours,
        timeMachine: workspace?.timeMachine || {
          estimatedProofHours: 0,
          estimatedWeeks: 0,
          confidence: 'planning estimate; actual time varies',
        },
      };
      setWorkspace(nextWorkspace);
      setData((current) => (current ? { ...current, workspace: nextWorkspace } : current));
      setNotice({
        kind: 'success',
        text: 'Practice review complete. The checklist looks for evidence in your response; it is not a hiring score.',
      });
      setSimulationAnswer('');
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not review the response.' });
    }
    setBusy(false);
  };

  const handleCompare = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    setComparison(null);
    const result = await compareOpportunityPaths(roleInputs, weeklyHours);
    if (result?.success) {
      setComparison(result);
      setNotice({
        kind: 'success',
        text: 'Role paths compared using the job descriptions you provided.',
      });
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not compare these roles.' });
    }
    setBusy(false);
  };

  const handleShare = async () => {
    setBusy(true);
    setNotice(null);
    const result = await shareProofPassport();
    if (result?.success) {
      setPassportUrl(result.url);
      setPassportExpiresAt(result.expiresAt);
      setNotice({
        kind: 'success',
        text: 'A public proof link is active. You can revoke it at any time.',
      });
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not create a proof link.' });
    }
    setBusy(false);
  };

  const handleRevoke = async () => {
    setBusy(true);
    setNotice(null);
    const result = await revokeProofPassport();
    if (result?.success) {
      setPassportUrl('');
      setPassportExpiresAt('');
      setShareConsent(false);
      setNotice({
        kind: 'success',
        text: result.revoked ? 'Public link revoked.' : 'There was no active public link.',
      });
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not revoke the link.' });
    }
    setBusy(false);
  };

  const handleDeleteWorkspace = async () => {
    if (
      !window.confirm(
        'Delete your saved job description, evidence map, missions, simulations, and public proof link? This cannot be undone.'
      )
    ) {
      return;
    }
    setBusy(true);
    setNotice(null);
    const result = await deleteOpportunityWorkspace();
    if (result?.success) {
      setWorkspace(null);
      setData((current) => (current ? { ...current, workspace: null } : current));
      setShowRoleForm(true);
      setJobTitle('');
      setJobDescription('');
      setPassportUrl('');
      setPassportExpiresAt('');
      setShareConsent(false);
      setFocusMissionId(null);
      setLocalState({ inProgressIds: [], missionOrder: [], privateReflections: {} });
      setNotice({
        kind: 'success',
        text: 'Your Opportunity Forge workspace and public proof link have been deleted.',
      });
    } else {
      setNotice({ kind: 'error', text: result?.error || 'Could not delete the workspace.' });
    }
    setBusy(false);
  };

  const updateProofField = (
    missionId: string,
    field: 'proofUrl' | 'reflection',
    value: string
  ) => {
    setProofForms((current) => ({
      ...current,
      [missionId]: {
        proofUrl: current[missionId]?.proofUrl || '',
        reflection: current[missionId]?.reflection || '',
        [field]: value,
      },
    }));
  };

  const handleToggleInProgress = (missionId: string) => {
    updateLocalState((prev) => {
      const exists = prev.inProgressIds.includes(missionId);
      return {
        ...prev,
        inProgressIds: exists
          ? prev.inProgressIds.filter((id) => id !== missionId)
          : [...prev.inProgressIds, missionId],
      };
    });
  };

  const handleStartMissionFocus = (missionId: string) => {
    updateLocalState((prev) => ({
      ...prev,
      inProgressIds: prev.inProgressIds.includes(missionId)
        ? prev.inProgressIds
        : [...prev.inProgressIds, missionId],
    }));
    setFocusMissionId(missionId);
    setTab('missions');
  };

  const openConnectedModule = (view: 'resume' | 'mockinterview') => {
    if (workspace) {
      try {
        sessionStorage.setItem(
          'pathfinder_opportunity_context',
          JSON.stringify({
            title: workspace.opportunity?.title || 'Target opportunity',
            keywords: (workspace.requirements || []).map((item) => item.skill),
            source: 'Opportunity Forge',
          })
        );
      } catch {
        // Ignore storage error
      }
    }
    setCurrentView(view);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 pb-20" role="status" aria-live="polite">
        <div className="h-56 animate-pulse rounded-[2rem] bg-gradient-to-br from-[#0b1b43]/90 via-[#143b78]/90 to-[#1769aa]/90 p-8" />
        <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-blue-100 bg-white py-5 text-sm font-semibold text-slate-600 shadow-xs">
          <LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />
          Loading your Opportunity Forge workspace…
        </div>
      </div>
    );
  }

  return (
    <ForgeErrorBoundary onReset={() => setTab('map')}>
      <div className="mx-auto max-w-7xl space-y-6 pb-28">
        <ForgeHeaderAndNav
          workspace={workspace}
          tab={tab}
          onSelectTab={(nextTab) => {
            if (nextTab !== 'missions') setFocusMissionId(null);
            setTab(nextTab);
          }}
          notice={notice}
          provenCount={provenCount}
          inProgressCount={inProgressCount}
          profileClaimCount={profileClaimCount}
          gapCount={gapCount}
          totalRequirements={(workspace?.evidence || []).length}
          submittedMissionsCount={submittedMissionsCount}
          totalMissionsCount={totalMissionsCount}
          remainingHours={remainingHours}
        />

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          {tab === 'map' && (
            <OpportunityMapTab
              workspace={workspace}
              busy={busy}
              showRoleForm={showRoleForm}
              setShowRoleForm={setShowRoleForm}
              jobTitle={jobTitle}
              setJobTitle={setJobTitle}
              jobDescription={jobDescription}
              setJobDescription={setJobDescription}
              weeklyHours={weeklyHours}
              setWeeklyHours={setWeeklyHours}
              evidenceFilter={evidenceFilter}
              setEvidenceFilter={setEvidenceFilter}
              inProgressIds={localState.inProgressIds}
              onToggleInProgress={handleToggleInProgress}
              onAnalyze={handleAnalyze}
              onSelectTab={setTab}
              onStartMissionFocus={handleStartMissionFocus}
              onOpenConnectedModule={openConnectedModule}
            />
          )}

          {tab === 'missions' && (
            <ProofArenaTab
              data={data}
              workspace={workspace}
              busy={busy}
              proofForms={proofForms}
              onUpdateProofField={updateProofField}
              reviewLinks={reviewLinks}
              inProgressIds={localState.inProgressIds}
              missionOrder={localState.missionOrder}
              privateReflections={localState.privateReflections}
              focusMissionId={focusMissionId}
              setFocusMissionId={setFocusMissionId}
              onToggleInProgress={handleToggleInProgress}
              onReorderMissions={(nextOrder) =>
                updateLocalState((prev) => ({ ...prev, missionOrder: nextOrder }))
              }
              onUpdatePrivateReflection={(missionId, value) =>
                updateLocalState((prev) => ({
                  ...prev,
                  privateReflections: { ...prev.privateReflections, [missionId]: value },
                }))
              }
              onSubmitProof={handleSubmitProof}
              onCreateReviewLink={handleReviewLink}
              onStartBrief={handleStartBrief}
              onCopySuccess={(text) => setNotice({ kind: 'success', text })}
              onCopyError={(text) => setNotice({ kind: 'error', text })}
              onSelectTab={setTab}
            />
          )}

          {tab === 'graph' && (
            <EvidenceGraphTab
              workspace={workspace}
              graphQuery={graphQuery}
              setGraphQuery={setGraphQuery}
              inProgressIds={localState.inProgressIds}
              onStartMissionFocus={handleStartMissionFocus}
              onSelectTab={setTab}
            />
          )}

          {tab === 'radar' && (
            <SkillRadarTab
              savedJobSignals={savedJobSignals}
              skillRadar={skillRadar}
              onSelectTab={setTab}
            />
          )}

          {tab === 'outcomes' && (
            <OutcomeLoopTab
              data={data}
              workspace={workspace}
              busy={busy}
              outcomeFamily={outcomeFamily}
              setOutcomeFamily={setOutcomeFamily}
              outcomeSignal={outcomeSignal}
              setOutcomeSignal={setOutcomeSignal}
              outcomeConsent={outcomeConsent}
              setOutcomeConsent={setOutcomeConsent}
              onSubmit={handleOutcomeSubmit}
              onDelete={handleDeleteOutcomes}
            />
          )}

          {tab === 'simulation' && (
            <RoleSimulationTab
              data={data}
              busy={busy}
              currentSimulation={currentSimulation}
              setSimulationId={setSimulationId}
              simulationAnswer={simulationAnswer}
              setSimulationAnswer={setSimulationAnswer}
              simulationResult={simulationResult}
              setSimulationResult={setSimulationResult}
              recurringPatterns={recurringPatterns}
              onSubmit={handleSimulation}
            />
          )}

          {tab === 'time' && (
            <TimeMachineTab
              busy={busy}
              weeklyHours={weeklyHours}
              setWeeklyHours={setWeeklyHours}
              roleInputs={roleInputs}
              setRoleInputs={setRoleInputs}
              comparison={comparison}
              onCompare={handleCompare}
              onUseRole={(title, description) => {
                setJobTitle(title);
                if (description) setJobDescription(description);
                setShowRoleForm(true);
                setTab('map');
              }}
            />
          )}

          {tab === 'passport' && (
            <ProofPassportTab
              workspace={workspace}
              busy={busy}
              inProgressIds={localState.inProgressIds}
              shareConsent={shareConsent}
              setShareConsent={setShareConsent}
              passportUrl={passportUrl}
              passportExpiresAt={passportExpiresAt}
              onShare={handleShare}
              onRevoke={handleRevoke}
              onDeleteWorkspace={handleDeleteWorkspace}
              onCopySuccess={(text) => setNotice({ kind: 'success', text })}
              onCopyError={(text) => setNotice({ kind: 'error', text })}
              onSelectTab={setTab}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <footer className="flex flex-col gap-2 border-t border-slate-200 pt-4 text-[11px] leading-5 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span>Opportunity analysis is based on text and account records you provide.</span>
        <span className="inline-flex items-center gap-1.5">
          <LockKeyhole className="h-3.5 w-3.5" /> Student workspace; public sharing requires your action
        </span>
      </footer>
      </div>
    </ForgeErrorBoundary>
  );
};
