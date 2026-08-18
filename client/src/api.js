const BASE_URL =
  import.meta.env.VITE_API_URL &&
  !import.meta.env.VITE_API_URL.includes("your-backend-url.onrender.com")
    ? import.meta.env.VITE_API_URL
    : "/api";

/**
 * Upload resume file to extract text and details (including base64 for multimodal PDF analysis)
 */
export async function extractText(file) {
  const formData = new FormData();
  formData.append("resume", file);

  const res = await fetch(`${BASE_URL}/extract-text`, {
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
 * Submit resume text & job description(s) for analysis
 */
export async function analyzeResume({
  resumeText,
  resumeFileName,
  jobDescription,
  jobDescriptions,
  fileBase64,
  mimeType,
}) {
  const res = await fetch(`${BASE_URL}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      resumeText,
      resumeFileName,
      jobDescription,
      jobDescriptions,
      fileBase64,
      mimeType,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to analyze resume.");
  }
  return data;
}

/**
 * Submit two resume versions for side-by-side comparison
 */
export async function compareResumes({ resume1, resume2, jobDescription }) {
  const res = await fetch(`${BASE_URL}/compare`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      resume1,
      resume2,
      jobDescription,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to compare resume versions.");
  }
  return data;
}

/**
 * Fetch 20 most recent analysis history records
 */
export async function getHistory() {
  const res = await fetch(`${BASE_URL}/history`);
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
  const res = await fetch(`${BASE_URL}/history/${id}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to fetch analysis details.");
  }
  return data;
}
