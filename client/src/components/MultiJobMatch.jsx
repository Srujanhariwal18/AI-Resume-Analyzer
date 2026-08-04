import { Target, CheckCircle2, AlertTriangle, Star } from "lucide-react";

export default function MultiJobMatch({ jobMatches }) {
  if (!jobMatches || jobMatches.length === 0) return null;

  // Find maximum match score to highlight best fit
  const maxScore = Math.max(...jobMatches.map((j) => j.matchScore || 0));

  return (
    <div className="space-y-4 pt-4 border-t border-navy-800/80">
      <div className="flex items-center gap-2">
        <Target className="w-5 h-5 text-indigo-400" />
        <h3 className="font-display font-bold text-lg text-white">
          Multi-Job Description Match Audit ({jobMatches.length} Roles)
        </h3>
      </div>
      <p className="text-xs text-gray-400">
        Comparison of your resume against each target job description to determine your best career fit.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {jobMatches.map((job, idx) => {
          const isBestFit = job.matchScore === maxScore && maxScore > 0;

          let scoreColor = "text-rose-400 border-rose-500/30 bg-rose-500/10";
          if (job.matchScore >= 75) {
            scoreColor = "text-emerald-400 border-emerald-500/30 bg-emerald-500/10";
          } else if (job.matchScore >= 50) {
            scoreColor = "text-amber-400 border-amber-500/30 bg-amber-500/10";
          }

          return (
            <div
              key={idx}
              className={`glass-card rounded-2xl p-5 space-y-4 relative flex flex-col justify-between transition-all duration-300 ${
                isBestFit
                  ? "border-2 border-amber-500/50 shadow-xl shadow-amber-500/10 scale-[1.01]"
                  : "border border-navy-800"
              }`}
            >
              {isBestFit && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-navy-950 px-3 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 shadow-md font-display uppercase tracking-wider">
                  <Star className="w-3 h-3 fill-navy-950 text-navy-950" />
                  Best Fit
                </div>
              )}

              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="font-display font-semibold text-sm text-gray-200 line-clamp-1">
                    {job.title || `Job Role #${idx + 1}`}
                  </span>
                  <span className={`px-2.5 py-1 text-xs font-bold rounded-xl border ${scoreColor} font-display flex-shrink-0`}>
                    {job.matchScore}% Match
                  </span>
                </div>

                {/* Score Breakdown Bar */}
                <div className="space-y-2 py-2 border-y border-navy-800/60">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-gray-400">Hard Skills</span>
                    <span className="text-gray-200 font-semibold">{job.hardSkillsScore}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-navy-900 overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                      style={{ width: `${job.hardSkillsScore}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[11px]">
                    <span className="text-gray-400">Soft Skills</span>
                    <span className="text-gray-200 font-semibold">{job.softSkillsScore}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-navy-900 overflow-hidden">
                    <div
                      className="h-full bg-violet-500 rounded-full transition-all duration-500"
                      style={{ width: `${job.softSkillsScore}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[11px]">
                    <span className="text-gray-400">Experience</span>
                    <span className="text-gray-200 font-semibold">{job.experienceScore}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-navy-900 overflow-hidden">
                    <div
                      className="h-full bg-cyan-500 rounded-full transition-all duration-500"
                      style={{ width: `${job.experienceScore}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Skills Chips */}
              <div className="space-y-3 pt-1">
                {job.matchedSkills && job.matchedSkills.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Matched Skills ({job.matchedSkills.length})
                    </div>
                    <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                      {job.matchedSkills.map((skill, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-2 py-0.5 text-[10px] rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {job.missingSkills && job.missingSkills.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-rose-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-rose-400" /> Missing Skills ({job.missingSkills.length})
                    </div>
                    <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                      {job.missingSkills.map((skill, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-2 py-0.5 text-[10px] rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/20"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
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
