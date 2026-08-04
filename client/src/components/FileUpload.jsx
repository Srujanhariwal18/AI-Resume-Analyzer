import { useState } from "react";
import { UploadCloud, FileText } from "lucide-react";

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
      className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors cursor-pointer ${
        dragOver
          ? "border-indigo-500 bg-indigo-500/10"
          : "border-gray-700 hover:border-gray-600 bg-gray-900/50"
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
          <>
            <FileText className="w-10 h-10 text-indigo-400" />
            <span className="text-sm font-medium text-gray-200">{file.name}</span>
            <span className="text-xs text-gray-500">Click to change file</span>
          </>
        ) : (
          <>
            <UploadCloud className="w-10 h-10 text-gray-500" />
            <span className="text-sm text-gray-400">
              <span className="text-indigo-400 font-medium">Click to upload</span> or drag and drop
            </span>
            <span className="text-xs text-gray-600">PDF or DOCX</span>
          </>
        )}
      </label>
    </div>
  );
}
