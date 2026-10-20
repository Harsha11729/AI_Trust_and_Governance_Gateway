import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Key,
  Users,
  CheckCircle2,
  XCircle,
  Activity,
  Fingerprint,
  RefreshCw,
  Copy,
  Check,
  Trash2,
  Plus,
  Terminal,
  Shield,
  FileText,
  AlertTriangle,
  UserCheck
} from 'lucide-react';
import { useSessionState } from '../utils/session';

export default function SecurityCenter({ currentUser, onUserChange }) {
  const [activeSubTab, setActiveSubTab] = useState('overview'); // overview | rbac | keys | audit_integrity
  const [securityStatus, setSecurityStatus] = useState(null);
  const [apiKeys, setApiKeys] = useState([]);
  const [rolesMatrix, setRolesMatrix] = useState(null);
  const [auditVerification, setAuditVerification] = useState(null);
  const [verifyingAudit, setVerifyingAudit] = useState(false);
  const [loadingKeys, setLoadingKeys] = useState(false);
  
  // Custom Login Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginSuccess, setLoginSuccess] = useState('');

  // New API Key Creation State
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [newKeyRole, setNewKeyRole] = useState('DEVELOPER');
  const [generatedKeyResult, setGeneratedKeyResult] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Accounts & Individual Trust Scores State
  const [adminAccountsData, setAdminAccountsData] = useState(null);
  const [myMetrics, setMyMetrics] = useState(null);
  const [loadingAccounts, setLoadingAccounts] = useState(false);

  // Fetch security status, roles matrix, and accounts on mount
  useEffect(() => {
    fetchSecurityStatus();
    fetchRolesMatrix();
    if (currentUser?.role === 'ADMIN') {
      fetchApiKeys();
      fetchAdminAccounts();
    } else {
      fetchMyMetrics();
    }
  }, [currentUser]);

  const fetchAdminAccounts = async () => {
    setLoadingAccounts(true);
    try {
      const headers = { 'x-user-role': currentUser?.role || 'ADMIN' };
      if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;
      const res = await fetch('/api/admin/accounts', { headers });
      if (res.ok) {
        const data = await res.json();
        setAdminAccountsData(data);
      }
    } catch (e) {
      console.warn('Failed to load accounts:', e);
    } finally {
      setLoadingAccounts(false);
    }
  };

  const fetchMyMetrics = async () => {
    try {
      const headers = { 'x-user-role': currentUser?.role || 'DEVELOPER' };
      if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;
      const res = await fetch('/api/governance/my-metrics', { headers });
      if (res.ok) {
        const data = await res.json();
        setMyMetrics(data);
      }
    } catch (e) {
      console.warn('Failed to load user metrics:', e);
    }
  };

  const handleToggleAccountStatus = async (userId) => {
    try {
      const headers = { 'x-user-role': currentUser?.role || 'ADMIN' };
      if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;
      const res = await fetch(`/api/admin/accounts/${userId}/status`, {
        method: 'PATCH',
        headers
      });
      if (res.ok) {
        fetchAdminAccounts();
      }
    } catch (e) {
      alert('Error updating user status: ' + e.message);
    }
  };

  const fetchSecurityStatus = async () => {
    try {
      const headers = { 'x-user-role': currentUser?.role || 'ADMIN' };
      if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;
      const res = await fetch('/api/security/status', { headers });
      if (res.ok) {
        const data = await res.json();
        setSecurityStatus(data);
      }
    } catch (e) {
      console.warn('Failed to load security status:', e);
    }
  };

  const fetchRolesMatrix = async () => {
    try {
      const res = await fetch('/api/auth/roles');
      if (res.ok) {
        const data = await res.json();
        setRolesMatrix(data);
      }
    } catch (e) {
      console.warn('Failed to load roles matrix:', e);
    }
  };

  const fetchApiKeys = async () => {
    setLoadingKeys(true);
    try {
      const headers = { 'x-user-role': currentUser?.role || 'ADMIN' };
      if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;
      const res = await fetch('/api/security/keys', { headers });
      if (res.ok) {
        const data = await res.json();
        setApiKeys(data.keys || []);
      }
    } catch (e) {
      console.warn('Failed to load API keys:', e);
    } finally {
      setLoadingKeys(false);
    }
  };

  const handleVerifyAuditChain = async () => {
    setVerifyingAudit(true);
    try {
      const headers = { 'x-user-role': currentUser?.role || 'ADMIN' };
      if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;
      const res = await fetch('/api/governance/audit/verify', {
        method: 'POST',
        headers
      });
      const data = await res.json();
      setAuditVerification(data);
    } catch (e) {
      console.error('Audit verification error:', e);
      setAuditVerification({ valid: false, reason: e.message });
    } finally {
      setVerifyingAudit(false);
    }
  };

  const handleSwitchPersona = async (email, password) => {
    setLoginError('');
    setLoginSuccess('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onUserChange({ ...data.user, token: data.token });
        setLoginSuccess(`Authenticated as ${data.user.name} (${data.user.role})`);
        setTimeout(() => setLoginSuccess(''), 3000);
      } else {
        setLoginError(data.message || data.error || 'Authentication failed');
      }
    } catch (e) {
      setLoginError(e.message);
    }
  };

  const handleCreateApiKey = async (e) => {
    e.preventDefault();
    try {
      const headers = {
        'Content-Type': 'application/json',
        'x-user-role': currentUser?.role || 'ADMIN'
      };
      if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;

      const res = await fetch('/api/security/keys', {
        method: 'POST',
        headers,
        body: JSON.stringify({ label: newKeyLabel, role: newKeyRole })
      });
      const data = await res.json();
      if (res.ok && data.rawKey) {
        setGeneratedKeyResult(data.rawKey);
        fetchApiKeys();
      } else {
        alert(data.message || 'Failed to create key: Admin privileges required.');
      }
    } catch (e) {
      alert('Error creating API key: ' + e.message);
    }
  };

  const handleRevokeApiKey = async (keyId) => {
    if (!window.confirm('Revoke this API access key immediately? Any application using it will be blocked.')) {
      return;
    }
    try {
      const headers = { 'x-user-role': currentUser?.role || 'ADMIN' };
      if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;
      const res = await fetch(`/api/security/keys/${keyId}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        fetchApiKeys();
      }
    } catch (e) {
      alert('Error revoking key: ' + e.message);
    }
  };

  const personas = [
    {
      role: 'ADMIN',
      name: 'Chief Security Officer',
      email: 'admin@atgg.internal',
      password: 'Admin@ATGG2026!',
      badgeColor: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300',
      description: 'Superuser with full authority: manage guardrail policies, scoped API keys, users, and audit verification.'
    },
    {
      role: 'SECURITY_ANALYST',
      name: 'Lead AI Safety Analyst',
      email: 'analyst@atgg.internal',
      password: 'Analyst@ATGG2026!',
      badgeColor: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
      description: 'Reviews alerts, edits dynamic policy rules, submits retraining feedback, and monitors threat intelligence.'
    },
    {
      role: 'AUDITOR',
      name: 'SOC2 Compliance Auditor',
      email: 'auditor@atgg.internal',
      password: 'Auditor@ATGG2026!',
      badgeColor: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
      description: 'Read-only compliance specialist: inspects audit ledger, verifies Merkle hash chains, and generates reports. Policy edits blocked.'
    },
    {
      role: 'DEVELOPER',
      name: 'Full-Stack ML Engineer',
      email: 'dev@atgg.internal',
      password: 'Dev@ATGG2026!',
      badgeColor: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
      description: 'Application developer: tests sandbox prompts, connects via /v1 proxy, and queries models. Security administration blocked.'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900/90 via-[#0B0F19] to-indigo-950/40 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-500 rounded-2xl shadow-lg shadow-indigo-500/20 text-white">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-extrabold text-white font-display tracking-tight">
                  Cybersecurity & Role-Based Access Control Center
                </h1>
                <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                  SOC2 & NIST Ready
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                Zero loose ends enterprise defense: Cryptographic HS256 JWT sessions, PBKDF2 credential hashing, 
                tamper-evident Merkle audit hash chaining, sliding-window rate limiting, and granular RBAC authorization.
              </p>
            </div>
          </div>

          {/* Current Active Persona Badge */}
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-400">Active Authenticated Role</div>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-bold text-white">{currentUser?.name || 'Chief Security Officer'}</span>
                <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-md uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {currentUser?.role || 'ADMIN'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex items-center space-x-2 mt-6 pt-4 border-t border-slate-800/80 overflow-x-auto">
          <button
            onClick={() => setActiveSubTab('overview')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'overview'
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Activity className="w-4 h-4 text-indigo-400" />
            <span>Cyber Defense Overview</span>
          </button>

          <button
            onClick={() => setActiveSubTab('rbac')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'rbac'
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Users className="w-4 h-4 text-cyan-400" />
            <span>RBAC Permissions Matrix</span>
          </button>

          <button
            onClick={() => setActiveSubTab('keys')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'keys'
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Key className="w-4 h-4 text-amber-400" />
            <span>Scoped API Key Vault</span>
          </button>

          <button
            onClick={() => setActiveSubTab('audit_integrity')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'audit_integrity'
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Fingerprint className="w-4 h-4 text-emerald-400" />
            <span>Cryptographic Merkle Audit Verifier</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab('accounts');
              if (currentUser?.role === 'ADMIN') fetchAdminAccounts();
              else fetchMyMetrics();
            }}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'accounts'
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <UserCheck className="w-4 h-4 text-indigo-400" />
            <span>{currentUser?.role === 'ADMIN' ? 'Accounts & Individual Trust Scores' : 'My Individual Account & Trust'}</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: DEFENSE OVERVIEW & PERSONA SWITCHER */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          {/* 5-Pillar Defense Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/60">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">Granular RBAC</span>
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
              </div>
              <div className="text-base font-bold text-white flex items-center space-x-2">
                <Shield className="w-4 h-4 text-indigo-400" />
                <span>Zero Trust RBAC</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Every API route is gated with `requirePermission()` guards. Rejections return HTTP 403 with exact missing scopes.
              </p>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/60">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">Anti-Brute-Force</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              </div>
              <div className="text-base font-bold text-white flex items-center space-x-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span>15-Min Lockout Shield</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                5 consecutive failed authentication attempts automatically lock the client IP, returning HTTP 429 Too Many Requests.
              </p>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/60">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">Anti-DoS Protection</span>
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
              </div>
              <div className="text-base font-bold text-white flex items-center space-x-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span>Sliding-Window Rate Limiter</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                300 requests/min throttle threshold per IP with dynamic Retry-After headers to prevent volumetric API flooding.
              </p>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/60">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">Audit Immutability</span>
                <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse"></span>
              </div>
              <div className="text-base font-bold text-white flex items-center space-x-2">
                <Fingerprint className="w-4 h-4 text-purple-400" />
                <span>Merkle Hash Chaining</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Each audit entry links cryptographically to the prior entry via SHA-256. Manual file alterations immediately fail verification.
              </p>
            </div>
          </div>

          {/* Interactive Persona / Role Switcher */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 bg-slate-900/60">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <Users className="w-5 h-5 text-indigo-400" />
                  <span>Test Role-Based Access Control in Real Time</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Click any enterprise persona to authenticate as that role and observe how the dashboard and backend adapt their permissions.
                </p>
              </div>

              {loginSuccess && (
                <span className="px-3 py-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{loginSuccess}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {personas.map((p) => {
                const isActive = currentUser?.role === p.role;
                return (
                  <div
                    key={p.role}
                    className={`p-4 rounded-xl border transition-all ${
                      isActive
                        ? 'border-indigo-500 bg-indigo-950/20 ring-1 ring-indigo-500/50'
                        : 'border-slate-800 bg-slate-800/40 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 text-xs font-bold rounded-md border ${p.badgeColor}`}>
                          {p.role}
                        </span>
                        <span className="text-xs font-bold text-white">{p.name}</span>
                      </div>
                      {isActive ? (
                        <span className="px-2 py-0.5 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-md">
                          Current Persona
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSwitchPersona(p.email, p.password)}
                          className="px-3 py-1 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition"
                        >
                          Switch Role
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-2">{p.description}</p>
                    <div className="text-[11px] text-slate-500 mt-3 font-mono">
                      Account: {p.email} • Password: <span className="text-slate-400">{p.password}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: RBAC PERMISSIONS MATRIX */}
      {activeSubTab === 'rbac' && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Users className="w-5 h-5 text-cyan-400" />
              <span>Enterprise Role-Based Access Control (RBAC) Matrix</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Exact mapping of security roles to granular endpoint execution permissions enforced at the network gateway layer.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-800/60 text-slate-400 border-b border-slate-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">Permission Capability</th>
                  <th className="py-3 px-4 font-semibold">Protected Actions / Endpoints</th>
                  <th className="py-3 px-3 font-semibold text-center">ADMIN</th>
                  <th className="py-3 px-3 font-semibold text-center">SECURITY_ANALYST</th>
                  <th className="py-3 px-3 font-semibold text-center">AUDITOR</th>
                  <th className="py-3 px-3 font-semibold text-center">DEVELOPER</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                <tr>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-300">GATEWAY_EXECUTE</td>
                  <td className="py-3 px-4 text-slate-400">POST /api/gateway/process, /api/gateway/inspect</td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-300">PROXY_EXECUTE</td>
                  <td className="py-3 px-4 text-slate-400">POST /v1/chat/completions (OpenAI SDK Drop-In)</td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-300">POLICIES_READ</td>
                  <td className="py-3 px-4 text-slate-400">GET /api/governance/policies</td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-300">POLICIES_WRITE</td>
                  <td className="py-3 px-4 text-slate-400">POST /api/governance/policies (Toggle Guardrails, Thresholds)</td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-300">LOGS_READ</td>
                  <td className="py-3 px-4 text-slate-400">GET /api/governance/logs, /api/governance/metrics</td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-300">FEEDBACK_SUBMIT</td>
                  <td className="py-3 px-4 text-slate-400">POST /api/governance/feedback (Retrain Safety Models)</td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-300">REPORTS_GENERATE</td>
                  <td className="py-3 px-4 text-slate-400">POST /api/governance/reports/generate (NIST, ISO, GDPR)</td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-300">AUDIT_VERIFY</td>
                  <td className="py-3 px-4 text-slate-400">POST /api/governance/audit/verify (Verify Merkle Hash Chain)</td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-300">SECURITY_ADMIN</td>
                  <td className="py-3 px-4 text-slate-400">GET / POST / DELETE /api/security/keys (API Key Vault)</td>
                  <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                  <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SCOPED API KEY VAULT */}
      {activeSubTab === 'keys' && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Key className="w-5 h-5 text-amber-400" />
                <span>Scoped API Key Management Vault</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Generate and revoke role-scoped API keys for microservices, scripts, and downstream clients. Secrets are stored exclusively as SHA-256 hashes.
              </p>
            </div>

            {currentUser?.role === 'ADMIN' ? (
              <button
                onClick={() => {
                  setGeneratedKeyResult(null);
                  setShowKeyModal(true);
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md transition"
              >
                <Plus className="w-4 h-4" />
                <span>Generate Scoped API Key</span>
              </button>
            ) : (
              <span className="px-3 py-1.5 text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                Key generation restricted to ADMIN role
              </span>
            )}
          </div>

          {/* Keys Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-800/60 text-slate-400 border-b border-slate-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">Key Identifier / Label</th>
                  <th className="py-3 px-4 font-semibold">Prefix</th>
                  <th className="py-3 px-4 font-semibold">Scoped Role</th>
                  <th className="py-3 px-4 font-semibold">Created By</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {apiKeys.map((k) => (
                  <tr key={k.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-semibold text-white">{k.label}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">{k.keyPrefix}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {k.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400">{k.createdBy}</td>
                    <td className="py-3 px-4">
                      {k.isActive ? (
                        <span className="px-2 py-0.5 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                          ACTIVE
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-full">
                          REVOKED
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {k.isActive && currentUser?.role === 'ADMIN' && (
                        <button
                          onClick={() => handleRevokeApiKey(k.id)}
                          className="text-xs text-rose-400 hover:text-rose-300 transition"
                        >
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: CRYPTOGRAPHIC MERKLE AUDIT VERIFIER */}
      {activeSubTab === 'audit_integrity' && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Fingerprint className="w-5 h-5 text-emerald-400" />
                <span>Cryptographic Merkle Audit Hash Chain Verifier</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Traverse every historical interaction block and mathematically verify SHA-256 hash chaining to ensure no audit logs were altered or deleted.
              </p>
            </div>

            <button
              onClick={handleVerifyAuditChain}
              disabled={verifyingAudit}
              className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-md transition"
            >
              <RefreshCw className={`w-4 h-4 ${verifyingAudit ? 'animate-spin' : ''}`} />
              <span>{verifyingAudit ? 'Verifying Hash Chain...' : 'Verify Cryptographic Hash Chain'}</span>
            </button>
          </div>

          {auditVerification && (
            <div className={`p-5 rounded-xl border ${
              auditVerification.valid
                ? 'bg-emerald-950/20 border-emerald-500/30'
                : 'bg-rose-950/20 border-rose-500/30'
            }`}>
              <div className="flex items-center space-x-3 mb-4">
                {auditVerification.valid ? (
                  <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                ) : (
                  <div className="p-2 bg-rose-500/20 rounded-lg text-rose-400">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <h4 className="text-sm font-bold text-white">
                    {auditVerification.valid
                      ? 'Cryptographic Audit Trail Integrity Verified (100% Intact)'
                      : 'Cryptographic Hash Mismatch Detected — Potential Tampering!'}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {auditVerification.valid
                      ? `All ${auditVerification.chainLength} ledger entries linked via SHA-256 Merkle chain. Zero records altered or deleted.`
                      : auditVerification.reason}
                  </p>
                </div>
              </div>

              {auditVerification.valid && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-500">Verified Chain Blocks:</span>
                    <div className="font-bold text-white mt-0.5">{auditVerification.chainLength} Interactions</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Genesis Anchor:</span>
                    <div className="font-mono text-emerald-400 mt-0.5">GENESIS_ATGG_2026_SECURE_ANCHOR</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Latest Ledger Block Hash:</span>
                    <div className="font-mono text-slate-300 mt-0.5 truncate" title={auditVerification.latestHash}>
                      {auditVerification.latestHash?.substring(0, 24)}...
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-800/40 text-xs text-slate-400 space-y-2">
            <div className="font-semibold text-slate-300 flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>How Merkle Hash Chaining Protects Audit Trails</span>
            </div>
            <p>
              Every interaction processed by the ATGG Gateway calculates:
              <code className="text-indigo-300 bg-slate-900 px-1 py-0.5 rounded mx-1">
                entryHash = SHA256(previousHash + promptId + timestamp + action + trustScore)
              </code>
              Because each block incorporates the cryptographic digest of the preceding block, an attacker cannot modify, delete, or re-order any historical interaction without breaking every subsequent hash in the chain.
            </p>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: ACCOUNTS & INDIVIDUAL USER TRUST SCORES */}
      {activeSubTab === 'accounts' && (
        <div className="space-y-6">
          {/* ADMIN ONLY VIEW: MASTER ACCOUNT ROSTER & ACTIVE ACCOUNT COUNTS */}
          {currentUser?.role === 'ADMIN' ? (
            <div className="glass-panel p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-base font-bold text-white flex items-center space-x-2">
                      <Users className="w-5 h-5 text-indigo-400" />
                      <span>Enterprise Accounts & Individual Trust Scores</span>
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      ADMIN ONLY
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Master account roster showing real-time active account counts and individually evaluated trust scores computed from each user's personal prompt history.
                  </p>
                </div>

                <button
                  onClick={fetchAdminAccounts}
                  disabled={loadingAccounts}
                  className="flex items-center space-x-2 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingAccounts ? 'animate-spin' : ''}`} />
                  <span>Refresh Roster</span>
                </button>
              </div>

              {/* Account Statistics Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80">
                  <div className="text-xs font-medium text-slate-400">Total Registered Accounts</div>
                  <div className="text-2xl font-black text-white mt-1">
                    {adminAccountsData?.totalAccounts ?? 0}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 font-mono">Isolated history per user</div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30">
                  <div className="text-xs font-medium text-emerald-400 flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>Active Accounts</span>
                  </div>
                  <div className="text-2xl font-black text-white mt-1">
                    {adminAccountsData?.activeAccounts ?? 0}
                  </div>
                  <div className="text-[10px] text-emerald-300/80 mt-1">Authenticated & Authorized</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80">
                  <div className="text-xs font-medium text-slate-400">Suspended Accounts</div>
                  <div className="text-2xl font-black text-slate-300 mt-1">
                    {adminAccountsData?.suspendedAccounts ?? 0}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 font-mono">Zero access permitted</div>
                </div>
              </div>

              {/* User Accounts Table with Individual Trust Scores */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/60 text-slate-400 border-b border-slate-700">
                    <tr>
                      <th className="py-3 px-4 font-semibold">User & Identity</th>
                      <th className="py-3 px-4 font-semibold">Role</th>
                      <th className="py-3 px-4 font-semibold">Department</th>
                      <th className="py-3 px-4 font-semibold text-center">Individual Trust Score</th>
                      <th className="py-3 px-4 font-semibold text-center">Personal Interactions</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-slate-300">
                    {adminAccountsData?.users?.map((u) => {
                      const score = u.individualTrustScore ?? 100;
                      const scoreColor = score >= 85 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : score >= 65 ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' : 'text-rose-400 bg-rose-500/10 border-rose-500/20';

                      return (
                        <tr key={u.id} className="hover:bg-slate-800/30 transition">
                          <td className="py-3 px-4">
                            <div className="font-bold text-white">{u.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-300">{u.department}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-black border ${scoreColor}`}>
                              <span>{score}</span>
                              <span className="text-[9px] font-normal opacity-70">/ 100</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-200">
                            {u.totalInteractions ?? 0}
                          </td>
                          <td className="py-3 px-4">
                            {u.status === 'ACTIVE' ? (
                              <span className="px-2 py-0.5 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                                ACTIVE
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 text-[10px] font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-full">
                                SUSPENDED
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {u.role !== 'ADMIN' && (
                              <button
                                onClick={() => handleToggleAccountStatus(u.id)}
                                className={`text-xs font-semibold px-2 py-1 rounded-lg transition ${
                                  u.status === 'ACTIVE'
                                    ? 'text-rose-400 hover:bg-rose-500/10'
                                    : 'text-emerald-400 hover:bg-emerald-500/10'
                                }`}
                              >
                                {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* NON-ADMIN VIEW: LEAST PRIVILEGE ENFORCEMENT & INDIVIDUAL TRUST METRICS */
            <div className="glass-panel p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-6">
              {/* Least Privilege Alert Banner */}
              <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-950/20 flex items-start space-x-3 text-xs text-indigo-200">
                <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white text-sm">Principle of Least Privilege Enforced</div>
                  <p className="mt-1 text-slate-300">
                    The Master Enterprise Account Roster and Global Active Account Count are restricted strictly to Chief Security Officers (<strong className="text-white">ADMIN</strong> role).
                    Under least privilege access control, you have isolated visibility over <strong className="text-white">your personal account credentials, individual prompt history, and personal trust score</strong>.
                  </p>
                </div>
              </div>

              {/* Personal User Identity & Individual Trust Score Card */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white font-bold text-base">
                      {currentUser?.name?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{currentUser?.name}</div>
                      <div className="text-xs text-slate-400 font-mono">{currentUser?.email}</div>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-700 text-xs space-y-1 text-slate-300">
                    <div><span className="text-slate-500">Assigned Role:</span> <strong className="text-indigo-400 font-bold">{currentUser?.role}</strong></div>
                    <div><span className="text-slate-500">Department:</span> {currentUser?.department || 'Engineering'}</div>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-800/60 border border-slate-700/80 text-center flex flex-col items-center justify-center">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Your Personal Trust Score</div>
                  <div className="text-4xl font-black text-emerald-400 mt-2 font-display">
                    {myMetrics?.avgTrustScore ?? 100}
                    <span className="text-xs font-normal text-slate-400"> / 100</span>
                  </div>
                  <div className="mt-2 text-xs font-bold text-slate-300">
                    Standing: <span className="text-emerald-400">{myMetrics?.trustLevel || 'High Trust'}</span>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                  <div className="text-xs font-semibold text-slate-400">Your Interaction Summary</div>
                  <div className="text-2xl font-bold text-white">{myMetrics?.totalRequests ?? 0} Prompts</div>
                  <p className="text-[11px] text-slate-400">
                    All prompts submitted by your account are isolated in your personal ledger and monitored for hallucinations and credential leaks.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* API Key Creation Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="glass-panel p-6 rounded-2xl max-w-md w-full border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Key className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">Generate Scoped API Key</h3>
              </div>
              <button
                onClick={() => {
                  setShowKeyModal(false);
                  setGeneratedKeyResult(null);
                }}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {generatedKeyResult ? (
              <div className="space-y-4">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-300">
                  API Key created successfully! Copy this key now. For your security, it will not be shown again.
                </div>
                <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg flex items-center justify-between font-mono text-xs text-amber-300 break-all">
                  <span>{generatedKeyResult}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generatedKeyResult);
                      setCopiedKey(true);
                      setTimeout(() => setCopiedKey(false), 2000);
                    }}
                    className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded text-slate-200 ml-2"
                  >
                    {copiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  onClick={() => {
                    setShowKeyModal(false);
                    setGeneratedKeyResult(null);
                  }}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-lg"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateApiKey} className="space-y-4">
                <div>
                  <label className="text-xs text-slate-400 font-medium block mb-1">Key Description / Label</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Production Microservice Chatbot"
                    value={newKeyLabel}
                    onChange={(e) => setNewKeyLabel(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-medium block mb-1">Assigned RBAC Role</label>
                  <select
                    value={newKeyRole}
                    onChange={(e) => setNewKeyRole(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="DEVELOPER">DEVELOPER (Gateway & Proxy Execution)</option>
                    <option value="AUDITOR">AUDITOR (Read-Only Compliance & Verification)</option>
                    <option value="SECURITY_ANALYST">SECURITY_ANALYST (Guardrails & Threat Review)</option>
                    <option value="ADMIN">ADMIN (Full Root Privileges)</option>
                  </select>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(false)}
                    className="px-4 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-lg shadow-md"
                  >
                    Generate Key
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
