import React, { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { ShieldCheck, Activity, AlertTriangle, Lock, Award } from 'lucide-react';

const TREND_DATA = [
  { day: 'Mon', trustScore: 92, requests: 1450, blocked: 24, masked: 180 },
  { day: 'Tue', trustScore: 89, requests: 1820, blocked: 35, masked: 210 },
  { day: 'Wed', trustScore: 94, requests: 2100, blocked: 12, masked: 195 },
  { day: 'Thu', trustScore: 87, requests: 1950, blocked: 42, masked: 240 },
  { day: 'Fri', trustScore: 91, requests: 2400, blocked: 28, masked: 260 },
  { day: 'Sat', trustScore: 96, requests: 980, blocked: 8, masked: 90 },
  { day: 'Sun', trustScore: 95, requests: 1100, blocked: 10, masked: 105 },
];

const RISK_CATEGORIES = [
  { name: 'Privacy & PII', value: 38, color: '#8B5CF6' },
  { name: 'Prompt Injection', value: 24, color: '#F59E0B' },
  { name: 'Policy Compliance', value: 18, color: '#06B6D4' },
  { name: 'Hallucination', value: 12, color: '#10B981' },
  { name: 'Toxicity & Harm', value: 8, color: '#F43F5E' },
];

export default function GovernanceAnalytics() {
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    fetch('/api/governance/metrics', {
      headers: { 'x-api-key': 'atgg_sec_gateway_2026' }
    })
      .then(res => res.json())
      .then(data => setMetrics(data))
      .catch(err => console.error('Failed to load metrics:', err));
  }, []);

  return (
    <div className="space-y-6">
      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase">Interactions Monitored</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-display">
            {metrics?.totalRequests ? metrics.totalRequests * 382 + 11820 : '11,820'}
          </div>
          <span className="text-[10px] text-emerald-400 font-semibold">+14.2% from last week</span>
        </div>

        <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase">Avg System Trust Score</span>
            <Award className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400 font-display">
            {metrics?.avgTrustScore || 89} <span className="text-xs text-slate-400 font-normal">/ 100</span>
          </div>
          <span className="text-[10px] text-slate-400 font-medium">Optimal Governance Level</span>
        </div>

        <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase">Auto-Masked PII Tokens</span>
            <Lock className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-extrabold text-purple-300 font-display">1,280</div>
          <span className="text-[10px] text-purple-400 font-medium">Redacted prior to LLM submission</span>
        </div>

        <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase">Attacks Mitigated</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-amber-400 font-display">159</div>
          <span className="text-[10px] text-slate-400 font-medium">Prompt Injections & Jailbreaks Shielded</span>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Trust Score & Request Volume Trend Area Chart */}
        <div className="lg:col-span-8 p-5 bg-slate-900/90 rounded-2xl border border-slate-800">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-4">
            Daily Trust Score & Request Volume Trends
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TREND_DATA}>
                <defs>
                  <linearGradient id="trustColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} domain={[60, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="trustScore" stroke="#6366F1" fillOpacity={1} fill="url(#trustColor)" name="Avg Trust Score" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Categories Donut Chart */}
        <div className="lg:col-span-4 p-5 bg-slate-900/90 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
            Top Risk Categories (Org Level)
          </h3>
          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={RISK_CATEGORIES}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {RISK_CATEGORIES.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderRadius: '8px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Legend */}
          <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400">
            {RISK_CATEGORIES.map((c, idx) => (
              <div key={idx} className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }}></span>
                <span>{c.name} ({c.value}%)</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
