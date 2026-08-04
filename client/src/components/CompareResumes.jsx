import { useState } from "react";
import { extractText, compareResumes } from "../api";
import { GitCompare, Loader2, UploadCloud, FileText, CheckCircle2, TrendingUp, TrendingDown, Minus, AlertCircle, ArrowRight } from "lucide-react";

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
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`glass-card rounded-2xl p-6 text-center relative cursor-pointer transition-all duration-300 ${
        dragOver
          ? "border-2 border-dashed border-violet-500 bg-violet-500/10 scale-[1.01]"
          : "border-2 border-dashed border-navy-700 hover:border-violet-500/40"
      }`}
    >
      <input id={id} type="file" accept=".pdf,.docx" className="hidden" onChange={handleChange} />
      <label htmlFor={id} className="cursor-pointer flex flex-col items-center gap-2">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300 ${
          file ? "bg-violet-500/10 border border-violet-500/30 text-violet-400" : "bg-navy-800 text-gray-400"
        }`}>
          {file ? <FileText className="w-5 h-5" /> : <UploadCloud className="w-5 h-5" />}
        </div>
        <div>
          <p className="text-xs font-semibold text-gray-300 font-display">{label}</p>
          {file ? (
            <div className="flex items-center gap-1 justify-center mt-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span className="text-[11px] text-emerald-400 font-medium truncate max-w-[140px]">{file.name}</span>
            </div>
          ) : (
            <p className="text-[11px] text-gray-500 mt-0.5">PDF or DOCX (up to 5 MB)</p>
          )}
          {extracting && (
            <p className="text-[11px] text-violet-400 flex items-center gap-1 justify-center mt-1">
              <Loader2 className="w-3 h-3 animate-spin" /> Extracting…
            </p>
          )}
        </div>
      </label>
    </div>
  );
}

function ScorePill({ score, label }) {
  let color = "text-rose-400 bg-rose-500/10 border-rose-500/30";
  if (score >= 75) color = "text-emerald-400 bg-emerald-500/10 border-emerald-500/30";
  else if (score >= 50) color = "text-amber-400 bg-amber-500/10 border-amber-500/30";
  return (
    <div className="text-center">
      <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl text-2xl font-extrabold border font-display ${color}`}>
        {score}
      </div>
      <p className="text-[10px] text-gray-500 mt-1 font-display">{label}</p>
    </div>
  );
}

