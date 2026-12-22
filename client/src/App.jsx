import { useState, lazy, useRef } from "react";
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
  LayoutGrid,
  BarChart2,
  History as HistoryIcon,
  Activity,
  CheckCircle2,
  FileText,
  FileCheck,
  Scan,
  TrendingUp,
  ArrowRight,
  ChevronRight,
  Search,
  ExternalLink,
  Sliders,
  Maximize2,
} from "lucide-react";
import FileUpload from "./components/FileUpload";
import ScoreCard from "./components/ScoreCard";
import FeedbackList from "./components/FeedbackList";
import SkillChips from "./components/SkillChips";
import BulletRewrites from "./components/BulletRewrites";
const History = lazy(() => import("./components/History"));
import ResultSkeleton from "./components/ResultSkeleton";
import MultiJobMatch from "./components/MultiJobMatch";
const CompareResumes = lazy(() => import("./components/CompareResumes"));
import { extractText, analyzeResume, getAnalysisById } from "./api";
import AuditDetails from "./components/AuditDetails";
import { signOut } from "./api";

import Studio from "./components/Studio";
const SIDEBAR_NAV = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "studio", label: "Career studio", icon: Sparkles },
  { id: "ats", label: "ATS audit", icon: Scan, hasDot: true },
  { id: "matching", label: "Job matching", icon: Target },
  { id: "rewriter", label: "Impact rewriter", icon: Zap },
  { id: "compare", label: "Diff mode", icon: GitCompare },
  { id: "analytics", label: "Analytics", icon: BarChart2 },
  { id: "history", label: "History", icon: HistoryIcon },
];

