import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Vault,
  Search,
  Plus,
  Filter,
  SortAsc,
  FileBadge,
  FolderGit2,
  Trophy,
  Briefcase,
  ClipboardCheck,
  MessageSquare,
  Sparkles,
  Code2,
  GraduationCap,
  Users,
  BookOpen,
  FileText,
  Award,
  Link2,
  Trash2,
  Edit3,
  X,
  ChevronRight,
  Eye,
  Upload,
  Target,
  UserCircle,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ExternalLink,
  Lightbulb,
  ListChecks,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SkillEvidenceItem,
  EvidenceCategory,
  EvidenceState,
  DocumentStatus,
  CareerEvidenceProfile,
  LinkedProjectRef,
  EVIDENCE_CATEGORIES,
  EVIDENCE_STATES,
  DOCUMENT_STATUSES,
  STORAGE_KEY,
  PROFILES_STORAGE_KEY,
  CATEGORY_FORM_SCHEMA,
  EvidenceFieldKey,
} from './types';
import { Project } from '../../types';
import { getSkillVaultItems, saveSkillVaultItems } from '../../services/api';

const CATEGORY_ICONS: Record<EvidenceCategory, React.ElementType> = {
  Certifications: FileBadge,
  Projects: FolderGit2,
  Achievements: Trophy,
  Experience: Briefcase,
  Assessments: ClipboardCheck,
  Interviews: MessageSquare,
  Skills: Sparkles,
  'Coding Profiles': Code2,
  Academic: GraduationCap,
  Workshops: Users,
  Publications: BookOpen,
  Recommendations: Award,
  'Portfolio Evidence': FileText,
};

const STATE_COLORS: Record<EvidenceState, string> = {
  Claimed: 'bg-slate-100 text-slate-700 border-slate-200',
  Practiced: 'bg-blue-50 text-blue-700 border-blue-200',
  Demonstrated: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Assessed: 'bg-amber-50 text-amber-700 border-amber-200',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Interview-Proven': 'bg-purple-50 text-purple-700 border-purple-200',
};

const STATUS_COLORS: Record<DocumentStatus, string> = {
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Pending Verification': 'bg-amber-50 text-amber-700 border-amber-200',
  'Self-Added': 'bg-slate-100 text-slate-600 border-slate-200',
  Expired: 'bg-rose-50 text-rose-700 border-rose-200',
  'Needs Review': 'bg-orange-50 text-orange-700 border-orange-200',
};

function loadVault(): SkillEvidenceItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

