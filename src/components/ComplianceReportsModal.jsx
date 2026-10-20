import React, { useState } from 'react';
import { Download, FileCheck, Copy, Check } from 'lucide-react';

export default function ComplianceReportsModal({ isOpen, onClose }) {
  const [framework, setFramework] = useState('NIST_AI_RMF');
  const [reportContent, setReportContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/governance/reports/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'atgg_sec_gateway_2026'
        },
        body: JSON.stringify({ framework, timeframe: '30d' })
      });
      const data = await res.json();
      setReportContent(data.reportText);
    } catch (e) {
      console.error('Failed to generate report:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(reportContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="glass-panel p-6 rounded-2xl max-w-2xl w-full border border-slate-700 bg-slate-900 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <FileCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">Generate Enterprise Governance Compliance Audit Report</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white font-bold">✕</button>
        </div>

        <div className="flex items-center space-x-3">
          <label className="text-xs font-semibold text-slate-300">Compliance Standard:</label>
          <select
            value={framework}
            onChange={(e) => setFramework(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-xs text-white rounded-lg px-3 py-1.5 focus:outline-none"
          >
            <option value="NIST_AI_RMF">NIST AI Risk Management Framework (AI RMF 1.0)</option>
            <option value="GDPR_ART32">GDPR Article 32 (Data Privacy & Redaction)</option>
            <option value="ISO_42001">ISO/IEC 42001 AI Management System (AIMS)</option>
          </select>
          <button
            onClick={handleGenerateReport}
            disabled={loading}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg shadow"
          >
            {loading ? 'Generating...' : 'Generate Audit Report'}
          </button>
        </div>

        {reportContent ? (
          <div className="space-y-3">
            <div className="relative">
              <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-80 whitespace-pre-wrap">
                {reportContent}
              </pre>
              <button
                onClick={handleCopy}
                className="absolute top-3 right-3 p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs flex items-center space-x-1"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl text-xs">
            Select standard and click "Generate Audit Report" to produce formatted compliance evidence.
          </div>
        )}
      </div>
    </div>
  );
}
