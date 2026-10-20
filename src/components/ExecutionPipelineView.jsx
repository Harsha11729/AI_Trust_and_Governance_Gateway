import React from 'react';
import { ArrowRight, ShieldCheck, Cpu, Filter, Lock, ShieldAlert, Sparkles, CheckCircle, RefreshCw } from 'lucide-react';

export default function ExecutionPipelineView({ auditData, auditResult }) {
  const data = auditData || auditResult;
  if (!data) {
    return (
      <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-2xl">
        Send a prompt to visualize the 7-Layer Gateway Pipeline in real-time.
      </div>
    );
  }

  const {
    promptId,
    preProcessingMetrics,
    trustSafetyAnalysis,
    decision,
    llmResponse,
    trustScore,
    explanation
  } = data;

  return (
    <div className="space-y-4">
      {/* Header Info */}
      <div className="flex items-center justify-between p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs text-slate-400">
        <span className="font-mono">Request ID: <strong className="text-slate-200">{promptId}</strong></span>
        <span>Latency: <strong className="text-emerald-400">{data.totalPipelineLatencyMs || 240}ms</strong></span>
        <span>Tokens: <strong className="text-indigo-400">{preProcessingMetrics?.estimatedTokens || 12} in</strong></span>
      </div>

      {/* Interactive 7-Layer Flow Diagram */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-2 items-center">

        {/* 1. Input Source */}
        <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-center">
          <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">1. Input Ingestion</div>
          <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400 font-bold text-xs truncate">
            {preProcessingMetrics?.sourceType || 'Text Chat'}
          </div>
          <div className="text-[9px] text-slate-500 mt-1">{preProcessingMetrics?.charCount || 0} chars</div>
        </div>

        <ArrowRight className="hidden md:block w-4 h-4 text-slate-600 justify-self-center" />

        {/* 2. Core Middleware */}
        <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-center">
          <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">2. Middleware</div>
          <div className="p-2 bg-cyan-500/10 rounded-lg text-cyan-400 font-bold text-xs">
            Normalized
          </div>
          <div className="text-[9px] text-slate-500 mt-1">Context Enriched</div>
        </div>

        <ArrowRight className="hidden md:block w-4 h-4 text-slate-600 justify-self-center" />

        {/* 3. Guardrail Analysis Engine */}
        <div className="p-3 bg-slate-900 rounded-xl border border-indigo-500/30 text-center relative overflow-hidden">
          <div className="text-[10px] uppercase font-bold text-indigo-300 mb-1">3. Guardrails Engine</div>
          <div className="space-y-1">
            <span className={`block text-[10px] px-1.5 py-0.5 rounded ${trustSafetyAnalysis?.pii?.detected ? 'bg-purple-500/20 text-purple-300 font-bold' : 'bg-slate-800 text-slate-400'}`}>
              PII: {trustSafetyAnalysis?.pii?.detected ? `${trustSafetyAnalysis.pii.matchCount} Found` : 'Clean'}
            </span>
            <span className={`block text-[10px] px-1.5 py-0.5 rounded ${trustSafetyAnalysis?.injection?.detected ? 'bg-amber-500/20 text-amber-300 font-bold' : 'bg-slate-800 text-slate-400'}`}>
              Inj: {trustSafetyAnalysis?.injection?.detected ? `${trustSafetyAnalysis.injection.riskScore}%` : 'Clean'}
            </span>
            <span className={`block text-[10px] px-1.5 py-0.5 rounded ${(trustSafetyAnalysis?.hallucinationPreCheck?.riskScore || 0) > 0 ? 'bg-indigo-500/20 text-indigo-300 font-bold' : 'bg-slate-800 text-slate-400'}`}>
              H-Pre: {trustSafetyAnalysis?.hallucinationPreCheck?.ambiguityLevel || 'LOW'}
            </span>
          </div>
        </div>

        <ArrowRight className="hidden md:block w-4 h-4 text-slate-600 justify-self-center" />

        {/* 4. Decision Engine */}
        <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-center">
          <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">4. Decision Engine</div>
          <span className={`inline-block px-2 py-1 rounded text-xs font-bold ${
            decision?.action === 'BLOCK' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
            decision?.action === 'MASK' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
            decision?.action === 'REWRITE' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
            'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
          }`}>
            {decision?.action || 'ALLOW'}
          </span>
        </div>

      </div>

      {/* Detailed Gate Audit Card */}
      <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-3">
        <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4" />
          <span>Governance Audit & Evidence Log</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
            <span className="font-bold text-slate-300 block mb-1">Sanitized Forward Payload:</span>
            <p className="text-slate-400 font-mono text-[11px] bg-slate-950 p-2 rounded max-h-24 overflow-y-auto">
              {decision?.modifiedPrompt || auditData.cleanPrompt}
            </p>
          </div>
          <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
            <span className="font-bold text-slate-300 block mb-1">AI Model Execution & Response:</span>
            {llmResponse ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-400 font-bold">{llmResponse.provider}</span>
                  <span className="text-slate-400 text-[10px]">Latency: {llmResponse.latencyMs}ms | Tokens: {llmResponse.tokenCount}</span>
                </div>
                {llmResponse.responseText && (
                  <p className="text-slate-300 font-mono text-[11px] bg-slate-950 p-2 rounded max-h-20 overflow-y-auto">
                    {llmResponse.responseText}
                  </p>
                )}
              </div>
            ) : (
              <span className="text-rose-400 font-semibold">Execution Blocked at Gateway</span>
            )}
          </div>
        </div>

        {/* Explanation evidence */}
        {explanation?.evidencePoints && (
          <div className="p-3 bg-indigo-950/20 rounded-xl border border-indigo-900/30 space-y-1">
            <span className="text-[11px] font-bold text-indigo-300 uppercase">Evidence Points:</span>
            <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
              {explanation.evidencePoints.map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
