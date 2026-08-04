export default function SkillChips({ matchedSkills = [], missingSkills = [], matched = [], missing = [] }) {
  const matchedList = matchedSkills.length > 0 ? matchedSkills : matched;
  const missingList = missingSkills.length > 0 ? missingSkills : missing;

  if (matchedList.length === 0 && missingList.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4 bg-gray-900 border border-gray-800 rounded-xl p-5">
      {matchedList.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Matched Skills</h4>
          <div className="flex flex-wrap gap-2">
            {matchedList.map((skill, idx) => (
              <span
                key={idx}
                className="px-3 py-1 text-xs font-medium rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
              >
                ✓ {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {missingList.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-400">Missing Skills</h4>
          <div className="flex flex-wrap gap-2">
            {missingList.map((skill, idx) => (
              <span
                key={idx}
                className="px-3 py-1 text-xs font-medium rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300"
              >
                ✕ {skill}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
