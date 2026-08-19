import { Check, X, Sparkles, AlertCircle } from "lucide-react";

export default function SkillChips({ matchedSkills = [], missingSkills = [], matched = [], missing = [] }) {
  const matchedList = matchedSkills.length > 0 ? matchedSkills : matched;
  const missingList = missingSkills.length > 0 ? missingSkills : missing;

  if (matchedList.length === 0 && missingList.length === 0) {
    return null;
  }

  const totalSkills = matchedList.length + missingList.length;
  const matchRate = totalSkills > 0 ? Math.round((matchedList.length / totalSkills) * 100) : 0;

  return (
    <div className="saas-card rounded-2xl p-6 space-y-5">
      {/* Header & Match Rate Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <h3 className="font-display text-sm font-bold text-slate-900 uppercase tracking-wider">
              Semantic Skill Match
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Key skill competencies compared against job requirements
          </p>
        </div>

        {/* Skill Match Ratio Pill */}
        <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 shrink-0">
          <div className="text-right">
            <span className="text-[10px] text-slate-500 font-medium block">Match Ratio</span>
            <span className="text-xs font-bold text-emerald-600 font-display">
              {matchedList.length}/{totalSkills} ({matchRate}%)
            </span>
          </div>
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-extrabold font-display">
            {matchRate}%
          </div>
        </div>
      </div>

      {/* Matched Skills */}
      {matchedList.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <h4 className="font-display text-xs font-bold uppercase tracking-wider text-emerald-700">
                Matched Skills ({matchedList.length})
              </h4>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">Found in your resume</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {matchedList.map((skill, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 shadow-sm"
              >
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Missing Skills */}
      {missingList.length > 0 && (
        <div className="space-y-2 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <h4 className="font-display text-xs font-bold uppercase tracking-wider text-rose-700">
                Missing Key Skills ({missingList.length})
              </h4>
            </div>
            <span className="text-[10px] text-rose-600 font-medium flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> Recommended to add
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {missingList.map((skill, idx) => (
              <span
                key={idx}
                title="Add this skill to your resume experience or skills section"
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-lg bg-rose-50 border border-rose-200 text-rose-800 shadow-sm"
              >
                <X className="w-3.5 h-3.5 text-rose-500" />
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
