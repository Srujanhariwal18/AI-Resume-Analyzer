import { useEffect, useState } from "react";
import { History as HistoryIcon, Clock, FileText, ChevronRight } from "lucide-react";
import { getHistory } from "../api";

export default function History({ onSelect, refreshTrigger }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    getHistory()
      .then((data) => {
        if (isMounted) {
          setHistory(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [refreshTrigger]);

  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center text-xs text-gray-400 font-display animate-pulse">
        Loading past resume analysis history…
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center text-xs text-rose-400">
        {error}
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center text-xs text-gray-500 font-display">
        No past resume analyses recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <HistoryIcon className="w-4 h-4 text-violet-400" />
        <h3 className="font-display font-bold text-base text-gray-100">
          Recent Analysis History
        </h3>
      </div>
      <div className="glass-card rounded-2xl divide-y divide-navy-800/80 overflow-hidden">
        {history.map((item) => {
          const formattedDate = new Date(item.createdAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          });

          const score = item.overallScore;
          let scoreBadge = "text-rose-400 bg-rose-500/10 border-rose-500/20";
          if (score >= 75) {
            scoreBadge = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
          } else if (score >= 50) {
            scoreBadge = "text-amber-400 bg-amber-500/10 border-amber-500/20";
          }

          return (
            <button
              key={item._id}
              onClick={() => onSelect && onSelect(item._id)}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-violet-500/10 transition-all duration-200 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-navy-800 flex items-center justify-center text-violet-400 group-hover:scale-110 transition-transform">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-gray-200 font-display group-hover:text-violet-300 transition-colors">
                    {item.resumeFileName}
                  </div>
                  <div className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-gray-600" />
                    {formattedDate}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {item.jobMatch?.matchScore != null && (
                  <span className="text-xs text-gray-400 hidden sm:inline">
                    Match: <span className="font-semibold text-gray-200">{item.jobMatch.matchScore}%</span>
                  </span>
                )}
                <span className={`px-3 py-1 text-xs font-extrabold rounded-xl border ${scoreBadge} font-display`}>
                  {score}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-violet-400 group-hover:translate-x-1 transition-all" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
