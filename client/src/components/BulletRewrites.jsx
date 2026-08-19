import { useState } from "react";
import { Sparkles, ArrowRight, Copy, Check, Lightbulb } from "lucide-react";

export default function BulletRewrites({ improvements = [], bulletImprovements = [], items = [] }) {
  const rewrites =
    improvements.length > 0
      ? improvements
      : bulletImprovements.length > 0
      ? bulletImprovements
      : items;

  const [copiedIdx, setCopiedIdx] = useState(null);

  if (!rewrites || !Array.isArray(rewrites) || rewrites.length === 0) {
    return null;
  }

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Quantified Bullet Improvements
            </h3>
            <p className="text-xs text-slate-500">
              Optimized rewrites using strong action verbs and quantified impact metrics
            </p>
          </div>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-display">
          {rewrites.length} Recommendations
        </span>
      </div>

      {/* Cards List */}
      <div className="space-y-3.5">
        {rewrites.map((item, idx) => {
          const isCopied = copiedIdx === idx;

          return (
            <div
              key={idx}
              className="saas-card rounded-2xl p-5 space-y-3 border-l-4 border-l-blue-600 transition-all hover:shadow-md"
            >
              {/* Before */}
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-rose-600 font-display uppercase tracking-wider">
                  Before (Weak / Passive)
                </div>
                <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-100 text-xs text-rose-900 leading-relaxed font-sans line-through decoration-rose-400">
                  {item.original}
                </div>
              </div>

              {/* Arrow */}
              <div className="flex items-center justify-center -my-1">
                <div className="px-3 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-500 flex items-center gap-1.5 text-[10px] font-bold font-display">
                  <ArrowRight className="w-3 h-3 text-blue-600" />
                  <span>ACTIONABLE REWRITE</span>
                </div>
              </div>

              {/* After */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-emerald-600 font-display uppercase tracking-wider">
                  <span>Suggested Version</span>
                  <button
                    onClick={() => handleCopy(item.suggested, idx)}
                    className="flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 transition-all cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-950 leading-relaxed">
                  {item.suggested}
                </div>
              </div>

              {/* Rationale */}
              {item.reason && (
                <div className="flex items-start gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600 leading-relaxed">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-slate-800 font-semibold font-display">Rationale: </strong>
                    {item.reason}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
