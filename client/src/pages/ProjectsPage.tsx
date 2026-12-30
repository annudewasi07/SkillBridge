import React, { useState, useEffect } from 'react';
import { Project, ProjectScenario, ProjectUserRole, ProjectEpic } from '../types';
import {
  FolderGit2, GitBranch, CheckCircle2, ChevronRight, Vault, Link2, Circle, Sparkles,
  Search, Layers, Server, ShieldCheck, Database, AlertTriangle, RefreshCw,
  UserCheck, Terminal, Workflow, ListChecks, Lock, HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkillVault } from '../components/skillvault/SkillVault';
import { TAB_STORAGE_KEY } from '../components/skillvault/types';
import { getStudentProjects, generateProjectRecommendations, generateProjectDetails, submitStudentProject } from '../services/api';

export const ProjectsPage: React.FC = () => {
  const [mainTab, setMainTab] = useState<'projects' | 'skillvault'>('projects');
  const [activeLevel, setActiveLevel] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [pendingProjectToAdd, setPendingProjectToAdd] = useState<Project | null>(null);

  // AI Generator controls
  const [genTech, setGenTech] = useState('React & TypeScript');
  const [genLanguage, setGenLanguage] = useState('TypeScript');
  const [genDomain, setGenDomain] = useState('Web Development');
  const [genDifficulty, setGenDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [searchQuery, setSearchQuery] = useState('');

  // Recommendation flow state
  const [isGeneratingProj, setIsGeneratingProj] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<Project[]>([]);
  const [generatedNotification, setGeneratedNotification] = useState<string | null>(null);

  // Student progress tracking per project milestone
  const [completedMilestones, setCompletedMilestones] = useState<Record<string, Record<number, boolean>>>({});

  // Library projects
  const [projects, setProjects] = useState<Project[]>([
    {
      id: "p1",
      title: "Responsive Calculator App",
      level: "Beginner",
      domain: "Web Development",
      technology: "React & TypeScript",
      language: "TypeScript",
      description: "Build an accessible web calculator with keyboard listeners, expression parsing, and dark theme switch. This project introduces fundamental state management, event handling, and modular component architecture for web applications.",
      summary: "Accessible web calculator with keyboard listeners, expression parsing, and dark theme switch.",
      problemStatement: "Users require a fast, clean, and accessible web calculator that supports both touch/mouse input and standard keyboard operations with BODMAS evaluation.",
      primaryObjective: "Implement a responsive web calculator with accurate mathematical expression parsing and smooth theme transitions.",
      skills: ["HTML", "CSS", "JavaScript", "React"],
      techStack: ["React", "Tailwind CSS", "TypeScript"],
      githubTree: `src/\n├── components/\n│   ├── Keypad.tsx\n│   └── DisplayScreen.tsx\n├── hooks/\n│   └── useCalculator.ts\n├── App.tsx\n└── index.css`,
      milestones: [
        "M1 — Setup CSS Grid 4x5 button keypad layout",
        "M2 — Implement BODMAS expression parsing logic",
        "M3 — Add keydown event listener handlers for keyboard input",
        "M4 — Deploy production build on Vercel"
      ],
      realWorldScenarios: [
        {
          name: "Keyboard Input Calculation",
          actor: "Student User",
          startingCondition: "Calculator screen is cleared",
          userAction: "Types '12 * 8 =' using physical keyboard",
          systemBehavior: "Keydown event listener captures input and evaluates expression",
          dataInvolved: "Expression string '12*8'",
          expectedResult: "Display shows '96'",
          possibleError: "Invalid syntax input"
        },
        {
          name: "Dark Mode Theme Toggle",
          actor: "User",
          startingCondition: "Default light theme active",
          userAction: "Clicks dark mode switch icon",
          systemBehavior: "Toggles CSS theme variables while preserving active expression state",
          dataInvolved: "Theme state boolean",
          expectedResult: "UI instantly transitions to dark contrast background",
          possibleError: "State reset on theme switch"
        }
      ],
      userRolesList: [
        {
          role: "End User",
          responsibilities: "Performs mathematical calculations on mobile or desktop browser.",
          permissions: ["Execute expressions", "Toggle theme", "Clear history"],
          actions: ["Press buttons", "Type keyboard keys"],
          dataAccess: "Client-side state only"
        }
      ],
      systemArchitecture: "Single Page Application (SPA) built with React Hooks and modular CSS Grid layout.",
      databaseDesign: "Client-side state persistence using browser LocalStorage.",
      apiRequirements: ["Client-side math evaluator"],
      securityRequirements: ["Input sanitization to prevent arbitrary script execution in expression parser."]
    },
    {
      id: "p2",
      title: "Smart Task & Todo Manager",
      level: "Beginner",
      domain: "Productivity",
      technology: "React & TypeScript",
      language: "TypeScript",
      description: "Kanban-style task board with drag-and-drop status update, tag filtering, and local storage persistence. Designed to streamline daily developer workflows and task tracking.",
      summary: "Kanban-style task board with drag-and-drop status updates and tag search filtering.",
      problemStatement: "Developers need a lightweight Kanban task manager that persists todo items locally without requiring account setup or slow cloud overhead.",
      primaryObjective: "Create an interactive drag-and-drop Kanban board with category tagging, search filtering, and LocalStorage synchronization.",
      skills: ["React", "TypeScript", "Local Storage", "Framer Motion"],
      techStack: ["React", "Framer Motion", "Tailwind CSS"],
      githubTree: `src/\n├── components/\n│   ├── KanbanColumn.tsx\n│   └── TaskCard.tsx\n├── context/\n│   └── TaskContext.tsx\n├── App.tsx`,
      milestones: [
        "M1 — Build drag-and-drop card interaction UI",
        "M2 — Persist tasks state in browser local storage",
        "M3 — Add tag search filtering and priority badges",
        "M4 — Write clean README documentation and deploy"
      ],
      realWorldScenarios: [
        {
          name: "Task Status Transition",
          actor: "Developer User",
          startingCondition: "Task card located under 'In Progress' column",
          userAction: "Drags card to 'Completed' column",
          systemBehavior: "Framer Motion updates card coordinates and persists state in LocalStorage",
          dataInvolved: "Task ID, status enum",
          expectedResult: "Task card snaps smoothly into Completed column",
          possibleError: "State lost on page refresh"
        }
      ],
      userRolesList: [
        {
          role: "Individual Developer",
          responsibilities: "Tracks daily tasks, creates tags, moves items across board.",
          permissions: ["Create", "Read", "Update", "Delete tasks"],
          actions: ["Drag cards", "Filter tags", "Edit title"],
          dataAccess: "Local storage workspace"
        }
      ],
      systemArchitecture: "React Context API state provider managing drag-and-drop state via Framer Motion layout animations.",
      databaseDesign: "LocalStorage JSON array with task schema (id, title, status, priority, tags).",
      apiRequirements: ["Local storage sync manager"],
      securityRequirements: ["Sanitize task title HTML injection."]
    },
    {
      id: "p3",
      title: "Weather Intelligence Dashboard",
      level: "Intermediate",
      domain: "Web Development",
      technology: "React & TypeScript",
      language: "TypeScript",
      description: "Real-time weather forecast platform integrating OpenWeatherMap API, geolocator, and 7-day trend charts. Delivers precise meteorological insights and interactive visualizations.",
      summary: "Real-time weather forecast platform integrating REST API, browser geolocation, and interactive charts.",
      problemStatement: "Travelers and field engineers require an intuitive weather intelligence dashboard that provides 7-day forecasts and visual temperature trends.",
      primaryObjective: "Integrate OpenWeatherMap REST API with browser geolocation to render interactive Recharts trend graphs and weather alerts.",
      skills: ["API Integration", "Recharts", "Asynchronous JS", "TypeScript"],
      techStack: ["React", "TypeScript", "Recharts", "Lucide React"],
      githubTree: `src/\n├── api/\n│   └── weatherClient.ts\n├── components/\n│   ├── ForecastChart.tsx\n│   └── SearchBar.tsx\n├── App.tsx`,
      milestones: [
        "M1 — Fetch 7-day weather forecast REST API endpoints",
        "M2 — Render temperature trend Recharts line graph",
        "M3 — Implement browser location lookup API",
        "M4 — Add animated weather icon indicators"
      ],
      realWorldScenarios: [
        {
          name: "Geolocation Weather Lookup",
          actor: "Field Analyst",
          startingCondition: "Dashboard loaded on mobile device",
          userAction: "Grants browser location permission",
          systemBehavior: "Extracts lat/long, calls OpenWeather API, and updates gauge widgets",
          dataInvolved: "Latitude, longitude coordinates",
          expectedResult: "Current city weather and 7-day forecast displayed",
          possibleError: "Location permission denied"
        }
      ],
      userRolesList: [
        {
          role: "General User",
          responsibilities: "Monitors daily weather and receives severe weather alerts.",
          permissions: ["Search locations", "View 7-day trends"],
          actions: ["Enter search term", "Toggle C/F units"],
          dataAccess: "Public weather REST data"
        }
      ],
      systemArchitecture: "React frontend fetching asynchronous REST API endpoints with Axios and caching results in local memory.",
      databaseDesign: "In-memory API response cache with 15-minute TTL.",
      apiRequirements: ["GET /data/2.5/forecast", "GET /data/2.5/weather"],
      securityRequirements: ["Secure OpenWeatherMap API key using environment variables."]
    }
  ]);

  // Load existing projects from server backend
  useEffect(() => {
    let isMounted = true;
    getStudentProjects().then((dbProjects) => {
      if (isMounted && dbProjects && dbProjects.length > 0) {
        setProjects((prev) => {
          const combined = [...dbProjects];
          prev.forEach((p) => {
            if (!combined.some((item) => item.id === p.id)) {
              combined.push(p);
            }
          });
          return combined;
        });
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Sync tech language selector
  const handleTechChange = (val: string) => {
    setGenTech(val);
    if (val.includes('TypeScript')) setGenLanguage('TypeScript');
    else if (val.includes('Python')) setGenLanguage('Python');
    else if (val.includes('Java')) setGenLanguage('Java');
    else if (val.includes('C++')) setGenLanguage('C++');
    else if (val.includes('Go')) setGenLanguage('Go');
    else if (val.includes('Node')) setGenLanguage('JavaScript');
    else setGenLanguage('JavaScript / TypeScript');
  };

  // Generate 3–4 DISTINCT Project Recommendations
  const handleGenerateRecommendations = async () => {
    setIsGeneratingProj(true);
    setGenerationError(null);
    setGeneratedNotification(null);

    try {
      const existingTitles = [...projects, ...recommendations].map(p => p.title);
      const res = await generateProjectRecommendations({
        tech: `${genTech} (${genLanguage})`,
        domain: genDomain,
        difficulty: genDifficulty,
        searchQuery,
        previousProjects: existingTitles
      });

      if (res.success && res.recommendations && res.recommendations.length >= 3) {
        setRecommendations(res.recommendations);
        setGeneratedNotification(
          `✨ Successfully generated ${res.recommendations.length} distinct project recommendations! Choose one below and click "Project Details" to view full specifications.`
        );
      } else {
        setGenerationError(res.error || "Unable to generate recommendations. Please try again.");
      }
    } catch (err: any) {
      setGenerationError(err?.message || "Unable to generate recommendations. Please try again.");
    } finally {
      setIsGeneratingProj(false);
    }
  };

  // Honor profile-menu shortcut and internal tab preference
  useEffect(() => {
    try {
      const tab = sessionStorage.getItem(TAB_STORAGE_KEY) || localStorage.getItem(TAB_STORAGE_KEY);
      if (tab === 'skillvault') {
        setMainTab('skillvault');
        sessionStorage.removeItem(TAB_STORAGE_KEY);
        localStorage.removeItem(TAB_STORAGE_KEY);
      }
    } catch {}
  }, []);

  // Open Project Details Modal & retrieve deep 300-400 word explanation
  const handleOpenProjectDetails = async (proj: Project) => {
    setSelectedProject(proj);
    setDetailsError(null);

    // If project doesn't have deep description or scenarios, fetch deep details from AI
    if (!proj.description || proj.description.length < 250 || !proj.realWorldScenarios || proj.realWorldScenarios.length === 0) {
      setIsLoadingDetails(true);
      try {
        const res = await generateProjectDetails(proj);
        if (res.success && res.project) {
          setSelectedProject(res.project);
          // Also update in state lists
          setRecommendations(prev => prev.map(p => p.id === res.project!.id ? res.project! : p));
          setProjects(prev => prev.map(p => p.id === res.project!.id ? res.project! : p));
        } else {
          setDetailsError("Could not expand full deep specification, showing preview details.");
        }
      } catch (e: any) {
        setDetailsError("Failed to fetch full project specification.");
      } finally {
        setIsLoadingDetails(false);
      }
    }
  };

  // Milestone Progress Helper (Student-controlled manual completion)
  const toggleMilestone = (projectId: string, index: number) => {
    setCompletedMilestones((prev) => {
      const current = prev[projectId] || {};
      return {
        ...prev,
        [projectId]: {
          ...current,
          [index]: !current[index]
        }
      };
    });
  };

  const getProjectProgress = (proj: Project) => {
    const miles = proj.milestones || [];
    if (miles.length === 0) return { count: 0, total: 0, pct: 0 };
    const current = completedMilestones[proj.id] || {};
    let count = 0;
    miles.forEach((_, idx) => {
      if (current[idx]) count++;
    });
    return {
      count,
      total: miles.length,
      pct: Math.round((count / miles.length) * 100)
    };
  };

  const addProjectToVault = (proj: Project) => {
    setPendingProjectToAdd(proj);
    setSelectedProject(null);
    setMainTab('skillvault');
  };

  // Combined project display list
  const combinedAllProjects = [...recommendations, ...projects];

  // Filter projects by difficulty level & search query
  const filteredProjects = combinedAllProjects.filter(p => {
    const matchesLevel = activeLevel === 'All' || p.level === activeLevel;
    const matchesQuery = !searchQuery.trim() || (
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.summary && p.summary.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.domain && p.domain.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.technology && p.technology.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.techStack && p.techStack.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())))
    );
    return matchesLevel && matchesQuery;
  });

  return (
    <div className="space-y-6 pb-12 font-sans text-slate-800">

      {/* Header */}
      <div className="bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/30 p-6 lg:p-7 rounded-3xl border border-blue-200/80 shadow-xl shadow-blue-900/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-wider bg-blue-100/70 text-blue-700 border border-blue-200/80 uppercase shadow-2xs">
                PROJECT LIBRARY MODULE
              </span>
              <h1 className="text-2xl lg:text-3xl font-black text-[#0F172A] tracking-tight">Project Library & Recommendations</h1>
            </div>
            <p className="text-xs font-medium text-slate-500">
              Select technology, language, domain & difficulty to generate 3–4 distinct project recommendations.
            </p>
          </div>

          {/* Main section tabs: Projects | Skill Vault */}
          <div className="flex items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80 shrink-0">
            <button
              onClick={() => setMainTab('projects')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer ${
                mainTab === 'projects'
                  ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20'
                  : 'text-slate-600 hover:text-[#0F172A] hover:bg-white/60'
              }`}
            >
              <FolderGit2 className={`w-3.5 h-3.5 ${mainTab === 'projects' ? 'text-cyan-300' : 'text-blue-600'}`} />
              <span>Projects</span>
            </button>
            <button
              onClick={() => setMainTab('skillvault')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer ${
                mainTab === 'skillvault'
                  ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20'
                  : 'text-slate-600 hover:text-[#0F172A] hover:bg-white/60'
              }`}
            >
              <Vault className={`w-3.5 h-3.5 ${mainTab === 'skillvault' ? 'text-cyan-300' : 'text-indigo-600'}`} />
              <span>Skill Vault</span>
            </button>
          </div>
        </div>
      </div>

      {mainTab === 'skillvault' ? (
        <SkillVault
          libraryProjects={projects}
          pendingProjectToAdd={pendingProjectToAdd}
          onClearPendingProject={() => setPendingProjectToAdd(null)}
        />
      ) : (
        <>
          {/* AI RECOMMENDATIONS GENERATOR CONTROLS BAR */}
          <div className="bg-white p-6 lg:p-7 rounded-3xl border border-blue-200/80 shadow-md shadow-blue-900/5 space-y-5">
            <div className="flex items-center justify-between border-b border-blue-100/80 pb-3.5">
              <div>
                <h2 className="text-base font-black text-[#0F172A] flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  AI Project Recommendation Engine
                </h2>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Select parameters to generate 3–4 genuinely distinct project recommendations</p>
              </div>
              <span className="text-xs font-black px-3.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/90 shadow-2xs">
                Multi-Card Flow
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
              <div className="space-y-1.5 p-3 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                <label className="font-extrabold text-slate-700 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                  <Layers className="w-3.5 h-3.5 text-blue-600" />
                  Technology Stack
                </label>
                <select
                  value={genTech}
                  onChange={(e) => handleTechChange(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs shadow-2xs"
                >
                  {[
                    "React & TypeScript",
                    "Node.js & Express",
                    "Java & Spring Boot",
                    "Python & AI/ML",
                    "Full Stack Web",
                    "C++ System Programming",
                    "SQL & Database Engineering",
                    "DevOps & Docker",
                    "Cybersecurity Security",
                    "Go & Microservices",
                    "Flutter & Mobile"
                  ].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 p-3 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                <label className="font-extrabold text-slate-700 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                  <Terminal className="w-3.5 h-3.5 text-indigo-600" />
                  Programming Language
                </label>
                <select
                  value={genLanguage}
                  onChange={(e) => setGenLanguage(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs shadow-2xs"
                >
                  {["TypeScript", "JavaScript", "Python", "Java", "C++", "Go", "SQL", "Dart"].map(l => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 p-3 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                <label className="font-extrabold text-slate-700 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                  <Server className="w-3.5 h-3.5 text-cyan-600" />
                  Domain
                </label>
                <select
                  value={genDomain}
                  onChange={(e) => setGenDomain(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs shadow-2xs"
                >
                  {[
                    "Web Development",
                    "Healthcare",
                    "Finance & Fintech",
                    "AI & ML",
                    "E-commerce",
                    "Productivity",
                    "Cybersecurity",
                    "Cloud & Infrastructure",
                    "Data Analytics"
                  ].map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 p-3 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                <label className="font-extrabold text-slate-700 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                  <Workflow className="w-3.5 h-3.5 text-emerald-600" />
                  Difficulty
                </label>
                <select
                  value={genDifficulty}
                  onChange={(e) => setGenDifficulty(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs shadow-2xs"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-1.5 p-3 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                <label className="font-extrabold text-slate-700 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  Search Keywords
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Scheduling, OAuth"
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs shadow-2xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-[11px] text-slate-500 italic">
                *Generates 3–4 distinct recommendation cards. Clicking does NOT directly open Project Details.
              </span>
              <button
                onClick={handleGenerateRecommendations}
                disabled={isGeneratingProj}
                className="w-full sm:w-auto px-7 py-3 bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2.5 shadow-md shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 hover:scale-[1.01] transition-all cursor-pointer disabled:opacity-50 border border-blue-400/30"
              >
                {isGeneratingProj ? (
                  <>
                    <RefreshCw className="w-4 h-4 text-cyan-300 animate-spin" />
                    <span>Analyzing & Generating 3–4 Recommendations...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-cyan-300 animate-pulse" />
                    <span>Generate Recommendations</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Error State with [ Try Again ] button */}
          {generationError && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 rounded-3xl bg-rose-50 border border-rose-200 text-rose-950 text-xs font-bold space-y-2"
            >
              <div className="flex items-center gap-2 text-rose-800 text-sm font-extrabold">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                <span>Unable to generate recommendations. Please try again.</span>
              </div>
              <p className="text-slate-600 font-medium">
                {generationError}
              </p>
              <button
                onClick={handleGenerateRecommendations}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition-apple cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>
            </motion.div>
          )}

          {/* Success Notification Bar */}
          {generatedNotification && !generationError && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between"
            >
              <span>{generatedNotification}</span>
              <button
                onClick={() => setGeneratedNotification(null)}
                className="text-emerald-700 hover:text-emerald-900 text-xs font-black cursor-pointer ml-3"
              >
                ✕
              </button>
            </motion.div>
          )}

          {/* AI Project Recommendation Cards Section */}
          {recommendations.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                <h3 className="text-sm font-extrabold text-[#0c1e3d] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  AI Generated Recommendations ({recommendations.length} Distinct Projects)
                </h3>
                <span className="text-xs text-slate-500 font-medium">Select a project card below to view details</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="glass-card p-6 rounded-3xl border border-blue-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group bg-white space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                            rec.level === 'Beginner' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                            rec.level === 'Intermediate' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-purple-50 text-purple-700 border-purple-200'
                          }`}>
                            {rec.level}
                          </span>
                          {rec.domain && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                              Domain: {rec.domain}
                            </span>
                          )}
                          {rec.technology && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-800 border border-cyan-200">
                              {rec.technology}
                            </span>
                          )}
                        </div>

                        <GitBranch className="w-4 h-4 text-blue-500" />
                      </div>

                      <div>
                        <h4 className="text-base font-extrabold text-[#0c1e3d] group-hover:text-blue-600 transition-all leading-snug">
                          {rec.title}
                        </h4>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed font-medium">
                          {rec.shortDescription || rec.summary || rec.description}
                        </p>
                      </div>

                      {/* Primary Objective Preview Card (Never Blank!) */}
                      {rec.primaryObjective && (
                        <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-100 text-xs space-y-1">
                          <span className="font-extrabold text-blue-900 text-[11px] block uppercase tracking-wider">
                            Primary Objective:
                          </span>
                          <p className="text-slate-700 text-xs font-medium leading-relaxed">
                            {rec.primaryObjective}
                          </p>
                        </div>
                      )}

                      {/* Why Recommended Preview */}
                      {rec.whyRecommended && (
                        <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200 text-amber-950 text-[11px] font-medium">
                          <strong className="text-amber-900 font-extrabold">Why Recommended: </strong>
                          {rec.whyRecommended}
                        </div>
                      )}

                      {/* Key Features & Required Skills preview */}
                      <div className="space-y-1.5">
                        {rec.keyFeatures && rec.keyFeatures.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {rec.keyFeatures.map((feat, idx) => (
                              <span key={idx} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                                ✓ {feat}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => addProjectToVault(rec)}
                        className="flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 hover:underline cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Save to Vault</span>
                      </button>
                      <button
                        onClick={() => handleOpenProjectDetails(rec)}
                        className="px-4 py-2 rounded-2xl bg-[#0c1e3d] hover:bg-blue-900 text-white font-extrabold text-xs flex items-center gap-1 shadow-xs transition-apple cursor-pointer"
                      >
                        <span>Project Details</span>
                        <ChevronRight className="w-4 h-4 text-cyan-300" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Level Filters Bar & Repository Projects */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-4">
            <h3 className="text-sm font-extrabold text-[#0c1e3d]">
              Repository Projects & History ({filteredProjects.length})
            </h3>

            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
              {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setActiveLevel(lvl)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeLevel === lvl ? 'bg-[#0c1e3d] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-200/50'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Projects Recommendation Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {filteredProjects.map((proj) => {
              const progress = getProjectProgress(proj);
              return (
                <div
                  key={proj.id}
                  className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group bg-white space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                          proj.level === 'Beginner' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          proj.level === 'Intermediate' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-purple-50 text-purple-700 border-purple-200'
                        }`}>
                          {proj.level}
                        </span>
                        {proj.domain && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                            Domain: {proj.domain}
                          </span>
                        )}
                        {proj.technology && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-800 border border-cyan-200">
                            {proj.technology}
                          </span>
                        )}
                      </div>

                      <GitBranch className="w-4 h-4 text-slate-400 group-hover:text-slate-900 transition-all" />
                    </div>

                    <div>
                      <h4 className="text-base font-extrabold text-[#0c1e3d] group-hover:text-blue-600 transition-all leading-snug">
                        {proj.title}
                      </h4>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed font-medium line-clamp-3">
                        {proj.shortDescription || proj.summary || proj.description}
                      </p>
                    </div>

                    {/* Primary Objective Preview */}
                    {proj.primaryObjective && (
                      <div className="p-3 rounded-2xl bg-blue-50/50 border border-blue-100 text-xs space-y-0.5">
                        <span className="font-extrabold text-blue-900 text-[11px] block uppercase tracking-wider">Primary Objective:</span>
                        <p className="text-slate-700 text-xs font-medium leading-relaxed">{proj.primaryObjective}</p>
                      </div>
                    )}

                    {/* Milestone Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span>Verification Progress</span>
                        <span className="text-blue-700">{progress.count}/{progress.total} Milestones ({progress.pct}%)</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${progress.pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Tech Stack Tags */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {proj.techStack?.map((tech, idx) => (
                        <span key={idx} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => addProjectToVault(proj)}
                      className="flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 hover:underline cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Skill Vault</span>
                    </button>
                    <button
                      onClick={() => handleOpenProjectDetails(proj)}
                      className="px-4 py-2 rounded-2xl bg-[#0c1e3d] hover:bg-blue-900 text-white font-extrabold text-xs flex items-center gap-1 shadow-xs transition-apple cursor-pointer"
                    >
                      <span>Project Details</span>
                      <ChevronRight className="w-4 h-4 text-cyan-300" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* DEEP PROJECT SPECIFICATION MODAL */}
          {selectedProject && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-4xl bg-white rounded-3xl p-6 lg:p-8 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-6"
              >
                {/* Modal Header */}
                <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 uppercase">
                        {selectedProject.level} Project Specification
                      </span>
                      {selectedProject.domain && (
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                          Domain: {selectedProject.domain}
                        </span>
                      )}
                      {selectedProject.technology && (
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200">
                          {selectedProject.technology}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-extrabold text-[#0c1e3d]">{selectedProject.title}</h2>
                  </div>
                  <button
                    onClick={() => setSelectedProject(null)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold text-xs cursor-pointer"
                  >
                    Close ✕
                  </button>
                </div>

                {isLoadingDetails && (
                  <div className="p-8 text-center space-y-3 bg-blue-50/50 rounded-2xl border border-blue-100">
                    <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
                    <p className="text-xs font-bold text-blue-900">
                      Expanding Deep 300–400 Word Project Specification & Scenarios for "{selectedProject.title}"...
                    </p>
                  </div>
                )}

                {detailsError && (
                  <div className="p-3 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold">
                    {detailsError}
                  </div>
                )}

                {/* 1. DEEP PROJECT DESCRIPTION (300-400 words) */}
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-blue-600" />
                    Detailed Project Architecture & Deep Explanation (~300–400 Words)
                  </h3>
                  <div className="p-5 rounded-2xl bg-blue-50/40 border border-blue-100 text-xs text-slate-700 leading-relaxed font-medium space-y-3 whitespace-pre-line">
                    {selectedProject.description}
                  </div>
                </div>

                {/* 2. PROBLEM STATEMENT & PRIMARY OBJECTIVE */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <h4 className="font-extrabold text-rose-900 text-[11px] uppercase tracking-wider">Real-World Problem Statement</h4>
                    <p className="text-slate-700 leading-relaxed font-medium">
                      {selectedProject.problemStatement || selectedProject.description}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <h4 className="font-extrabold text-blue-900 text-[11px] uppercase tracking-wider">Primary Objective</h4>
                    <p className="text-slate-700 leading-relaxed font-medium">
                      {selectedProject.primaryObjective || selectedProject.summary}
                    </p>
                  </div>
                </div>

                {/* 3. TARGET USER ROLES */}
                {selectedProject.userRolesList && selectedProject.userRolesList.length > 0 && (
                  <div className="space-y-2 text-xs">
                    <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-blue-600" />
                      Target User Roles & Access Permissions
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selectedProject.userRolesList.map((ur, idx) => (
                        <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-blue-900 text-xs">{ur.role}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800">
                              {ur.dataAccess}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 font-medium">{ur.responsibilities}</p>
                          <div className="flex flex-wrap gap-1 pt-1">
                            {ur.permissions.map((p, i) => (
                              <span key={i} className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                {p}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. REAL-WORLD OPERATIONAL SCENARIOS (4+) */}
                {selectedProject.realWorldScenarios && selectedProject.realWorldScenarios.length > 0 && (
                  <div className="space-y-3 text-xs">
                    <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Workflow className="w-4 h-4 text-amber-600" />
                      Real-World Operational Scenarios ({selectedProject.realWorldScenarios.length} Scenarios)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selectedProject.realWorldScenarios.map((sc, i) => (
                        <div key={i} className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-1.5 text-slate-700">
                          <div className="flex items-center justify-between border-b border-amber-200/60 pb-1">
                            <span className="font-extrabold text-amber-950 text-xs">Scenario {i + 1}: {sc.name}</span>
                            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">Actor: {sc.actor}</span>
                          </div>
                          <p className="text-[11px]"><strong>Condition:</strong> {sc.startingCondition}</p>
                          <p className="text-[11px]"><strong>User Action:</strong> {sc.userAction}</p>
                          <p className="text-[11px]"><strong>System Behavior:</strong> {sc.systemBehavior}</p>
                          <p className="text-[11px]"><strong>Expected Result:</strong> <span className="text-emerald-700 font-bold">{sc.expectedResult}</span></p>
                          {sc.possibleError && (
                            <p className="text-[10px] text-rose-700 italic"><strong>Possible Error Handling:</strong> {sc.possibleError}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. TECH STACK & SKILLS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Technology Stack</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedProject.techStack?.map((tech, idx) => (
                        <span key={idx} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-100">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Skills Acquired</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedProject.skills?.map((skill, idx) => (
                        <span key={idx} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 6. SYSTEM ARCHITECTURE & DATABASE DESIGN */}
                {(selectedProject.systemArchitecture || selectedProject.databaseDesign) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {selectedProject.systemArchitecture && (
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                        <h4 className="font-extrabold text-[#0c1e3d] text-[11px] uppercase tracking-wider flex items-center gap-1">
                          <Server className="w-3.5 h-3.5 text-blue-600" />
                          System Architecture
                        </h4>
                        <p className="text-slate-700 leading-relaxed font-medium">{selectedProject.systemArchitecture}</p>
                      </div>
                    )}
                    {selectedProject.databaseDesign && (
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                        <h4 className="font-extrabold text-[#0c1e3d] text-[11px] uppercase tracking-wider flex items-center gap-1">
                          <Database className="w-3.5 h-3.5 text-blue-600" />
                          Database Design Schema
                        </h4>
                        <p className="text-slate-700 leading-relaxed font-medium whitespace-pre-line">{selectedProject.databaseDesign}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* 7. EPICS & USER STORIES */}
                {selectedProject.epics && selectedProject.epics.length > 0 && (
                  <div className="space-y-3 text-xs">
                    <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <ListChecks className="w-4 h-4 text-blue-600" />
                      Epics, User Stories & Subtasks
                    </h3>
                    <div className="space-y-3">
                      {selectedProject.epics.map((epic, i) => (
                        <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                          <h4 className="font-extrabold text-[#0c1e3d] text-xs">{epic.title}</h4>
                          <p className="text-slate-600 text-[11px]">{epic.description}</p>
                          <div className="space-y-1.5 pl-2 border-l-2 border-blue-400">
                            {epic.userStories?.map((us, j) => (
                              <div key={j} className="text-[11px] text-slate-800">
                                <span className="font-bold text-blue-900">User Story {j + 1}: </span>
                                As a <em>{us.role}</em>, I want {us.want}, so that {us.benefit}.
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 8. GITHUB REPOSITORY STRUCTURE */}
                {selectedProject.githubTree && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Terminal className="w-4 h-4 text-cyan-600" />
                      GitHub Repository Architecture Tree
                    </h3>
                    <pre className="p-4 rounded-2xl bg-slate-900 text-cyan-200 font-mono text-xs overflow-x-auto">
                      {selectedProject.githubTree}
                    </pre>
                  </div>
                )}

                {/* 9. STUDENT VERIFICATION MILESTONES CHECKLIST (STUDENT CONTROLLED) */}
                {(() => {
                  const progress = getProjectProgress(selectedProject);
                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          Project-Specific Verification Milestones Checklist ({selectedProject.milestones?.length || 0} Milestones)
                        </h3>
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                          Progress: {progress.count}/{progress.total} Completed ({progress.pct}%)
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${progress.pct}%` }}
                        />
                      </div>

                      <p className="text-[11px] text-slate-500 italic">
                        *Verification milestones are unique to this project concept. Click "Mark as Complete" to toggle your student progress.
                      </p>

                      <div className="space-y-2">
                        {selectedProject.milestones?.map((ms, idx) => {
                          const isDone = Boolean(completedMilestones[selectedProject.id]?.[idx]);
                          return (
                            <div
                              key={idx}
                              className={`w-full flex items-center justify-between gap-3 text-xs font-semibold p-3.5 rounded-2xl border text-left transition-all ${
                                isDone
                                  ? 'bg-emerald-50/80 text-emerald-900 border-emerald-200'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50/40'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                ) : (
                                  <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                                )}
                                <span className={isDone ? 'line-through text-emerald-800' : ''}>{ms}</span>
                              </div>
                              <button
                                onClick={() => toggleMilestone(selectedProject.id, idx)}
                                className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-all ${
                                  isDone
                                    ? 'bg-emerald-200 text-emerald-900 hover:bg-emerald-300'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                }`}
                              >
                                {isDone ? '✓ Completed' : 'Mark as Complete'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => addProjectToVault(selectedProject)}
                    className="px-5 py-2.5 rounded-2xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Vault className="w-3.5 h-3.5" />
                    Save Evidence to Skill Vault
                  </button>
                  <button
                    onClick={async () => {
                      if (selectedProject) {
                        await submitStudentProject(selectedProject.id);
                        setProjects((prev) =>
                          prev.map((p) => (p.id === selectedProject.id ? { ...p, completed: true } : p))
                        );
                        alert(`"${selectedProject.title}" submission verified and added to student portfolio!`);
                        setSelectedProject(null);
                      }
                    }}
                    className="px-6 py-2.5 rounded-2xl bg-[#0c1e3d] hover:bg-blue-900 text-white font-extrabold text-xs shadow-md cursor-pointer"
                  >
                    Submit Completed Project ✓
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
