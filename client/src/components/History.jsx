import { useEffect, useState, useRef } from "react";
import {
  History as HistoryIcon,
  Clock,
  FileText,
  ChevronRight,
  TrendingUp,
  Trash2,
  AlertTriangle,
  Loader2,
  CheckCircle2,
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
import { getHistory, deleteAnalysis, clearAllHistory } from "../api";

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

export default function History({ onSelect, refreshTrigger, onDelete, onClearAll }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);
  const requestGenRef = useRef(0);

  const showNotification = (text, type = "success") => {
    setActionMessage({ text, type });
    setTimeout(() => {
      setActionMessage(null);
    }, 4000);
  };

  const fetchHistory = () => {
    const currentGen = ++requestGenRef.current;
    setLoading(true);
    setError(null);

    getHistory()
      .then((data) => {
        if (currentGen === requestGenRef.current) {
          setHistory(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (currentGen === requestGenRef.current) {
          setError(err.message);
          setLoading(false);
        }
      });
  };

  useEffect(() => {
    fetchHistory();
    return () => {
      requestGenRef.current += 1;
    };
  }, [refreshTrigger]);

  const handleDeleteItem = async (e, id, fileName) => {
    e.stopPropagation();
    setDeletingId(id);
    setConfirmDeleteId(null);
    try {
      await deleteAnalysis(id);
      setHistory((prev) => prev.filter((item) => item._id !== id));
      showNotification(`Deleted analysis for "${fileName || "resume"}".`);
      if (onDelete) onDelete(id);
    } catch (err) {
      showNotification(err.message || "Failed to delete analysis.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    setClearing(true);
    setShowClearConfirm(false);
    try {
      await clearAllHistory();
      setHistory([]);
      showNotification("All analysis history has been cleared.");
      if (onClearAll) onClearAll();
    } catch (err) {
      showNotification(err.message || "Failed to clear history.", "error");
    } finally {
      setClearing(false);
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
      <div className="space-y-4">
        {actionMessage && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center gap-2 border font-medium ${
              actionMessage.type === "error"
                ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
            }`}
          >
            {actionMessage.type === "error" ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
        )}
        <div className="glass-card rounded-2xl p-6 text-center text-xs text-gray-500 font-display">
          No past resume analyses recorded yet.
        </div>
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
      {/* Header & Clear All Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HistoryIcon className="w-4 h-4 text-violet-400" />
          <h3 className="font-display font-bold text-base text-gray-100">
            Recent Analysis History
          </h3>
          <span className="text-xs text-gray-500 font-medium px-2 py-0.5 rounded-full bg-navy-800 border border-navy-700">
            {history.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowClearConfirm(true)}
          disabled={clearing}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-all cursor-pointer disabled:opacity-50"
          title="Clear all past history"
        >
          {clearing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          <span>Clear All</span>
        </button>
      </div>

      {/* Action Notification Alert */}
      {actionMessage && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 border font-medium transition-all ${
            actionMessage.type === "error"
              ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
              : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
          }`}
        >
          {actionMessage.type === "error" ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Clear All Confirmation Modal / Bar */}
      {showClearConfirm && (
        <div className="glass-card rounded-2xl p-4 border border-rose-500/30 bg-rose-950/20 space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4" />
            <span>Are you sure you want to permanently delete all {history.length} history records?</span>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowClearConfirm(false)}
              className="px-3 py-1.5 text-xs font-semibold text-gray-400 hover:text-gray-200 rounded-lg hover:bg-navy-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              disabled={clearing}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors cursor-pointer shadow-lg shadow-rose-600/30 flex items-center gap-1.5"
            >
              {clearing && <Loader2 className="w-3 h-3 animate-spin" />}
              Yes, Clear All
            </button>
          </div>
        </div>
      )}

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

          const isDeleting = deletingId === item._id;
          const isConfirming = confirmDeleteId === item._id;

          return (
            <div
              key={item._id}
              className={`w-full px-5 py-4 flex items-center justify-between transition-all duration-200 group ${
                isDeleting ? "opacity-40 pointer-events-none bg-rose-950/20" : "hover:bg-violet-500/5"
              }`}
            >
              {/* Clickable Area for Inspection */}
              <div
                onClick={() => onSelect && onSelect(item._id)}
                className="flex items-center gap-3 cursor-pointer flex-1 min-w-0 pr-4"
              >
                <div className="w-9 h-9 rounded-xl bg-navy-800 flex items-center justify-center text-violet-400 group-hover:scale-110 transition-transform shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-semibold text-gray-200 font-display group-hover:text-violet-300 transition-colors truncate">
                    {item.resumeFileName}
                  </div>
                  <div className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-gray-600 shrink-0" />
                    <span className="truncate">{formattedDate}</span>
                  </div>
                </div>
              </div>

              {/* Right Side Controls & Delete Actions */}
              <div className="flex items-center gap-3 shrink-0">
                {/* Match Score */}
                {item.jobMatch?.matchScore != null && (
                  <span className="text-xs text-gray-400 hidden sm:inline">
                    Match:{" "}
                    <span className="font-semibold text-gray-200">
                      {item.jobMatch.matchScore}%
                    </span>
                  </span>
                )}

                {/* Score Pill */}
                <span
                  onClick={() => onSelect && onSelect(item._id)}
                  className={`px-3 py-1 text-xs font-extrabold rounded-xl border ${scoreBadge} font-display cursor-pointer`}
                >
                  {score}
                </span>

                {/* Delete / Confirmation Buttons */}
                {isConfirming ? (
                  <div className="flex items-center gap-1.5 bg-navy-900/90 border border-rose-500/40 rounded-xl p-1 animate-in fade-in duration-150">
                    <span className="text-[10px] text-rose-300 font-medium px-1">Delete?</span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteItem(e, item._id, item.resumeFileName)}
                      className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteId(null);
                      }}
                      className="px-1.5 py-0.5 rounded-lg text-gray-400 hover:text-gray-200 text-[11px] transition-colors cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDeleteId(item._id);
                    }}
                    disabled={isDeleting}
                    title="Delete this analysis"
                    className="p-1.5 rounded-xl text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer opacity-70 group-hover:opacity-100"
                  >
                    {isDeleting ? (
                      <Loader2 className="w-4 h-4 animate-spin text-rose-400" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                )}

                {/* View Details Icon */}
                <button
                  type="button"
                  onClick={() => onSelect && onSelect(item._id)}
                  className="p-1 text-gray-600 group-hover:text-violet-400 group-hover:translate-x-0.5 transition-all cursor-pointer"
                  title="View full report"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
