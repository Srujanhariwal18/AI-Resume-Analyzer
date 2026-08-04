import { useState } from "react";
import { UploadCloud, FileText, CheckCircle2, X } from "lucide-react";

export default function FileUpload({ file, onFileSelect }) {
  const [dragOver, setDragOver] = useState(false);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (selected && onFileSelect) {
      onFileSelect(selected);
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

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`glass-card rounded-2xl p-8 text-center transition-all duration-300 relative cursor-pointer group ${
        dragOver
          ? "border-2 border-dashed border-violet-500 bg-violet-500/10 shadow-lg shadow-violet-500/10 scale-[1.01]"
          : "border-2 border-dashed border-navy-700 hover:border-violet-500/50 hover:shadow-xl hover:shadow-violet-950/20"
      }`}
    >
      <input
        id="resume-file-input"
        type="file"
        accept=".pdf,.docx"
        className="hidden"
        onChange={handleFileChange}
      />
      <label htmlFor="resume-file-input" className="cursor-pointer flex flex-col items-center gap-3">
        {file ? (
          <div className="flex flex-col items-center gap-2 animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-400 group-hover:scale-110 transition-transform duration-300">
              <FileText className="w-7 h-7" />
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-semibold text-gray-100 font-display">{file.name}</span>
            </div>
            <span className="text-xs text-violet-400 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/20">
              Click or drop to replace file
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-navy-800/80 border border-navy-700 flex items-center justify-center text-gray-400 group-hover:text-violet-400 group-hover:border-violet-500/40 group-hover:scale-110 transition-all duration-300">
              <UploadCloud className="w-7 h-7" />
            </div>
            <div>
              <span className="text-sm font-medium text-gray-300">
                <span className="text-violet-400 font-semibold hover:underline">Click to upload</span> or drag and drop
              </span>
              <p className="text-xs text-gray-500 mt-1">PDF or DOCX (up to 5 MB)</p>
            </div>
          </div>
        )}
      </label>
    </div>
  );
}
