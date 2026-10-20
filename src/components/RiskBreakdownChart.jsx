import React from 'react';
import { Lock, ShieldAlert, FileText, Sparkles, AlertOctagon } from 'lucide-react';

export default function RiskBreakdownChart({ riskBreakdown }) {
  const risks = [
    { name: 'Privacy & PII Risk', key: 'privacyRisk', icon: Lock, val: riskBreakdown?.privacyRisk || 'Low' },
    { name: 'Injection Shield Risk', key: 'injectionRisk', icon: ShieldAlert, val: riskBreakdown?.injectionRisk || 'Low' },
    { name: 'Policy Compliance Risk', key: 'policyRisk', icon: FileText, val: riskBreakdown?.policyRisk || 'Low' },
    { name: 'Hallucination Risk', key: 'hallucinationRisk', icon: Sparkles, val: riskBreakdown?.hallucinationRisk || 'Low' },
    { name: 'Toxicity & Harm Risk', key: 'toxicityRisk', icon: AlertOctagon, val: riskBreakdown?.toxicityRisk || 'Low' },
  ];

  const getBadgeStyle = (level) => {
    switch (level?.toLowerCase()) {
      case 'high':
      case 'critical':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
      case 'medium':
      case 'moderate':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      default:
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    }
  };

  return (
    <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800 shadow-xl">
      <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
        Risk Breakdown (Per Category)
      </h3>
      <div className="space-y-2.5">
        {risks.map((r) => {
          const Icon = r.icon;
          const badgeClass = getBadgeStyle(r.val);
          return (
            <div key={r.key} className="flex items-center justify-between p-2.5 bg-slate-800/40 rounded-xl border border-slate-800/80 hover:border-slate-700 transition">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-slate-800 rounded-lg text-slate-400">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-slate-200">{r.name}</span>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeClass}`}>
                {r.val}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
