import React from 'react';
import { Building2, Download, TrendingUp, Users, Award, ShieldCheck } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

export const CollegeDashboard: React.FC = () => {
  const departmentData = [
    { name: "Computer Science", ready: 84, unready: 16 },
    { name: "Information Tech", ready: 78, unready: 22 },
    { name: "AI & Data Science", ready: 85, unready: 15 },
    { name: "Electronics (ECE)", ready: 68, unready: 32 },
    { name: "Electrical (EEE)", ready: 60, unready: 40 },
  ];

  const skillDist = [
    { name: "Frontend / Web", value: 520, color: "#2563EB" },
    { name: "Backend / Node", value: 410, color: "#1D4ED8" },
    { name: "Data Science & AI", value: 310, color: "#0EA5E9" },
    { name: "DevOps & Cloud", value: 180, color: "#06B6D4" },
    { name: "Cybersecurity", value: 120, color: "#10B981" }
  ];

  const monthlyPlacements = [
    { month: "Jan", offers: 45 },
    { month: "Feb", offers: 85 },
    { month: "Mar", offers: 140 },
    { month: "Apr", offers: 210 },
    { month: "May", offers: 290 },
    { month: "Jun", offers: 360 },
    { month: "Jul", offers: 480 },
    { month: "Aug", offers: 560 }
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-blue-100 text-blue-700">
              SECTION 21
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">College Placement Analytics</h1>
          </div>
          <p className="text-xs text-slate-500">
            Sample institution placement dashboard (demonstration dataset for campus placement telemetry).
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md shadow-blue-500/20"
        >
          <Download className="w-4 h-4" />
          <span>Export Placement Report PDF</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-3xl border border-slate-200/80">
          <p className="text-xs font-bold text-slate-400 uppercase">Placement Ready %</p>
          <p className="text-3xl font-extrabold text-emerald-600 mt-1">78%</p>
          <p className="text-[11px] text-slate-500 mt-1">1,131 / 1,450 Students</p>
        </div>
        <div className="glass-card p-5 rounded-3xl border border-slate-200/80">
          <p className="text-xs font-bold text-slate-400 uppercase">Total Offers Received</p>
          <p className="text-3xl font-extrabold text-blue-600 mt-1">890 Offers</p>
          <p className="text-[11px] text-slate-500 mt-1">Avg Package: ₹9.8 LPA</p>
        </div>
        <div className="glass-card p-5 rounded-3xl border border-slate-200/80">
          <p className="text-xs font-bold text-slate-400 uppercase">Active Recruiter Partners</p>
          <p className="text-3xl font-extrabold text-cyan-600 mt-1">64 Companies</p>
          <p className="text-[11px] text-slate-500 mt-1">Tier-1 drives active</p>
        </div>
        <div className="glass-card p-5 rounded-3xl border border-slate-200/80">
          <p className="text-xs font-bold text-slate-400 uppercase">NIRF Rank Benchmark</p>
          <p className="text-3xl font-extrabold text-purple-600 mt-1">Rank #15</p>
          <p className="text-[11px] text-slate-500 mt-1">Top Engineering Tier</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Department Readiness Bar Chart */}
        <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">Department Readiness Comparison (%)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentData}>
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip />
                <Bar dataKey="ready" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Skill Distribution Pie Chart */}
        <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">Student Skill Taxonomy Distribution</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={skillDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {skillDist.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Placements Trend Line Chart */}
        <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4 lg:col-span-2">
          <h2 className="text-base font-extrabold text-slate-900">Monthly Job Offers Growth Trend</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyPlacements}>
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip />
                <Line type="monotone" dataKey="offers" stroke="#2563EB" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};
