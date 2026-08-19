import { useState } from "react";
import { extractText, compareResumes } from "../api";
import {
  GitCompare,
  Loader2,
  UploadCloud,
  FileText,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from "lucide-react";

function FileDropZone({ label, file, onFileSelect, extracting }) {
  const [dragOver, setDragOver] = useState(false);

  const handleChange = (e) => {
    const f = e.target.files?.[0];
    if (f) onFileSelect(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onFileSelect(f);
  };

  const id = label.replace(/\s+/g, "-").toLowerCase();

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`rounded-2xl p-5 text-center relative cursor-pointer transition-all duration-200 ${
        dragOver
          ? "border-2 border-dashed border-blue-500 bg-blue-50/50"
          : "border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50/50 hover:bg-white"
      }`}
    >
      <input id={id} type="file" accept=".pdf,.docx" className="hidden" onChange={handleChange} />
      <label htmlFor={id} className="cursor-pointer flex flex-col items-center gap-2">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
            file
              ? "bg-blue-50 border border-blue-200 text-blue-600"
              : "bg-white border border-slate-200 text-slate-400"
          }`}
        >
          {file ? <FileText className="w-5 h-5" /> : <UploadCloud className="w-5 h-5" />}
        </div>
        <div>
          <p className="text-xs font-bold text-slate-800 font-display uppercase tracking-wider">{label}</p>
          {file ? (
            <div className="flex items-center gap-1 justify-center mt-1 text-xs text-emerald-600 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="truncate max-w-[140px]">{file.name}</span>
            </div>
          ) : (
            <p className="text-xs text-slate-400 mt-0.5">PDF or DOCX (Max 10 MB)</p>
          )}
          {extracting && (
            <p className="text-xs text-blue-600 flex items-center gap-1 justify-center mt-1 font-medium">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Extracting…
            </p>
          )}
        </div>
      </label>
    </div>
  );
}

function ScorePill({ score, label }) {
  let color = "text-rose-600 bg-rose-50 border-rose-200";
  if (score >= 75) color = "text-emerald-600 bg-emerald-50 border-emerald-200";
  else if (score >= 50) color = "text-amber-600 bg-amber-50 border-amber-200";

  return (
    <div className="text-center space-y-1">
      <div
        className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl text-2xl font-extrabold border font-display shadow-sm ${color}`}
      >
        {score != null ? Math.round(score) : "—"}
      </div>
      <p className="text-[10px] font-bold text-slate-500 font-display uppercase tracking-wider">{label}</p>
    </div>
  );
}

