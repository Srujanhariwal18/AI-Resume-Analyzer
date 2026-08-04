const API_BASE = "http://localhost:5000/api";

/**
 * Upload resume file to extract text
 */
export async function extractText(file) {
  const formData = new FormData();
  formData.append("resume", file);

  const res = await fetch(`${API_BASE}/extract-text`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to extract text from resume.");
  }
  return data;
}

/**
 * Submit resume text & job description for analysis
 */
export async function analyzeResume({ resumeText, resumeFileName, jobDescription }) {
  const res = await fetch(`${API_BASE}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      resumeText,
      resumeFileName,
      jobDescription,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to analyze resume.");
  }
  return data;
}

/**
 * Fetch 20 most recent analysis history records
 */
export async function getHistory() {
  const res = await fetch(`${API_BASE}/history`);
  const data = await res.json().catch(() => ([]));
  if (!res.ok) {
    throw new Error(data.error || "Failed to fetch history.");
  }
  return data;
}

/**
 * Fetch single full analysis document by ID
 */
export async function getAnalysisById(id) {
  const res = await fetch(`${API_BASE}/history/${id}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to fetch analysis details.");
  }
  return data;
}
