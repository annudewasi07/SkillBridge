import React, { useEffect, useMemo, useState, useRef } from 'react';
import { ResumeData } from '../types';
import { parseResumeFile } from '../utils/resumeParser';
import { exportResumeToDocx } from '../utils/docxExporter';
import { useAuth } from '../context/AuthContext';
import { analyzeResumeWithServer } from '../services/api';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Printer,
  Download,
  BarChart3,
  Wand2,
  BriefcaseBusiness,
  Minus,
  Eye,
  Upload,
  FileCheck2,
  Check,
  FileText
} from 'lucide-react';

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const roleKeywordMap: Record<string, string[]> = {
  'Full Stack Developer': ['AWS', 'CI/CD', 'System Design', 'Docker', 'Microservices', 'GraphQL', 'Redis', 'React', 'Node.js', 'PostgreSQL'],
  'AI Engineer': ['Python', 'RAG Architecture', 'Vector DBs', 'Prompt Engineering', 'MLOps', 'PyTorch', 'LangChain', 'Transformers', 'OpenAI API'],
  'Data Scientist': ['Python', 'SQL', 'Machine Learning', 'Statistics', 'Data Visualization', 'Pandas', 'Scikit-Learn', 'Deep Learning'],
  'Frontend Developer': ['React', 'TypeScript', 'Accessibility', 'Performance Optimization', 'Design Systems', 'Tailwind CSS', 'Vite', 'HTML5', 'CSS3'],
  'Backend Developer': ['Node.js', 'PostgreSQL', 'Microservices', 'Redis', 'Docker', 'System Design', 'Kafka', 'Express.js', 'REST APIs'],
  'DevOps Engineer': ['Docker', 'Kubernetes', 'AWS', 'Terraform', 'CI/CD', 'Prometheus', 'Linux', 'Ansible', 'Bash'],
  'Cybersecurity Engineer': ['SIEM', 'Penetration Testing', 'Network Security', 'Cryptography', 'Identity & Access Management', 'Python', 'Wireshark'],
  'Cloud Architect': ['AWS', 'Azure', 'GCP', 'Infrastructure as Code', 'Serverless', 'Microservices', 'Kubernetes', 'Cloud Security'],
  'Mobile Developer': ['React Native', 'Flutter', 'iOS', 'Android', 'Swift', 'Kotlin', 'REST APIs'],
  'Embedded Systems Engineer': ['C', 'C++', 'Microcontrollers', 'RTOS', 'Embedded Linux', 'I2C', 'SPI']
};

const buildUserResumeFromProfile = (currentUser: any, currentStudent: any): ResumeData => {
  const name = currentUser?.name || currentStudent?.name || '';
  const email = currentUser?.email || currentStudent?.email || '';
  const phone = currentStudent?.phone || '';
  const location = currentStudent?.location || (currentStudent?.collegeName ? `${currentStudent.collegeName}` : '');
  const linkedin = currentStudent?.linkedin || '';
  const github = currentStudent?.github || '';
  const summary = currentStudent?.bio || (currentStudent?.targetCareer ? `Motivated ${currentStudent.targetCareer} professional with a strong foundation in modern software engineering, problem solving, and technical solution delivery.` : '');

  const education = (currentStudent?.collegeName || currentStudent?.branch || currentStudent?.cgpa || currentStudent?.graduationYear) ? [
    {
      degree: currentStudent?.branch ? `B.Tech in ${currentStudent.branch}` : 'Bachelor of Technology',
      institution: currentStudent?.collegeName || 'University / Institution',
      year: currentStudent?.graduationYear ? `2022 - ${currentStudent.graduationYear}` : '2022 - 2026',
      cgpa: currentStudent?.cgpa ? `${currentStudent.cgpa} / 10` : ''
    }
  ] : [];

  const skills = Array.isArray(currentStudent?.skills) ? currentStudent.skills : [];

  const rawProjects = Array.isArray(currentStudent?.projects) ? currentStudent.projects : [];
  const projects = rawProjects.map((p: any) => ({
    title: p.title || 'Portfolio Project',
    description: p.description || p.summary || '',
    techStack: Array.isArray(p.techStack) ? p.techStack.join(', ') : (p.techStack || p.skills?.join(', ') || p.language || ''),
    link: p.link || p.githubUrl || p.liveUrl || ''
  }));

  const rawExperience = Array.isArray(currentStudent?.experience) ? currentStudent.experience : [];
  const experience = rawExperience.map((e: any) => ({
    title: e.title || e.role || 'Software Intern',
    company: e.company || 'Company',
    duration: e.duration || e.period || '',
    highlights: e.highlights || e.description || ''
  }));

  const certifications = Array.isArray(currentStudent?.certifications) ? currentStudent.certifications : [];
  const achievements = Array.isArray(currentStudent?.achievements) ? currentStudent.achievements : [];

  return {
    personalInfo: { name, email, phone, location, linkedin, github, summary },
    education,
    skills,
    projects,
    experience,
    certifications,
    achievements,
    atsScore: 0
  };
};

