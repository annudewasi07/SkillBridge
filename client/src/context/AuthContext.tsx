import React, { createContext, useContext, useState } from 'react';
import { UserRole, User, Student } from '../types';
import { API_BASE } from '../services/api';

export interface CodingProfileHandle {
  platform: 'LeetCode' | 'Codeforces' | 'CodeChef' | 'HackerRank' | 'HackerEarth';
  handle: string;
  connected: boolean;
  rating?: number;
  solvedCount?: number;
}

interface AuthContextType {
  user: User | null;
  role: UserRole;
  currentView: string;
  student: Student & { codingProfiles?: CodingProfileHandle[] };
  onboardingCompleted: boolean;
  isSidebarCollapsed: boolean;
  setRole: (role: UserRole) => void;
  setCurrentView: (view: string) => void;
  setOnboardingCompleted: (completed: boolean) => void;
  setIsSidebarCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  toggleSidebar: () => void;
  refreshStudentProfile: () => Promise<void>;
  updateStudentData: (data: Partial<Student & { codingProfiles?: CodingProfileHandle[] }>) => void;
  updateCodingProfileHandle: (platform: string, handle: string) => void;
  login: (email: string, password: string, role?: UserRole) => Promise<void>;
  signup: (name: string, email: string, password: string, role?: UserRole) => Promise<void>;
  logout: () => void;
}

const initialCodingProfiles: CodingProfileHandle[] = [
  { platform: 'LeetCode', handle: '', connected: false, rating: 0, solvedCount: 0 },
  { platform: 'Codeforces', handle: '', connected: false, rating: 0, solvedCount: 0 },
  { platform: 'CodeChef', handle: '', connected: false, rating: 0, solvedCount: 0 },
  { platform: 'HackerRank', handle: '', connected: false, rating: 0, solvedCount: 0 },
  { platform: 'HackerEarth', handle: '', connected: false, rating: 0, solvedCount: 0 },
];

