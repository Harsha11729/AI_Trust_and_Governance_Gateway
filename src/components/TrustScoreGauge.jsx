import React from 'react';
import { Star, Sparkles, ShieldCheck } from 'lucide-react';

export default function TrustScoreGauge({ score = 87, trustLevel = 'High Trust', actionTaken = 'Allowed', hallucinationScore = 12 }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let gaugeColor = '#10B981'; // Emerald
  if (score < 50) gaugeColor = '#F43F5E'; // Rose
  else if (score < 75) gaugeColor = '#F59E0B'; // Amber

  return (
    <div className="flex flex-col items-center justify-center p-5 bg-slate-900/90 rounded-2xl border border-slate-800 shadow-xl relative overflow-hidden">
      {/* Glow background */}
      <div 
        className="absolute w-36 h-36 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ backgroundColor: gaugeColor }}
      />

      {/* Card Header Title */}
      <div className="w-full flex items-center justify-between border-b border-slate-800/80 pb-2.5 mb-3">
        <div className="flex items-center space-x-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-extrabold text-slate-200 uppercase tracking-wider font-display">
            Overall Trust Score
          </h3>
        </div>
        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
          Scale 0–100
        </span>
      </div>

      {/* Radial Gauge */}
      <div className="relative flex items-center justify-center w-36 h-36">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r={radius}
            className="text-slate-800"
            strokeWidth="10"
            stroke="currentColor"
            fill="transparent"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            strokeWidth="10"
            stroke={gaugeColor}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold text-white tracking-tight font-display">
            {score}
          </span>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            out of 100
          </span>
        </div>
      </div>

      {/* Trust Level & Stars */}
      <div className="mt-3 text-center">
        <h4 className="text-sm font-bold text-white flex items-center justify-center space-x-1">
          <span>{trustLevel}</span>
        </h4>
        
        <div className="flex items-center justify-center space-x-1 mt-1">
          {[1, 2, 3, 4, 5].map((star) => {
            const isFilled = score >= star * 20;
            return (
              <Star
                key={star}
                className={`w-3.5 h-3.5 ${
                  isFilled ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Explicit Hallucination Score Badge */}
      <div className="mt-3 w-full bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-1.5 text-slate-400">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-semibold text-[11px]">Hallucination Risk:</span>
        </div>
        <span className={`px-2 py-0.5 rounded text-[11px] font-extrabold ${
          hallucinationScore > 40 ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
          hallucinationScore > 20 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
          'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
        }`}>
          {hallucinationScore}% {hallucinationScore > 40 ? '(High)' : hallucinationScore > 20 ? '(Med)' : '(Low)'}
        </span>
      </div>

      {/* Action Taken Badge */}
      <div className="mt-2.5 pt-2 border-t border-slate-800/80 w-full flex items-center justify-between px-1 text-xs">
        <span className="text-slate-400 font-medium">Gateway Action:</span>
        <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wide ${
          actionTaken.includes('Block') ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
          actionTaken.includes('Mask') ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
          actionTaken.includes('Rewrite') ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
          'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
        }`}>
          {actionTaken}
        </span>
      </div>
    </div>
  );
}
