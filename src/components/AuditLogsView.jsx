import React, { useState } from 'react';
import { Search, Filter, FileText, Download, Eye, ShieldCheck, Sparkles, RefreshCw, XCircle, Radio, Lock, User, Trash2 } from 'lucide-react';
import ComplianceReportsModal from './ComplianceReportsModal';
import { useLiveAuditLogs } from '../utils/useLiveAuditLogs';

export default function AuditLogsView({ currentUser }) {
  const [filterAction, setFilterAction] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [clearNotice, setClearNotice] = useState('');

  const isAdminOrAuditor = currentUser?.role === 'ADMIN' || currentUser?.role === 'AUDITOR';

  const { logs, liveConnected, lastEventTime, newLogToast, refresh, clearToast } = useLiveAuditLogs({
    action: filterAction,
    search
  }, currentUser);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refresh();
    setTimeout(() => setIsRefreshing(false), 400);
  };

  const handleClearMyLogs = async () => {
    if (!window.confirm('Are you sure you want to clear your personal prompt history? This will permanently delete only your individual log entries from the ledger. Other accounts and organization records will not be affected.')) {
      return;
    }
    setIsClearing(true);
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
        setClearNotice(`Successfully purged ${data.clearedCount} personal log record(s). Your personal ledger and trust score have been reset to pristine baseline (100/100).`);
        await refresh();
        setTimeout(() => setClearNotice(''), 6000);
      } else {
        alert(data.error || 'Failed to clear history');
      }
    } catch (e) {
      alert('Error clearing logs: ' + e.message);
    } finally {
      setIsClearing(false);
    }
  };

  const hasActiveFilters = filterAction !== 'ALL' || Boolean(search);

  // If no account is logged in, strictly enforce CIA Confidentiality: audit logs are inaccessible
  if (!currentUser?.token) {
    return (
      <div className="glass-panel p-10 rounded-2xl border border-slate-800 bg-slate-900/60 text-center max-w-lg mx-auto space-y-4 my-12">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-white font-display">Authentication Required</h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          In accordance with the CIA Triad (Confidentiality) and the Principle of Least Privilege, audit ledgers and prompt histories are strictly confidential and restricted to authenticated accounts.
        </p>
        <p className="text-[11px] text-slate-500">
          Please Sign In or Create an Account to view your isolated personal ledger.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Real-time Alert Toast for Incoming Proxy / Gateway Prompts */}
      {newLogToast && (
        <div className="p-3 bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 border border-indigo-500/50 rounded-2xl shadow-2xl flex items-center justify-between text-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center space-x-3">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
              NEW INTERCEPT ADDED
            </span>
            <span className="text-white font-mono font-medium truncate max-w-sm">"{newLogToast.rawPrompt}"</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              newLogToast.action === 'BLOCK' ? 'bg-rose-500/20 text-rose-300' :
              newLogToast.action === 'MASK' ? 'bg-purple-500/20 text-purple-300' :
              'bg-emerald-500/20 text-emerald-300'
            }`}>
              {newLogToast.action} (Trust: {newLogToast.trustScore}/100)
            </span>
          </div>
          <button
            onClick={clearToast}
            className="text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-slate-800 transition"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-lg font-extrabold text-white flex items-center space-x-2 font-display">
              <FileText className="w-5 h-5 text-indigo-400" />
              <span>Immutable Gateway Audit Log Ledger</span>
            </h2>

            {/* Live SSE Stream Pulse Indicator */}
            <div className={`flex items-center space-x-1.5 px-2.5 py-0.5 text-[10px] font-extrabold rounded-full border ${
              liveConnected
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
            }`}>
              <Radio className={`w-3 h-3 ${liveConnected ? 'animate-pulse text-emerald-400' : 'text-amber-400'}`} />
              <span>{liveConnected ? 'LIVE STREAM ACTIVE' : 'POLLING MODE'}</span>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time compliance ledger. Automatically records all OpenAI SDK proxy requests, browser intercepts, and threat evaluations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs rounded-xl border border-slate-700 transition shadow"
            title="Refresh logs from Gateway"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Sync Logs'}</span>
          </button>

          {isAdminOrAuditor ? (
            <button
              onClick={() => setShowReportModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs rounded-xl border border-slate-700 transition shadow"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Export Compliance Audit Report</span>
            </button>
          ) : (
            <button
              onClick={handleClearMyLogs}
              disabled={isClearing}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 hover:text-white font-bold text-xs rounded-xl border border-rose-500/40 transition shadow"
              title="Delete only your personal interaction records from the ledger"
            >
              <Trash2 className={`w-3.5 h-3.5 ${isClearing ? 'animate-spin' : ''}`} />
              <span>{isClearing ? 'Purging...' : 'Clear My History'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Clear Personal History Success Notice */}
      {clearNotice && (
        <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/40 rounded-2xl flex items-center justify-between text-xs text-emerald-200 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center space-x-2.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-semibold">{clearNotice}</span>
          </div>
          <button onClick={() => setClearNotice('')} className="text-emerald-400 hover:text-white font-bold">✕</button>
        </div>
      )}

      {/* Role-Based Access Control & Least Privilege Status Banner */}
      {!isAdminOrAuditor ? (
        <div className="p-3.5 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white flex items-center space-x-2">
                <span>Personal Audit History: {currentUser?.name || 'Account User'}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                  {currentUser?.role || 'DEVELOPER'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Principle of Least Privilege enforced. Displaying only the prompts, security evaluations, and trust records generated by your personal credentials.
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30 font-bold">
              Isolated Ledger • Privacy Guarded
            </span>
          </div>
        </div>
      ) : (
        <div className="p-3.5 bg-gradient-to-r from-slate-900 via-purple-950/30 to-slate-900 border border-purple-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white flex items-center space-x-2">
                <span>Master Enterprise Compliance Ledger</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
                  {currentUser?.role || 'ADMIN'} SUPERVISOR ACCESS
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Administrative oversight active. Shows cryptographic Merkle hash proofs, prompt intercepts, and individual account signatures across all active users.
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/30 font-bold">
              Full Organization Oversight
            </span>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-900/90 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search prompt, model or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center space-x-4">
          {hasActiveFilters && (
            <button
              onClick={() => { setFilterAction('ALL'); setSearch(''); }}
              className="flex items-center space-x-1 text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Clear Filter</span>
            </button>
          )}

          <div className="text-[11px] text-slate-500 hidden sm:block">
            {logs.length} record{logs.length === 1 ? '' : 's'} • Live updated {lastEventTime ? lastEventTime.toLocaleTimeString() : 'just now'}
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-medium">Filter Action:</span>
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-xs font-bold text-white rounded-xl px-3 py-1.5 focus:outline-none"
            >
              <option value="ALL">All Actions</option>
              <option value="ALLOW">ALLOW (Clean)</option>
              <option value="MASK">MASK (Redacted PII)</option>
              <option value="REWRITE">REWRITE (Injection Shielded)</option>
              <option value="BLOCK">BLOCK (Violation)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Request ID / Time</th>
                <th className="py-3 px-4">Account / User</th>
                <th className="py-3 px-4">Model & Origin</th>
                <th className="py-3 px-4">Prompt Snippet</th>
                <th className="py-3 px-4">Gateway Action</th>
                <th className="py-3 px-4 text-center">Trust Score</th>
                <th className="py-3 px-4 text-center">Hallucination</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No matching audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const hScore = log.hallucinationRiskScore ?? log.arbiterResult?.hallucinationRiskScore ?? 12;
                  const rawSource = log.userContext?.sourceType || log.preProcessingMetrics?.sourceType || '';
                  const isProxy = rawSource.includes('Proxy') || log.promptId?.startsWith('chatcmpl-');
                  const isBrowser = rawSource.includes('Browser') || rawSource.includes('Web Intercept');

                  return (
                    <tr key={log.promptId} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono text-slate-300">
                        <div className="font-bold">{log.promptId}</div>
                        <div className="text-[10px] text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-200">
                          {log.userName || log.userContext?.name || 'Account User'}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono truncate max-w-[150px]">
                          {log.userEmail || log.userId || 'internal'}
                        </div>
                        <div className="text-[9px] text-indigo-400 font-mono mt-0.5">
                          {log.userRole || log.userContext?.role || 'DEVELOPER'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-slate-200">{log.model}</span>
                          {isProxy && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                              PROMPT PROXY
                            </span>
                          )}
                          {isBrowser && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                              BROWSER INTERCEPT
                            </span>
                          )}
                          {!isProxy && !isBrowser && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                              GATEWAY
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {log.userContext?.role || 'Web User'} • <span className="text-slate-500">{rawSource || 'API'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-sm font-mono text-[11px]" title={log.rawPrompt || log.cleanPrompt || log.promptText}>
                        <div className="text-slate-200 font-medium truncate">
                          {log.rawPrompt || log.cleanPrompt || log.promptText || log.prompt || (
                            <span className="text-slate-600 italic">No prompt captured</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                          log.decision?.action === 'BLOCK' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                          log.decision?.action === 'MASK' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                          log.decision?.action === 'REWRITE' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}>
                          {log.decision?.badge || log.decision?.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`font-extrabold text-xs ${
                          log.trustScore >= 75 ? 'text-emerald-400' : log.trustScore >= 50 ? 'text-amber-400' : 'text-rose-400'
                        }`}>
                          {log.trustScore} / 100
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-extrabold ${
                          hScore > 40 ? 'bg-rose-500/20 text-rose-300' : hScore > 20 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                        }`}>
                          {hScore}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-400 rounded-lg transition"
                          title="View Full JSON Record"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* JSON Inspector Drawer Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="glass-panel p-6 rounded-2xl max-w-3xl w-full border border-slate-700 bg-slate-900 shadow-2xl space-y-4 max-h-[85vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold text-white font-mono">Log Detail: {selectedLog.promptId}</h3>
              </div>
              <button onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-white font-bold">✕</button>
            </div>
            
            {/* Quick Prompt Summary Box */}
            <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Captured Prompt Text:</div>
              <div className="text-xs font-mono text-slate-200 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80 break-words">
                {selectedLog.rawPrompt || selectedLog.cleanPrompt || selectedLog.promptText || 'No prompt captured'}
              </div>
              <div className="flex items-center justify-between pt-1 text-[11px]">
                <span className="text-slate-400">
                  Decision: <strong className="text-white">{selectedLog.decision?.action} ({selectedLog.decision?.badge || 'Clean'})</strong>
                </span>
                <span className="text-slate-400">
                  Trust Score: <strong className={selectedLog.trustScore >= 75 ? 'text-emerald-400' : selectedLog.trustScore >= 50 ? 'text-amber-400' : 'text-rose-400'}>
                    {selectedLog.trustScore} / 100
                  </strong>
                </span>
              </div>
              {selectedLog.decision?.reason && (
                <div className="text-[11px] text-rose-300/90 bg-rose-950/30 p-2 rounded border border-rose-900/40">
                  {selectedLog.decision.reason}
                </div>
              )}
            </div>

            <div className="overflow-y-auto flex-1">
              <pre className="p-4 bg-slate-950 rounded-xl text-[11px] font-mono text-cyan-300 border border-slate-800 whitespace-pre-wrap">
                {JSON.stringify(selectedLog, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Compliance Report Export Modal */}
      <ComplianceReportsModal isOpen={showReportModal} onClose={() => setShowReportModal(false)} />
    </div>
  );
}
