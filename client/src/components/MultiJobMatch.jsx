import { Target, CheckCircle2, AlertTriangle, Star } from "lucide-react";

export default function MultiJobMatch({ jobMatches }) {
  if (!jobMatches || jobMatches.length === 0) return null;

  const maxScore = Math.max(...jobMatches.map((j) => j.matchScore || 0));

  return (
    <div className="space-y-4 pt-4 border-t border-slate-200">
      <div className="flex items-center gap-2">
        <Target className="w-5 h-5 text-blue-600" />
        <h3 className="font-display font-bold text-base text-slate-900">
          Keyword coverage ({jobMatches.length} Roles)
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {jobMatches.map((job, idx) => {
          const isBestFit = job.matchScore === maxScore && maxScore > 0;

          let scoreBadge = "text-rose-700 bg-rose-50 border-rose-200";
          if (job.matchScore >= 75) {
            scoreBadge = "text-emerald-700 bg-emerald-50 border-emerald-200";
          } else if (job.matchScore >= 50) {
            scoreBadge = "text-amber-700 bg-amber-50 border-amber-200";
          }

          return (
            <div
              key={idx}
              className={`saas-card rounded-2xl p-5 space-y-4 relative flex flex-col justify-between transition-all ${
                isBestFit
                  ? "border-2 border-amber-400 bg-amber-50/20 shadow-md scale-[1.01]"
                  : "hover:shadow-md"
              }`}
            >
              {isBestFit && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-white px-3 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 shadow-sm font-display uppercase tracking-wider">
                  <Star className="w-3 h-3 fill-white text-white" />
                  Most overlap
                </div>
              )}

              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="font-display font-bold text-sm text-slate-900 line-clamp-1">
                    {job.title || `Target Role #${idx + 1}`}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 text-xs font-bold rounded-lg border ${scoreBadge} font-display shrink-0`}
                  >
                    {job.matchScore}%
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  {job.matchedSkills.length} of{" "}
                  {job.matchedSkills.length + job.missingSkills.length} terms
                  found
                </p>
              </div>
              <div className="space-y-2 pt-1 text-[11px]">
                {job.matchedSkills?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    <span className="text-emerald-700 font-bold mr-1">
                      Matched:
                    </span>
                    {job.matchedSkills.slice(0, 4).map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
                {job.missingSkills?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    <span className="text-rose-700 font-bold mr-1">
                      Missing:
                    </span>
                    {job.missingSkills.slice(0, 3).map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
