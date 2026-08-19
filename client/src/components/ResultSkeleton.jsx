import { useState, useEffect } from "react";
import { Loader2, Sparkles, CheckCircle2, ShieldCheck, Target, FileText } from "lucide-react";

const STAGES = [
  { icon: FileText, label: "Extracting text & visual layout embeddings" },
  { icon: ShieldCheck, label: "Conducting ATS structural & format audit" },
  { icon: Target, label: "Evaluating semantic skill match against job criteria" },
  { icon: Sparkles, label: "Generating quantified bullet point improvements" },
];

export default function ResultSkeleton() {
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStage((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6 pt-6 border-t border-slate-200 animate-fade-in">
      {/* Dynamic Status Card */}
      <div className="saas-card rounded-2xl p-6 border-blue-200 bg-gradient-to-r from-blue-50/50 via-white to-indigo-50/30 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 font-display">
                Analyzing Resume with Gemini AI
              </h4>
              <p className="text-xs text-slate-500">
                Running multi-pass structural, semantic, and readability audits
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full font-display">
            Step {activeStage + 1} of {STAGES.length}
          </span>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const isCompleted = idx < activeStage;
            const isCurrent = idx === activeStage;

            return (
              <div
                key={idx}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium transition-all ${
                  isCompleted
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : isCurrent
                    ? "bg-blue-50 border-blue-300 text-blue-800 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-400"
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : isCurrent ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
                ) : (
                  <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <span className="truncate">{stage.label}</span>
              </div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-700"
            style={{ width: `${((activeStage + 1) / STAGES.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
