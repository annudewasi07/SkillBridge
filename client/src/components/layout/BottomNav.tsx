import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  LayoutDashboard, 
  Target, 
  Map, 
  Code2, 
  FileCheck2,
  Briefcase,
  Building2,
  Users,
  ShieldCheck,
  CalendarClock,
  BarChart3,
  Sparkles,
  Handshake
} from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { user, role, currentView, setCurrentView } = useAuth();
  const authRole = user?.role || role || 'STUDENT';
  const effectiveRole = authRole === 'ADMIN' ? role : authRole;

  const studentItems = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard, iconColor: '#4f70e8' },
    { id: 'skillgap', label: 'Skill Gap', icon: Target, iconColor: '#e26c80' },
    { id: 'roadmap', label: 'Roadmap', icon: Map, iconColor: '#8a66d8' },
    { id: 'practice', label: 'Practice', icon: Code2, iconColor: '#d78a24' },
    { id: 'resume', label: 'Resume', icon: FileCheck2, iconColor: '#20a779' },
    { id: 'opportunity', label: 'Forge', icon: Sparkles, iconColor: '#11a9bd' },
    { id: 'mentor-connect', label: 'Mentor', icon: Handshake, iconColor: '#ce6a92' },
  ];

  let items = studentItems;
  if (effectiveRole === 'RECRUITER')
    items = [
      { id: 'recruiter', label: 'Dashboard', icon: Briefcase, iconColor: '#4f70e8' },
      { id: 'recruiter-interviews', label: 'Interviews', icon: CalendarClock, iconColor: '#d78a24' },
      { id: 'recruiter-analytics', label: 'Analytics', icon: BarChart3, iconColor: '#20a779' }
    ];
  else if (effectiveRole === 'COLLEGE') items = [{ id: 'college', label: 'College', icon: Building2, iconColor: '#168fbd' }];
  else if (effectiveRole === 'MENTOR') items = [{ id: 'mentor', label: 'Mentor', icon: Users, iconColor: '#8a66d8' }];
  else if (effectiveRole === 'ADMIN') items = [{ id: 'admin', label: 'Admin', icon: ShieldCheck, iconColor: '#e16f9c' }];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-md border-t border-slate-200 px-2 py-2 flex items-center justify-around shadow-lg">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = currentView === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={`flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1 py-1 transition-all ${
              isActive ? 'text-blue-600 font-bold' : 'text-slate-500 font-medium'
            }`}
          >
            <Icon style={{ color: item.iconColor }} className="w-5 h-5" />
            <span className="mt-0.5 whitespace-nowrap text-[9px]">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
