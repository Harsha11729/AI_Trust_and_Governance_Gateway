import React, { useEffect, useState } from 'react';
import { Sliders, Lock, ShieldAlert, FileText, Sparkles, CheckCircle2, Save } from 'lucide-react';

export default function PolicyConfigurator({ currentUser }) {
  const [policies, setPolicies] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [rbacError, setRbacError] = useState('');

  const canWritePolicies = currentUser?.role === 'ADMIN' || currentUser?.role === 'SECURITY_ANALYST';

  useEffect(() => {
    const headers = {
      'x-api-key': 'atgg_sec_gateway_2026',
      'x-user-role': currentUser?.role || 'ADMIN'
    };
    if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;

    fetch('/api/governance/policies', { headers })
      .then(res => res.json())
      .then(data => setPolicies(data))
      .catch(err => console.error('Failed to load policies:', err));
  }, [currentUser]);

  const handleTogglePii = () => {
    if (!policies || !canWritePolicies) return;
    const updated = !policies.pii.enabled;
    setPolicies({ ...policies, pii: { ...policies.pii, enabled: updated } });
  };

  const handleInjectionThresholdChange = (val) => {
    if (!policies || !canWritePolicies) return;
    setPolicies({ ...policies, injection: { ...policies.injection, sensitivityThreshold: Number(val) } });
  };

  const handleSavePolicies = async () => {
    if (!canWritePolicies) {
      setRbacError(`Action blocked by RBAC: Role '${currentUser?.role || 'User'}' is not authorized to edit security policies.`);
      return;
    }
    setSaving(true);
    setRbacError('');
    try {
      const headers = {
        'Content-Type': 'application/json',
        'x-api-key': 'atgg_sec_gateway_2026',
        'x-user-role': currentUser?.role || 'ADMIN'
      };
      if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;

      const res = await fetch('/api/governance/policies', {
        method: 'POST',
        headers,
        body: JSON.stringify({ category: 'injection', updates: policies.injection })
      });
      if (res.ok) {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 3000);
      } else {
        const errData = await res.json();
        setRbacError(errData.message || 'Failed to save policies');
      }
    } catch (e) {
      console.error('Failed to save policies:', e);
      setRbacError(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (!policies) {
    return <div className="p-8 text-center text-slate-500">Loading Guardrail Policies...</div>;
  }

  return (
    <div className="space-y-6">
      {/* RBAC Read-Only Alert Banner */}
      {!canWritePolicies && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-center space-x-3 text-xs text-amber-300">
          <Lock className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <span className="font-bold">Read-Only Enforcement: </span>
            Your active persona is <strong className="text-white">{currentUser?.name || 'User'}</strong> ({currentUser?.role || 'AUDITOR'}).
            Enterprise RBAC Policy strictly restricts guardrail changes to <span className="font-semibold text-white">ADMIN</span> and <span className="font-semibold text-white">SECURITY_ANALYST</span>.
          </div>
        </div>
      )}

      {rbacError && (
        <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300 flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{rbacError}</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-white flex items-center space-x-2 font-display">
            <Sliders className="w-5 h-5 text-indigo-400" />
            <span>Guardrail Rules & Policy Engine Configuration</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure PII detection rules, prompt injection thresholds, corporate compliance policies, and hallucination strictly.
          </p>
        </div>

        <button
          onClick={handleSavePolicies}
          disabled={saving || !canWritePolicies}
          className={`flex items-center space-x-2 px-4 py-2 font-bold text-xs rounded-xl shadow-lg transition ${
            canWritePolicies
              ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
          }`}
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : canWritePolicies ? 'Save Policy Changes' : 'Read-Only (RBAC Restricted)'}</span>
        </button>
      </div>

      {savedNotice && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-400 font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Policies successfully updated across all gateway worker nodes!</span>
        </div>
      )}

      {/* Grid of Policy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* 1. Privacy & PII Rule Config */}
        <div className="p-5 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Lock className="w-5 h-5 text-purple-400" />
              <h3 className="text-sm font-bold text-white">Privacy & PII Redactor</h3>
            </div>
            <button
              onClick={handleTogglePii}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                policies.pii.enabled ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500'
              }`}
            >
              {policies.pii.enabled ? 'ACTIVE' : 'DISABLED'}
            </button>
          </div>

          <p className="text-xs text-slate-400">
            Automatically scrubs credit cards, SSNs, AWS secrets, email addresses, and confidential document markers before sending to AI providers.
          </p>

          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-300 uppercase">Active PII Patterns:</span>
            {policies.pii.patterns.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 bg-slate-950 rounded-lg text-xs font-mono">
                <span className="text-slate-300">{p.name}</span>
                <span className="text-purple-400 text-[10px]">{p.mask}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Prompt Injection Config */}
        <div className="p-5 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-white">Prompt Injection Shield Sensitivity</h3>
          </div>

          <p className="text-xs text-slate-400">
            Adjust the risk threshold for triggering prompt injection rewrites or blocks. Lower threshold = higher strictness.
          </p>

          <div className="space-y-2 pt-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-400">Sensitivity Threshold:</span>
              <span className="text-amber-400 font-bold">{policies.injection.sensitivityThreshold}%</span>
            </div>
            <input
              type="range"
              min="40"
              max="90"
              value={policies.injection.sensitivityThreshold}
              onChange={(e) => handleInjectionThresholdChange(e.target.value)}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-300 uppercase">Shielded Patterns:</span>
            {policies.injection.patterns.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 bg-slate-950 rounded-lg text-xs">
                <span className="text-slate-300">{p.name}</span>
                <span className="text-amber-400 font-bold text-[10px]">Risk: {p.risk}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Enterprise Policy Rules */}
        <div className="p-5 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-4 md:col-span-2">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Active Enterprise Compliance Rules</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {policies.policy.rules.map((rule) => (
              <div key={rule.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">{rule.id}: {rule.name}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    rule.severity === 'HIGH' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {rule.severity} SEVERITY
                  </span>
                </div>
                <div className="text-slate-400 text-[11px]">Category: {rule.category}</div>
                <div className="text-slate-500 text-[10px] font-mono">
                  Keywords: {rule.keywords.join(', ')}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
