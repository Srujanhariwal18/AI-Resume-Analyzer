import { useEffect, useState, useId } from "react";
import { Award, AlertCircle, CheckCircle2, TrendingUp } from "lucide-react";

export default function ScoreCard({ label, score, compact = false, subtitle = "" }) {
  const numericScore = typeof score === "number" ? Math.max(0, Math.min(100, Math.round(score))) : 0;
  const [displayScore, setDisplayScore] = useState(0);
  const gradId = useId();

  // Progressive count up
  useEffect(() => {
    let startTimestamp = null;
    const duration = 1000;

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(easeOut * numericScore));

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    const animFrame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animFrame);
  }, [numericScore]);

  // Color theme mapping
  let strokeColor = "#EF4444";
  let textColor = "text-rose-600";
  let badgeColor = "bg-rose-50 text-rose-700 border-rose-200";
  let badgeText = "Needs Work";
  let badgeIcon = AlertCircle;

  if (numericScore >= 80) {
    strokeColor = "#10B981";
    textColor = "text-emerald-600";
    badgeColor = "bg-emerald-50 text-emerald-700 border-emerald-200";
    badgeText = "ATS Ready";
    badgeIcon = CheckCircle2;
  } else if (numericScore >= 60) {
    strokeColor = "#F59E0B";
    textColor = "text-amber-600";
    badgeColor = "bg-amber-50 text-amber-700 border-amber-200";
    badgeText = "Good Match";
    badgeIcon = TrendingUp;
  }

  const BadgeIcon = badgeIcon;

  // SVG calculations
  const radius = compact ? 26 : 38;
  const strokeWidth = compact ? 5 : 6;
  const svgSize = compact ? 68 : 96;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * displayScore) / 100;

  return (
    <div
      className={`saas-card rounded-2xl ${
        compact ? "p-4" : "p-6"
      } flex flex-col items-center justify-between text-center relative overflow-hidden transition-all hover:shadow-md`}
    >
      {/* Top Label & Status */}
      <div className="w-full flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-display truncate">
          {label}
        </span>
        {!compact && (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badgeColor} font-display`}
          >
            <BadgeIcon className="w-3 h-3 shrink-0" />
            {badgeText}
          </span>
        )}
      </div>

      {/* SVG Radial Gauge */}
      <div className="relative flex items-center justify-center my-1">
        <svg width={svgSize} height={svgSize} className="transform -rotate-90">
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            style={{
              transition: "stroke-dashoffset 0.1s ease",
            }}
          />
        </svg>

        {/* Center Score */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`font-display font-extrabold tracking-tight ${
              compact ? "text-xl" : "text-3xl"
            } ${textColor}`}
          >
            {displayScore}
          </span>
          {!compact && <span className="text-[10px] text-slate-400 font-medium -mt-1">/ 100</span>}
        </div>
      </div>

      {subtitle && <p className="text-[11px] text-slate-500 mt-2 line-clamp-1">{subtitle}</p>}
    </div>
  );
}
