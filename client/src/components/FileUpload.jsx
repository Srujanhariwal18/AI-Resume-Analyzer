import { useState } from "react";
import { UploadCloud, FileText, CheckCircle2, X } from "lucide-react";

export default function FileUpload({ file, onFileSelect, onFileRemove }) {
  const [dragOver, setDragOver] = useState(false);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (selected && onFileSelect) {
      onFileSelect(selected);
      e.target.value = "";
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped && onFileSelect) {
      onFileSelect(dropped);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const isPdf = file?.name?.toLowerCase().endsWith(".pdf");
  const isDocx = file?.name?.toLowerCase().endsWith(".docx");

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`rounded-2xl p-5 sm:p-6 transition-all duration-200 cursor-pointer h-full flex flex-col justify-center ${
        dragOver
          ? "border-2 border-dashed border-blue-500 bg-blue-50/50 shadow-sm"
          : "border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50/50 hover:bg-white"
      }`}
    >
      <input
        id="resume-file-input"
        type="file"
        accept=".pdf,.docx"
        className="hidden"
        onChange={handleFileChange}
      />

      <label
        htmlFor="resume-file-input"
        className="cursor-pointer block w-full"
      >
        {file ? (
          <div className="flex items-center justify-between gap-3 p-3 bg-white rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isPdf
                    ? "bg-rose-50 text-rose-600 border border-rose-100"
                    : "bg-blue-50 text-blue-600 border border-blue-100"
                }`}
              >
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-800 font-display truncate max-w-[140px] sm:max-w-[200px]">
                    {file.name}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-slate-100 text-slate-600">
                    {isPdf ? "PDF" : isDocx ? "DOCX" : "DOC"}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 mt-0.5">
                  <CheckCircle2 className="w-3 h-3" />{" "}
                  {formatFileSize(file.size)} · Ready
                </p>
              </div>
            </div>

            <span className="px-2.5 py-1 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors shrink-0">
              Change
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 font-display">
                  Drop your resume here
                </p>
                <p className="text-xs text-slate-400 mt-0.5 font-medium">
                  PDF or DOCX · up to 5 MB
                </p>
              </div>
            </div>

            <span className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 shadow-sm transition-colors shrink-0">
              Browse
            </span>
          </div>
        )}
      </label>
      {file && (
        <button
          type="button"
          className="mt-3 text-xs text-blue-700"
          onClick={onFileRemove}
        >
          Remove file
        </button>
      )}
    </div>
  );
}
