export default function ScoreCard({ label, score }) {
  const numericScore = typeof score === "number" ? Math.round(score) : 0;

  let colorClass = "text-rose-500";
  let bgClass = "bg-rose-500/10 border-rose-500/20";
  if (numericScore >= 75) {
    colorClass = "text-emerald-400";
    bgClass = "bg-emerald-500/10 border-emerald-500/20";
  } else if (numericScore >= 50) {
    colorClass = "text-amber-400";
    bgClass = "bg-amber-500/10 border-amber-500/20";
  }

  return (
    <div className={`p-5 rounded-xl border ${bgClass} flex flex-col items-center justify-center text-center space-y-1`}>
      <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</span>
      <span className={`text-4xl font-extrabold ${colorClass}`}>{numericScore}</span>
    </div>
  );
}
