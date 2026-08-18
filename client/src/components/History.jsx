import { useEffect, useState } from "react";
import {
  History as HistoryIcon,
  Clock,
  FileText,
  ChevronRight,
  TrendingUp,
  Trash2,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { deleteAnalysis, getHistory } from "../api";

function ScoreTrendTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const score = payload[0]?.value;
    let color = "#f87171";
    if (score >= 75) color = "#34d399";
    else if (score >= 50) color = "#fbbf24";
    return (
      <div className="bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 shadow-xl text-xs">
        <p className="text-gray-400">{label}</p>
        <p className="font-bold font-display" style={{ color }}>
          Score: {score}
        </p>
      </div>
    );
  }
  return null;
}

export default function History({ onSelect, refreshTrigger }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchHistory = () => {
    setLoading(true);
    setError(null);
    getHistory()
      .then((data) => {
        setHistory(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchHistory();
  }, [refreshTrigger]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this saved analysis? This cannot be undone.")) return;

    setDeletingId(id);
    setError(null);
    try {
      await deleteAnalysis(id);
      setHistory((items) => items.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete the saved analysis.");
    } finally {
      setDeletingId(null);
    }
  };


  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center text-xs text-gray-400 font-display animate-pulse">
        Loading past resume analysis history…
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center space-y-3">
        <p className="text-xs text-rose-400 font-display">{error}</p>
        <button
          type="button"
          onClick={fetchHistory}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-800 hover:bg-violet-600/30 text-violet-300 text-xs font-semibold border border-navy-700 hover:border-violet-500/50 transition-all cursor-pointer"
        >
          Retry Connection
        </button>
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

  // Prepare chart data — chronological order (oldest first)
  const chartData = [...history]
    .reverse()
    .map((item) => ({
      date: new Date(item.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
      score: item.overallScore,
      file: item.resumeFileName,
    }));

  const avgScore =
    chartData.length > 0
      ? Math.round(chartData.reduce((sum, d) => sum + d.score, 0) / chartData.length)
      : 0;

  const latest = chartData[chartData.length - 1]?.score ?? 0;
  const previous = chartData[chartData.length - 2]?.score ?? latest;
  const trend = latest - previous;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <HistoryIcon className="w-4 h-4 text-violet-400" />
        <h3 className="font-display font-bold text-base text-gray-100">
          Recent Analysis History
        </h3>
      </div>

      {/* Trend Chart — only show if 2+ data points */}
      {chartData.length >= 2 && (
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-violet-400" />
              <span className="font-display font-bold text-sm text-gray-200">
                Resume Strength Trend
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-display">
              <span className="text-gray-400">
                Avg: <span className="text-gray-200 font-semibold">{avgScore}</span>
              </span>
              <span
                className={`font-bold ${
                  trend > 0
                    ? "text-emerald-400"
                    : trend < 0
                    ? "text-rose-400"
                    : "text-gray-400"
                }`}
              >
                {trend > 0 ? "▲" : trend < 0 ? "▼" : "—"}{" "}
                {Math.abs(trend)} pts since last
              </span>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={140}>
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.04)"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 9, fill: "#6b7280" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 9, fill: "#6b7280" }}
                axisLine={false}
                tickLine={false}
                ticks={[0, 25, 50, 75, 100]}
              />
              <Tooltip content={<ScoreTrendTooltip />} />
              <ReferenceLine
                y={75}
                stroke="rgba(52, 211, 153, 0.2)"
                strokeDasharray="4 4"
              />
              <ReferenceLine
                y={50}
                stroke="rgba(251, 191, 36, 0.2)"
                strokeDasharray="4 4"
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="url(#scoreGrad)"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#7c3aed", strokeWidth: 2, stroke: "#1e1b4b" }}
                activeDot={{ r: 6, fill: "#a78bfa", strokeWidth: 0 }}
              />
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* History List */}
      <div className="glass-card rounded-2xl divide-y divide-navy-800/80 overflow-hidden">
        {history.map((item) => {
          const formattedDate = new Date(item.createdAt).toLocaleDateString(
            undefined,
            {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }
          );

          const score = item.overallScore;
          let scoreBadge =
            "text-rose-400 bg-rose-500/10 border-rose-500/20";
          if (score >= 75) {
            scoreBadge =
              "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
          } else if (score >= 50) {
            scoreBadge =
              "text-amber-400 bg-amber-500/10 border-amber-500/20";
          }

          return (
            <div
              key={item._id}
              className="px-5 py-4 flex items-center justify-between gap-3 hover:bg-violet-500/10 transition-all duration-200 group"
            >
              <button
                type="button"
                onClick={() => onSelect && onSelect(item._id)}
                className="min-w-0 flex-1 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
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
                    Match:{" "}
                    <span className="font-semibold text-gray-200">
                      {item.jobMatch.matchScore}%
                    </span>
                  </span>
                )}
                <span
                  className={`px-3 py-1 text-xs font-extrabold rounded-xl border ${scoreBadge} font-display`}
                >
                  {score}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-violet-400 group-hover:translate-x-1 transition-all" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(item._id)}
                disabled={deletingId === item._id}
                aria-label={`Delete ${item.resumeFileName}`}
                className="shrink-0 p-2 rounded-lg text-gray-500 hover:text-rose-300 hover:bg-rose-500/10 disabled:opacity-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
