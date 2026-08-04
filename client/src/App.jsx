import { useState } from "react";
import { Sparkles, Loader2, AlertCircle, ShieldCheck, Target, Zap } from "lucide-react";
import FileUpload from "./components/FileUpload";
import ScoreCard from "./components/ScoreCard";
import FeedbackList from "./components/FeedbackList";
import SkillChips from "./components/SkillChips";
import BulletRewrites from "./components/BulletRewrites";
import History from "./components/History";
import ResultSkeleton from "./components/ResultSkeleton";
import { extractText, analyzeResume, getAnalysisById } from "./api";

export default function App() {
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState(null);
  const [historyKey, setHistoryKey] = useState(0);

  const handleFileSelect = async (selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setError(null);
    setExtracting(true);

    try {
      const data = await extractText(selectedFile);
      setResumeText(data.text || "");
    } catch (err) {
      setError(err.message || "Failed to extract text from file.");
      setResumeText("");
    } finally {
      setExtracting(false);
    }
  };

  const handleAnalyze = async () => {
    if (!file || !resumeText) {
      setError("Please upload a valid PDF or DOCX resume file first.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const resData = await analyzeResume({
        resumeText,
        resumeFileName: file.name,
        jobDescription,
      });
      setResult(resData);
      setHistoryKey((prev) => prev + 1);
      // Smooth scroll to results
      setTimeout(() => {
        window.scrollTo({ top: 500, behavior: "smooth" });
      }, 100);
    } catch (err) {
      setError(err.message || "An error occurred while analyzing the resume.");
    } finally {
      setLoading(false);
    }
  };

  const handleHistorySelect = async (id) => {
    setLoading(true);
    setError(null);
    try {
      const selectedDoc = await getAnalysisById(id);
      setResult(selectedDoc);
      window.scrollTo({ top: 400, behavior: "smooth" });
    } catch (err) {
      setError(err.message || "Failed to fetch analysis details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 text-gray-100 font-sans flex flex-col relative overflow-x-hidden">
      {/* Background Ambient Glow Effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-violet-600/15 via-indigo-600/15 to-cyan-500/10 blur-[120px] pointer-events-none -z-10 rounded-full" />
      <div className="absolute top-[600px] right-0 w-[500px] h-[300px] bg-violet-600/10 blur-[100px] pointer-events-none -z-10 rounded-full" />

      {/* Header */}
      <header className="border-b border-navy-800/80 bg-navy-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-white flex items-center gap-2">
                AI Resume Analyzer
              </h1>
              <p className="text-[10px] text-gray-400 font-medium">ATS Compatibility & Skill Matcher</p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/10 border border-violet-500/20 text-violet-300 font-display">
            <Sparkles className="w-3 h-3 text-violet-400" />
            Gemini 3.6 AI Powered
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center px-4 py-12">
        <div className="w-full max-w-3xl space-y-10">

          {/* Hero Section */}
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-navy-900 border border-navy-700 text-violet-300 mb-1 shadow-inner">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Smart Resume Coach & ATS Specialist</span>
            </div>

            <h2 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-white leading-tight">
              Optimize Your Resume for <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-cyan-400 bg-clip-text text-transparent">
                ATS & Hiring Managers
              </span>
            </h2>

            <p className="text-gray-400 text-sm max-w-xl mx-auto leading-relaxed">
              Upload your PDF or DOCX resume, paste a target job description, and get instant structural audits, bullet rewrites, and semantic skill matching.
            </p>

            {/* Feature Mini Badges */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-300 bg-navy-900/80 px-3 py-1.5 rounded-xl border border-navy-800">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> ATS Audit
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-300 bg-navy-900/80 px-3 py-1.5 rounded-xl border border-navy-800">
                <Target className="w-3.5 h-3.5 text-indigo-400" /> Semantic Skill Matching
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-300 bg-navy-900/80 px-3 py-1.5 rounded-xl border border-navy-800">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Bullet Rewrites
              </span>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-start gap-3 shadow-lg shadow-rose-950/20 animate-fade-in">
              <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-semibold font-display">Analysis Error</span>
                <p className="text-xs text-rose-300/90">{error}</p>
              </div>
            </div>
          )}

          {/* File Upload Box */}
          <div className="space-y-1">
            <FileUpload file={file} onFileSelect={handleFileSelect} />
            {extracting && (
              <p className="text-xs text-violet-400 flex items-center gap-2 justify-center mt-3 animate-fade-in font-display">
                <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                Extracting text from resume...
              </p>
            )}
          </div>

          {/* Job Description Textarea */}
          <div className="space-y-2">
            <label htmlFor="job-desc" className="block text-xs font-semibold text-gray-300 uppercase tracking-wider font-display">
              Target Job Description{" "}
              <span className="text-gray-500 font-normal lowercase">(optional — enables semantic skill scoring)</span>
            </label>
            <div className="glass-card rounded-2xl p-1 focus-within:border-violet-500/50 transition-all duration-300">
              <textarea
                id="job-desc"
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste job description here to compare hard & soft skills..."
                className="w-full bg-transparent border-0 px-4 py-3 text-sm text-gray-200 placeholder-gray-600 resize-y focus:outline-none focus:ring-0 leading-relaxed font-sans"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            id="analyze-btn"
            onClick={handleAnalyze}
            disabled={!file || !resumeText || loading || extracting}
            className="w-full py-4 rounded-2xl font-display font-bold text-sm bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2.5 shadow-xl shadow-violet-600/25 hover:shadow-violet-500/40 hover:scale-[1.005] active:scale-[0.995]"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing Resume with Gemini AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span>Analyze Resume</span>
              </>
            )}
          </button>

          {/* Skeleton Loader during active loading state */}
          {loading && <ResultSkeleton />}

          {/* Analysis Results View */}
          {result && !loading && (
            <div className="space-y-8 pt-6 border-t border-navy-800/80 animate-slide-up">
              <div className="flex items-center justify-between bg-navy-900/60 p-4 rounded-2xl border border-navy-800">
                <div>
                  <h3 className="font-display font-bold text-lg text-white">Analysis Results</h3>
                  <p className="text-xs text-gray-400">File: {result.resumeFileName}</p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full font-display">
                  ✓ Verified by Gemini 3.6
                </span>
              </div>

              {/* Primary Score Ring Visualizers */}
              <div className={`grid gap-4 ${result.jobMatch ? "grid-cols-2" : "grid-cols-1"}`}>
                <ScoreCard label="Overall Score" score={result.overallScore} />
                {result.jobMatch && (
                  <ScoreCard label="Job Match Score" score={result.jobMatch.matchScore} />
                )}
              </div>

              {/* Breakdown Scores & Skill Chips */}
              {result.jobMatch && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <ScoreCard label="Hard Skills" score={result.jobMatch.hardSkillsScore} compact />
                    <ScoreCard label="Soft Skills" score={result.jobMatch.softSkillsScore} compact />
                    <ScoreCard label="Experience" score={result.jobMatch.experienceScore} compact />
                  </div>
                  <SkillChips
                    matchedSkills={result.jobMatch.matchedSkills}
                    missingSkills={result.jobMatch.missingSkills}
                  />
                </div>
              )}

              {/* Feedback Lists */}
              <FeedbackList title="Resume Strengths" items={result.strengths} />
              <FeedbackList title="ATS Structural Warnings" items={result.atsWarnings} />
              <FeedbackList title="Formatting Issues" items={result.formattingIssues} />

              {/* Bullet Rewrites */}
              <BulletRewrites bulletImprovements={result.bulletImprovements} />
            </div>
          )}

          {/* Analysis History Section */}
          <div className="pt-8 border-t border-navy-800/80">
            <History onSelect={handleHistorySelect} refreshTrigger={historyKey} />
          </div>

        </div>
      </main>
    </div>
  );
}
