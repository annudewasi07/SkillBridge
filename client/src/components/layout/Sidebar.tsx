import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  LayoutDashboard, 
  Target, 
  Map, 
  BookOpen, 
  Code2, 
  FolderGit2, 
  Mic2, 
  FileCheck2, 
  Bot,
  Briefcase,
  Building2,
  Users,
  ShieldCheck,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  CalendarClock,
  BarChart3,
  ArrowRight,
  Compass,
  Handshake,
  BriefcaseBusiness,
  Trophy,
  GitBranch
} from 'lucide-react';
import { PathfinderLogo } from '../common/PathfinderLogo';

export const Sidebar: React.FC = () => {
  const { user, role, currentView, setCurrentView, isSidebarCollapsed, toggleSidebar } = useAuth();

  const authRole = user?.role || role || 'STUDENT';
  const effectiveRole = authRole === 'ADMIN' ? role : authRole;

  const studentNav = [
    { id: 'opportunity', label: 'Opportunity Forge', icon: Compass, iconColor: '#11a9bd' },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, iconColor: '#4f70e8' },
    { id: 'skillgap', label: 'Skill Gap', icon: Target, iconColor: '#e26c80' },
    { id: 'roadmap', label: 'Roadmap', icon: Map, iconColor: '#8a66d8' },
    { id: 'learn', label: 'Learn Module', icon: BookOpen, iconColor: '#20a779' },
    { id: 'practice', label: 'Practice Lab', icon: Code2, iconColor: '#d78a24' },
    { id: 'projects', label: 'Project Library', icon: FolderGit2, iconColor: '#e16f9c' },
    { id: 'communication', label: 'Communication Lab', icon: Mic2, iconColor: '#168fbd' },
    { id: 'resume', label: 'ATS Resume', icon: FileCheck2, iconColor: '#5476d4' },
    { id: 'mockinterview', label: 'AI Mock Interview', icon: Bot, iconColor: '#9a64d2' },
    { id: 'internships', label: 'Internship Finder', icon: BriefcaseBusiness, iconColor: '#2563eb' },
    { id: 'hackathons', label: 'Hackathon Finder', icon: Trophy, iconColor: '#d97706' },
    { id: 'opensource', label: 'Open Source', icon: GitBranch, iconColor: '#0284c7' },
    { id: 'mentor-connect', label: 'Find a Mentor', icon: Handshake, iconColor: '#ce6a92' },
  ];

  const recruiterNav = [
      { id: 'recruiter', label: 'Recruiter Dashboard', icon: Briefcase, iconColor: '#4f70e8' },
      { id: 'recruiter-interviews', label: 'Interview Pipeline', icon: CalendarClock, iconColor: '#d78a24' },
      { id: 'recruiter-analytics', label: 'Talent Analytics', icon: BarChart3, iconColor: '#20a779' }
  ];

  const collegeNav = [
    { id: 'college', label: 'Placement Analytics', icon: Building2, iconColor: '#168fbd' }
  ];

  const mentorNav = [
    { id: 'mentor', label: 'Mentor Portal', icon: Users, iconColor: '#8a66d8' }
  ];

  const adminNav = [
    { id: 'admin', label: 'Admin Panel', icon: ShieldCheck, iconColor: '#e16f9c' }
  ];

  let activeNav = studentNav;
  if (effectiveRole === 'RECRUITER') activeNav = recruiterNav;
  else if (effectiveRole === 'COLLEGE') activeNav = collegeNav;
  else if (effectiveRole === 'MENTOR') activeNav = mentorNav;
  else if (effectiveRole === 'ADMIN') activeNav = adminNav;

  return (
    <aside
      className={`hidden md:flex flex-col bg-slate-50/90 backdrop-blur-xl border-r border-blue-100/90 p-3.5 h-[calc(100vh-5rem)] sticky top-20 text-[#0F172A] shadow-[0_10px_35px_rgba(37,99,235,0.04)] transition-all duration-300 overflow-y-auto shrink-0 select-none ${
        isSidebarCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Sidebar Header & Collapse Toggle */}
      <div className="mb-4 flex items-center justify-between">
        {!isSidebarCollapsed ? (
          <div className="flex-1 flex items-center justify-between px-3.5 py-2.5 bg-white/90 backdrop-blur-md rounded-2xl border border-blue-100/80 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="drop-shadow-[0_0_8px_rgba(37,99,235,0.3)]">
                <PathfinderLogo size={22} />
              </div>
              <span className="text-xs font-black text-[#0F172A] uppercase tracking-wider">
                {effectiveRole} PORTAL
              </span>
            </div>
            <button
              onClick={toggleSidebar}
              title="Collapse Sidebar"
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50/80 rounded-xl transition-all duration-200 cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="w-full flex items-center justify-center py-1">
            <button
              onClick={toggleSidebar}
              title="Expand Sidebar"
              className="p-2.5 text-[#0F172A] bg-white hover:bg-blue-50/80 rounded-2xl border border-blue-200/80 shadow-2xs transition-all duration-200 cursor-pointer flex items-center justify-center hover:scale-105"
            >
              <PanelLeftOpen className="w-5 h-5 text-blue-600" />
            </button>
          </div>
        )}
      </div>

      <nav className="space-y-1.5 flex-1">
        {/* Home Hub button (For Student & Admin roles) */}
        {(effectiveRole === 'STUDENT' || effectiveRole === 'ADMIN') && (
          <button
            onClick={() => setCurrentView('home')}
            title={isSidebarCollapsed ? 'Home Hub' : undefined}
            className={`group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all duration-200 cursor-pointer relative overflow-hidden ${
              currentView === 'home'
                ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20'
                : 'text-slate-600 hover:text-[#0F172A] hover:bg-blue-50/70 border border-transparent'
            } ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
          >
            <Sparkles
              className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                currentView === 'home' ? 'text-white drop-shadow-xs' : 'text-blue-600'
              }`}
            />
            {!isSidebarCollapsed && (
              <span className={`truncate ${currentView === 'home' ? 'font-extrabold text-white' : 'font-semibold'}`}>
                Home Hub
              </span>
            )}
          </button>
        )}

        {activeNav.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              title={isSidebarCollapsed ? item.label : undefined}
              className={`group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs transition-all duration-200 cursor-pointer relative overflow-hidden ${
                isActive
                  ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20 font-extrabold'
                  : 'text-slate-600 hover:text-[#0F172A] hover:bg-blue-50/70 border border-transparent font-semibold'
              } ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon
                style={{ color: isActive ? undefined : item.iconColor }}
                className={`w-4 h-4 shrink-0 transition-all duration-200 group-hover:scale-105 ${
                  isActive ? 'text-white drop-shadow-xs' : ''
                }`}
              />
              {!isSidebarCollapsed && (
                <span className={`truncate ${isActive ? 'font-extrabold text-white' : 'font-semibold'}`}>
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* SkillBridge OS Mini Brand Footer Card */}
      {!isSidebarCollapsed && (
        <div className="pt-3 border-t border-blue-100/90 text-left">
          <div
            onClick={() => setCurrentView('home')}
            className="group p-3.5 bg-gradient-to-br from-blue-50/90 via-indigo-50/40 to-cyan-50/30 rounded-2xl border border-blue-100/90 text-left shadow-2xs hover:shadow-md hover:border-blue-300/80 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-black text-[#0F172A] tracking-tight">SkillBridge OS</p>
              <ArrowRight className="w-3.5 h-3.5 text-blue-600 group-hover:translate-x-1 transition-transform duration-200" />
            </div>
            <p className="text-[10px] font-bold text-blue-600/90 mt-0.5">AI Employability OS</p>
          </div>
        </div>
      )}
    </aside>
  );
};

