import { useEffect, useState } from "react";

export default function ScoreCard({ label, score, compact = false }) {
  const numericScore = typeof score === "number" ? Math.round(score) : 0;
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedScore(numericScore);
    }, 100);
    return () => clearTimeout(timer);
  }, [numericScore]);

  // Color theme mapping
  let strokeColor = "#F43F5E"; // Rose red
  let textColor = "text-rose-400";
  let bgGradient = "from-rose-500/10 to-rose-500/5 border-rose-500/20";
  let glowColor = "rgba(244, 63, 94, 0.15)";

  if (numericScore >= 75) {
    strokeColor = "#10B981"; // Emerald green
    textColor = "text-emerald-400";
    bgGradient = "from-emerald-500/10 to-emerald-500/5 border-emerald-500/20";
    glowColor = "rgba(16, 185, 129, 0.15)";
  } else if (numericScore >= 50) {
    strokeColor = "#F59E0B"; // Amber yellow
    textColor = "text-amber-400";
    bgGradient = "from-amber-500/10 to-amber-500/5 border-amber-500/20";
    glowColor = "rgba(245, 158, 11, 0.15)";
  }

  // SVG progress ring calculations
  const radius = compact ? 28 : 38;
  const strokeWidth = compact ? 6 : 7;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * animatedScore) / 100;
  const svgSize = compact ? 72 : 96;

  return (
    <div
      className={`glass-card glass-card-hover bg-gradient-to-b ${bgGradient} rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-3 relative overflow-hidden`}
      style={{ boxShadow: `0 8px 24px -6px ${glowColor}` }}
    >
      {/* SVG Ring Visualizer */}
      <div className="relative flex items-center justify-center">
        <svg width={svgSize} height={svgSize} className="transform -rotate-90">
          {/* Background track */}
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Progress ring */}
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
              transition: "stroke-dashoffset 1s ease-out, stroke 0.5s ease",
            }}
          />
        </svg>

        {/* Score Number in Ring */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`font-display font-extrabold ${compact ? "text-xl" : "text-2xl"} ${textColor}`}>
            {animatedScore}
          </span>
        </div>
      </div>

      {/* Label */}
      <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider font-display">
        {label}
      </span>
    </div>
  );
}
