import React, { useState } from 'react';
import { ShieldCheck, Users, BookOpen, Layers, CheckCircle2, AlertCircle, Settings, Bell, Search, Plus, Trash2, Edit3, Lock, Check } from 'lucide-react';

interface PlatformUser {
  id: string;
  name: string;
  email: string;
  role: 'Student' | 'Recruiter' | 'College' | 'Mentor' | 'Admin';
  joinedDate: string;
  status: 'Active' | 'Inactive';
}

interface Announcement {
  id: string;
  title: string;
  audience: string;
  date: string;
}

export const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'users' | 'roadmaps' | 'content' | 'quizzes' | 'announcements'>('users');

  // Users State
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [usersList, setUsersList] = useState<PlatformUser[]>([
    { id: 'u1', name: 'Aarav Sharma', email: 'aarav.sharma@vit.ac.in', role: 'Student', joinedDate: '2026-09-01', status: 'Active' },
    { id: 'u2', name: 'Sara Jenkins', email: 'sara@nexustech.com', role: 'Recruiter', joinedDate: '2026-08-15', status: 'Active' },
    { id: 'u3', name: 'Prof. H. R. Venkatesh', email: 'venkatesh@vit.ac.in', role: 'College', joinedDate: '2026-07-20', status: 'Active' },
    { id: 'u4', name: 'Dr. Rajesh Kumar', email: 'rajesh@mentornet.org', role: 'Mentor', joinedDate: '2026-08-01', status: 'Active' },
    { id: 'u5', name: 'SkillBridge Admin', email: 'admin@skillbridge.ai', role: 'Admin', joinedDate: '2026-01-01', status: 'Active' },
  ]);

  // Announcements State
  const [announcements, setAnnouncements] = useState<Announcement[]>([
    { id: 'ann-1', title: 'National AI Hackathon 2026 Registration Open', audience: 'All Students', date: '2026-09-22' },
    { id: 'ann-2', title: 'Amazon SDE-1 Off-Campus Drive Announced', audience: 'Final Year Students', date: '2026-09-20' },
  ]);
  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnAudience, setNewAnnAudience] = useState('All Students');

  const handleToggleUserStatus = (id: string) => {
    setUsersList(prev => prev.map(u => u.id === id ? { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' } : u));
  };

  const handleDeleteUser = (id: string) => {
    setUsersList(prev => prev.filter(u => u.id !== id));
  };

  const handlePostAnnouncement = () => {
    if (!newAnnTitle.trim()) return;
    const ann: Announcement = {
      id: `ann-${Date.now()}`,
      title: newAnnTitle,
      audience: newAnnAudience,
      date: new Date().toISOString().split('T')[0]
    };
    setAnnouncements(prev => [ann, ...prev]);
    setNewAnnTitle('');
  };

  const filteredUsers = usersList.filter(u => {
    const matchesRole = roleFilter === 'All' || u.role === roleFilter;
    const matchesSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase());
    return matchesRole && matchesSearch;
  });

  return (
    <div className="space-y-6 pb-12 font-sans w-full">
      {/* Header */}
      <div className="glass-card p-6 rounded-3xl border border-blue-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-gradient-to-r from-white via-blue-50/40 to-cyan-50/30">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800">
              PLATFORM GOVERNANCE
            </span>
            <h1 className="text-2xl font-extrabold text-[#0c1e3d] tracking-tight">Admin System Governance</h1>
          </div>
          <p className="text-xs text-slate-500">
            Manage users, roadmaps, learning content, quiz banks, and platform announcements.
          </p>
        </div>

        <span className="px-4 py-2 rounded-2xl bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center gap-1.5 border border-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>ALL SYSTEMS OPERATIONAL</span>
        </span>
      </div>

      {/* System Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-3xl border border-blue-100 bg-white">
          <p className="text-[10px] font-black text-slate-400 uppercase">Total Platform Users</p>
          <p className="text-2xl font-black text-[#0c1e3d] mt-1">{usersList.length}</p>
        </div>
        <div className="glass-card p-5 rounded-3xl border border-blue-100 bg-white">
          <p className="text-[10px] font-black text-slate-400 uppercase">Registered Recruiters</p>
          <p className="text-2xl font-black text-blue-600 mt-1">84 Companies</p>
        </div>
        <div className="glass-card p-5 rounded-3xl border border-blue-100 bg-white">
          <p className="text-[10px] font-black text-slate-400 uppercase">Partner Colleges</p>
          <p className="text-2xl font-black text-cyan-600 mt-1">32 Institutions</p>
        </div>
        <div className="glass-card p-5 rounded-3xl border border-blue-100 bg-white">
          <p className="text-[10px] font-black text-slate-400 uppercase">Taxonomy Skill Nodes</p>
          <p className="text-2xl font-black text-purple-600 mt-1">142 Skills</p>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-blue-100 pb-2 overflow-x-auto">
        {[
          { id: 'users', label: 'User Management', icon: Users },
          { id: 'roadmaps', label: 'Roadmap Management', icon: Layers },
          { id: 'content', label: 'Learning Content', icon: BookOpen },
          { id: 'quizzes', label: 'Quiz Bank', icon: ShieldCheck },
          { id: 'announcements', label: 'Announcements', icon: Bell }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === tab.id
                ? 'bg-[#0c1e3d] text-white border-[#0c1e3d] shadow-xs'
                : 'bg-white text-slate-600 border-blue-100 hover:bg-blue-50/60'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 1. USER MANAGEMENT TAB */}
      {activeTab === 'users' && (
        <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-[#0c1e3d]">User Management & Permissions</h2>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="p-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50 focus:outline-none"
              >
                <option value="All">All Roles</option>
                <option value="Student">Student</option>
                <option value="Recruiter">Recruiter</option>
                <option value="College">College</option>
                <option value="Mentor">Mentor</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-medium border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Joined Date</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-blue-50/30 transition-all">
                    <td className="py-3 px-3 font-extrabold text-[#0c1e3d]">{u.name}</td>
                    <td className="py-3 px-3 text-slate-600">{u.email}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                        u.role === 'Student' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        u.role === 'Recruiter' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                        u.role === 'College' ? 'bg-cyan-50 text-cyan-700 border-cyan-200' :
                        u.role === 'Mentor' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        'bg-slate-900 text-white border-slate-900'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500">{u.joinedDate}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2">
                      <button
                        onClick={() => handleToggleUserStatus(u.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete User"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. ROADMAP MANAGEMENT TAB */}
      {activeTab === 'roadmaps' && (
        <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-[#0c1e3d]">Roadmap & Track Management</h2>
            <button onClick={() => alert("Roadmap track added!")} className="px-4 py-2 bg-[#0c1e3d] text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Track</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {["Full Stack Developer", "Java DSA & System Design", "Git & GitHub Mastery", "AI & Machine Learning"].map((track, i) => (
              <div key={i} className="p-4 rounded-2xl border border-blue-100 bg-blue-50/30 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#0c1e3d]">{track}</h3>
                  <p className="text-slate-500 text-[11px]">11 Stages • 120 Est. Hours</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => alert("Editing track order...")} className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 cursor-pointer">
                    Edit Track
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. LEARNING CONTENT TAB */}
      {activeTab === 'content' && (
        <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-[#0c1e3d]">Learning Content & Resources Manager</h2>
            <button onClick={() => alert("Resource added!")} className="px-4 py-2 bg-[#0c1e3d] text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Resource</span>
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {["React 18 & Hooks Complete Handbook", "NeetCode 150 Data Structures", "PostgreSQL Query Optimization"].map((res, i) => (
              <div key={i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-extrabold text-[#0c1e3d]">{res}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Verified</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. QUIZ BANK TAB */}
      {activeTab === 'quizzes' && (
        <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-[#0c1e3d]">Practice Lab Quiz Bank</h2>
            <button onClick={() => alert("Question created!")} className="px-4 py-2 bg-[#0c1e3d] text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Question</span>
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {["React useEffect side effects question", "JavaScript typeof null history question", "Express next() middleware question"].map((q, i) => (
              <div key={i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-extrabold text-[#0c1e3d]">{q}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">Intermediate</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. ANNOUNCEMENTS TAB */}
      {activeTab === 'announcements' && (
        <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-[#0c1e3d]">Global Announcements Manager</h2>
          </div>

          {/* Post New Announcement */}
          <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 space-y-3 text-xs">
            <h3 className="font-extrabold text-[#0c1e3d]">Publish New Announcement</h3>
            <input
              type="text"
              value={newAnnTitle}
              onChange={(e) => setNewAnnTitle(e.target.value)}
              placeholder="Announcement title e.g. Amazon Placement Drive Announced..."
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-medium focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <select
                value={newAnnAudience}
                onChange={(e) => setNewAnnAudience(e.target.value)}
                className="p-2 rounded-xl border border-slate-200 bg-white font-bold"
              >
                <option value="All Students">All Students</option>
                <option value="Final Year Students">Final Year Students</option>
                <option value="Recruiters">Recruiters</option>
              </select>

              <button
                onClick={handlePostAnnouncement}
                className="px-5 py-2 bg-[#0c1e3d] hover:bg-blue-900 text-white rounded-xl font-bold cursor-pointer transition-all"
              >
                Publish Announcement
              </button>
            </div>
          </div>

          {/* Published Announcements List */}
          <div className="space-y-3 pt-2 text-xs">
            {announcements.map((ann) => (
              <div key={ann.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-[#0c1e3d]">{ann.title}</h4>
                  <span className="text-[10px] text-slate-500">Audience: {ann.audience} • Published: {ann.date}</span>
                </div>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Published</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