function DiffBadge({ diff }) {
  if (diff === 0)
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 font-display">
        <Minus className="w-3.5 h-3.5" /> No score change
      </span>
    );

  const positive = diff > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border font-display ${
        positive
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-rose-50 text-rose-700 border-rose-200"
      }`}
    >
      {positive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
      {positive ? "+" : ""}
      {Math.round(diff)} Pts Delta
    </span>
  );
}

export default function CompareResumes() {
  const [file1, setFile1] = useState(null);
  const [file2, setFile2] = useState(null);
  const [resume1Data, setResume1Data] = useState(null);
  const [resume2Data, setResume2Data] = useState(null);
  const [extracting1, setExtracting1] = useState(false);
  const [extracting2, setExtracting2] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const handleExtract = async (file, setFileState, setDataState, setExtractingState) => {
    if (!file) return;
    setFileState(file);
    setExtractingState(true);
    setError(null);
    try {
      const data = await extractText(file);
      setDataState(data);
    } catch (err) {
      setError(`Failed to extract text: ${err.message}`);
    } finally {
      setExtractingState(false);
    }
  };

  const canCompare = resume1Data && resume2Data && !extracting1 && !extracting2;

  const handleCompare = async () => {
    if (!canCompare) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await compareResumes({
        resume1: {
          resumeText: resume1Data.text,
          resumeFileName: file1.name,
          fileBase64: resume1Data.fileBase64,
          mimeType: resume1Data.mimeType,
        },
        resume2: {
          resumeText: resume2Data.text,
          resumeFileName: file2.name,
          fileBase64: resume2Data.fileBase64,
          mimeType: resume2Data.mimeType,
        },
        jobDescription,
      });
      setResult(data);
    } catch (err) {
      setError(err.message || "Comparison failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const score1 = result?.analysis1?.overallScore ?? 0;
  const score2 = result?.analysis2?.overallScore ?? 0;
  const diff = result?.comparison?.scoreDiff ?? score2 - score1;

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      <div className="space-y-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-blue-600" />
            Resume Version Comparison
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare two versions of your resume side-by-side to verify ATS score progression and improvements.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FileDropZone
            label="Version 1 (Original)"
            file={file1}
            extracting={extracting1}
            onFileSelect={(f) => handleExtract(f, setFile1, setResume1Data, setExtracting1)}
          />
          <FileDropZone
            label="Version 2 (Updated)"
            file={file2}
            extracting={extracting2}
            onFileSelect={(f) => handleExtract(f, setFile2, setResume2Data, setExtracting2)}
          />
        </div>

        {/* Target Job Description */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider font-display">
            Target Job Description <span className="text-slate-400 font-normal lowercase">(optional)</span>
          </label>
          <textarea
            rows={3}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste target job description to include skill match diff comparison…"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-800 placeholder-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Error */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Compare CTA */}
        <button
          id="compare-btn"
          onClick={handleCompare}
          disabled={!canCompare || loading}
          className="w-full py-3.5 rounded-xl font-display font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Comparing Resume Versions…</span>
            </>
          ) : (
            <>
              <GitCompare className="w-4 h-4" />
              <span>Compare Versions</span>
            </>
          )}
        </button>
      </div>

      {/* Results */}
      {result && !loading && (
        <div className="space-y-6 pt-6 border-t border-slate-200 animate-slide-up">
          <div className="saas-card rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-slate-100">
              <h3 className="font-display font-bold text-base text-slate-900">Score Comparison</h3>
              <DiffBadge diff={diff} />
            </div>

            <div className="grid grid-cols-3 items-center gap-4">
              <div className="space-y-1.5 text-center">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-display">
                  Version 1
                </p>
                <p className="text-[11px] text-slate-500 truncate max-w-[120px] mx-auto">{file1?.name}</p>
                <ScorePill score={result.analysis1?.overallScore} label="Overall Score" />
              </div>

              <div className="flex flex-col items-center justify-center gap-1">
                <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                  <ArrowRight className="w-4 h-4" />
                </div>
                <span className="text-[10px] text-slate-400 font-bold uppercase font-display">Updated To</span>
              </div>

              <div className="space-y-1.5 text-center">
                <p className="text-xs font-bold text-blue-600 uppercase tracking-wider font-display">
                  Version 2
                </p>
                <p className="text-[11px] text-blue-600 truncate max-w-[120px] mx-auto">{file2?.name}</p>
                <ScorePill score={result.analysis2?.overallScore} label="Overall Score" />
              </div>
            </div>
          </div>

          {result.comparison?.summary && (
            <div className="saas-card rounded-2xl p-5 space-y-2 border-l-4 border-l-blue-600">
              <h4 className="font-display font-bold text-xs text-blue-800 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                AI Comparison Summary
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed">{result.comparison.summary}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {result.comparison?.improvements?.length > 0 && (
              <div className="saas-card rounded-2xl p-5 space-y-2.5 border-l-4 border-l-emerald-500">
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-display font-bold text-xs uppercase tracking-wider text-emerald-800">
                    Improvements in V2 ({result.comparison.improvements.length})
                  </h4>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {result.comparison.improvements.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 p-2 rounded-lg bg-emerald-50/50 border border-emerald-100">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.comparison?.regressions?.length > 0 && (
              <div className="saas-card rounded-2xl p-5 space-y-2.5 border-l-4 border-l-rose-500">
                <div className="flex items-center gap-1.5">
                  <TrendingDown className="w-4 h-4 text-rose-600" />
                  <h4 className="font-display font-bold text-xs uppercase tracking-wider text-rose-800">
                    Regressions in V2 ({result.comparison.regressions.length})
                  </h4>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {result.comparison.regressions.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 p-2 rounded-lg bg-rose-50/50 border border-rose-100">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
