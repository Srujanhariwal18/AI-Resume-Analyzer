import { Sparkles, ArrowRight } from "lucide-react";

export default function BulletRewrites({ improvements = [], bulletImprovements = [], items = [] }) {
  const rewrites =
    improvements.length > 0
      ? improvements
      : bulletImprovements.length > 0
      ? bulletImprovements
      : items;

  if (!rewrites || !Array.isArray(rewrites) || rewrites.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-violet-400" />
        <h3 className="font-display text-base font-bold text-gray-100">
          Quantified Bullet Improvements
        </h3>
      </div>
      <div className="space-y-3">
        {rewrites.map((item, idx) => (
          <div
            key={idx}
            className="glass-card glass-card-hover rounded-2xl p-4 space-y-3 border-l-4 border-l-violet-500"
          >
            {/* Original Bullet */}
            <div className="flex items-start gap-2 text-xs font-medium text-rose-400/90 bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
              <span className="font-bold text-rose-400 font-display flex-shrink-0">BEFORE:</span>
              <span className="line-through leading-relaxed">{item.original}</span>
            </div>

            {/* Arrow Divider */}
            <div className="flex items-center justify-center -my-1">
              <ArrowRight className="w-4 h-4 text-violet-400 transform rotate-90" />
            </div>

            {/* Suggested Bullet */}
            <div className="flex items-start gap-2 text-xs font-medium text-emerald-300 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
              <span className="font-bold text-emerald-400 font-display flex-shrink-0">AFTER:</span>
              <span className="leading-relaxed">{item.suggested}</span>
            </div>

            {/* Rationale */}
            {item.reason && (
              <p className="text-[11px] italic text-gray-400 pt-1 px-1">
                💡 <span className="font-semibold text-gray-300">Why this improves:</span> {item.reason}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
