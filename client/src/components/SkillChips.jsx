import { Check, X } from "lucide-react";

export default function SkillChips({ matchedSkills = [], missingSkills = [], matched = [], missing = [] }) {
  const matchedList = matchedSkills.length > 0 ? matchedSkills : matched;
  const missingList = missingSkills.length > 0 ? missingSkills : missing;

  if (matchedList.length === 0 && missingList.length === 0) {
    return null;
  }

  return (
    <div className="glass-card rounded-2xl p-5 space-y-4">
      {matchedList.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-emerald-400">
              Matched Skills ({matchedList.length})
            </h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {matchedList.map((skill, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 shadow-sm"
              >
                <Check className="w-3 h-3 text-emerald-400" />
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {missingList.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-navy-800/80">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-rose-400">
              Missing Skills ({missingList.length})
            </h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {missingList.map((skill, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 shadow-sm"
              >
                <X className="w-3 h-3 text-rose-400" />
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
