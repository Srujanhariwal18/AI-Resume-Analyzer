import { useState, useRef, lazy, useEffect } from "react";
import {
  FileCheck,
  Download,
  ScanLine,
  ArrowRight,
  SquarePen,
  FileText,
  Mic,
  Map,
  GitCompare,
  CloudUpload,
  Text,
  LockKeyhole,
  Plus,
  Trash2,
  Sparkles,
  ShieldCheck,
  PanelLeft,
  ChevronRight,
  Check,
  LoaderCircle,
  ArrowUpRight,
} from "lucide-react";
import { extractText, analyzeResume } from "./api";
import Studio from "./components/Studio";
import ScoreCard from "./components/ScoreCard";
import FeedbackList from "./components/FeedbackList";
import ResultSkeleton from "./components/ResultSkeleton";
import MultiJobMatch from "./components/MultiJobMatch";
import BulletRewrites from "./components/BulletRewrites";
import AuditDetails from "./components/AuditDetails";
import SkillChips from "./components/SkillChips";
import "./workspace.css";
const Compare = lazy(() => import("./components/CompareResumes"));
const tools = [
  ["analyzer", "Resume analyzer", ScanLine],
  ["builder", "Resume builder", SquarePen],
  ["letter", "Cover letter", FileText],
  ["interview", "Mock interview", Mic],
  ["roadmap", "Skill roadmap", Map],
  ["compare", "Compare resumes", GitCompare],
];
const current = () =>
  Math.max(
    0,
    tools.findIndex(([id]) => location.hash === "#" + id),
  );
