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
  RefreshCw,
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
    let color = "#EF4444";
    if (score >= 75) color = "#10B981";
    else if (score >= 50) color = "#F59E0B";

    return (
      <div className="bg-slate-900 text-white rounded-xl px-3 py-2 shadow-lg text-xs">
        <p className="text-slate-400">{label}</p>
        <p className="font-bold font-display text-sm mt-0.5" style={{ color }}>
          Score: {score} / 100
        </p>
      </div>
    );
  }
  return null;
}

export default function History({
  onSelect,
  refreshTrigger,
  onDelete,
  onClearAll,
}) {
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
    }, 3500);
  };

  const [cursor, setCursor] = useState(null);
  const fetchHistory = (more = false) => {
    const currentGen = ++requestGenRef.current;
    setLoading(true);
    setError(null);

    getHistory(more === true ? cursor : null)
      .then((data) => {
        if (currentGen === requestGenRef.current) {
          setCursor(data.next);
          setHistory((prev) =>
            more === true ? [...prev, ...data.items] : data.items,
          );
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
      showNotification(`Deleted audit record for "${fileName || "resume"}".`);
      if (onDelete) onDelete(id);
    } catch (err) {
      showNotification(err.message || "Failed to delete record.", "error");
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
      showNotification("All audit history cleared successfully.");
      if (onClearAll) onClearAll();
    } catch (err) {
      showNotification(err.message || "Failed to clear history.", "error");
    } finally {
      setClearing(false);
    }
  };

  if (loading) {
    return (
      <div className="saas-card rounded-2xl p-8 text-center text-xs text-blue-600 font-display flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
        <span>Loading past analysis history…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="saas-card rounded-2xl p-6 text-center space-y-3">
        <p className="text-xs text-rose-600 font-display font-semibold">
          {error}
        </p>
        <button
          type="button"
          onClick={fetchHistory}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 hover:bg-blue-100 transition-all cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <div className="space-y-4">
        {actionMessage && (
          <div
            className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border font-medium ${
              actionMessage.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-700"
                : "bg-emerald-50 border-emerald-200 text-emerald-700"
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
        <div className="saas-card rounded-2xl p-8 text-center space-y-2">
          <HistoryIcon className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-700 font-display">
            No past resume audits recorded yet.
          </p>
          <p className="text-[11px] text-slate-500">
            Select Save report when analyzing to track your scores here.
          </p>
        </div>
      </div>
    );
  }

  // Chart data
  const chartData = [...history].reverse().map((item) => ({
    date: new Date(item.createdAt).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
    score: item.overallScore,
    file: item.resumeFileName,
  }));

  const allScores = chartData.map((d) => d.score);
  const avgScore = Math.round(
    allScores.reduce((sum, s) => sum + s, 0) / allScores.length,
  );
  const maxScore = Math.max(...allScores);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <HistoryIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              Recent Analysis History
              <span className="text-xs text-blue-700 font-bold px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200">
                {history.length}
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Click any past audit to view full insights and export reports
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowClearConfirm(true)}
          disabled={clearing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-all cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          {clearing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          <span>Clear History</span>
        </button>
      </div>

      {/* Action Notification */}
      {actionMessage && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border font-medium ${
            actionMessage.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : "bg-emerald-50 border-emerald-200 text-emerald-700"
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

      {/* Clear Confirmation Bar */}
      {showClearConfirm && (
        <div className="saas-card rounded-2xl p-4 border border-rose-300 bg-rose-50/50 space-y-3">
          <div className="flex items-center gap-2 text-rose-800 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Are you sure you want to permanently clear all {history.length}{" "}
              audit records?
            </span>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowClearConfirm(false)}
              className="px-3 py-1 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-lg hover:bg-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              disabled={clearing}
              className="px-3 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer"
            >
              {clearing && <Loader2 className="w-3 h-3 animate-spin" />}
              Confirm Clear All
            </button>
          </div>
        </div>
      )}

      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="saas-card p-3.5 rounded-xl text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-display font-semibold block">
            Average Score
          </span>
          <span className="font-display font-extrabold text-lg text-blue-600">
            {avgScore}
          </span>
        </div>
        <div className="saas-card p-3.5 rounded-xl text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-display font-semibold block">
            Highest Score
          </span>
          <span className="font-display font-extrabold text-lg text-emerald-600">
            {maxScore}
          </span>
        </div>
        <div className="saas-card p-3.5 rounded-xl text-center col-span-2 sm:col-span-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-display font-semibold block">
            Total Audits
          </span>
          <span className="font-display font-extrabold text-lg text-slate-800">
            {history.length}
          </span>
        </div>
      </div>

      {/* Line Chart */}
      {chartData.length >= 2 && (
        <div className="saas-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span className="font-display font-bold text-xs text-slate-700 uppercase tracking-wider">
                Score Progression
              </span>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={130}>
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#F1F5F9"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "#94A3B8" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 10, fill: "#94A3B8" }}
                axisLine={false}
                tickLine={false}
                ticks={[0, 50, 75, 100]}
              />
              <Tooltip content={<ScoreTrendTooltip />} />
              <ReferenceLine
                y={75}
                stroke="rgba(16, 185, 129, 0.4)"
                strokeDasharray="4 4"
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#2563EB"
                strokeWidth={2.5}
                dot={{
                  r: 4,
                  fill: "#2563EB",
                  strokeWidth: 2,
                  stroke: "#FFFFFF",
                }}
                activeDot={{ r: 6, fill: "#1D4ED8", strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* History List */}
      <div className="saas-card rounded-2xl divide-y divide-slate-100 overflow-hidden">
        {history.map((item) => {
          const formattedDate = new Date(item.createdAt).toLocaleDateString(
            undefined,
            {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            },
          );

          const score = item.overallScore;
          let scoreBadge = "text-rose-700 bg-rose-50 border-rose-200";
          if (score >= 75) {
            scoreBadge = "text-emerald-700 bg-emerald-50 border-emerald-200";
          } else if (score >= 50) {
            scoreBadge = "text-amber-700 bg-amber-50 border-amber-200";
          }

          const isDeleting = deletingId === item._id;
          const isConfirming = confirmDeleteId === item._id;

          return (
            <div
              key={item._id}
              className={`w-full px-5 py-4 flex items-center justify-between transition-all group ${
                isDeleting
                  ? "opacity-40 pointer-events-none bg-rose-50"
                  : "hover:bg-slate-50/70"
              }`}
            >
              <div
                onClick={() => onSelect && onSelect(item._id)}
                className="flex items-center gap-3.5 cursor-pointer flex-1 min-w-0 pr-4"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-slate-800 font-display group-hover:text-blue-600 transition-colors truncate">
                    {item.resumeFileName}
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{formattedDate}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {item.jobMatch?.matchScore != null && (
                  <span className="text-xs text-slate-500 hidden sm:inline font-medium">
                    Match:{" "}
                    <strong className="text-slate-800 font-bold">
                      {item.jobMatch.matchScore}%
                    </strong>
                  </span>
                )}

                <span
                  onClick={() => onSelect && onSelect(item._id)}
                  className={`px-3 py-1 text-xs font-extrabold rounded-lg border ${scoreBadge} font-display cursor-pointer`}
                >
                  {score}
                </span>

                {isConfirming ? (
                  <div className="flex items-center gap-1 bg-white border border-rose-200 rounded-lg p-1">
                    <span className="text-[10px] text-rose-700 font-bold px-1">
                      Delete?
                    </span>
                    <button
                      type="button"
                      onClick={(e) =>
                        handleDeleteItem(e, item._id, item.resumeFileName)
                      }
                      className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteId(null);
                      }}
                      className="px-1.5 py-0.5 rounded text-slate-500 hover:text-slate-700 text-[11px] cursor-pointer"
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
                    title="Delete record"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    {isDeleting ? (
                      <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onSelect && onSelect(item._id)}
                  className="p-1 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {cursor && (
        <button onClick={() => fetchHistory(true)}>Load older reports</button>
      )}
    </div>
  );
}
