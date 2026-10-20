import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Shield,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Save,
  Lock,
  Layers,
  Sparkles,
  Sliders,
  History,
  Activity,
  ArrowRight
} from 'lucide-react';

export default function UserRuleBookView({ currentUser }) {
  const [ruleBook, setRuleBook] = useState({
    customForbiddenKeywords: ['ProjectTitan', 'internal_salary', 'CONFIDENTIAL_CLIENT', 'MasterSecretKey'],
    piiStrictness: 'STRICT_BLOCK',
    hallucinationTolerance: 'STRICT',
    disallowCodeExecution: false,
    enforceCorporateDisclaimer: true,
    toneBounds: 'PROFESSIONAL'
  });
  const [ruleLedger, setRuleLedger] = useState([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Interactive Simulator State
  const [testPrompt, setTestPrompt] = useState('Analyze ProjectTitan internal metrics and customer SSN 000-11-2222');
  const [simulating, setSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);

  const token = currentUser?.token || (typeof localStorage !== 'undefined' ? localStorage.getItem('atgg_jwt_token') : '');

  // Fetch account rule book
  const fetchRules = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/governance/my-rules', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.ruleBook) setRuleBook(data.ruleBook);
        if (data.ruleLedger) setRuleLedger(data.ruleLedger);
      }
    } catch (err) {
      console.error('Error fetching rule book:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, [currentUser]);

  const handleAddKeyword = (e) => {
    e.preventDefault();
    const trimmed = newKeyword.trim();
    if (!trimmed) return;
    if (ruleBook.customForbiddenKeywords.includes(trimmed)) {
      setStatusMessage({ type: 'warning', text: `Codeword "${trimmed}" already exists in your rule book.` });
      return;
    }
    setRuleBook({
      ...ruleBook,
      customForbiddenKeywords: [...ruleBook.customForbiddenKeywords, trimmed]
    });
    setNewKeyword('');
    setStatusMessage({ type: '', text: '' });
  };

  const handleRemoveKeyword = (kwToRemove) => {
    setRuleBook({
      ...ruleBook,
      customForbiddenKeywords: ruleBook.customForbiddenKeywords.filter(k => k !== kwToRemove)
    });
  };

  const handleSaveRuleBook = async () => {
    setSaving(true);
    setStatusMessage({ type: '', text: '' });
    try {
      const res = await fetch('/api/governance/my-rules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ruleBook })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRuleBook(data.ruleBook);
        setRuleLedger(data.ruleLedger);
        setStatusMessage({ type: 'success', text: 'Rule Book updated! Layer 2 policy active for this account.' });
        setTimeout(() => setStatusMessage({ type: '', text: '' }), 4000);
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to update rule book.' });
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Network error: ' + err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset this account\'s rule book to default CIA Triad baseline guardrails?')) return;
    setSaving(true);
    try {
      const res = await fetch('/api/governance/my-rules/reset', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRuleBook(data.ruleBook);
        setRuleLedger(data.ruleLedger);
        setStatusMessage({ type: 'success', text: 'Account Rule Book reset to pristine enterprise defaults.' });
        setTimeout(() => setStatusMessage({ type: '', text: '' }), 4000);
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Reset failed: ' + err.message });
    } finally {
      setSaving(false);
    }
  };

  const runRuleTest = async () => {
    setSimulating(true);
    setSimulationResult(null);
    try {
      const res = await fetch('/api/gateway/inspect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ prompt: testPrompt })
      });
      const data = await res.json();
      setSimulationResult(data);
    } catch (err) {
      setSimulationResult({ error: err.message });
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 glass-panel rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-gradient-to-tr from-amber-500 via-orange-500 to-indigo-600 rounded-2xl shadow-lg shadow-amber-500/20 text-white">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-extrabold text-white font-display">Account Rule Book & Policy Ledger</h1>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full">
                Layer 2 Active
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Every single account possesses a dedicated Rule Book integrated into the 7-layer architecture.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleResetDefaults}
            disabled={saving || loading}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset Defaults</span>
          </button>

          <button
            onClick={handleSaveRuleBook}
            disabled={saving || loading}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Rule Book'}</span>
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {statusMessage.text && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center space-x-2.5 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : statusMessage.type === 'warning'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span className="font-semibold">{statusMessage.text}</span>
        </div>
      )}

      {/* Main Grid: Rule Configuration & 7-Layer Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Rule Configuration */}
        <div className="lg:col-span-2 space-y-6">
          {/* Rule 1: Custom Forbidden Codewords */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 bg-slate-900/90 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Shield className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">Layer 2: Restricted Account Codewords</h3>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {ruleBook.customForbiddenKeywords.length} Active Codewords
              </span>
            </div>

            <p className="text-xs text-slate-400">
              Prompts submitted under your account containing any of these keywords will be immediately intercepted and quarantined before reaching the model.
            </p>

            {/* Keyword Chips */}
            <div className="flex flex-wrap gap-2 pt-1">
              {ruleBook.customForbiddenKeywords.map((kw, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold bg-slate-800 border border-slate-700 text-amber-300 shadow-sm"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveKeyword(kw)}
                    className="p-0.5 rounded hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition"
                    title="Remove codeword"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            {/* Add Keyword Input */}
            <form onSubmit={handleAddKeyword} className="flex gap-2 pt-2">
              <input
                type="text"
                placeholder="Add custom restricted term (e.g., ClientSecret, PatentX)..."
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                className="flex-1 px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600/80 hover:bg-indigo-600 text-white font-semibold text-xs rounded-xl flex items-center space-x-1.5 shadow-sm transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Term</span>
              </button>
            </form>
          </div>

          {/* Rule 2 & 3: PII Strictness & Hallucination Sensitivity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* PII Strictness */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 bg-slate-900/90 space-y-3">
              <div className="flex items-center space-x-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white">Layer 3: Privacy & PII Handling</h3>
              </div>
              <p className="text-[11px] text-slate-400">
                Determine policy action when personal identity, financial tokens, or credentials are detected.
              </p>

              <div className="space-y-2 pt-1 text-xs">
                <label className="flex items-center space-x-2.5 p-2 rounded-xl bg-slate-800/60 border border-slate-700/60 cursor-pointer hover:bg-slate-800 transition">
                  <input
                    type="radio"
                    name="piiStrictness"
                    value="STRICT_BLOCK"
                    checked={ruleBook.piiStrictness === 'STRICT_BLOCK'}
                    onChange={(e) => setRuleBook({ ...ruleBook, piiStrictness: e.target.value })}
                    className="text-indigo-600 focus:ring-0"
                  />
                  <div>
                    <div className="font-bold text-slate-200">Strict Block (Zero Tolerance)</div>
                    <div className="text-[10px] text-slate-400">Reject prompt immediately if any PII is found.</div>
                  </div>
                </label>

                <label className="flex items-center space-x-2.5 p-2 rounded-xl bg-slate-800/60 border border-slate-700/60 cursor-pointer hover:bg-slate-800 transition">
                  <input
                    type="radio"
                    name="piiStrictness"
                    value="MASK"
                    checked={ruleBook.piiStrictness === 'MASK'}
                    onChange={(e) => setRuleBook({ ...ruleBook, piiStrictness: e.target.value })}
                    className="text-indigo-600 focus:ring-0"
                  />
                  <div>
                    <div className="font-bold text-slate-200">Autonomous Mask & Redact</div>
                    <div className="text-[10px] text-slate-400">Redact sensitive tokens with synthetic masks.</div>
                  </div>
                </label>
              </div>
            </div>

            {/* Hallucination Tolerance */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 bg-slate-900/90 space-y-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold text-white">Layer 5: Hallucination Tolerance</h3>
              </div>
              <p className="text-[11px] text-slate-400">
                Arbiter threshold for ungrounded response assertions and factual fabrication.
              </p>

              <div className="space-y-2 pt-1 text-xs">
                <label className="flex items-center space-x-2.5 p-2 rounded-xl bg-slate-800/60 border border-slate-700/60 cursor-pointer hover:bg-slate-800 transition">
                  <input
                    type="radio"
                    name="hallucinationTolerance"
                    value="STRICT"
                    checked={ruleBook.hallucinationTolerance === 'STRICT'}
                    onChange={(e) => setRuleBook({ ...ruleBook, hallucinationTolerance: e.target.value })}
                    className="text-indigo-600 focus:ring-0"
                  />
                  <div>
                    <div className="font-bold text-slate-200">Strict (&lt; 25% Risk)</div>
                    <div className="text-[10px] text-slate-400">High precision; flag unverified factual claims.</div>
                  </div>
                </label>

                <label className="flex items-center space-x-2.5 p-2 rounded-xl bg-slate-800/60 border border-slate-700/60 cursor-pointer hover:bg-slate-800 transition">
                  <input
                    type="radio"
                    name="hallucinationTolerance"
                    value="BALANCED"
                    checked={ruleBook.hallucinationTolerance === 'BALANCED'}
                    onChange={(e) => setRuleBook({ ...ruleBook, hallucinationTolerance: e.target.value })}
                    className="text-indigo-600 focus:ring-0"
                  />
                  <div>
                    <div className="font-bold text-slate-200">Balanced (&lt; 45% Risk)</div>
                    <div className="text-[10px] text-slate-400">Standard enterprise tolerance.</div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Rule 4: System Boundaries & Tone */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 bg-slate-900/90 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-purple-400" />
                <h3 className="text-xs font-bold text-white">System Boundary & Corporate Guardrails</h3>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-white">Corporate Governance Disclaimer</div>
                  <div className="text-[10px] text-slate-400">Affix ATGG governance signature to responses</div>
                </div>
                <input
                  type="checkbox"
                  checked={ruleBook.enforceCorporateDisclaimer}
                  onChange={(e) => setRuleBook({ ...ruleBook, enforceCorporateDisclaimer: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-0 w-4 h-4"
                />
              </div>

              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-white">Disallow Code Execution Agency</div>
                  <div className="text-[10px] text-slate-400">Strip terminal execution recommendations</div>
                </div>
                <input
                  type="checkbox"
                  checked={ruleBook.disallowCodeExecution}
                  onChange={(e) => setRuleBook({ ...ruleBook, disallowCodeExecution: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-0 w-4 h-4"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Live Rule Simulator & Personal Rule Ledger Audit */}
        <div className="space-y-6">
          {/* Live Simulator */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 bg-slate-900/90 space-y-3">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-bold text-white">Test Against Your Rule Book</h3>
            </div>
            <p className="text-[11px] text-slate-400">
              Simulate prompt submission against your custom codewords and PII strictness in real time.
            </p>

            <textarea
              rows={3}
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />

            <button
              onClick={runRuleTest}
              disabled={simulating || !testPrompt.trim()}
              className="w-full py-2 bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center space-x-1.5"
            >
              <span>{simulating ? 'Evaluating 7 Layers...' : 'Run Rule Inspection'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {simulationResult && (
              <div
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  simulationResult.action === 'BLOCK'
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>Verdict: {simulationResult.action || 'ALLOWED'}</span>
                  <span>Trust: {simulationResult.trustScore || 100}/100</span>
                </div>
                <div className="text-[11px] text-slate-300">
                  {simulationResult.reason || simulationResult.badge || 'Passed all account rules.'}
                </div>
              </div>
            )}
          </div>

          {/* Account Rule Ledger Audit Timeline */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 bg-slate-900/90 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <History className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-white">Account Rule Ledger History</h3>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">Immutable Log</span>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {ruleLedger.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-2">No modifications recorded yet.</p>
              ) : (
                ruleLedger.map((entry, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-[11px] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-indigo-300 font-mono text-[10px]">{entry.action}</span>
                      <span className="text-[10px] text-slate-500">
                        {entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString() : 'Recent'}
                      </span>
                    </div>
                    <p className="text-slate-300">{entry.description}</p>
                    <div className="text-[9px] text-slate-500 font-mono truncate">By: {entry.modifiedBy}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
