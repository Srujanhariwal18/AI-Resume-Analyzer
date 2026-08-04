import { useState } from "react";
import { Sparkles, Loader2, AlertCircle } from "lucide-react";
import FileUpload from "./components/FileUpload";
import ScoreCard from "./components/ScoreCard";
import FeedbackList from "./components/FeedbackList";
import SkillChips from "./components/SkillChips";
import BulletRewrites from "./components/BulletRewrites";
import History from "./components/History";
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
      setError("Please upload a valid resume file first.");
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
      window.scrollTo({ top: 300, behavior: "smooth" });
    } catch (err) {
      setError(err.message || "Failed to fetch analysis details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-indigo-400" />
            <h1 className="text-xl font-bold tracking-tight">AI Resume Analyzer</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center px-4 py-10">
        <div className="w-full max-w-3xl space-y-8">
          
          {/* Hero Section */}
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">
              Optimize Your Resume for ATS & Hiring Managers
            </h2>
            <p className="text-gray-400 text-sm max-w-xl mx-auto">
              Upload a PDF or DOCX resume, optionally add a target job description, and receive AI-powered feedback on structure, formatting, bullet rewrites, and skill matching.
            </p>
          </div>

          {/* Error Message Display */}
          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Upload Component */}
          <div className="space-y-1">
            <FileUpload file={file} onFileSelect={handleFileSelect} />
            {extracting && (
              <p className="text-xs text-indigo-400 flex items-center gap-1.5 justify-center mt-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Extracting resume text...
              </p>
            )}
          </div>

          {/* Job Description Textarea */}
          <div className="space-y-2">
            <label htmlFor="job-desc" className="block text-sm font-medium text-gray-300">
              Job Description{" "}
              <span className="text-gray-500 font-normal">(optional — for semantic skill matching)</span>
            </label>
            <textarea
              id="job-desc"
              rows={4}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the target job description here to check keyword & skill alignment..."
              className="w-full rounded-xl bg-gray-900 border border-gray-700 px-4 py-3 text-sm text-gray-200 placeholder-gray-600 resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            />
          </div>

          {/* Analyze Button */}
          <button
            id="analyze-btn"
            onClick={handleAnalyze}
            disabled={!file || !resumeText || loading || extracting}
            className="w-full py-3.5 rounded-xl font-semibold text-sm bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Resume with AI...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Analyze Resume
              </>
            )}
          </button>

          {/* Analysis Results View */}
          {result && (
            <div className="space-y-6 pt-4 border-t border-gray-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-100">Analysis Results</h3>
                <span className="text-xs text-gray-500">File: {result.resumeFileName}</span>
              </div>

              {/* Primary Score Cards */}
              <div className={`grid gap-4 ${result.jobMatch ? "grid-cols-2" : "grid-cols-1"}`}>
                <ScoreCard label="Overall Score" score={result.overallScore} />
                {result.jobMatch && (
                  <ScoreCard label="Job Match Score" score={result.jobMatch.matchScore} />
                )}
              </div>

              {/* Detailed Job Match Scores & Skill Badges */}
              {result.jobMatch && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <ScoreCard label="Hard Skills" score={result.jobMatch.hardSkillsScore} />
                    <ScoreCard label="Soft Skills" score={result.jobMatch.softSkillsScore} />
                    <ScoreCard label="Experience" score={result.jobMatch.experienceScore} />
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

              {/* Bullet Improvements */}
              <BulletRewrites bulletImprovements={result.bulletImprovements} />
            </div>
          )}

          {/* History Section */}
          <div className="pt-6 border-t border-gray-800">
            <History onSelect={handleHistorySelect} refreshTrigger={historyKey} />
          </div>

        </div>
      </main>
    </div>
  );
}