export const ResumeBuilderPage: React.FC = () => {
  const { user, student, updateStudentData } = useAuth();

  const userKey = user?.id || user?.email || 'authenticated_student';

  const [targetRole, setTargetRole] = useState<string>(() => {
    return student?.targetCareer || 'Full Stack Developer';
  });
  const [opportunityKeywords, setOpportunityKeywords] = useState<string[]>([]);

  useEffect(() => {
    if (student?.targetCareer) {
      setTargetRole(student.targetCareer);
    }
  }, [student?.targetCareer]);

  useEffect(() => {
    try {
      const rawContext = sessionStorage.getItem('pathfinder_opportunity_context');
      if (!rawContext) return;
      const context = JSON.parse(rawContext) as { title?: string; keywords?: string[] };
      if (context.title) setTargetRole(context.title);
      if (Array.isArray(context.keywords)) setOpportunityKeywords(context.keywords.filter((item) => typeof item === 'string'));
    } catch {}
  }, []);

  const [resume, setResume] = useState<ResumeData>(() => {
    try {
      const saved = localStorage.getItem(`pathfinder_resume_${userKey}`);
      if (saved) {
        const parsed = JSON.parse(saved) as ResumeData;
        if (user?.name) parsed.personalInfo.name = user.name;
        if (user?.email) parsed.personalInfo.email = user.email;
        return parsed;
      }
    } catch {}
    return buildUserResumeFromProfile(user, student);
  });

  useEffect(() => {
    if (userKey) {
      try {
        localStorage.setItem(`pathfinder_resume_${userKey}`, JSON.stringify(resume));
      } catch {}
    }
    const hasSyncableContent =
      resume.skills.length > 0 ||
      resume.projects.length > 0 ||
      resume.experience.length > 0 ||
      Boolean((resume.personalInfo.summary || '').trim());
    if (!hasSyncableContent) return;

    const timer = window.setTimeout(() => {
      void analyzeResumeWithServer({ ...resume, targetRole });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [resume, userKey, targetRole]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);

  const [previewZoom, setPreviewZoom] = useState(100);
  const [highlightedSuggestion, setHighlightedSuggestion] = useState<{ kind: 'project' | 'experience'; index: number } | null>(null);
  const [showSuggestionSuccess, setShowSuggestionSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!highlightedSuggestion) return;
    const timer = window.setTimeout(() => setHighlightedSuggestion(null), 2600);
    return () => window.clearTimeout(timer);
  }, [highlightedSuggestion]);

  useEffect(() => {
    if (!showSuggestionSuccess) return;
    const timer = window.setTimeout(() => setShowSuggestionSuccess(null), 3000);
    return () => window.clearTimeout(timer);
  }, [showSuggestionSuccess]);

  // Handle Resume File Upload (PDF & DOCX)
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const parsedResume = await parseResumeFile(file);
      // Retain authenticated user's name & email
      parsedResume.personalInfo.name = user?.name || parsedResume.personalInfo.name;
      parsedResume.personalInfo.email = user?.email || parsedResume.personalInfo.email;
      setResume(parsedResume);
      void analyzeResumeWithServer({ ...parsedResume, targetRole });
      setUploadSuccessMsg(`Successfully parsed & auto-filled resume from "${file.name}"!`);
    } catch (err) {
      console.error('Failed to parse uploaded file:', err);
      alert('Could not parse the selected file. Please make sure it is a valid PDF or DOCX file.');
    } finally {
      setIsUploading(false);
      if (event.target) event.target.value = '';
    }
  };

  // Derived Insights & Dynamic ATS Scoring
  const derivedInsights = useMemo(() => {
    const roleKeywords = opportunityKeywords.length ? opportunityKeywords : (roleKeywordMap[targetRole] || roleKeywordMap['Full Stack Developer'] || []);

    const allSkills = resume.skills.map((s) => s.toLowerCase());
    const projectText = resume.projects.map((p) => `${p.title} ${p.description} ${p.techStack}`).join(' ').toLowerCase();
    const experienceText = resume.experience.map((e) => `${e.title} ${e.company} ${e.highlights}`).join(' ').toLowerCase();
    const summaryText = (resume.personalInfo.summary || '').toLowerCase();
    const fullResumeText = `${summaryText} ${allSkills.join(' ')} ${projectText} ${experienceText}`;

    // Find missing target keywords
    const missingKeywords = roleKeywords.filter((keyword) => {
      return !fullResumeText.includes(keyword.toLowerCase());
    });

    const matchedKeywordsCount = roleKeywords.length - missingKeywords.length;

    // Detect weak project bullets
    const weakProjects = resume.projects
      .map((proj, index) => {
        const hasMetrics = /\b\d+%|\b\d+\+\b|\b\d+ms\b|\b\d+x\b|\b\d+\s*(users|hours|requests|teams|saves|endpoints)\b/i.test(proj.description);
        const isWeak = !proj.description || proj.description.length < 50 || !hasMetrics;

        const improvedSuggestion = proj.description && proj.description.trim()
          ? `${proj.description.trim()} [Add your contribution and a result you can verify.]`
          : `Built ${proj.title || '[project name]'} using ${proj.techStack || '[technologies used]'} to [problem solved]; contributed [your work] and achieved [verified result, if available].`;

        return {
          index,
          title: proj.title,
          text: proj.description,
          isWeak,
          improvedSuggestion
        };
      })
      .filter((p) => p.isWeak);

    // Detect weak experience bullets
    const weakExperience = resume.experience
      .map((exp, index) => {
        const hasMetrics = /\b\d+%|\b\d+\+\b|\b\d+ms\b|\b\d+x\b|\b\d+\s*(users|hours|requests|teams|saves|endpoints)\b/i.test(exp.highlights);
        const isWeak = !exp.highlights || exp.highlights.length < 50 || !hasMetrics;

        const improvedSuggestion = exp.highlights && exp.highlights.trim()
          ? `${exp.highlights.trim()} [Add your contribution and an outcome you can substantiate.]`
          : `${exp.title || '[role]'} at ${exp.company || '[organization]'}: [describe your contribution and its verifiable outcome].`;

        return {
          index,
          company: exp.company,
          title: exp.title,
          text: exp.highlights,
          isWeak,
          improvedSuggestion
        };
      })
      .filter((e) => e.isWeak);

    const totalBullets = resume.projects.length + resume.experience.length;
    const quantifiedProjects = resume.projects.filter((p) =>
      /\b\d+%|\b\d+\+\b|\b\d+ms\b|\b\d+x\b|\b\d+\s*(users|hours|requests|teams|saves|endpoints)\b/i.test(p.description)
    ).length;
    const quantifiedExperience = resume.experience.filter((e) =>
      /\b\d+%|\b\d+\+\b|\b\d+ms\b|\b\d+x\b|\b\d+\s*(users|hours|requests|teams|saves|endpoints)\b/i.test(e.highlights)
    ).length;

    const hasEnoughData = resume.skills.length > 0 || resume.projects.length > 0 || resume.experience.length > 0 || Boolean(resume.personalInfo.summary.trim());

    // Score 1: Keyword Coverage (%)
    const keywordCoverage = roleKeywords.length > 0
      ? Math.round((matchedKeywordsCount / roleKeywords.length) * 100)
      : 0;

    // Score 2: Impact Proof (%)
    const quantifiedBullets = quantifiedProjects + quantifiedExperience;
    const impactProof = totalBullets > 0
      ? Math.round((quantifiedBullets / totalBullets) * 100)
      : (hasEnoughData ? 30 : 0);

    // Score 3: Formatting (%)
    let fScore = 0;
    if (resume.personalInfo.name.trim()) fScore += 15;
    if (resume.personalInfo.email.trim()) fScore += 15;
    if (resume.personalInfo.phone.trim() || resume.personalInfo.location.trim() || resume.personalInfo.linkedin.trim() || resume.personalInfo.github.trim()) fScore += 15;
    if (resume.personalInfo.summary.trim().length > 30) fScore += 15;
    if (resume.skills.length >= 3) fScore += 15;
    if (resume.projects.length >= 1) fScore += 15;
    if (resume.education.length >= 1) fScore += 10;
    const formatting = clamp(fScore, 0, 100);

    // Score 4: Role Fit (%)
    const roleAlignment = Math.round(
      keywordCoverage * 0.5 +
      (resume.projects.length > 0 ? 25 : 0) +
      (resume.experience.length > 0 ? 25 : 0)
    );

    const overallAtsScore = hasEnoughData
      ? Math.round(keywordCoverage * 0.35 + impactProof * 0.35 + clamp(roleAlignment, 0, 100) * 0.15 + formatting * 0.15)
      : 0;

    return {
      hasEnoughData,
      scoreBreakdown: {
        keywordCoverage: hasEnoughData ? keywordCoverage : 0,
        impactProof: hasEnoughData ? impactProof : 0,
        roleAlignment: hasEnoughData ? clamp(roleAlignment, 0, 100) : 0,
        formatting: hasEnoughData ? formatting : 0
      },
      overallAtsScore,
      missingKeywords,
      weakProjects,
      weakExperience,
      quantifiedProjects,
      totalBullets,
      hasWeakBullets: weakProjects.length > 0 || weakExperience.length > 0
    };
  }, [resume, targetRole, opportunityKeywords]);

  // AI Rewrite Suggestions list derived directly from user's actual weak bullets
  const rewriteSuggestions = useMemo(() => {
    const list: Array<{
      id: string;
      kind: 'project' | 'experience';
      index: number;
      source: string;
      original: string;
      suggestion: string;
      impact: string;
    }> = [];

    derivedInsights.weakProjects.forEach((item) => {
      list.push({
        id: `project-${item.index}`,
        kind: 'project',
        index: item.index,
        source: `Project: ${item.title || 'Untitled Project'}`,
        original: item.text || '(No description provided)',
        suggestion: item.improvedSuggestion,
        impact: 'Add verified detail'
      });
    });

    derivedInsights.weakExperience.forEach((item) => {
      list.push({
        id: `experience-${item.index}`,
        kind: 'experience',
        index: item.index,
        source: `Experience: ${item.title || 'Role'} at ${item.company || 'Company'}`,
        original: item.text || '(No highlights provided)',
        suggestion: item.improvedSuggestion,
        impact: 'Add verified detail'
      });
    });

    return list;
  }, [derivedInsights]);

  // Single Suggestion Handler
  const applySingleSuggestion = (suggestion: { kind: 'project' | 'experience'; index: number; suggestion: string }) => {
    if (suggestion.kind === 'project') {
      const nextProjects = [...resume.projects];
      if (nextProjects[suggestion.index]) {
        nextProjects[suggestion.index].description = suggestion.suggestion;
        setResume({ ...resume, projects: nextProjects });
        setHighlightedSuggestion({ kind: 'project', index: suggestion.index });
        setShowSuggestionSuccess('Added an editable evidence prompt. Replace the bracketed text before using this bullet.');
      }
    } else {
      const nextExperience = [...resume.experience];
      if (nextExperience[suggestion.index]) {
        nextExperience[suggestion.index].highlights = suggestion.suggestion;
        setResume({ ...resume, experience: nextExperience });
        setHighlightedSuggestion({ kind: 'experience', index: suggestion.index });
        setShowSuggestionSuccess('Added an editable evidence prompt. Replace the bracketed text before using this bullet.');
      }
    }
  };

  // Apply All Suggestions Handler
  const applyAllSuggestions = () => {
    let updatedProjects = [...resume.projects];
    let updatedExperience = [...resume.experience];

    derivedInsights.weakProjects.forEach((item) => {
      if (updatedProjects[item.index]) {
        updatedProjects[item.index].description = item.improvedSuggestion;
      }
    });

    derivedInsights.weakExperience.forEach((item) => {
      if (updatedExperience[item.index]) {
        updatedExperience[item.index].highlights = item.improvedSuggestion;
      }
    });

    setResume({
      ...resume,
      projects: updatedProjects,
      experience: updatedExperience,
      atsScore: derivedInsights.overallAtsScore
    });
    setShowSuggestionSuccess('Added editable prompts to the bullets. Replace bracketed text with facts you can support.');
  };

  // Add missing keyword to skills and update user DB record
  const addKeywordToSkills = (keyword: string) => {
    if (!window.confirm(`Add “${keyword}” as a skill claim? Only confirm it if you can support it with your work or experience.`)) return;
    if (!resume.skills.some((s) => s.toLowerCase() === keyword.toLowerCase())) {
      const newSkills = [...resume.skills, keyword];
      setResume({ ...resume, skills: newSkills });

      const existingStudentSkills = Array.isArray(student?.skills) ? student.skills : [];
      if (!existingStudentSkills.some((s) => s.toLowerCase() === keyword.toLowerCase())) {
        updateStudentData({ skills: [...existingStudentSkills, keyword] });
      }

      setShowSuggestionSuccess(`Added “${keyword}” as a student-provided skill claim.`);
    }
  };

  // Add / Remove helpers
  const addProject = () => {
    setResume({
      ...resume,
      projects: [
        ...resume.projects,
        {
          title: '',
          description: '',
          techStack: '',
          link: ''
        }
      ]
    });
  };

  const removeProject = (index: number) => {
    setResume({ ...resume, projects: resume.projects.filter((_, idx) => idx !== index) });
  };

  const addExperience = () => {
    setResume({
      ...resume,
      experience: [
        ...resume.experience,
        {
          title: '',
          company: '',
          duration: '',
          highlights: ''
        }
      ]
    });
  };

  const removeExperience = (index: number) => {
    setResume({ ...resume, experience: resume.experience.filter((_, idx) => idx !== index) });
  };

  // Role options dropdown array
  const availableRoles = useMemo(() => {
    const defaultList = Object.keys(roleKeywordMap);
    if (targetRole && !defaultList.includes(targetRole)) {
      return [targetRole, ...defaultList];
    }
    return defaultList;
  }, [targetRole]);

  return (
    <div className="space-y-6 pb-16">
      {/* Top Action Header Bar */}
      <div className="bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/30 p-6 lg:p-7 rounded-3xl border border-blue-200/80 shadow-xl shadow-blue-900/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden print:hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase bg-indigo-100/70 text-indigo-700 border border-indigo-200/80 shadow-2xs">
              ATS RESUME OS
            </span>
            <h1 className="text-2xl lg:text-3xl font-black text-[#0F172A] tracking-tight">Resume Builder & Optimizer</h1>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Upload PDF/DOCX resumes, extract details automatically, optimize for ATS scan algorithms, and export live documents.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 relative z-10 shrink-0">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf,.docx,.doc,.txt"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="flex items-center gap-2 px-4.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white text-xs font-black shadow-md shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 hover:scale-[1.01] transition-all cursor-pointer disabled:opacity-50 border border-blue-400/30"
            title="Upload PDF or DOCX file to auto-extract details"
          >
            <Upload className={`w-4 h-4 text-cyan-300 ${isUploading ? 'animate-bounce' : ''}`} />
            <span>{isUploading ? 'Parsing File...' : 'Upload Resume (PDF / DOCX)'}</span>
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shadow-md hover:shadow-lg transition-all cursor-pointer border border-slate-800"
            title="Export clean ATS formatted printable PDF"
          >
            <Printer className="w-4 h-4 text-slate-300" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={() => exportResumeToDocx(resume)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-500/20 hover:shadow-lg transition-all cursor-pointer border border-emerald-500/30"
            title="Download editable Microsoft Word (.docx) file"
          >
            <Download className="w-4 h-4 text-emerald-200" />
            <span>Export DOCX</span>
          </button>
        </div>
      </div>

      {/* Upload Notification Toast */}
      {uploadSuccessMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-black text-emerald-800 flex items-center justify-between shadow-2xs animate-fade-in print:hidden">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-emerald-600" />
            <span>{uploadSuccessMsg}</span>
          </div>
          <button
            onClick={() => setUploadSuccessMsg(null)}
            className="text-xs text-emerald-600 hover:text-emerald-900 font-extrabold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Success Banner */}
      {showSuggestionSuccess && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5 text-xs font-black text-indigo-800 flex items-center justify-between shadow-2xs print:hidden">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
            <span>{showSuggestionSuccess}</span>
          </div>
          <button onClick={() => setShowSuggestionSuccess(null)} className="text-xs text-indigo-500 hover:text-indigo-800 font-bold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Responsive Grid Layout (Editor on Left 60%, Sticky Preview on Right 40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] xl:grid-cols-[60%_40%] gap-8 items-start">
        
        {/* LEFT COLUMN: Resume Editor & ATS Insights (60%) */}
        <div className="space-y-6 print:hidden">

          {/* Section 1: Resume Editor Form */}
          <div className="bg-white p-6 lg:p-7 rounded-3xl border border-blue-200/80 shadow-md shadow-blue-900/5 space-y-6">
            <div className="flex items-center justify-between border-b border-blue-100/80 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
                  <FileText className="w-5 h-5" />
                </div>
                <h2 className="text-base font-black text-[#0F172A]">Resume Editor</h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-50 text-[10px] font-black uppercase tracking-[0.16em] text-blue-700 border border-blue-200/90 shadow-2xs">
                Live Reactive
              </span>
            </div>

            <div className="space-y-6">
              {/* Personal Details */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[0.19em] text-blue-900">1. Personal Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={resume.personalInfo.name}
                    onChange={(e) => setResume({ ...resume, personalInfo: { ...resume.personalInfo, name: e.target.value } })}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Full Name"
                  />
                  <input
                    type="email"
                    value={resume.personalInfo.email}
                    onChange={(e) => setResume({ ...resume, personalInfo: { ...resume.personalInfo, email: e.target.value } })}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Email Address"
                  />
                  <input
                    type="text"
                    value={resume.personalInfo.phone}
                    onChange={(e) => setResume({ ...resume, personalInfo: { ...resume.personalInfo, phone: e.target.value } })}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Phone Number"
                  />
                  <input
                    type="text"
                    value={resume.personalInfo.location}
                    onChange={(e) => setResume({ ...resume, personalInfo: { ...resume.personalInfo, location: e.target.value } })}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Location (City, State / Country)"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={resume.personalInfo.linkedin}
                    onChange={(e) => setResume({ ...resume, personalInfo: { ...resume.personalInfo, linkedin: e.target.value } })}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="LinkedIn Profile URL"
                  />
                  <input
                    type="text"
                    value={resume.personalInfo.github}
                    onChange={(e) => setResume({ ...resume, personalInfo: { ...resume.personalInfo, github: e.target.value } })}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="GitHub / Portfolio URL"
                  />
                </div>
                <textarea
                  value={resume.personalInfo.summary}
                  onChange={(e) => setResume({ ...resume, personalInfo: { ...resume.personalInfo, summary: e.target.value } })}
                  rows={3}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Professional Summary (Highlight target role, key tech stack, and experience)"
                />
              </div>

              {/* Technical Skills */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[0.19em] text-blue-900">2. Technical Skills</h3>
                <input
                  type="text"
                  value={resume.skills.join(', ')}
                  onChange={(e) => {
                    const newSkills = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                    setResume({ ...resume, skills: newSkills });
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="React, TypeScript, Node.js, PostgreSQL, Docker..."
                />
              </div>

              {/* Portfolio Projects */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-extrabold uppercase tracking-[0.19em] text-blue-900">3. Projects</h3>
                  <button
                    onClick={addProject}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-1 text-[10px] font-extrabold transition-all"
                    type="button"
                  >
                    <Plus className="w-3 h-3" />
                    Add Project
                  </button>
                </div>

                {resume.projects.length > 0 ? (
                  resume.projects.map((proj, idx) => (
                    <div key={idx} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={proj.title}
                          onChange={(e) => {
                            const nextProjects = [...resume.projects];
                            nextProjects[idx].title = e.target.value;
                            setResume({ ...resume, projects: nextProjects });
                          }}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="Project Title"
                        />
                        <button
                          onClick={() => removeProject(idx)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-rose-600 transition-all"
                          type="button"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        value={proj.description}
                        onChange={(e) => {
                          const nextProjects = [...resume.projects];
                          nextProjects[idx].description = e.target.value;
                          setResume({ ...resume, projects: nextProjects });
                        }}
                        rows={2}
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="Describe the scope, your contribution, and an outcome you can verify"
                      />
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={proj.techStack}
                          onChange={(e) => {
                            const nextProjects = [...resume.projects];
                            nextProjects[idx].techStack = e.target.value;
                            setResume({ ...resume, projects: nextProjects });
                          }}
                          className="p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="Tech stack (React, Node.js...)"
                        />
                        <input
                          type="text"
                          value={proj.link}
                          onChange={(e) => {
                            const nextProjects = [...resume.projects];
                            nextProjects[idx].link = e.target.value;
                            setResume({ ...resume, projects: nextProjects });
                          }}
                          className="p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="GitHub / Live URL"
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-center text-xs text-slate-400">
                    No projects added yet. Click &quot;Add Project&quot; to showcase your real work.
                  </div>
                )}
              </div>

              {/* Experience */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-extrabold uppercase tracking-[0.19em] text-blue-900">4. Work Experience</h3>
                  <button
                    onClick={addExperience}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-1 text-[10px] font-extrabold transition-all"
                    type="button"
                  >
                    <Plus className="w-3 h-3" />
                    Add Experience
                  </button>
                </div>

                {resume.experience.length > 0 ? (
                  resume.experience.map((experience, idx) => (
                    <div key={idx} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={experience.title}
                          onChange={(e) => {
                            const nextExperience = [...resume.experience];
                            nextExperience[idx].title = e.target.value;
                            setResume({ ...resume, experience: nextExperience });
                          }}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="Role Title (e.g. Software Engineer Intern)"
                        />
                        <button
                          type="button"
                          onClick={() => removeExperience(idx)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-rose-600 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={experience.company}
                          onChange={(e) => {
                            const nextExperience = [...resume.experience];
                            nextExperience[idx].company = e.target.value;
                            setResume({ ...resume, experience: nextExperience });
                          }}
                          className="p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="Company Name"
                        />
                        <input
                          type="text"
                          value={experience.duration}
                          onChange={(e) => {
                            const nextExperience = [...resume.experience];
                            nextExperience[idx].duration = e.target.value;
                            setResume({ ...resume, experience: nextExperience });
                          }}
                          className="p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="Duration (e.g. May 2025 - Jul 2025)"
                        />
                      </div>
                      <textarea
                        value={experience.highlights}
                        onChange={(e) => {
                          const nextExperience = [...resume.experience];
                          nextExperience[idx].highlights = e.target.value;
                          setResume({ ...resume, experience: nextExperience });
                        }}
                        rows={2}
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="Impact highlights (Quantifiable results, team size, tools)"
                      />
                    </div>
                  ))
                ) : (
                  <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-center text-xs text-slate-400">
                    No work experience added yet. Click &quot;Add Experience&quot; if applicable.
                  </div>
                )}
              </div>

              {/* Education & Credentials */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[0.19em] text-blue-900">5. Credentials & Education</h3>
                <input
                  type="text"
                  value={resume.certifications.join(', ')}
                  onChange={(e) =>
                    setResume({ ...resume, certifications: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Certifications (AWS Certified, Meta Front-End...)"
                />
                <input
                  type="text"
                  value={resume.achievements.join(', ')}
                  onChange={(e) =>
                    setResume({ ...resume, achievements: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Achievements (Hackathon Winner, LeetCode 500+...)"
                />
              </div>
            </div>
          </div>

          {/* Section 2: ATS Insights & Score Breakdown */}
          <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <h2 className="text-base font-extrabold text-slate-900">ATS Insights & Target Alignment</h2>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
                <BriefcaseBusiness className="w-3.5 h-3.5 text-indigo-600" />
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="bg-transparent text-[11px] font-extrabold text-slate-700 outline-none cursor-pointer"
                >
                  {availableRoles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Score Overview */}
            {derivedInsights.hasEnoughData ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-700 font-bold mb-1">
                    <span>Keyword Match</span>
                    <span className="text-indigo-600 font-black">{derivedInsights.scoreBreakdown.keywordCoverage}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full rounded-full bg-indigo-600 transition-all duration-500" style={{ width: `${derivedInsights.scoreBreakdown.keywordCoverage}%` }} />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-700 font-bold mb-1">
                    <span>Impact Signals</span>
                    <span className="text-blue-600 font-black">{derivedInsights.scoreBreakdown.impactProof}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${derivedInsights.scoreBreakdown.impactProof}%` }} />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-700 font-bold mb-1">
                    <span>Role Fit</span>
                    <span className="text-violet-600 font-black">{derivedInsights.scoreBreakdown.roleAlignment}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full rounded-full bg-violet-600 transition-all duration-500" style={{ width: `${derivedInsights.scoreBreakdown.roleAlignment}%` }} />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-700 font-bold mb-1">
                    <span>Formatting</span>
                    <span className="text-emerald-600 font-black">{derivedInsights.scoreBreakdown.formatting}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-600 transition-all duration-500" style={{ width: `${derivedInsights.scoreBreakdown.formatting}%` }} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500 font-medium">
                Add skills, projects, or work experience to calculate ATS metrics for <span className="font-bold text-indigo-600">{targetRole}</span>.
              </div>
            )}

            {/* Missing Keywords Suggestion Chips */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                  Missing Target Keywords ({targetRole})
                </p>
                <span className="text-[10px] text-indigo-600 font-bold">Click + to add instantly to skills</span>
              </div>
              {derivedInsights.missingKeywords.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {derivedInsights.missingKeywords.map((keyword) => (
                    <button
                      key={keyword}
                      onClick={() => addKeywordToSkills(keyword)}
                      className="group flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold transition-all"
                      type="button"
                    >
                      <Plus className="w-3.5 h-3.5 text-indigo-500 group-hover:scale-125 transition-transform" />
                      <span>{keyword}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 font-extrabold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Great coverage! All core keywords for {targetRole} are present in your resume.</span>
                </div>
              )}
            </div>

            {/* Weak Bullets Detection */}
            {derivedInsights.hasWeakBullets && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-amber-800 font-extrabold text-xs">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Weak Bullet Points Detected ({derivedInsights.weakProjects.length + derivedInsights.weakExperience.length})</span>
                </div>
                <p className="text-xs text-slate-600">
                  Some bullets could explain your contribution or outcomes more clearly. Add measurements only when you can support them with evidence.
                </p>
              </div>
            )}
          </div>

          {/* Section 3: AI Improvements (Before vs After & Apply All) */}
          <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Wand2 className="w-4.5 h-4.5 text-indigo-600" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Resume Bullet Coach</h2>
                  <p className="text-[11px] text-slate-500">Editable prompts based on your resume; replace bracketed text with facts you can support</p>
                </div>
              </div>

              {rewriteSuggestions.length > 0 && (
                <button
                  onClick={applyAllSuggestions}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs font-black shadow-md shadow-indigo-500/25 transition-all"
                  type="button"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Apply All Suggestions ({rewriteSuggestions.length})</span>
                </button>
              )}
            </div>

            {rewriteSuggestions.length > 0 ? (
              <div className="space-y-4">
                {rewriteSuggestions.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">{item.source}</span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
                        {item.impact}
                      </span>
                    </div>

                    {/* Before vs After Visual Comparison */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {/* Before */}
                      <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 space-y-1">
                        <span className="text-[10px] font-black uppercase text-rose-600 tracking-wider">Before (Current)</span>
                        <p className="text-slate-600 line-through leading-relaxed">{item.original}</p>
                      </div>

                      {/* After */}
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-1">
                        <span className="text-[10px] font-black uppercase text-emerald-700 tracking-wider">Suggested draft (review for accuracy)</span>
                        <p className="text-slate-900 font-semibold leading-relaxed">{item.suggestion}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => applySingleSuggestion(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold transition-all"
                      type="button"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Apply Improvement</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-1">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <p className="text-sm font-black text-slate-900">
                  {resume.projects.length === 0 && resume.experience.length === 0
                    ? 'No bullet points to optimize yet'
                    : 'All Bullet Points are High Impact!'}
                </p>
                <p className="text-xs text-emerald-700">
                  {resume.projects.length === 0 && resume.experience.length === 0
                    ? 'Add projects or experience entries above to receive AI bullet point recommendations.'
                    : 'Your resume items feature quantitative metrics, measurable results, and strong technical verbs.'}
                </p>
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: Sticky Live Resume Preview (40%) */}
        <div className="sticky top-6 self-start space-y-4 print:w-full print:static">
          <div className="glass-card p-5 rounded-3xl border border-slate-200/80 shadow-lg space-y-4 print:shadow-none print:border-none print:p-0">
            {/* Live Preview Header Toolbar */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-indigo-600" />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Live Resume Preview</h2>
                  <p className="text-[10px] text-slate-500">Real-time sticky preview rendering</p>
                </div>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  onClick={() => setPreviewZoom((v) => Math.max(75, v - 10))}
                  className="rounded-lg p-1 text-slate-600 hover:bg-white"
                  title="Zoom Out"
                  type="button"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-black px-1 text-slate-700">{previewZoom}%</span>
                <button
                  onClick={() => setPreviewZoom((v) => Math.min(120, v + 10))}
                  className="rounded-lg p-1 text-slate-600 hover:bg-white"
                  title="Zoom In"
                  type="button"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Sticky Live Resume Document View */}
            <div
              className="max-h-[82vh] overflow-y-auto pr-1 scrollbar-thin transition-all print:max-h-none print:overflow-visible"
              style={{ zoom: `${previewZoom / 100}` }}
            >
              <div className="rounded-2xl border border-slate-300 bg-white p-7 shadow-md space-y-5 text-slate-900 print:shadow-none print:border-none print:p-0">
                {/* Document Header */}
                <div className="text-center border-b border-slate-300 pb-4">
                  <h1 className="text-2xl font-extrabold uppercase tracking-wide text-slate-900">
                    {resume.personalInfo.name || 'Your Name'}
                  </h1>
                  <p className="text-xs font-semibold text-slate-600 mt-1">
                    {[resume.personalInfo.email, resume.personalInfo.phone, resume.personalInfo.location].filter(Boolean).join('  •  ')}
                  </p>
                  <p className="text-xs font-semibold text-blue-700 mt-0.5">
                    {[resume.personalInfo.linkedin, resume.personalInfo.github].filter(Boolean).join('  •  ')}
                  </p>
                </div>

                {/* Professional Summary */}
                {resume.personalInfo.summary && (
                  <div>
                    <h2 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-900 border-b border-slate-200 pb-1 mb-1.5">
                      Professional Summary
                    </h2>
                    <p className="text-xs text-slate-700 leading-relaxed">{resume.personalInfo.summary}</p>
                  </div>
                )}

                {/* Technical Skills */}
                {resume.skills.length > 0 && (
                  <div>
                    <h2 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-900 border-b border-slate-200 pb-1 mb-1.5">
                      Technical Skills
                    </h2>
                    <p className="text-xs text-slate-800 font-bold">{resume.skills.join('  •  ')}</p>
                  </div>
                )}

                {/* Featured Projects */}
                <div>
                  <h2 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-900 border-b border-slate-200 pb-1 mb-2">
                    Featured Projects
                  </h2>
                  {resume.projects.length > 0 ? (
                    <div className="space-y-3">
                      {resume.projects.map((project, idx) => {
                        const isHighlighted = highlightedSuggestion?.kind === 'project' && highlightedSuggestion.index === idx;

                        return (
                          <div
                            key={idx}
                            className={`space-y-1 rounded-xl p-2.5 transition-all duration-300 ${
                              isHighlighted
                                ? 'border border-emerald-300 bg-emerald-50/80 ring-2 ring-emerald-200'
                                : 'border border-slate-200 bg-slate-50/60'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-bold text-slate-900 gap-3">
                              <span>{project.title || 'Untitled Project'}</span>
                              {project.link && (
                                <span className="text-blue-700 font-semibold text-[11px] truncate">{project.link}</span>
                              )}
                            </div>
                            {project.description && (
                              <p className="text-xs text-slate-700 leading-relaxed">{project.description}</p>
                            )}
                            {project.techStack && (
                              <p className="text-[11px] text-slate-600 font-semibold">{project.techStack}</p>
                            )}
                            {isHighlighted && (
                              <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-700">
                                Updated via AI
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No projects added yet</p>
                  )}
                </div>

                {/* Experience */}
                <div>
                  <h2 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-900 border-b border-slate-200 pb-1 mb-2">
                    Work Experience
                  </h2>
                  {resume.experience.length > 0 ? (
                    <div className="space-y-3">
                      {resume.experience.map((exp, idx) => {
                        const isHighlighted = highlightedSuggestion?.kind === 'experience' && highlightedSuggestion.index === idx;

                        return (
                          <div
                            key={idx}
                            className={`space-y-1 rounded-xl p-2.5 transition-all duration-300 ${
                              isHighlighted
                                ? 'border border-emerald-300 bg-emerald-50/80 ring-2 ring-emerald-200'
                                : 'border border-slate-200 bg-slate-50/60'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-bold text-slate-900 gap-3">
                              <span>{exp.title || 'Role Title'}</span>
                              {exp.duration && (
                                <span className="text-slate-500 font-medium text-[11px]">{exp.duration}</span>
                              )}
                            </div>
                            {exp.company && (
                              <p className="text-[11px] text-slate-600 font-bold">{exp.company}</p>
                            )}
                            {exp.highlights && (
                              <p className="text-xs text-slate-700 leading-relaxed">{exp.highlights}</p>
                            )}
                            {isHighlighted && (
                              <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-700">
                                Updated via AI
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No work experience added yet</p>
                  )}
                </div>

                {/* Education */}
                {resume.education.length > 0 && (
                  <div>
                    <h2 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-900 border-b border-slate-200 pb-1 mb-2">
                      Education
                    </h2>
                    <div className="space-y-2">
                      {resume.education.map((edu, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs font-bold text-slate-900 gap-4">
                          <div>
                            <span>{edu.degree}</span>
                            <p className="text-slate-600 font-normal text-[11px]">{edu.institution}</p>
                          </div>
                          <span className="text-slate-600 text-[11px]">
                            {edu.cgpa ? `${edu.cgpa} ` : ''}{edu.year ? `(${edu.year})` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Certifications & Achievements */}
                {(resume.certifications.length > 0 || resume.achievements.length > 0) && (
                  <div>
                    <h2 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-900 border-b border-slate-200 pb-1 mb-2">
                      Certifications & Achievements
                    </h2>
                    <div className="space-y-1 text-xs text-slate-700">
                      {resume.certifications.map((cert, idx) => (
                        <p key={idx}>• {cert}</p>
                      ))}
                      {resume.achievements.map((ach, idx) => (
                        <p key={idx}>• {ach}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
