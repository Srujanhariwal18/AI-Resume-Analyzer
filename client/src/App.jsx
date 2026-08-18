import { useState } from "react";
import {
  Sparkles,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Target,
  Zap,
  GitCompare,
  Download,
  Plus,
  Trash2,
  LayoutDashboard,
} from "lucide-react";
import FileUpload from "./components/FileUpload";
import ScoreCard from "./components/ScoreCard";
import FeedbackList from "./components/FeedbackList";
import SkillChips from "./components/SkillChips";
import BulletRewrites from "./components/BulletRewrites";
import History from "./components/History";
import ResultSkeleton from "./components/ResultSkeleton";
import MultiJobMatch from "./components/MultiJobMatch";
import CompareResumes from "./components/CompareResumes";
import { extractText, analyzeResume, getAnalysisById } from "./api";
import { generatePdfReport } from "./utils/generatePdfReport";

const MODES = [
  { id: "analyze", label: "Resume Audit", icon: LayoutDashboard },
  { id: "compare", label: "Compare Versions", icon: GitCompare },
];

export default function App() {
  const [mode, setMode] = useState("analyze");
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [fileBase64, setFileBase64] = useState("");
  const [fileMimeType, setFileMimeType] = useState("");

  // Multi-job description support (up to 3)
  const [jobDescriptions, setJobDescriptions] = useState([""]);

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
    setResult(null);

    try {
      const data = await extractText(selectedFile);
      setResumeText(data.text || "");
      setFileBase64(data.fileBase64 || "");
      setFileMimeType(data.mimeType || "");
    } catch (err) {
      setError(err.message || "Failed to extract text from file.");
      setResumeText("");
      setFileBase64("");
    } finally {
      setExtracting(false);
    }
  };

  const handleJobDescChange = (idx, value) => {
    setJobDescriptions((prev) => {
      const updated = [...prev];
      updated[idx] = value;
      return updated;
    });
  };

  const addJobDesc = () => {
    if (jobDescriptions.length < 3) {
      setJobDescriptions((prev) => [...prev, ""]);
    }
  };

  const removeJobDesc = (idx) => {
    setJobDescriptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAnalyze = async () => {
    if (!file || (!resumeText && !fileBase64)) {
      setError("Please upload a valid PDF or DOCX resume file first.");
      return;
    }

    setLoading(true);
    setError(null);

    // Normalize job descriptions — filter blanks, normalize to label+description objects
    const filledJobs = jobDescriptions
      .map((desc, i) => ({ title: `Role ${i + 1}`, description: desc }))
      .filter((j) => j.description.trim());

    try {
      const resData = await analyzeResume({
        resumeText,
        resumeFileName: file.name,
        // For multi-job: pass all targets
        jobDescriptions: filledJobs.length > 0 ? filledJobs : undefined,
        // Backwards compat: single job match
        jobDescription: filledJobs.length === 1 ? filledJobs[0].description : undefined,
        // Prefer extracted text: it avoids re-sending a large PDF in the JSON request.
        // Keep PDF data only as a fallback when no text could be extracted.
        fileBase64:
          !resumeText && fileMimeType === "application/pdf" ? fileBase64 : undefined,
        mimeType:
          !resumeText && fileMimeType === "application/pdf" ? fileMimeType : undefined,
      });
      setResult(resData);
      setHistoryKey((prev) => prev + 1);
      setTimeout(() => window.scrollTo({ top: 500, behavior: "smooth" }), 100);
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
      // Switch to analyze mode to show result
      setMode("analyze");
      window.scrollTo({ top: 400, behavior: "smooth" });
    } catch (err) {
      setError(err.message || "Failed to fetch analysis details.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if (result) generatePdfReport(result);
  };

  const multiJob = result?.jobMatches && result.jobMatches.length > 1;

  return (
    <div className="min-h-screen bg-navy-950 text-gray-100 font-sans flex flex-col relative overflow-x-hidden">
      {/* Background Ambient Glow */}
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
              <h1 className="font-display text-lg font-bold tracking-tight text-white">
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
        <div className="w-full max-w-3xl space-y-8">

          {/* Hero */}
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
              Upload your PDF or DOCX resume, paste up to 3 job descriptions, and get instant structural audits, bullet rewrites, and semantic skill matching — powered by multimodal Gemini AI.
            </p>

            {/* Feature Badges */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-300 bg-navy-900/80 px-3 py-1.5 rounded-xl border border-navy-800">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> ATS Audit
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-300 bg-navy-900/80 px-3 py-1.5 rounded-xl border border-navy-800">
                <Target className="w-3.5 h-3.5 text-indigo-400" /> Multi-Job Matching
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-300 bg-navy-900/80 px-3 py-1.5 rounded-xl border border-navy-800">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Bullet Rewrites
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-300 bg-navy-900/80 px-3 py-1.5 rounded-xl border border-navy-800">
                <GitCompare className="w-3.5 h-3.5 text-violet-400" /> Version Compare
              </span>
            </div>
          </div>

          {/* Mode Tab Selector */}
          <div className="flex gap-1 p-1 bg-navy-900/80 border border-navy-800 rounded-2xl">
            {MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setMode(id)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold font-display transition-all duration-200 ${
                  mode === id
                    ? "bg-violet-600 text-white shadow-lg shadow-violet-600/30"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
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

          {/* ═══════════════════════════════════════════ */}
          {/* ANALYZE MODE */}
          {/* ═══════════════════════════════════════════ */}
          {mode === "analyze" && (
            <div className="space-y-6">
              {/* File Upload */}
              <div className="space-y-1">
                <FileUpload file={file} onFileSelect={handleFileSelect} />
                {extracting && (
                  <p className="text-xs text-violet-400 flex items-center gap-2 justify-center mt-3 animate-fade-in font-display">
                    <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                    {fileMimeType === "application/pdf"
                      ? "Preparing PDF for multimodal Gemini analysis…"
                      : "Extracting text from resume…"}
                  </p>
                )}
              </div>

              {/* Multi Job Descriptions */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider font-display">
                    Target Job Descriptions{" "}
                    <span className="text-gray-500 font-normal lowercase">
                      (optional — up to 3 roles)
                    </span>
                  </label>
                  {jobDescriptions.length < 3 && (
                    <button
                      onClick={addJobDesc}
                      className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 font-semibold font-display transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Job
                    </button>
                  )}
                </div>

                {jobDescriptions.map((desc, idx) => (
                  <div key={idx} className="space-y-1">
                    {jobDescriptions.length > 1 && (
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-gray-500 font-display font-semibold uppercase tracking-wider">
                          Job Role #{idx + 1}
                        </span>
                        <button
                          onClick={() => removeJobDesc(idx)}
                          className="text-rose-400/70 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <div className="glass-card rounded-2xl p-1 focus-within:border-violet-500/50 transition-all duration-300">
                      <textarea
                        id={`job-desc-${idx}`}
                        rows={3}
                        value={desc}
                        onChange={(e) => handleJobDescChange(idx, e.target.value)}
                        placeholder={
                          idx === 0
                            ? "Paste job description here to compare skills…"
                            : `Paste job description #${idx + 1} here…`
                        }
                        className="w-full bg-transparent border-0 px-4 py-3 text-sm text-gray-200 placeholder-gray-600 resize-y focus:outline-none focus:ring-0 leading-relaxed font-sans"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Submit Button */}
              <button
                id="analyze-btn"
                onClick={handleAnalyze}
                disabled={!file || (!resumeText && !fileBase64) || loading || extracting}
                className="w-full py-4 rounded-2xl font-display font-bold text-sm bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2.5 shadow-xl shadow-violet-600/25 hover:shadow-violet-500/40 hover:scale-[1.005] active:scale-[0.995]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Processing Resume with Gemini AI…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 text-amber-300" />
                    <span>
                      Analyze Resume
                      {jobDescriptions.filter((d) => d.trim()).length > 1
                        ? ` (${jobDescriptions.filter((d) => d.trim()).length} Job Targets)`
                        : ""}
                    </span>
                  </>
                )}
              </button>

              {/* Skeleton */}
              {loading && <ResultSkeleton />}

              {/* Results */}
              {result && !loading && (
                <div className="space-y-8 pt-6 border-t border-navy-800/80 animate-slide-up">
                  {/* Results Header */}
                  <div className="flex items-center justify-between bg-navy-900/60 p-4 rounded-2xl border border-navy-800 gap-3 flex-wrap">
                    <div>
                      <h3 className="font-display font-bold text-lg text-white">Analysis Results</h3>
                      <p className="text-xs text-gray-400">File: {result.resumeFileName}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full font-display">
                        ✓ Verified by Gemini 3.6
                      </span>
                      <button
                        id="download-report-btn"
                        onClick={handleDownloadReport}
                        title="Download PDF Report"
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold font-display bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 hover:bg-indigo-500/20 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Report
                      </button>
                    </div>
                  </div>

                  {/* Scores */}
                  <div className={`grid gap-4 ${result.jobMatch ? "grid-cols-2" : "grid-cols-1"}`}>
                    <ScoreCard label="Overall Score" score={result.overallScore} />
                    {result.jobMatch && (
                      <ScoreCard label="Job Match Score" score={result.jobMatch.matchScore} />
                    )}
                  </div>

                  {/* Single-job breakdown (when only 1 target) */}
                  {result.jobMatch && (!result.jobMatches || result.jobMatches.length <= 1) && (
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

                  {/* Multi-job comparison */}
                  {multiJob && <MultiJobMatch jobMatches={result.jobMatches} />}

                  {/* Feedback Lists */}
                  <FeedbackList title="Resume Strengths" items={result.strengths} />
                  <FeedbackList title="ATS Structural Warnings" items={result.atsWarnings} />
                  <FeedbackList title="Formatting Issues" items={result.formattingIssues} />

                  {/* Bullet Rewrites */}
                  <BulletRewrites bulletImprovements={result.bulletImprovements} />
                </div>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════════════ */}
          {/* COMPARE MODE */}
          {/* ═══════════════════════════════════════════ */}
          {mode === "compare" && (
            <div className="glass-card rounded-2xl p-6 border border-navy-800">
              <CompareResumes />
            </div>
          )}

          {/* History Section */}
          <div className="pt-8 border-t border-navy-800/80">
            <History
              onSelect={handleHistorySelect}
              refreshTrigger={historyKey}
              onDelete={(deletedId) => {
                if (result?._id === deletedId) {
                  setResult(null);
                }
              }}
              onClearAll={() => {
                setResult(null);
              }}
            />
          </div>

        </div>
      </main>
    </div>
  );
}
