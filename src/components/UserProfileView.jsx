import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  User,
  Key,
  Trash2,
  CheckCircle2,
  Activity,
  RefreshCw,
  Terminal,
  Zap,
  ArrowRight,
  ShieldAlert,
  Fingerprint
} from 'lucide-react';

export default function UserProfileView({ currentUser, onClearLedger, onSwitchToSandbox }) {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [clearMessage, setClearMessage] = useState('');

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const headers = { 'Content-Type': 'application/json' };
      const token = currentUser?.token || localStorage.getItem('atgg_auth_token') || localStorage.getItem('atgg_jwt_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (currentUser?.role) headers['x-user-role'] = currentUser.role;

      const res = await fetch('/api/governance/my-metrics', { headers });
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (e) {
      console.warn('Failed to load user metrics:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, [currentUser]);

  const handleClearHistory = async () => {
    if (!window.confirm('Are you sure you want to purge your personal interaction history? This permanently erases only your personal prompt logs and resets your trust score to 100/100 baseline. Other users and the master system logs will not be affected.')) {
      return;
    }

    setClearing(true);
    try {
      const headers = { 'Content-Type': 'application/json' };
      const token = currentUser?.token || localStorage.getItem('atgg_auth_token') || localStorage.getItem('atgg_jwt_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (currentUser?.role) headers['x-user-role'] = currentUser.role;

      const res = await fetch('/api/governance/my-logs', {
        method: 'DELETE',
        headers
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setClearMessage(`Personal ledger purged successfully (${data.clearedCount} records removed). Trust score reset to 100.`);
        await fetchMetrics();
        if (onClearLedger) onClearLedger();
        setTimeout(() => setClearMessage(''), 6000);
      } else {
        alert(data.error || 'Failed to clear personal history.');
      }
    } catch (e) {
      alert('Error clearing history: ' + e.message);
    } finally {
      setClearing(false);
    }
  };

  const avgScore = metrics?.avgTrustScore ?? 100;
  const scoreColor = avgScore >= 80 ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' :
                     avgScore >= 60 ? 'text-amber-400 border-amber-500/30 bg-amber-500/10' :
                     'text-rose-400 border-rose-500/30 bg-rose-500/10';

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 glass-panel rounded-2xl border border-slate-800 bg-slate-900/60">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-500 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-600/30">
            {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-white font-display">{currentUser?.name || 'Standard User'}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                {currentUser?.role || 'NORMAL ACCOUNT'}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{currentUser?.email || 'user@company.internal'}</p>
            <p className="text-[11px] text-slate-500 mt-1">
              Department: {currentUser?.department || 'Standard Operations'} • Least Privilege Protected
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchMetrics}
            disabled={loading}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
            title="Refresh metrics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={onSwitchToSandbox}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition flex items-center space-x-1.5"
          >
            <Terminal className="w-4 h-4" />
            <span>Open Sandbox</span>
          </button>
        </div>
      </div>

      {/* Clear Notice Banner */}
      {clearMessage && (
        <div className="p-4 bg-emerald-950/40 border border-emerald-500/40 rounded-2xl flex items-center justify-between text-xs text-emerald-200 animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold">{clearMessage}</span>
          </div>
          <button onClick={() => setClearMessage('')} className="text-emerald-400 hover:text-white font-bold">✕</button>
        </div>
      )}

      {/* CIA Least Privilege Guarantee Card */}
      <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-950/20 flex items-start space-x-3 text-xs text-indigo-200">
        <Lock className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <div className="font-bold text-white text-sm">Least Privilege & Isolated Personal Ledger Active</div>
          <p className="mt-1 text-slate-300">
            In accordance with zero-trust security principles, your account has its own isolated ledger. No other non-admin account can view your prompts, 
            and your prompt activity does not impact other users. You retain full sovereignty to purge your own interaction history at any time.
          </p>
        </div>
      </div>

      {/* Metrics & Personal Trust Score Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Trust Score Gauge Card */}
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center justify-center text-center space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Personal Trust Score</span>
          <div className={`px-6 py-3 rounded-2xl border ${scoreColor} font-display text-4xl font-black`}>
            {avgScore}
            <span className="text-sm font-normal text-slate-400"> / 100</span>
          </div>
          <div className="text-xs font-semibold text-slate-200">
            Standing: <strong className="text-emerald-400">{metrics?.trustLevel || 'High Trust (Pristine)'}</strong>
          </div>
          <p className="text-[11px] text-slate-500 max-w-xs mt-1">
            Calculated exclusively from safety evaluations of prompts submitted by your individual account.
          </p>
        </div>

        {/* Interaction Activity Summary */}
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Account Interaction Activity</span>
          <div className="text-3xl font-black text-white font-display">
            {metrics?.totalRequests ?? 0}
            <span className="text-xs font-normal text-slate-400 ml-1">Prompts Intercepted</span>
          </div>
          <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800">
            <div className="flex justify-between">
              <span className="text-slate-400">Clean / Allowed:</span>
              <span className="font-mono text-emerald-400 font-bold">{metrics?.actionDistribution?.ALLOW ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Masked (PII Redacted):</span>
              <span className="font-mono text-purple-400 font-bold">{metrics?.actionDistribution?.MASK ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Rewritten (Injection Safe):</span>
              <span className="font-mono text-amber-400 font-bold">{metrics?.actionDistribution?.REWRITE ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Blocked (Policy Violation):</span>
              <span className="font-mono text-rose-400 font-bold">{metrics?.actionDistribution?.BLOCK ?? 0}</span>
            </div>
          </div>
        </div>

        {/* Self-Service Data Privacy & Ledger Purge */}
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
              <Trash2 className="w-4 h-4" />
              <span>Data Sovereignty & Privacy</span>
            </div>
            <h4 className="text-sm font-bold text-white">Reset My Personal Ledger</h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Exercise your right to privacy. Permanently wipe all prompt records submitted by your account and reset your trust score back to pristine baseline.
            </p>
          </div>

          <button
            onClick={handleClearHistory}
            disabled={clearing || (metrics?.totalRequests ?? 0) === 0}
            className="w-full py-2.5 bg-rose-950/40 hover:bg-rose-900/60 disabled:opacity-40 text-rose-300 hover:text-white font-bold text-xs rounded-xl border border-rose-500/40 transition shadow flex items-center justify-center space-x-2"
          >
            <Trash2 className={`w-3.5 h-3.5 ${clearing ? 'animate-spin' : ''}`} />
            <span>{clearing ? 'Purging Personal Records...' : 'Clear My History'}</span>
          </button>
        </div>
      </div>

      {/* Security Credentials & Storage Info */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <div className="flex items-center space-x-2">
          <Fingerprint className="w-5 h-5 text-cyan-400" />
          <h3 className="text-sm font-bold text-white">Cryptographic Security & Credential Protection</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-slate-400 font-medium">Password Derivation</div>
            <div className="text-white font-mono font-bold mt-1">PBKDF2-SHA256 (100k rounds)</div>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-slate-400 font-medium">Session Security</div>
            <div className="text-white font-mono font-bold mt-1">HMAC-SHA256 Signed JWT</div>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-slate-400 font-medium">Audit Ledger Format</div>
            <div className="text-white font-mono font-bold mt-1">Cryptographic Merkle Link</div>
          </div>
        </div>
      </div>
    </div>
  );
}