export default function App({ user }) {
  const [activeNav, setActiveNav] = useState("overview");
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [save, setSave] = useState(false);
  const generation = useRef(0);

  // Multi-job description support (up to 3)
  const [jobDescriptions, setJobDescriptions] = useState([""]);
  const [showJobInputs, setShowJobInputs] = useState(false);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState(null);
  const [historyKey, setHistoryKey] = useState(0);

  const handleFileSelect = async (selectedFile) => {
    const id = ++generation.current;
    setFile(selectedFile);
    setResumeText("");
    setError(null);
    setResult(null);
    setExtracting(Boolean(selectedFile));
    if (!selectedFile) return;
    try {
      const data = await extractText(selectedFile);
      if (id === generation.current) setResumeText(data.text);
    } catch (e) {
      if (id === generation.current) {
        setFile(null);
        setError(e.message);
      }
    } finally {
      if (id === generation.current) setExtracting(false);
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
      setShowJobInputs(true);
    }
  };

  const removeJobDesc = (idx) => {
    setJobDescriptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAnalyze = async () => {
    if (!file && !resumeText.trim()) {
      setError(
        "Please upload a PDF/DOCX file or paste your resume text to begin.",
      );
      return;
    }

    setLoading(true);
    setError(null);

    const filledJobs = jobDescriptions
      .map((desc, i) => ({ title: `Target Role ${i + 1}`, description: desc }))
      .filter((j) => j.description.trim());

    try {
      const resData = await analyzeResume({
        file,
        resumeText,
        jobs: filledJobs.map((j) => j.description),
        save,
      });
      setResult(resData);
      setHistoryKey((prev) => prev + 1);
      setActiveNav("overview");
      setTimeout(() => {
        const resultElement = document.getElementById(
          "analysis-results-section",
        );
        if (resultElement) {
          resultElement.scrollIntoView({ behavior: "smooth", block: "start" });
        }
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
      setActiveNav("overview");
      setTimeout(() => {
        const resultElement = document.getElementById(
          "analysis-results-section",
        );
        if (resultElement) {
          resultElement.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
    } catch (err) {
      setError(err.message || "Failed to fetch analysis details.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if (result)
      import("./utils/generatePdfReport")
        .then((m) => m.generatePdfReport(result))
        .catch(() => setError("PDF export failed."));
  };

  // Calculate readiness step (0/2, 1/2, or 2/2)
  const hasResumeInput = Boolean(file || resumeText.trim());
  const hasJobInput = jobDescriptions.some((d) => d.trim().length > 0);
  const readyCount = (hasResumeInput ? 1 : 0) + (hasJobInput ? 1 : 0);

  const multiJob = result?.jobMatches && result.jobMatches.length > 1;

  // Active section title for breadcrumb
  const currentNav =
    SIDEBAR_NAV.find((n) => n.id === activeNav) || SIDEBAR_NAV[0];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex font-sans antialiased">
      {/* ══════════════════════════════════════════════════════ */}
      {/* LEFT SIDEBAR (Dark Theme) */}
      {/* ══════════════════════════════════════════════════════ */}
      <aside className="hidden md:flex w-60 bg-[#0B1120] text-slate-300 flex-col justify-between shrink-0 border-r border-slate-800/80 select-none z-30 min-h-screen sticky top-0">
        <div>
          {/* Brand Logo Header */}
          <div className="px-6 py-5 flex items-center gap-2.5 border-b border-slate-800/60">
            {/* Geometric Flower/Starburst Logo */}
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-display font-extrabold text-lg text-white tracking-tight">
              career<span className="text-blue-500">lens</span>
            </span>
          </div>

          {/* Navigation Section */}
          <div className="px-4 py-6 space-y-6">
            <div>
              <span className="px-3 text-[11px] font-bold text-slate-500 tracking-wider uppercase font-display block mb-2">
                Workspace
              </span>
              <nav className="space-y-1">
                {SIDEBAR_NAV.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveNav(item.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold font-display transition-all duration-150 cursor-pointer ${
                        isActive
                          ? "bg-blue-600 text-white shadow-md shadow-blue-600/20 font-bold"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </div>
                      {item.hasDot && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>

        {/* Sidebar Footer Status */}
        <div className="p-4 border-t border-slate-800/60 text-xs">
          <div className="flex items-center gap-2 px-2 py-1 text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-medium">Signed in as {user}</span>
          </div>
        </div>
      </aside>

      {/* ══════════════════════════════════════════════════════ */}
      {/* RIGHT MAIN CONTENT AREA (Clean SaaS White/Slate Canvas) */}
      {/* ══════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC]">
        {/* Top Navbar */}
        <header className="h-14 bg-white border-b border-slate-200/80 px-6 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-20">
          <select
            className="md:hidden"
            aria-label="Workspace"
            value={activeNav}
            onChange={(e) => setActiveNav(e.target.value)}
          >
            {SIDEBAR_NAV.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
          <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-slate-500 font-display">
            <span className="text-slate-400">Workspace</span>
            <span>&gt;</span>
            <span className="text-slate-900 font-bold">{currentNav.label}</span>
          </div>

          {/* Right Status Indicator */}
          <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <button onClick={() => signOut().catch(() => {})}>
                Sign out
              </button>
            </div>
            <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
              <Activity className="w-3.5 h-3.5" />
            </div>
          </div>
        </header>

        {/* Scrollable Main Area */}
        <main className="flex-1 p-6 sm:p-10 max-w-5xl mx-auto w-full space-y-10">
          {/* ══════════════════════════════════════════════ */}
          {/* VIEW: OVERVIEW & MAIN WORKSPACE */}
          {/* ══════════════════════════════════════════════ */}
          <div className="studio-wrap" hidden={activeNav !== "studio"}>
            <Studio
              source={resumeText}
              job={jobDescriptions.find((v) => v.trim())}
              onAnalyze={(text, role) => {
                handleFileSelect(null);
                setResumeText(text);
                setJobDescriptions([role]);
                setShowJobInputs(Boolean(role));
                setActiveNav("overview");
                window.scrollTo(0, 0);
              }}
            />
          </div>
          {activeNav === "overview" && (
            <div className="space-y-10">
              {/* Hero Banner Section */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono block">
                    Resume intelligence
                  </span>
                  <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-950 tracking-tight leading-tight">
                    Make your resume{" "}
                    <span className="text-blue-600">work harder.</span>
                  </h1>
                  <p className="text-sm text-slate-500 font-medium max-w-xl">
                    A focused workspace for turning your experience into your
                    next opportunity.
                  </p>
                </div>

                <button
                  className="text-sm font-bold text-blue-700 shrink-0"
                  onClick={() => setActiveNav("studio")}
                >
                  Build a resume →
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNav("history")}
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-blue-600 transition-colors font-display self-start md:self-auto cursor-pointer"
                >
                  <HistoryIcon className="w-3.5 h-3.5" />
                  <span>View history</span>
                </button>
              </div>

              {/* Error Banner */}
              {error && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">Analysis Notice: </strong>
                    <span>{error}</span>
                  </div>
                </div>
              )}

              {/* ══════════════════════════════════════════ */}
              {/* PRIMARY ACTION CARD: "START A NEW AUDIT" */}
              {/* ══════════════════════════════════════════ */}
              <div className="saas-card rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm border border-slate-200/90">
                {/* Card Top Row: Eyebrow + Ready Counter */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-600 tracking-wider uppercase font-display flex items-center gap-1.5">
                    <span>✦</span> START A NEW AUDIT
                  </span>
                  <span className="font-display font-extrabold text-slate-900 text-sm">
                    <span className="text-blue-600 text-base">
                      {readyCount}
                    </span>
                    <span className="text-slate-400 font-normal">
                      {" "}
                      / 2 ready
                    </span>
                  </span>
                </div>

                {/* Card Headline */}
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-lg text-slate-900">
                    Bring your resume. Leave with clarity.
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Upload a file or paste your text to unlock a structural
                    audit, role matching, and impact recommendations.
                  </p>
                </div>

                {/* Two-Column Inputs: File Dropzone (Left) + Text Paste (Right) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left Column: Dropzone */}
                  <div className="h-full">
                    <FileUpload
                      key={file?.name || "empty"}
                      file={file}
                      onFileSelect={handleFileSelect}
                      onFileRemove={() => handleFileSelect(null)}
                    />
                    {extracting && (
                      <p className="text-xs text-blue-600 flex items-center gap-1.5 justify-center mt-2 font-medium">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />{" "}
                        Extracting resume text…
                      </p>
                    )}
                  </div>

                  {/* Right Column: Paste Resume Text */}
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 p-4 sm:p-5 flex flex-col justify-between bg-slate-50/50 focus-within:bg-white focus-within:border-blue-400 transition-all">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-700 font-display">
                          {file ? "Parsing preview" : "Or paste resume text"}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Optional
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        readOnly={!!file}
                        maxLength={60000}
                        value={resumeText}
                        onChange={(e) => setResumeText(e.target.value)}
                        placeholder={
                          file
                            ? "No text detected. Gemini will attempt transcription."
                            : "Paste your resume content here..."
                        }
                        className="w-full bg-transparent border-0 p-0 text-xs text-slate-800 placeholder-slate-400 resize-none focus:outline-none focus:ring-0 leading-relaxed font-sans"
                      />
                    </div>
                    <div className="text-right pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-mono">
                      {resumeText.length} characters
                    </div>
                  </div>
                </div>

                {/* Target Job Descriptions Section (Optional Drawer/Inputs) */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setShowJobInputs((prev) => !prev)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 font-display flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>
                        {showJobInputs
                          ? "Hide Target Job Descriptions"
                          : "+ Add Target Job Description(s) (Optional)"}
                      </span>
                    </button>

                    {showJobInputs && jobDescriptions.length < 3 && (
                      <button
                        type="button"
                        onClick={addJobDesc}
                        className="text-xs font-semibold text-slate-600 hover:text-blue-600 font-display transition-colors cursor-pointer"
                      >
                        + Add Role #{jobDescriptions.length + 1}
                      </button>
                    )}
                  </div>

                  {showJobInputs && (
                    <div className="space-y-3 pt-2 animate-fade-in">
                      {jobDescriptions.map((desc, idx) => (
                        <div key={idx} className="space-y-1">
                          {jobDescriptions.length > 1 && (
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-display">
                                Target Role #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeJobDesc(idx)}
                                className="text-rose-600 hover:underline text-[11px] cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                          <textarea
                            rows={3}
                            value={desc}
                            onChange={(e) =>
                              handleJobDescChange(idx, e.target.value)
                            }
                            placeholder={`Paste job description #${idx + 1} or key role requirements here…`}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 placeholder-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card Footer: Privacy Seal + Start Analysis CTA Button */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      Files go to our server for parsing. Analysis sends resume
                      text, original PDFs and job descriptions to Google Gemini.{" "}
                      <label className="block mt-2">
                        <input
                          type="checkbox"
                          checked={save}
                          onChange={(e) => setSave(e.target.checked)}
                        />{" "}
                        Save report and filename for 30 days. Reports may
                        contain resume excerpts.
                      </label>
                    </span>
                  </div>

                  <button
                    id="start-analysis-btn"
                    onClick={handleAnalyze}
                    disabled={
                      (!file && !resumeText.trim()) || loading || extracting
                    }
                    className="w-full sm:w-auto px-7 py-3 rounded-xl font-display font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Running AI Analysis…</span>
                      </>
                    ) : (
                      <>
                        <Scan className="w-4 h-4" />
                        <span>Start analysis &gt;</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Skeleton during loading */}
              {loading && <ResultSkeleton />}

              {/* ══════════════════════════════════════════ */}
              {/* ANALYSIS RESULTS SECTION */}
              {/* ══════════════════════════════════════════ */}
              {result && !loading && (
                <div
                  id="analysis-results-section"
                  className="space-y-8 pt-6 animate-slide-up"
                >
                  {/* Results Top Header */}
                  <div className="saas-card p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
                        <FileCheck className="w-5 h-5 text-blue-600" />
                        Audit Results & Insights
                      </h3>
                      <p className="text-xs text-slate-500">
                        File: {result.resumeFileName}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full font-display">
                        AI-assisted feedback
                      </span>
                      <button
                        onClick={handleDownloadReport}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold font-display bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer shadow-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export PDF
                      </button>
                    </div>
                  </div>
                  {/* Radial Gauge Scores */}
                  <div
                    className={`grid gap-4 ${result.jobMatch ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}
                  >
                    <ScoreCard
                      label="CareerLens score"
                      score={result.overallScore}
                    />
                    {result.jobMatch && (
                      <ScoreCard
                        label="Role match estimate"
                        score={result.jobMatch.matchScore}
                      />
                    )}
                  </div>
                  {/* Single Job Sub Breakdown */}
                  <AuditDetails result={result} />{" "}
                  {result.jobMatch &&
                    (!result.jobMatches || result.jobMatches.length <= 1) && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-3">
                          <ScoreCard
                            label="Hard Skills"
                            score={result.jobMatch.hardSkillsScore}
                            compact
                          />
                          <ScoreCard
                            label="Soft Skills"
                            score={result.jobMatch.softSkillsScore}
                            compact
                          />
                          <ScoreCard
                            label="Experience"
                            score={result.jobMatch.experienceScore}
                            compact
                          />
                        </div>
                        <SkillChips
                          matchedSkills={result.jobMatch.matchedSkills}
                          missingSkills={result.jobMatch.missingSkills}
                        />
                      </div>
                    )}
                  {/* Multi Job Breakdown */}
                  {multiJob && <MultiJobMatch jobMatches={result.jobMatches} />}
                  {/* Feedback Lists */}
                  <div className="space-y-4">
                    <FeedbackList
                      title="Resume Strengths & Competitive Assets"
                      items={result.strengths}
                    />
                    <FeedbackList
                      title="ATS Structural & Parsing Warnings"
                      items={result.atsWarnings}
                    />
                    <FeedbackList
                      title="Formatting Inconsistencies"
                      items={result.formattingIssues}
                    />
                  </div>
                  {/* Bullet Rewrites */}
                  <BulletRewrites
                    bulletImprovements={result.bulletImprovements}
                  />
                </div>
              )}

              {/* ══════════════════════════════════════════ */}
              {/* "YOUR TOOLKIT" FEATURE CARDS SECTION */}
              {/* ══════════════════════════════════════════ */}
              <div className="space-y-5 pt-8 border-t border-slate-200">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono block">
                    Your toolkit
                  </span>
                  <h3 className="font-display font-bold text-xl text-slate-900">
                    Everything you need to stand out
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {/* Tool 1: ATS Audit */}
                  <div
                    onClick={() => setActiveNav("ats")}
                    className="saas-card rounded-2xl p-5 space-y-3 cursor-pointer hover:border-blue-400 hover:shadow-md transition-all group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                      <Scan className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-display font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                        ATS Structural Audit
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Detect layout traps, table parsing issues, and missing
                        standard headers.
                      </p>
                    </div>
                  </div>

                  {/* Tool 2: Job Matching */}
                  <div
                    onClick={() => setActiveNav("matching")}
                    className="saas-card rounded-2xl p-5 space-y-3 cursor-pointer hover:border-blue-400 hover:shadow-md transition-all group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-display font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                        Multi-Job Match Engine
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Compare your experience against up to 3 target roles
                        simultaneously.
                      </p>
                    </div>
                  </div>

                  {/* Tool 3: Impact Rewriter */}
                  <div
                    onClick={() => setActiveNav("rewriter")}
                    className="saas-card rounded-2xl p-5 space-y-3 cursor-pointer hover:border-blue-400 hover:shadow-md transition-all group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 group-hover:scale-110 transition-transform">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-display font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                        Impact Bullet Rewriter
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Transform passive duties into quantified impact
                        statements with 1-click copy.
                      </p>
                    </div>
                  </div>

                  {/* Tool 4: Diff Mode */}
                  <div
                    onClick={() => setActiveNav("compare")}
                    className="saas-card rounded-2xl p-5 space-y-3 cursor-pointer hover:border-blue-400 hover:shadow-md transition-all group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                      <GitCompare className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-display font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                        Side-by-Side Diff Mode
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Benchmark Draft 1 vs Draft 2 to measure exact score
                        delta points.
                      </p>
                    </div>
                  </div>

                  {/* Tool 5: Analytics */}
                  <div
                    onClick={() => setActiveNav("analytics")}
                    className="saas-card rounded-2xl p-5 space-y-3 cursor-pointer hover:border-blue-400 hover:shadow-md transition-all group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600 group-hover:scale-110 transition-transform">
                      <BarChart2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-display font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                        Score Analytics & Trends
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Visualize chronological progress, score averages, and
                        highest score records.
                      </p>
                    </div>
                  </div>

                  {/* Tool 6: History */}
                  <div
                    onClick={() => setActiveNav("history")}
                    className="saas-card rounded-2xl p-5 space-y-3 cursor-pointer hover:border-blue-400 hover:shadow-md transition-all group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyan-600 group-hover:scale-110 transition-transform">
                      <HistoryIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-display font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                        Optional history
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Review or export saved reports for 30 days.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════ */}
          {/* VIEW: ATS AUDIT DEDICATED VIEW */}
          {/* ══════════════════════════════════════════ */}
          {activeNav === "ats" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2">
                  <Scan className="w-6 h-6 text-blue-600" />
                  ATS Structural Audit & Parsing Verification
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Evaluates formatting compliance, font hierarchy, table
                  structure, and heading standardizations.
                </p>
              </div>

              {result ? (
                <div className="space-y-6">
                  <ScoreCard
                    label="CareerLens score"
                    score={result.overallScore}
                  />
                  <FeedbackList
                    title="ATS Structural & Parsing Warnings"
                    items={result.atsWarnings}
                  />
                  <FeedbackList
                    title="Formatting & Readability Inconsistencies"
                    items={result.formattingIssues}
                  />
                  <FeedbackList
                    title="Recognized Strengths"
                    items={result.strengths}
                  />
                </div>
              ) : (
                <div className="saas-card rounded-2xl p-8 text-center space-y-3">
                  <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto" />
                  <h4 className="font-display font-bold text-base text-slate-800">
                    No active resume analyzed yet
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Start a new audit from the Overview tab to inspect your
                    resume ATS compatibility.
                  </p>
                  <button
                    onClick={() => setActiveNav("overview")}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Go to Overview & Analyze
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════ */}
          {/* VIEW: JOB MATCHING DEDICATED VIEW */}
          {/* ══════════════════════════════════════════ */}
          {activeNav === "matching" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2">
                  <Target className="w-6 h-6 text-blue-600" />
                  Job Matching & Semantic Skill Analysis
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Scores your resume against specific target roles and flags
                  missing keywords.
                </p>
              </div>

              {result?.jobMatch || result?.jobMatches ? (
                <div className="space-y-6">
                  {multiJob ? (
                    <MultiJobMatch jobMatches={result.jobMatches} />
                  ) : (
                    <>
                      <ScoreCard
                        label="Target Job Match Score"
                        score={result.jobMatch.matchScore}
                      />
                      <div className="grid grid-cols-3 gap-3">
                        <ScoreCard
                          label="Hard Skills"
                          score={result.jobMatch.hardSkillsScore}
                          compact
                        />
                        <ScoreCard
                          label="Soft Skills"
                          score={result.jobMatch.softSkillsScore}
                          compact
                        />
                        <ScoreCard
                          label="Experience"
                          score={result.jobMatch.experienceScore}
                          compact
                        />
                      </div>
                      <SkillChips
                        matchedSkills={result.jobMatch.matchedSkills}
                        missingSkills={result.jobMatch.missingSkills}
                      />
                    </>
                  )}
                </div>
              ) : (
                <div className="saas-card rounded-2xl p-8 text-center space-y-3">
                  <Target className="w-10 h-10 text-slate-300 mx-auto" />
                  <h4 className="font-display font-bold text-base text-slate-800">
                    No Job Description Analyzed
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Provide a target job description on the Overview page to
                    unlock role match benchmarks.
                  </p>
                  <button
                    onClick={() => setActiveNav("overview")}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Add Job Description
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════ */}
          {/* VIEW: IMPACT REWRITER */}
          {/* ══════════════════════════════════════════ */}
          {activeNav === "rewriter" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2">
                  <Zap className="w-6 h-6 text-amber-500" />
                  Quantified Bullet Impact Rewriter
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  High-impact action verb rewrites using the Google X-Y-Z
                  formula.
                </p>
              </div>

              {result?.bulletImprovements?.length > 0 ? (
                <BulletRewrites
                  bulletImprovements={result.bulletImprovements}
                />
              ) : (
                <div className="saas-card rounded-2xl p-8 text-center space-y-3">
                  <Zap className="w-10 h-10 text-slate-300 mx-auto" />
                  <h4 className="font-display font-bold text-base text-slate-800">
                    No Bullet Rewrites Available
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Analyze a resume to generate actionable bullet point
                    improvements.
                  </p>
                  <button
                    onClick={() => setActiveNav("overview")}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Analyze Resume
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════ */}
          {/* VIEW: DIFF MODE (COMPARE VERSIONS) */}
          {/* ══════════════════════════════════════════ */}
          {activeNav === "compare" && (
            <div className="saas-card rounded-2xl p-6 sm:p-8 animate-fade-in">
              <CompareResumes />
            </div>
          )}

          {/* ══════════════════════════════════════════════ */}
          {/* VIEW: ANALYTICS & SCORE PROGRESSION */}
          {/* ══════════════════════════════════════════ */}
          {activeNav === "analytics" && (
            <div className="space-y-6 animate-fade-in">
              <History
                onSelect={handleHistorySelect}
                refreshTrigger={historyKey}
                onDelete={(deletedId) => {
                  if (result?._id === deletedId) setResult(null);
                }}
                onClearAll={() => setResult(null)}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════ */}
          {/* VIEW: AUDIT HISTORY */}
          {/* ══════════════════════════════════════════ */}
          {activeNav === "history" && (
            <div className="space-y-6 animate-fade-in">
              <History
                onSelect={handleHistorySelect}
                refreshTrigger={historyKey}
                onDelete={(deletedId) => {
                  if (result?._id === deletedId) setResult(null);
                }}
                onClearAll={() => setResult(null)}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