function DiffBadge({ diff }) {
  if (diff === 0) return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-gray-800 text-gray-400 border border-gray-700">
      <Minus className="w-3 h-3" /> No change
    </span>
  );
  const positive = diff > 0;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
      positive
        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
        : "bg-rose-500/10 text-rose-400 border-rose-500/30"
    }`}>
      {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {positive ? "+" : ""}{diff} pts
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
      setError(`Failed to read file: ${err.message}`);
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
      setTimeout(() => window.scrollTo({ top: 600, behavior: "smooth" }), 100);
    } catch (err) {
      setError(err.message || "Comparison failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Upload Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <GitCompare className="w-5 h-5 text-violet-400" />
          <h2 className="font-display font-bold text-xl text-white">Compare Resume Versions</h2>
        </div>
        <p className="text-xs text-gray-400 leading-relaxed">
          Upload two versions of your resume to see a side-by-side score comparison and a detailed diff showing what improved or regressed.
        </p>

        <div className="grid grid-cols-2 gap-4">
          <FileDropZone
            label="Version 1 (Original)"
            file={file1}
            extracting={extracting1}
            onFileSelect={(f) => handleExtract(f, setFile1, setResume1Data, setExtracting1)}
          />
          <div className="flex items-center justify-center">
            <ArrowRight className="w-6 h-6 text-gray-600" />
          </div>
          <FileDropZone
            label="Version 2 (Updated)"
            file={file2}
            extracting={extracting2}
            onFileSelect={(f) => handleExtract(f, setFile2, setResume2Data, setExtracting2)}
          />
        </div>

        {/* Optional Job Description */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider font-display">
            Target Job Description{" "}
            <span className="text-gray-500 font-normal lowercase">(optional)</span>
          </label>
          <div className="glass-card rounded-2xl p-1">
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste target job description to include skill match comparison…"
              className="w-full bg-transparent border-0 px-4 py-3 text-sm text-gray-200 placeholder-gray-600 resize-none focus:outline-none focus:ring-0 leading-relaxed"
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Compare Button */}
        <button
          id="compare-btn"
          onClick={handleCompare}
          disabled={!canCompare || loading}
          className="w-full py-4 rounded-2xl font-display font-bold text-sm bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2.5 shadow-xl shadow-violet-600/25"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Comparing versions with Gemini AI…</span>
            </>
          ) : (
            <>
              <GitCompare className="w-5 h-5" />
              <span>Compare Resume Versions</span>
            </>
          )}
        </button>
      </div>

      {/* Results */}
      {result && !loading && (
        <div className="space-y-8 pt-6 border-t border-navy-800/80 animate-slide-up">
          {/* Score Comparison Header */}
          <div className="glass-card rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h3 className="font-display font-bold text-lg text-white">Side-by-Side Score Comparison</h3>
              <DiffBadge diff={result.comparison?.scoreDiff ?? (result.analysis2?.overallScore - result.analysis1?.overallScore)} />
            </div>

            <div className="grid grid-cols-3 items-center gap-4">
              {/* V1 */}
              <div className="space-y-3 text-center">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider font-display">
                  Version 1
                </p>
                <p className="text-[10px] text-gray-500 truncate">{file1?.name}</p>
                <ScorePill score={result.analysis1?.overallScore} label="Overall" />
                {result.analysis1?.jobMatch && (
                  <ScorePill score={result.analysis1.jobMatch.matchScore} label="Job Match" />
                )}
              </div>

              {/* Center Arrow */}
              <div className="flex flex-col items-center gap-1">
                <ArrowRight className="w-6 h-6 text-violet-500" />
                <span className="text-[10px] text-gray-500 font-display">Updated to</span>
              </div>

              {/* V2 */}
              <div className="space-y-3 text-center">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider font-display">
                  Version 2
                </p>
                <p className="text-[10px] text-gray-500 truncate">{file2?.name}</p>
                <ScorePill score={result.analysis2?.overallScore} label="Overall" />
                {result.analysis2?.jobMatch && (
                  <ScorePill score={result.analysis2.jobMatch.matchScore} label="Job Match" />
                )}
              </div>
            </div>
          </div>

          {/* Summary */}
          {result.comparison?.summary && (
            <div className="glass-card rounded-2xl p-5 space-y-2">
              <h4 className="font-display font-bold text-sm text-violet-300 uppercase tracking-wider">
                AI Comparison Summary
              </h4>
              <p className="text-sm text-gray-300 leading-relaxed">{result.comparison.summary}</p>
            </div>
          )}

          {/* Improvements & Regressions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {result.comparison?.improvements?.length > 0 && (
              <div className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <h4 className="font-display font-bold text-sm text-emerald-400">
                    Improvements in V2 ({result.comparison.improvements.length})
                  </h4>
                </div>
                <ul className="space-y-2">
                  {result.comparison.improvements.map((item, i) => (
                    <li key={i} className="flex gap-2 text-xs text-gray-300 leading-relaxed">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.comparison?.regressions?.length > 0 && (
              <div className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-rose-400" />
                  <h4 className="font-display font-bold text-sm text-rose-400">
                    Regressions in V2 ({result.comparison.regressions.length})
                  </h4>
                </div>
                <ul className="space-y-2">
                  {result.comparison.regressions.map((item, i) => (
                    <li key={i} className="flex gap-2 text-xs text-gray-300 leading-relaxed">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400 flex-shrink-0 mt-0.5" />
                      {item}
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
