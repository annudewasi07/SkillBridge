import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { 
  Sparkles, 
  Flame, 
  User as UserIcon, 
  LogOut, 
  ChevronDown, 
  Menu, 
  X,
  GraduationCap,
  Briefcase,
  Building2,
  Users,
  ShieldCheck,
  Vault
} from 'lucide-react';
import { TAB_STORAGE_KEY } from '../skillvault/types';
import { PathfinderLogo } from '../common/PathfinderLogo';

export const Navbar: React.FC = () => {
  const { user, role, setRole, student, logout, setCurrentView } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Authenticated User Role
  const authRole = user?.role || role || 'STUDENT';
  const isAdmin = authRole === 'ADMIN';

  const roles: Array<{ id: UserRole; label: string; icon: any }> = [
    { id: 'STUDENT', label: 'Student', icon: GraduationCap },
    { id: 'RECRUITER', label: 'Recruiter', icon: Briefcase },
    { id: 'COLLEGE', label: 'College', icon: Building2 },
    { id: 'MENTOR', label: 'Mentor', icon: Users },
    { id: 'ADMIN', label: 'Admin', icon: ShieldCheck },
  ];

  const getRoleBadge = (r: UserRole) => {
    switch (r) {
      case 'STUDENT':
        return { label: 'Student Portal', icon: GraduationCap };
      case 'RECRUITER':
        return { label: 'Recruiter Portal', icon: Briefcase };
      case 'COLLEGE':
        return { label: 'College Portal', icon: Building2 };
      case 'MENTOR':
        return { label: 'Mentor Portal', icon: Users };
      case 'ADMIN':
        return { label: 'System Admin', icon: ShieldCheck };
      default:
        return { label: 'Student Portal', icon: GraduationCap };
    }
  };

  const activeBadge = getRoleBadge(authRole);
  const ActiveIcon = activeBadge.icon;

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-xl border-b border-blue-100/70 shadow-sm transition-all">
      <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentView('landing')}>
          <PathfinderLogo size={38} showText={true} subtitle="AI Employability Operating System" />
        </div>

        {/* Role Navigation Header */}
        {isAdmin ? (
          /* ONLY ADMIN users can see and switch between role portals */
          <div className="hidden md:flex items-center bg-blue-50/60 p-1 rounded-2xl border border-blue-100">
            {roles.map((r) => {
              const Icon = r.icon;
              const isActive = role === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setRole(r.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#0c1e3d] text-white shadow-sm'
                      : 'text-[#3b5998] hover:text-[#0c1e3d] hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {r.label}
                </button>
              );
            })}
          </div>
        ) : (
          /* NON-ADMIN users see ONLY their authenticated Portal Badge (No switching buttons) */
          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-blue-50/90 border border-blue-200/80 text-xs font-bold text-[#0c1e3d]">
            <ActiveIcon className="w-4 h-4 text-blue-600" />
            <span>{activeBadge.label}</span>
          </div>
        )}

        {/* Right Section */}
        <div className="flex items-center gap-3">
          {/* Streak counter (for Student role) */}
          {authRole === 'STUDENT' && (
            <div className="flex items-center gap-1.5 bg-blue-50 text-blue-800 border border-blue-200 px-3 py-1.5 rounded-2xl text-xs font-bold shadow-xs">
              <Flame className="w-4 h-4 text-blue-600 fill-blue-600 animate-pulse" />
              <span>{student.streakDays} Day Streak</span>
            </div>
          )}

          {/* User Profile */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 p-1.5 rounded-2xl hover:bg-blue-50/60 transition-apple cursor-pointer"
            >
              <img
                src={user?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
                alt={user?.name}
                className="w-9 h-9 rounded-xl object-cover ring-2 ring-blue-500/20"
              />
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-[#0c1e3d] leading-tight">{user?.name}</p>
                <p className="text-[10px] text-blue-600 font-semibold uppercase">{authRole}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-[#3b5998] hidden sm:block" />
            </button>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-2 border-b border-slate-100 mb-1">
                  <p className="text-xs font-bold text-slate-900">{user?.name}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    if (authRole === 'STUDENT') setCurrentView('dashboard');
                    else if (authRole === 'RECRUITER') setCurrentView('recruiter');
                    else if (authRole === 'COLLEGE') setCurrentView('college');
                    else if (authRole === 'MENTOR') setCurrentView('mentor');
                    else setCurrentView('admin');
                  }}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <UserIcon className="w-4 h-4 text-slate-400" />
                  My Dashboard
                </button>
                {authRole === 'STUDENT' && (
                  <button
                    onClick={() => {
                      try {
                        sessionStorage.setItem(TAB_STORAGE_KEY, 'skillvault');
                        localStorage.setItem(TAB_STORAGE_KEY, 'skillvault');
                      } catch {}
                      setShowProfileMenu(false);
                      setCurrentView('projects');
                    }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Vault className="w-4 h-4 text-indigo-500" />
                    Skill Vault
                  </button>
                )}
                <button
                  onClick={logout}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 mt-1 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  Sign Out
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Role Switcher Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white p-4 space-y-2">
          {isAdmin ? (
            <>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Select Operating Portal (Admin Only)</p>
              <div className="grid grid-cols-2 gap-2">
                {roles.map((r) => {
                  const Icon = r.icon;
                  const isActive = role === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => { setRole(r.id); setMobileMenuOpen(false); }}
                      className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                        isActive ? 'bg-blue-50 border-blue-300 text-blue-700' : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 text-blue-800 text-xs font-bold">
              <ActiveIcon className="w-4 h-4 text-blue-600" />
              <span>{activeBadge.label}</span>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