const createInitialStudent = (email: string = "", name: string = ""): Student & { codingProfiles: CodingProfileHandle[] } => ({
  id: `std-${Date.now()}`,
  name: name || "Student",
  email: email || "student@skillbridge.edu",
  targetCareer: "",
  experienceLevel: "BEGINNER",
  studyTimeMinutes: 0,
  employabilityScore: 0,
  streakDays: 0,
  weeklyHours: 0,
  collegeName: "",
  branch: "",
  cgpa: undefined,
  graduationYear: undefined,
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  skillScore: 0,
  projectScore: 0,
  resumeScore: 0,
  interviewScore: 0,
  communicationScore: 0,
  codingProfiles: initialCodingProfiles,
});

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load saved session if exists
  const getInitialSession = () => {
    try {
      const saved = localStorage.getItem('pathfinder_auth_session');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse auth session', e);
    }
    return null;
  };

  const session = getInitialSession();

  const [user, setUser] = useState<User | null>(session?.user || null);
  const [role, setRoleState] = useState<UserRole>(session?.role || 'STUDENT');
  const [currentView, setCurrentView] = useState<string>(
    session?.user ? (session.currentView || 'home') : 'splash'
  );
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [student, setStudent] = useState<Student & { codingProfiles?: CodingProfileHandle[] }>(
    session?.student || createInitialStudent()
  );

  // Sync to localStorage
  React.useEffect(() => {
    if (user) {
      try {
        localStorage.setItem(
          'pathfinder_auth_session',
          JSON.stringify({ user, role, student, currentView })
        );
      } catch (e) {
        console.error('Failed to save auth session', e);
      }
    } else {
      localStorage.removeItem('pathfinder_auth_session');
    }
  }, [user, role, student, currentView]);

  const toggleSidebar = () => setIsSidebarCollapsed(prev => !prev);

  const setRole = (newRole: UserRole) => {
    if (user && user.role !== 'ADMIN') return;
    setRoleState(newRole);
    if (user && user.role === 'ADMIN') {
      if (newRole === 'RECRUITER') setCurrentView('recruiter');
      else if (newRole === 'COLLEGE') setCurrentView('college');
      else if (newRole === 'MENTOR') setCurrentView('mentor');
      else if (newRole === 'ADMIN') setCurrentView('admin');
      else setCurrentView('home');
    }
  };

  // Listen for global 401 unauthorized logout event
  React.useEffect(() => {
    const handleLogoutEvent = () => {
      setUser(null);
      localStorage.removeItem('pathfinder_token');
      localStorage.removeItem('pathfinder_auth_session');
      setCurrentView('login');
    };
    window.addEventListener('pathfinder_logout', handleLogoutEvent);
    return () => window.removeEventListener('pathfinder_logout', handleLogoutEvent);
  }, []);

  // Verify auth session with GET /api/auth/me on app load / mount
  React.useEffect(() => {
    const verifyAuthSession = async () => {
      // 1. Check if token returned via OAuth redirect query params
      const searchParams = new URLSearchParams(window.location.search);
      const urlToken = searchParams.get('token');
      if (urlToken) {
        localStorage.setItem('pathfinder_token', urlToken);
        const cleanUrl = window.location.origin + window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }

      const token = localStorage.getItem('pathfinder_token');
      if (!token) {
        if (user) {
          setUser(null);
          localStorage.removeItem('pathfinder_auth_session');
        }
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const raw = await res.text();
        let data: any = null;
        try {
          data = raw ? JSON.parse(raw) : null;
        } catch {
          data = null;
        }
        if (res.ok && data && data.success && data.user) {
          setUser(data.user);
          const userRole = data.user.role as UserRole;
          setRoleState(userRole);
          if (data.student) {
            setStudent(prev => ({ ...prev, ...data.student }));
          }
          const validViewsByRole: Record<UserRole, string[]> = {
            STUDENT: ['home', 'dashboard', 'skillgap', 'roadmap', 'learn', 'practice', 'projects', 'communication', 'resume', 'mockinterview', 'opportunity', 'internships', 'hackathons', 'opensource', 'mentor-connect'],
            RECRUITER: ['recruiter', 'recruiter-interviews', 'recruiter-analytics'],
            COLLEGE: ['college'],
            MENTOR: ['mentor'],
            ADMIN: ['admin', 'home', 'recruiter', 'college', 'mentor'],
          };
          const defaultViewByRole: Record<UserRole, string> = {
            STUDENT: 'home',
            RECRUITER: 'recruiter',
            COLLEGE: 'college',
            MENTOR: 'mentor',
            ADMIN: 'admin',
          };
          setCurrentView((prevView) =>
            validViewsByRole[userRole]?.includes(prevView) ? prevView : defaultViewByRole[userRole]
          );
        } else {
          console.warn('[AuthContext] Invalid or expired token on app load. Clearing session.');
          localStorage.removeItem('pathfinder_token');
          localStorage.removeItem('pathfinder_auth_session');
          setUser(null);
          setCurrentView('login');
        }
      } catch (err) {
        console.warn('[AuthContext] Failed to verify session on app load:', err);
      }
    };

    verifyAuthSession();
  }, []);

  // Sync profile & metrics from SQLite DB only when the authenticated user is a STUDENT
  React.useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('pathfinder_token');
      if (!user || user.role !== 'STUDENT' || !token) return;
      try {
        const res = await fetch(`${API_BASE}/student/dashboard`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();
        if (data && data.success && data.student) {
          setStudent(prev => ({
            ...prev,
            ...data.student
          }));
        }
      } catch (err) {
        console.warn('Could not fetch real profile/dashboard summary from SQLite:', err);
      }
    };
    fetchProfile();
  }, [user]);

  const updateStudentData = async (data: Partial<Student & { codingProfiles?: CodingProfileHandle[] }>) => {
    setStudent(prev => {
      const updated = { ...prev, ...data };
      const calculatedScore = Math.round(
        ((updated.skillScore || 0) * 0.3) +
        ((updated.projectScore || 0) * 0.2) +
        ((updated.resumeScore || 0) * 0.2) +
        ((updated.interviewScore || 0) * 0.2) +
        ((updated.communicationScore || 0) * 0.1)
      );
      return { ...updated, employabilityScore: calculatedScore };
    });

    const token = localStorage.getItem('pathfinder_token');
    if (token) {
      try {
        const res = await fetch(`${API_BASE}/student/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(data)
        });
        const resData = await res.json();
        if (resData && resData.success && resData.student) {
          setStudent(prev => ({ ...prev, ...resData.student }));
        }
      } catch (err) {
        console.warn('Failed to update student profile in SQLite DB:', err);
      }
    }
  };

  const updateCodingProfileHandle = (platform: string, handle: string) => {
    setStudent(prev => {
      const currentProfiles = prev.codingProfiles || initialCodingProfiles;
      const updatedProfiles = currentProfiles.map(p =>
        p.platform === platform
          ? {
              ...p,
              handle,
              connected: Boolean(handle.trim()),
              solvedCount: handle.trim() ? (p.solvedCount || 120) + 15 : 0,
              rating: handle.trim() ? (p.rating || 1400) : 0,
            }
          : p
      );
      return { ...prev, codingProfiles: updatedProfiles };
    });
  };

  const login = async (email: string, param2?: string | UserRole, param3?: string | UserRole) => {
    const isRole2 = typeof param2 === 'string' && ['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN'].includes(param2);
    const selectedRole: UserRole = (isRole2 ? param2 : (typeof param3 === 'string' && ['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN'].includes(param3) ? param3 : role)) as UserRole || 'STUDENT';
    const password = !isRole2 && typeof param2 === 'string' ? param2 : (typeof param3 === 'string' && !['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN'].includes(param3) ? param3 : undefined);

    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role: selectedRole })
    });
    const raw = await res.text();
    let data: any = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      throw new Error('Unable to reach SkillBridge API server. If the backend just started waking up, please retry in a few seconds.');
    }
    if (res.ok && data && data.success && data.user) {
      if (data.token) {
        localStorage.setItem('pathfinder_token', data.token);
      }
      setUser(data.user);
      const userRole = data.user.role as UserRole;
      setRoleState(userRole);
      if (data.student) {
        setStudent(prev => ({ ...prev, ...data.student }));
      }
      if (userRole === 'RECRUITER') setCurrentView('recruiter');
      else if (userRole === 'COLLEGE') setCurrentView('college');
      else if (userRole === 'MENTOR') setCurrentView('mentor');
      else if (userRole === 'ADMIN') setCurrentView('admin');
      else setCurrentView('home');
      return;
    }

    throw new Error(data?.error || 'Login failed. Please check your credentials.');
  };

  const signup = async (name: string, email: string, param3?: string | UserRole, param4?: string | UserRole) => {
    const isRole3 = typeof param3 === 'string' && ['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN'].includes(param3);
    const selectedRole: UserRole = (isRole3 ? param3 : (typeof param4 === 'string' && ['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN'].includes(param4) ? param4 : role)) as UserRole || 'STUDENT';
    const password = !isRole3 && typeof param3 === 'string' ? param3 : (typeof param4 === 'string' && !['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN'].includes(param4) ? param4 : undefined);

    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role: selectedRole })
    });
    const raw = await res.text();
    let data: any = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      throw new Error('Unable to reach SkillBridge API server. If the backend just started waking up, please retry in a few seconds.');
    }
    if (res.ok && data && data.success && data.user) {
      if (data.token) {
        localStorage.setItem('pathfinder_token', data.token);
      }
      setUser(data.user);
      const userRole = data.user.role as UserRole;
      setRoleState(userRole);
      if (data.student) {
        setStudent(prev => ({ ...prev, ...data.student }));
      }
      if (userRole === 'RECRUITER') setCurrentView('recruiter');
      else if (userRole === 'COLLEGE') setCurrentView('college');
      else if (userRole === 'MENTOR') setCurrentView('mentor');
      else if (userRole === 'ADMIN') setCurrentView('admin');
      else setCurrentView('home');
      return;
    }

    throw new Error(data?.error || 'Registration failed. Please check your details.');
  };

  const logout = () => {
    setUser(null);
    setRoleState('STUDENT');
    setStudent(createInitialStudent());
    localStorage.removeItem('pathfinder_token');
    localStorage.removeItem('pathfinder_auth_session');
    setCurrentView('login');
  };

  const refreshStudentProfile = async () => {
    const token = localStorage.getItem('pathfinder_token');
    if (!token || user?.role !== 'STUDENT') return;
    try {
      const res = await fetch(`${API_BASE}/student/dashboard`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const raw = await res.text();
      const data = raw ? JSON.parse(raw) : null;
      if (res.ok && data && data.success && data.student) {
        setStudent(prev => ({
          ...prev,
          ...data.student
        }));
      }
    } catch (err) {
      console.warn('Could not refresh student profile from backend:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        currentView,
        student,
        onboardingCompleted,
        isSidebarCollapsed,
        setRole,
        setCurrentView,
        setOnboardingCompleted,
        setIsSidebarCollapsed,
        toggleSidebar,
        refreshStudentProfile,
        updateStudentData,
        updateCodingProfileHandle,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
