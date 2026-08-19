function getBaseUrl() {
  const envUrl = import.meta.env?.VITE_API_URL?.trim();

  // If not configured or default placeholder, fallback to relative /api
  if (!envUrl || envUrl.includes("your-backend-url.onrender.com")) {
    return "/api";
  }

  // Remove trailing slashes
  let cleanUrl = envUrl.replace(/\/+$/, "");

  // Auto-append /api if missing
  if (!cleanUrl.endsWith("/api")) {
    cleanUrl = `${cleanUrl}/api`;
  }

  return cleanUrl;
}

export const BASE_URL = getBaseUrl();

/**
 * Helper to execute fetch with network error and cold-start detection
 */
async function safeFetch(endpoint, options = {}, timeoutMs = 100_000) {
  const url = `${BASE_URL}${endpoint}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const data = res.status === 204 ? null : await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data?.error || `Server responded with status ${res.status}`);
    }
    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("The analysis took too long. Please try a shorter resume or job description.");
    }
    if (err.name === "TypeError" && err.message.toLowerCase().includes("fetch")) {
      throw new Error(
        "Unable to connect to the backend server. If using Render free tier, the backend may take ~50s to wake up from cold sleep. Please wait a few seconds and try again."
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Upload resume file to extract text and details (including base64 for multimodal PDF analysis)
 */
export async function extractText(file) {
  const formData = new FormData();
  formData.append("resume", file);

  return safeFetch("/extract-text", {
    method: "POST",
    body: formData,
  });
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
  return safeFetch("/analyze", {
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
}

/**
 * Submit two resume versions for side-by-side comparison
 */
export async function compareResumes({ resume1, resume2, jobDescription }) {
  return safeFetch("/compare", {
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
}

/**
 * Fetch 20 most recent analysis history records
 */
export async function getHistory() {
  const data = await safeFetch("/history");
  return Array.isArray(data) ? data : [];
}

/**
 * Fetch single full analysis document by ID
 */
export async function getAnalysisById(id) {
  return safeFetch(`/history/${id}`);
}

/**
 * Delete a single analysis history record by ID
 */
export async function deleteAnalysis(id) {
  return safeFetch(`/history/${id}`, {
    method: "DELETE",
  });
}

/**
 * Clear all analysis history records
 */
export async function clearAllHistory() {
  return safeFetch("/history", {
    method: "DELETE",
  });
}


