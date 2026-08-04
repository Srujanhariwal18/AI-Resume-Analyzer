import { useEffect, useState } from "react";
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
    return <div className="p-6 text-center text-sm text-gray-400">Loading analysis history…</div>;
  }

  if (error) {
    return <div className="p-6 text-center text-sm text-rose-400">{error}</div>;
  }

  if (!history || history.length === 0) {
    return <div className="p-6 text-center text-sm text-gray-500">No past analyses found.</div>;
  }

  return (
    <div className="space-y-3">
      <h3 className="text-base font-semibold text-gray-200">Analysis History</h3>
      <div className="divide-y divide-gray-800 bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {history.map((item) => {
          const formattedDate = new Date(item.createdAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          });

          const score = item.overallScore;
          let scoreColor = "text-rose-400 bg-rose-500/10 border-rose-500/20";
          if (score >= 75) {
            scoreColor = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
          } else if (score >= 50) {
            scoreColor = "text-amber-400 bg-amber-500/10 border-amber-500/20";
          }

          return (
            <button
              key={item._id}
              onClick={() => onSelect && onSelect(item._id)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-gray-800/60 transition-colors"
            >
              <div className="space-y-1">
                <div className="text-sm font-medium text-gray-200">{item.resumeFileName}</div>
                <div className="text-xs text-gray-500">{formattedDate}</div>
              </div>
              <div className="flex items-center gap-3">
                {item.jobMatch?.matchScore != null && (
                  <span className="text-xs text-gray-400">
                    Match: <span className="font-semibold text-gray-200">{item.jobMatch.matchScore}%</span>
                  </span>
                )}
                <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${scoreColor}`}>
                  {score}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