function saveVault(items: SkillEvidenceItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

function loadProfiles(): CareerEvidenceProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

function saveProfiles(profiles: CareerEvidenceProfile[]) {
  try {
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch {}
}

function uid() {
  return `ev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** AI helpers — only derive from existing fields; never invent achievements/tech/metrics */
function generateAiFromEvidence(item: SkillEvidenceItem): Partial<SkillEvidenceItem> {
  const skills = item.skills?.length
    ? item.skills
    : item.linkedProject?.skills || item.linkedProject?.techStack || [];
  const title = item.title;
  const desc = item.description || item.linkedProject?.description || '';
  const tech = item.linkedProject?.techStack || [];
  const milestones = item.linkedProject?.milestones || [];

  const aiSummary = [
    title,
    desc ? `— ${desc}` : '',
    skills.length ? ` Demonstrates: ${skills.join(', ')}.` : '',
    tech.length ? ` Stack: ${tech.join(', ')}.` : '',
  ]
    .filter(Boolean)
    .join('')
    .trim();

  const resumeBullets: string[] = [];
  if (item.linkedProject) {
    resumeBullets.push(
      `Built ${item.linkedProject.title} using ${tech.slice(0, 4).join(', ') || 'relevant technologies'}${
        skills.length ? `; applied ${skills.slice(0, 3).join(', ')}` : ''
      }.`
    );
    if (milestones.length) {
      resumeBullets.push(
        `Completed milestones including: ${milestones.slice(0, 2).join('; ')}.`
      );
    }
  } else if (item.category === 'Certifications' && item.issuer) {
    resumeBullets.push(
      `Earned ${title} from ${item.issuer}${item.issuedDate ? ` (${item.issuedDate})` : ''}${
        skills.length ? `; covers ${skills.slice(0, 3).join(', ')}` : ''
      }.`
    );
  } else if (desc) {
    resumeBullets.push(`${title}: ${desc.slice(0, 160)}${desc.length > 160 ? '…' : ''}`);
  }

  const interviewQuestions: string[] = [];
  if (item.linkedProject) {
    interviewQuestions.push(`Walk me through the architecture of ${item.linkedProject.title}.`);
    if (tech[0]) interviewQuestions.push(`Why did you choose ${tech[0]} for this project?`);
    if (milestones[0]) interviewQuestions.push(`What challenges did you face implementing: ${milestones[0]}?`);
  } else if (skills[0]) {
    interviewQuestions.push(`How have you applied ${skills[0]} in a real project or coursework?`);
  }

  const careerRelevance =
    skills.length || tech.length
      ? `Relevant for roles emphasizing ${[...new Set([...skills, ...tech])].slice(0, 5).join(', ')}.`
      : 'Add skills or link a project to surface role relevance.';

  return {
    aiSummary: aiSummary || undefined,
    resumeBullets: resumeBullets.length ? resumeBullets : undefined,
    interviewQuestions: interviewQuestions.length ? interviewQuestions : undefined,
    demonstratedSkills: skills.length ? [...new Set(skills)] : undefined,
    careerRelevance,
  };
}

interface SkillVaultProps {
  libraryProjects: Project[];
  /** When set, open add form pre-filled from this project */
  pendingProjectToAdd?: Project | null;
  onClearPendingProject?: () => void;
}

export const SkillVault: React.FC<SkillVaultProps> = ({
  libraryProjects,
  pendingProjectToAdd,
  onClearPendingProject,
}) => {
  const [items, setItems] = useState<SkillEvidenceItem[]>([]);
  const [profiles, setProfiles] = useState<CareerEvidenceProfile[]>([]);
  const [activeCategory, setActiveCategory] = useState<EvidenceCategory | 'All'>('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'state'>('newest');
  const [stateFilter, setStateFilter] = useState<EvidenceState | 'All'>('All');
  const [selected, setSelected] = useState<SkillEvidenceItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showProfileBuilder, setShowProfileBuilder] = useState(false);
  const [showJobRelevance, setShowJobRelevance] = useState(false);
  const [editItem, setEditItem] = useState<SkillEvidenceItem | null>(null);

  // Add form state
  const [formCategory, setFormCategory] = useState<EvidenceCategory>('Projects');
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formSkills, setFormSkills] = useState('');
  const [formState, setFormState] = useState<EvidenceState>('Demonstrated');
  const [formStatus, setFormStatus] = useState<DocumentStatus>('Self-Added');
  const [formIssuer, setFormIssuer] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formExpiry, setFormExpiry] = useState('');
  const [formCredId, setFormCredId] = useState('');
  const [formVerifyUrl, setFormVerifyUrl] = useState('');
  const [formFileName, setFormFileName] = useState('');
  const [formLinkedProjectId, setFormLinkedProjectId] = useState<string>('');
  const [formRole, setFormRole] = useState('');
  const [formOrg, setFormOrg] = useState('');

  // Career profile builder
  const [profileName, setProfileName] = useState('');
  const [profileSelectedIds, setProfileSelectedIds] = useState<string[]>([]);
  const [profileTargetRole, setProfileTargetRole] = useState('');

  // Job relevance
  const [targetRoleInput, setTargetRoleInput] = useState('');
  const [jobDescInput, setJobDescInput] = useState('');

  useEffect(() => {
    const localItems = loadVault();
    setItems(localItems);
    setProfiles(loadProfiles());
    let active = true;
    getSkillVaultItems().then((res) => {
      if (!active || !res?.success || !Array.isArray(res.items)) return;
      if (res.items.length > 0 && localItems.length === 0) {
        setItems(res.items);
      } else if (localItems.length > 0 && res.items.length === 0) {
        void saveSkillVaultItems(localItems);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    saveVault(items);
    if (items.length > 0) {
      void saveSkillVaultItems(items);
    }
  }, [items]);

  useEffect(() => {
    saveProfiles(profiles);
  }, [profiles]);

  // Open add flow when a project is pending from Project Library
  useEffect(() => {
    if (pendingProjectToAdd) {
      setFormCategory('Projects');
      setFormTitle(pendingProjectToAdd.title);
      setFormDesc(pendingProjectToAdd.description);
      setFormSkills(pendingProjectToAdd.skills.join(', '));
      setFormLinkedProjectId(pendingProjectToAdd.id);
      setFormState('Demonstrated');
      setFormStatus('Self-Added');
      setFormRole('Contributor');
      setShowAddModal(true);
      onClearPendingProject?.();
    }
  }, [pendingProjectToAdd, onClearPendingProject]);

  const persist = useCallback((next: SkillEvidenceItem[]) => {
    setItems(next);
  }, []);

  const filtered = useMemo(() => {
    let list = [...items];
    if (activeCategory !== 'All') {
      list = list.filter((i) => i.category === activeCategory);
    }
    if (stateFilter !== 'All') {
      list = list.filter((i) => i.evidenceState === stateFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description?.toLowerCase().includes(q) ||
          i.skills?.some((s) => s.toLowerCase().includes(q)) ||
          i.issuer?.toLowerCase().includes(q) ||
          i.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    } else if (sortBy === 'title') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      list.sort((a, b) => EVIDENCE_STATES.indexOf(b.evidenceState) - EVIDENCE_STATES.indexOf(a.evidenceState));
    }
    return list;
  }, [items, activeCategory, stateFilter, search, sortBy]);

  const skillAggregates = useMemo(() => {
    const map = new Map<string, { count: number; evidenceIds: string[]; maxState: EvidenceState }>();
    items.forEach((item) => {
      (item.demonstratedSkills || item.skills || []).forEach((sk) => {
        const key = sk.trim();
        if (!key) return;
        const prev = map.get(key) || { count: 0, evidenceIds: [], maxState: 'Claimed' as EvidenceState };
        prev.count += 1;
        prev.evidenceIds.push(item.id);
        if (EVIDENCE_STATES.indexOf(item.evidenceState) > EVIDENCE_STATES.indexOf(prev.maxState)) {
          prev.maxState = item.evidenceState;
        }
        map.set(key, prev);
      });
    });
    return Array.from(map.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.count - a.count);
  }, [items]);

  const activeSchema = CATEGORY_FORM_SCHEMA[formCategory];

  const fieldValues: Record<EvidenceFieldKey, string> = {
    role: formRole,
    organization: formOrg,
    issuer: formIssuer,
    credentialId: formCredId,
    issuedDate: formDate,
    expiryDate: formExpiry,
    verificationUrl: formVerifyUrl,
  };

  const fieldSetters: Record<EvidenceFieldKey, (v: string) => void> = {
    role: setFormRole,
    organization: setFormOrg,
    issuer: setFormIssuer,
    credentialId: setFormCredId,
    issuedDate: setFormDate,
    expiryDate: setFormExpiry,
    verificationUrl: setFormVerifyUrl,
  };

  const setFieldValue = (key: EvidenceFieldKey, value: string) => fieldSetters[key](value);

  /** Switching category keeps only the details that category actually asks for */
  const handleCategoryChange = (next: EvidenceCategory) => {
    setFormCategory(next);
    const allowed = new Set(CATEGORY_FORM_SCHEMA[next].fields.map((f) => f.key));
    (Object.keys(fieldSetters) as EvidenceFieldKey[]).forEach((key) => {
      if (!allowed.has(key)) fieldSetters[key]('');
    });
    if (!CATEGORY_FORM_SCHEMA[next].allowProjectLink) setFormLinkedProjectId('');
  };

  const resetForm = () => {
    setFormCategory('Projects');
    setFormTitle('');
    setFormDesc('');
    setFormSkills('');
    setFormState('Demonstrated');
    setFormStatus('Self-Added');
    setFormIssuer('');
    setFormDate('');
    setFormExpiry('');
    setFormCredId('');
    setFormVerifyUrl('');
    setFormFileName('');
    setFormLinkedProjectId('');
    setFormRole('');
    setFormOrg('');
    setEditItem(null);
  };

  const buildLinkedProject = (projectId: string): LinkedProjectRef | undefined => {
    const p = libraryProjects.find((x) => x.id === projectId);
    if (!p) return undefined;
    return {
      projectId: p.id,
      title: p.title,
      level: p.level,
      description: p.description,
      skills: p.skills,
      techStack: p.techStack,
      milestones: p.milestones,
      githubTree: p.githubTree,
      role: formRole || 'Contributor',
    };
  };

  const handleSaveEvidence = () => {
    if (!formTitle.trim()) return;

    // Never mark Verified without verification evidence
    let status = formStatus;
    if (status === 'Verified' && !formVerifyUrl.trim() && !formCredId.trim()) {
      status = 'Pending Verification';
    }

    const skillsArr = formSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const linked = formLinkedProjectId ? buildLinkedProject(formLinkedProjectId) : undefined;

    const base: SkillEvidenceItem = {
      id: editItem?.id || uid(),
      category: formCategory,
      title: formTitle.trim(),
      description: formDesc.trim(),
      skills: skillsArr.length ? skillsArr : linked?.skills || [],
      evidenceState: formState,
      documentStatus: status,
      createdAt: editItem?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      linkedProject: linked,
      issuer: formIssuer.trim() || undefined,
      issuedDate: formDate || undefined,
      expiryDate: formExpiry || undefined,
      credentialId: formCredId.trim() || undefined,
      verificationUrl: formVerifyUrl.trim() || undefined,
      fileName: formFileName || undefined,
      organization: formOrg.trim() || undefined,
      role: formRole.trim() || linked?.role,
    };

    const withAi = { ...base, ...generateAiFromEvidence(base) };

    if (editItem) {
      persist(items.map((i) => (i.id === editItem.id ? withAi : i)));
    } else {
      // Avoid duplicate link of same project
      if (linked && items.some((i) => i.linkedProject?.projectId === linked.projectId)) {
        const existing = items.find((i) => i.linkedProject?.projectId === linked.projectId)!;
        persist(
          items.map((i) =>
            i.id === existing.id
              ? { ...withAi, id: existing.id, createdAt: existing.createdAt }
              : i
          )
        );
      } else {
        persist([withAi, ...items]);
      }
    }

    setShowAddModal(false);
    setShowUploadModal(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    persist(items.filter((i) => i.id !== id));
    if (selected?.id === id) setSelected(null);
  };

  const openEdit = (item: SkillEvidenceItem) => {
    setEditItem(item);
    setFormCategory(item.category);
    setFormTitle(item.title);
    setFormDesc(item.description || '');
    setFormSkills((item.skills || []).join(', '));
    setFormState(item.evidenceState);
    setFormStatus(item.documentStatus);
    setFormIssuer(item.issuer || '');
    setFormDate(item.issuedDate || '');
    setFormExpiry(item.expiryDate || '');
    setFormCredId(item.credentialId || '');
    setFormVerifyUrl(item.verificationUrl || '');
    setFormFileName(item.fileName || '');
    setFormLinkedProjectId(item.linkedProject?.projectId || '');
    setFormRole(item.role || item.linkedProject?.role || '');
    setFormOrg(item.organization || '');
    setShowAddModal(true);
  };

  const runAiRefresh = (item: SkillEvidenceItem) => {
    const updated = { ...item, ...generateAiFromEvidence(item), updatedAt: new Date().toISOString() };
    persist(items.map((i) => (i.id === item.id ? updated : i)));
    setSelected(updated);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormFileName(file.name);
    // Intelligent categorization hint from filename
    const name = file.name.toLowerCase();
    if (name.includes('cert') || name.includes('certificate') || name.includes('credential')) {
      setFormCategory('Certifications');
    } else if (name.includes('intern') || name.includes('offer') || name.includes('experience')) {
      setFormCategory('Experience');
    } else if (name.includes('transcript') || name.includes('marksheet') || name.includes('degree')) {
      setFormCategory('Academic');
    } else if (name.includes('award') || name.includes('achievement')) {
      setFormCategory('Achievements');
    }
    if (!formTitle) {
      setFormTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' '));
    }
    setFormStatus('Self-Added');
  };

  const saveCareerProfile = () => {
    if (!profileName.trim() || profileSelectedIds.length === 0) return;
    const p: CareerEvidenceProfile = {
      id: uid(),
      name: profileName.trim(),
      selectedEvidenceIds: profileSelectedIds,
      targetRole: profileTargetRole.trim() || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setProfiles([p, ...profiles]);
    setProfileName('');
    setProfileSelectedIds([]);
    setProfileTargetRole('');
    setShowProfileBuilder(false);
  };

  // Job relevance: match against skills/tech in vault vs keywords from role/JD (no invented data)
  const jobRelevanceResult = useMemo(() => {
    const text = `${targetRoleInput} ${jobDescInput}`.toLowerCase();
    if (!text.trim()) return null;
    const tokens = text
      .split(/[^a-z0-9+#.]/i)
      .map((t) => t.trim())
      .filter((t) => t.length > 2);

    const scored = items.map((item) => {
      const bag = [
        ...(item.skills || []),
        ...(item.demonstratedSkills || []),
        ...(item.linkedProject?.techStack || []),
        ...(item.linkedProject?.skills || []),
        item.title,
        item.category,
      ]
        .join(' ')
        .toLowerCase();
      const hits = tokens.filter((t) => bag.includes(t));
      return { item, score: hits.length, hits: [...new Set(hits)] };
    });

    const relevant = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
    const weak = scored.filter((s) => s.score === 0);

    // Missing skill hints: tokens that appear in JD but nowhere in vault
    const vaultBag = items
      .flatMap((i) => [
        ...(i.skills || []),
        ...(i.demonstratedSkills || []),
        ...(i.linkedProject?.techStack || []),
      ])
      .join(' ')
      .toLowerCase();
    const missing = [...new Set(tokens.filter((t) => !vaultBag.includes(t)))].slice(0, 12);

    return { relevant, weak, missing };
  }, [items, targetRoleInput, jobDescInput]);

  const categoryCounts = useMemo(() => {
    const c: Record<string, number> = { All: items.length };
    EVIDENCE_CATEGORIES.forEach((cat) => {
      c[cat] = items.filter((i) => i.category === cat).length;
    });
    return c;
  }, [items]);

  return (
    <div className="space-y-5">
      {/* Skill Vault Header */}
      <div className="glass-card p-5 rounded-3xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Vault className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">Skill Vault</h2>
              <p className="text-xs text-slate-500 mt-0.5 max-w-xl">
                DigiLocker-style career evidence locker. Store certifications, project proof, assessments,
                and more — every skill backed by evidence, not just a percentage.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                resetForm();
                setShowUploadModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Document
            </button>
            <button
              onClick={() => {
                resetForm();
                setShowAddModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-500/20"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Evidence
            </button>
            <button
              onClick={() => setShowProfileBuilder(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700"
            >
              <UserCircle className="w-3.5 h-3.5" />
              Career Profile
            </button>
            <button
              onClick={() => setShowJobRelevance(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
            >
              <Target className="w-3.5 h-3.5" />
              Job Relevance
            </button>
          </div>
        </div>

        {/* Stats strip */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 px-3 py-2.5">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Evidence</p>
            <p className="text-lg font-extrabold text-slate-900">{items.length}</p>
          </div>
          <div className="rounded-2xl bg-emerald-50/80 border border-emerald-100 px-3 py-2.5">
            <p className="text-[10px] font-bold text-emerald-600/80 uppercase">Verified</p>
            <p className="text-lg font-extrabold text-emerald-800">
              {items.filter((i) => i.documentStatus === 'Verified' || i.evidenceState === 'Verified').length}
            </p>
          </div>
          <div className="rounded-2xl bg-indigo-50/80 border border-indigo-100 px-3 py-2.5">
            <p className="text-[10px] font-bold text-indigo-600/80 uppercase">Linked Projects</p>
            <p className="text-lg font-extrabold text-indigo-800">
              {items.filter((i) => i.linkedProject).length}
            </p>
          </div>
          <div className="rounded-2xl bg-purple-50/80 border border-purple-100 px-3 py-2.5">
            <p className="text-[10px] font-bold text-purple-600/80 uppercase">Skills w/ Evidence</p>
            <p className="text-lg font-extrabold text-purple-800">{skillAggregates.length}</p>
          </div>
        </div>
      </div>

      {/* Search + filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search evidence, skills, issuers…"
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-300"
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-2xl px-2.5 py-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value as EvidenceState | 'All')}
              className="text-xs font-bold text-slate-700 bg-transparent border-0 focus:outline-none pr-1"
            >
              <option value="All">All States</option>
              {EVIDENCE_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-2xl px-2.5 py-1.5">
            <SortAsc className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs font-bold text-slate-700 bg-transparent border-0 focus:outline-none pr-1"
            >
              <option value="newest">Newest</option>
              <option value="title">Title</option>
              <option value="state">Evidence State</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        <button
          onClick={() => setActiveCategory('All')}
          className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all ${
            activeCategory === 'All'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All ({categoryCounts.All || 0})
        </button>
        {EVIDENCE_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat];
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all ${
                activeCategory === cat
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3 h-3" />
              {cat}
              <span className="opacity-70">({categoryCounts[cat] || 0})</span>
            </button>
          );
        })}
      </div>

      {/* Skills with supporting evidence (when Skills category or All) */}
      {(activeCategory === 'All' || activeCategory === 'Skills') && skillAggregates.length > 0 && (
        <div className="glass-card p-4 rounded-3xl border border-slate-200/80">
          <h3 className="text-xs font-extrabold text-slate-400 uppercase mb-3 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Skills backed by evidence
          </h3>
          <div className="flex flex-wrap gap-2">
            {skillAggregates.slice(0, 24).map((sk) => (
              <button
                key={sk.name}
                onClick={() => {
                  setSearch(sk.name);
                  setActiveCategory('All');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border ${STATE_COLORS[sk.maxState]}`}
              >
                {sk.name}
                <span className="opacity-70">×{sk.count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Evidence cards grid */}
      {filtered.length === 0 ? (
        <div className="glass-card p-12 rounded-3xl border border-dashed border-slate-200 text-center">
          <Vault className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-extrabold text-slate-700">No evidence yet</p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Add certifications, link projects from Project Library, or upload career documents to build your
            proof locker.
          </p>
          <button
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Add first evidence
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const Icon = CATEGORY_ICONS[item.category];
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-5 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col group"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-indigo-600" />
                    </div>
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wide">
                      {item.category}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${STATE_COLORS[item.evidenceState]}`}
                  >
                    {item.evidenceState}
                  </span>
                </div>

                <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">{item.description}</p>
                )}

                {item.linkedProject && (
                  <div className="mt-2 flex items-center gap-1 text-[10px] font-bold text-indigo-600">
                    <Link2 className="w-3 h-3" />
                    Linked: {item.linkedProject.title}
                  </div>
                )}

                <div className="flex flex-wrap gap-1 mt-3">
                  {(item.skills || []).slice(0, 4).map((s) => (
                    <span
                      key={s}
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600"
                    >
                      {s}
                    </span>
                  ))}
                  {(item.skills || []).length > 4 && (
                    <span className="text-[10px] font-bold text-slate-400">
                      +{(item.skills || []).length - 4}
                    </span>
                  )}
                </div>

                <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100">
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${STATUS_COLORS[item.documentStatus]}`}
                  >
                    {item.documentStatus}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setSelected(item)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                      title="Preview"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                      title="Edit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Saved career profiles list */}
      {profiles.length > 0 && (
        <div className="glass-card p-4 rounded-3xl border border-slate-200/80">
          <h3 className="text-xs font-extrabold text-slate-400 uppercase mb-3">Career Evidence Profiles</h3>
          <div className="space-y-2">
            {profiles.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100"
              >
                <div>
                  <p className="text-xs font-extrabold text-slate-800">{p.name}</p>
                  <p className="text-[10px] text-slate-500">
                    {p.selectedEvidenceIds.length} items
                    {p.targetRole ? ` · Target: ${p.targetRole}` : ''}
                  </p>
                </div>
                <button
                  onClick={() => setProfiles(profiles.filter((x) => x.id !== p.id))}
                  className="text-[10px] font-bold text-rose-500 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detail preview modal */}
      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-2xl bg-white rounded-3xl p-6 lg:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between border-b border-slate-100 pb-4 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                      {selected.category}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${STATE_COLORS[selected.evidenceState]}`}
                    >
                      {selected.evidenceState}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${STATUS_COLORS[selected.documentStatus]}`}
                    >
                      {selected.documentStatus}
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900">{selected.title}</h2>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selected.description && (
                <p className="text-xs text-slate-600 leading-relaxed mb-4">{selected.description}</p>
              )}

              {/* Linked project details */}
              {selected.linkedProject && (
                <div className="mb-4 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100">
                  <h4 className="text-[10px] font-extrabold text-indigo-600 uppercase mb-2 flex items-center gap-1">
                    <Link2 className="w-3 h-3" /> Project Library reference
                  </h4>
                  <p className="text-xs font-extrabold text-slate-900">{selected.linkedProject.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Level: {selected.linkedProject.level}
                    {selected.linkedProject.role ? ` · Role: ${selected.linkedProject.role}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {selected.linkedProject.techStack.map((t) => (
                      <span key={t} className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200">
                        {t}
                      </span>
                    ))}
                  </div>
                  {selected.linkedProject.milestones?.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {selected.linkedProject.milestones.map((m, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-[11px] text-slate-600">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                          {m}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Certificate metadata */}
              {(selected.issuer || selected.credentialId || selected.verificationUrl) && (
                <div className="mb-4 grid grid-cols-2 gap-2 text-xs">
                  {selected.issuer && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Issuer</p>
                      <p className="font-semibold text-slate-800">{selected.issuer}</p>
                    </div>
                  )}
                  {selected.issuedDate && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Issued</p>
                      <p className="font-semibold text-slate-800">{selected.issuedDate}</p>
                    </div>
                  )}
                  {selected.expiryDate && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Expiry</p>
                      <p className="font-semibold text-slate-800">{selected.expiryDate}</p>
                    </div>
                  )}
                  {selected.credentialId && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Credential ID</p>
                      <p className="font-semibold text-slate-800 font-mono text-[11px]">{selected.credentialId}</p>
                    </div>
                  )}
                  {selected.verificationUrl && (
                    <div className="col-span-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Verification</p>
                      <a
                        href={selected.verificationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 font-semibold text-[11px] flex items-center gap-1 hover:underline"
                      >
                        {selected.verificationUrl} <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                  {selected.fileName && (
                    <div className="col-span-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">File</p>
                      <p className="font-semibold text-slate-800">{selected.fileName}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Skills */}
              {(selected.skills?.length || selected.demonstratedSkills?.length) && (
                <div className="mb-4">
                  <h4 className="text-[10px] font-extrabold text-slate-400 uppercase mb-2">Supporting skills</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {[...new Set([...(selected.demonstratedSkills || []), ...(selected.skills || [])])].map(
                      (s) => (
                        <span
                          key={s}
                          className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100"
                        >
                          {s}
                        </span>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* AI analysis section */}
              <div className="mb-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[10px] font-extrabold text-slate-400 uppercase flex items-center gap-1">
                    <Lightbulb className="w-3 h-3" /> AI analysis (from your evidence only)
                  </h4>
                  <button
                    onClick={() => runAiRefresh(selected)}
                    className="text-[10px] font-extrabold text-indigo-600 hover:underline"
                  >
                    Refresh AI
                  </button>
                </div>
                {selected.aiSummary && (
                  <p className="text-xs text-slate-700 leading-relaxed">{selected.aiSummary}</p>
                )}
                {selected.careerRelevance && (
                  <p className="text-[11px] text-slate-500">
                    <span className="font-bold text-slate-600">Relevance:</span> {selected.careerRelevance}
                  </p>
                )}
                {selected.resumeBullets && selected.resumeBullets.length > 0 && (
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-500 uppercase mb-1">Resume-ready bullets</p>
                    <ul className="space-y-1">
                      {selected.resumeBullets.map((b, i) => (
                        <li key={i} className="text-xs text-slate-700 flex gap-1.5">
                          <span className="text-indigo-500">•</span> {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {selected.interviewQuestions && selected.interviewQuestions.length > 0 && (
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-500 uppercase mb-1">
                      Interview questions from this evidence
                    </p>
                    <ul className="space-y-1">
                      {selected.interviewQuestions.map((q, i) => (
                        <li key={i} className="text-xs text-slate-700 flex gap-1.5">
                          <MessageSquare className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" /> {q}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {!selected.aiSummary && (
                  <p className="text-[11px] text-slate-400 italic">
                    Click Refresh AI to generate summary and bullets from existing fields only.
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => openEdit(selected)}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <button
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 text-white"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  {editItem ? 'Edit Evidence' : 'Add Evidence'}
                </h3>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    resetForm();
                  }}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => handleCategoryChange(e.target.value as EvidenceCategory)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    {EVIDENCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase">
                    {activeSchema.titleLabel}
                  </label>
                  <input
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    placeholder={activeSchema.titlePlaceholder}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase">
                    {activeSchema.descLabel}
                  </label>
                  <textarea
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    rows={2}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold resize-none"
                    placeholder={activeSchema.descPlaceholder}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase">
                    {activeSchema.skillsLabel}
                  </label>
                  <input
                    value={formSkills}
                    onChange={(e) => setFormSkills(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    placeholder={activeSchema.skillsPlaceholder}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase">Evidence State</label>
                    <select
                      value={formState}
                      onChange={(e) => setFormState(e.target.value as EvidenceState)}
                      className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    >
                      {EVIDENCE_STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase">Document Status</label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as DocumentStatus)}
                      className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    >
                      {DOCUMENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    {formStatus === 'Verified' && !formVerifyUrl && !formCredId && (
                      <p className="text-[10px] text-amber-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Needs credential ID or verification URL to stay Verified
                      </p>
                    )}
                  </div>
                </div>

                {/* Link to Project Library — only where it makes sense */}
                {activeSchema.allowProjectLink && (
                <div>
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase">
                    Link Project Library item (reference only)
                  </label>
                  <select
                    value={formLinkedProjectId}
                    onChange={(e) => {
                      setFormLinkedProjectId(e.target.value);
                      const p = libraryProjects.find((x) => x.id === e.target.value);
                      if (p && !formTitle) setFormTitle(p.title);
                      if (p && !formDesc) setFormDesc(p.description);
                      if (p && !formSkills) setFormSkills(p.skills.join(', '));
                    }}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    <option value="">— None —</option>
                    {libraryProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.level})
                      </option>
                    ))}
                  </select>
                </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  {activeSchema.fields.map((f) => (
                    <div key={f.key}>
                      <label className="text-[10px] font-extrabold text-slate-400 uppercase">{f.label}</label>
                      <input
                        type={f.type === 'date' ? 'date' : 'text'}
                        value={fieldValues[f.key]}
                        onChange={(e) => setFieldValue(f.key, e.target.value)}
                        placeholder={f.placeholder}
                        className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-slate-100">
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEvidence}
                  disabled={!formTitle.trim()}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 text-white disabled:opacity-40"
                >
                  {editItem ? 'Save changes' : 'Add to Skill Vault'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Upload modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-slate-900">Upload career document</h3>
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    resetForm();
                  }}
                  className="p-2 rounded-xl bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mb-3">
                Metadata is extracted from what you provide. Status stays Self-Added until you add a
                verification URL or credential ID — we never mark items officially Verified without evidence.
              </p>
              <label className="flex flex-col items-center justify-center gap-2 p-8 rounded-2xl border-2 border-dashed border-slate-200 hover:border-indigo-300 cursor-pointer bg-slate-50">
                <Upload className="w-8 h-8 text-slate-400" />
                <span className="text-xs font-bold text-slate-600">
                  {formFileName || 'Choose certificate or document'}
                </span>
                <input type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleFileSelect} />
              </label>
              <div className="mt-3 space-y-2">
                <input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Document title"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as EvidenceCategory)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  {EVIDENCE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  value={formIssuer}
                  onChange={(e) => setFormIssuer(e.target.value)}
                  placeholder="Issuer"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
                <input
                  value={formSkills}
                  onChange={(e) => setFormSkills(e.target.value)}
                  placeholder="Skills (comma-separated)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
                <input
                  value={formCredId}
                  onChange={(e) => setFormCredId(e.target.value)}
                  placeholder="Credential ID (optional)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
                <input
                  value={formVerifyUrl}
                  onChange={(e) => setFormVerifyUrl(e.target.value)}
                  placeholder="Verification URL (optional)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <button
                onClick={() => {
                  setFormState('Claimed');
                  setFormStatus(
                    formVerifyUrl.trim() || formCredId.trim() ? 'Pending Verification' : 'Self-Added'
                  );
                  handleSaveEvidence();
                }}
                disabled={!formTitle.trim()}
                className="w-full mt-4 py-2.5 rounded-xl text-xs font-extrabold bg-indigo-600 text-white disabled:opacity-40"
              >
                Save to Skill Vault
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Career Evidence Profile builder */}
      <AnimatePresence>
        {showProfileBuilder && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <UserCircle className="w-5 h-5 text-indigo-600" /> Career Evidence Profile
                </h3>
                <button onClick={() => setShowProfileBuilder(false)} className="p-2 rounded-xl bg-slate-100">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mb-3">
                Select specific vault items to build a recruiter-friendly evidence profile.
              </p>
              <input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Profile name (e.g. Full Stack Internship Pack)"
                className="w-full mb-2 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              />
              <input
                value={profileTargetRole}
                onChange={(e) => setProfileTargetRole(e.target.value)}
                placeholder="Target role (optional)"
                className="w-full mb-3 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              />
              <div className="max-h-56 overflow-y-auto space-y-1.5 border border-slate-100 rounded-2xl p-2">
                {items.length === 0 && (
                  <p className="text-xs text-slate-400 p-2">Add evidence to the vault first.</p>
                )}
                {items.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-start gap-2 p-2 rounded-xl hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={profileSelectedIds.includes(item.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setProfileSelectedIds([...profileSelectedIds, item.id]);
                        } else {
                          setProfileSelectedIds(profileSelectedIds.filter((id) => id !== item.id));
                        }
                      }}
                      className="mt-0.5"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-800">{item.title}</p>
                      <p className="text-[10px] text-slate-400">
                        {item.category} · {item.evidenceState}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
              <button
                onClick={saveCareerProfile}
                disabled={!profileName.trim() || profileSelectedIds.length === 0}
                className="w-full mt-4 py-2.5 rounded-xl text-xs font-extrabold bg-indigo-600 text-white disabled:opacity-40"
              >
                Save profile ({profileSelectedIds.length} selected)
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Job Relevance modal */}
      <AnimatePresence>
        {showJobRelevance && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-xl bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-600" /> Job Relevance
                </h3>
                <button onClick={() => setShowJobRelevance(false)} className="p-2 rounded-xl bg-slate-100">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mb-3">
                Enter a target role or paste a job description. Matching uses only skills and evidence already
                in your vault — nothing is invented.
              </p>
              <input
                value={targetRoleInput}
                onChange={(e) => setTargetRoleInput(e.target.value)}
                placeholder="Target role (e.g. Backend Engineer)"
                className="w-full mb-2 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              />
              <textarea
                value={jobDescInput}
                onChange={(e) => setJobDescInput(e.target.value)}
                rows={4}
                placeholder="Paste job description keywords or full JD…"
                className="w-full mb-3 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold resize-none"
              />

              {jobRelevanceResult && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-[10px] font-extrabold text-emerald-600 uppercase mb-2 flex items-center gap-1">
                      <ListChecks className="w-3 h-3" /> Most relevant evidence
                    </h4>
                    {jobRelevanceResult.relevant.length === 0 ? (
                      <p className="text-xs text-slate-400">No vault items matched these keywords yet.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {jobRelevanceResult.relevant.slice(0, 8).map(({ item, score, hits }) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between p-2 rounded-xl bg-emerald-50/60 border border-emerald-100"
                          >
                            <div>
                              <p className="text-xs font-bold text-slate-800">{item.title}</p>
                              <p className="text-[10px] text-slate-500">
                                Hits: {hits.slice(0, 5).join(', ')}
                              </p>
                            </div>
                            <span className="text-[10px] font-extrabold text-emerald-700">score {score}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {jobRelevanceResult.missing.length > 0 && (
                    <div>
                      <h4 className="text-[10px] font-extrabold text-amber-600 uppercase mb-2 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Possible gaps (keywords not in vault)
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {jobRelevanceResult.missing.map((m) => (
                          <span
                            key={m}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-100"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Add supporting evidence for these areas if you have real proof — do not invent entries.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SkillVault;