export default function App() {
  const [active, setActive] = useState(current);
  const [drawer, setDrawer] = useState(false);
  const [paste, setPaste] = useState(false);
  const [file, setFile] = useState(null),
    [resumeText, setResumeText] = useState("");
  const [jobs, setJobs] = useState([""]),
    [error, setError] = useState("");
  const [loading, setLoading] = useState(false),
    [drag, setDrag] = useState(false),
    [result, setResult] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const generation = useRef(0);
  const multiJob = result?.jobMatches?.length > 1;
  useEffect(() => {
    const change = () => {
      setActive(current());
      setDrawer(false);
      window.scrollTo(0, 0);
    };
    const escape = (e) => {
      if (e.key === "Escape") setDrawer(false);
    };
    window.addEventListener("hashchange", change);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  const go = (i) => {
    setDrawer(false);
    setActive(i);
    location.hash = tools[i][0];
  };
  async function select(f) {
    if (loading) return;
    const seq = ++generation.current;
    setError("");
    setResult(null);
    setFile(f);
    setExtracting(!!f);
    if (!f) return;
    try {
      const data = await extractText(f);
      if (seq === generation.current) setFile({ raw: f, text: data.text });
    } catch (e) {
      if (seq === generation.current) {
        setError(e.message);
        setFile(null);
      }
    } finally {
      if (seq === generation.current) setExtracting(false);
    }
  }
  const source = paste ? resumeText : file?.text || "";
  async function analyze() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const r = await analyzeResume({
        file: paste ? null : file?.raw,
        resumeText: source,
        jobs: jobs.filter((v) => v.trim()),
        save: false,
      });
      setResult(r);
      requestAnimationFrame(() =>
        document.getElementById("analysis-results-section")?.scrollIntoView(),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  const handleDownloadReport = () =>
    import("./utils/generatePdfReport")
      .then((m) => m.generatePdfReport(result))
      .catch(() => setError("PDF export failed."));
  const nav = (i) => {
    const [id, label, Icon] = tools[i];
    return (
      <a
        key={id}
        href={"#" + id}
        aria-current={active === i ? "page" : undefined}
        onClick={() => setDrawer(false)}
      >
        <Icon size={19} />
        {label}
      </a>
    );
  };
  return (
    <div className="lens">
      {drawer && (
        <button
          className="shade"
          aria-label="Close navigation"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside className={drawer ? "open" : ""}>
        <a className="brand" href="#analyzer" onClick={() => setDrawer(false)}>
          <span>
            <ScanLine size={25} />
          </span>
          CareerLens
        </a>
        <nav aria-label="Main">
          <small>Workspace</small>
          {[0, 5].map(nav)}
          <small>Career studio</small>
          {[1, 2, 3, 4].map(nav)}
        </nav>
        <div className="guest">
          <ShieldCheck size={21} />
          <div>
            <b>Guest session</b>
            <p>Export your work before refreshing this tab.</p>
          </div>
        </div>
      </aside>
      <div className="desk">
        <header>
          <button
            aria-label="Open navigation"
            aria-expanded={drawer}
            onClick={() => setDrawer(true)}
          >
            <PanelLeft size={22} />
          </button>
          <span>CareerLens</span>
          <ChevronRight size={15} />
          <b>{tools[active][1]}</b>
          <a href={active === 1 ? "#analyzer" : "#builder"}>
            {active === 1 ? "Analyze resume" : "Build a resume"}
            <ArrowUpRight size={16} />
          </a>
        </header>
        <main>
          <div className="studio-wrap" hidden={active < 1 || active > 4}>
            <Studio
              page={active > 0 && active < 5 ? active - 1 : 0}
              navigate={(i) => go(i + 1)}
              source={source}
              job={jobs.find((v) => v.trim())}
              onAnalyze={(text, role) => {
                select(null);
                setResumeText(text);
                setPaste(true);
                setJobs([role]);
                go(0);
              }}
            />
          </div>
          {active === 5 && <Compare />}
          {active === 0 && (
            <>
              <div className="banner">
                <div>
                  <div className="kicker">
                    <Sparkles size={15} /> AI resume review
                  </div>
                  <h1>Make every line count.</h1>
                  <p>
                    Check ATS readability, find missing skills and get practical
                    edits tailored to your next role.
                  </p>
                </div>
                <img alt="" src="/review.svg" />
              </div>
              <fieldset className="intake" disabled={loading}>
                <div className="bar">
                  <h2>Your resume</h2>
                  <div className="switch">
                    <button
                      aria-pressed={!paste}
                      onClick={() => {
                        setPaste(false);
                        setError("");
                        setResult(null);
                      }}
                    >
                      <CloudUpload size={16} /> Upload file
                    </button>
                    <button
                      aria-pressed={paste}
                      onClick={() => {
                        setPaste(true);
                        setError("");
                        setResult(null);
                      }}
                    >
                      <Text size={16} /> Paste text
                    </button>
                  </div>
                </div>
                {paste ? (
                  <textarea
                    className="pasted"
                    aria-label="Resume text"
                    maxLength={60000}
                    value={resumeText}
                    onChange={(e) => {
                      setResumeText(e.target.value);
                      setResult(null);
                    }}
                    placeholder="Paste your resume content here…"
                  />
                ) : (
                  <>
                    <label
                      className={"drop" + (drag ? " over" : "")}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDrag(true);
                      }}
                      onDragLeave={() => setDrag(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDrag(false);
                        if (e.dataTransfer.files[0])
                          select(e.dataTransfer.files[0]);
                      }}
                    >
                      <input
                        className="sr-only"
                        type="file"
                        aria-label="Upload resume"
                        accept=".pdf,.docx"
                        onChange={(e) => {
                          if (e.target.files[0]) select(e.target.files[0]);
                          e.target.value = "";
                        }}
                      />
                      <span>
                        {extracting ? (
                          <LoaderCircle className="animate-spin" />
                        ) : file ? (
                          <Check />
                        ) : (
                          <CloudUpload size={26} />
                        )}
                      </span>
                      <strong>
                        {extracting ? (
                          "Reading document…"
                        ) : file ? (
                          file.raw?.name
                        ) : (
                          <>
                            Drop your resume here or <u>browse files</u>
                          </>
                        )}
                      </strong>
                      <p>
                        {file
                          ? "Choose another file"
                          : "PDF or DOCX  ·  Up to 5 MB"}
                      </p>
                    </label>
                    {file && !extracting && (
                      <div className="bar">
                        <details>
                          <summary>View extracted text</summary>
                          <p className="max-h-40 overflow-auto whitespace-pre-wrap">
                            {source || "Gemini will attempt to read the scan."}
                          </p>
                        </details>
                        <button onClick={() => select(null)}>Remove</button>
                      </div>
                    )}
                  </>
                )}
                <div className="bar roles">
                  <h2>
                    Job description <em>Optional</em>
                  </h2>
                  {jobs.length < 3 && (
                    <button onClick={() => setJobs([...jobs, ""])}>
                      <Plus size={16} /> Add role
                    </button>
                  )}
                </div>
                {jobs.map((value, i) => (
                  <div key={i} className="role-input">
                    <textarea
                      aria-label={"Job description " + (i + 1)}
                      maxLength={12000}
                      placeholder="Paste the job description for a tailored match score…"
                      value={value}
                      onChange={(e) => {
                        setJobs(
                          jobs.map((v, j) => (j === i ? e.target.value : v)),
                        );
                        setResult(null);
                      }}
                    />
                    {jobs.length > 1 && (
                      <button
                        aria-label={"Remove role " + (i + 1)}
                        onClick={() => {
                          setJobs(jobs.filter((_, j) => j !== i));
                          setResult(null);
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
                {error && (
                  <p role="alert" className="text-red-700 my-3">
                    {error}
                  </p>
                )}
                <div className="bar submit">
                  <p>
                    <LockKeyhole size={16} />
                    Resume text, PDFs and job details go to Gemini. Guest
                    reports aren’t saved.
                  </p>
                  <button
                    id="start-analysis-btn"
                    disabled={
                      extracting ||
                      loading ||
                      !(paste ? resumeText.trim() : file?.raw)
                    }
                    onClick={analyze}
                  >
                    {loading ? "Analyzing…" : "Analyze resume"}
                    <ArrowRight size={18} />
                  </button>
                </div>
              </fieldset>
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
            </>
          )}
        </main>
      </div>
    </div>
  );
}
