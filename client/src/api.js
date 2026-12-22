const base = (import.meta.env.VITE_API_URL?.trim() || "/api").replace(
  /\/+$/,
  "",
);
export const BASE_URL = base.endsWith("/api") ? base : base + "/api";
let token = "";
async function request(path, body, method = body ? "POST" : "GET") {
  const headers = token ? { Authorization: "Bearer " + token } : {};
  const active = token;
  try {
    const res = await fetch(BASE_URL + path, {
      method,
      body,
      headers,
      signal: AbortSignal.timeout(100000),
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (res.status === 401 && active && active === token) {
      token = "";
      window.dispatchEvent(new Event("signed-out"));
    }
    if (!res.ok || !data)
      throw Error(
        data?.error ||
          "Server response unavailable. Check your connection or upload size.",
      );
    return data;
  } catch (e) {
    if (e.name === "TimeoutError")
      throw Error("Request timed out. Try a shorter resume.");
    if (e instanceof TypeError)
      throw Error("Could not reach the server. Please try again.");
    throw e;
  }
}
export async function signIn(register, name, password) {
  const body = new Blob([JSON.stringify({ name, password })], {
    type: "application/json",
  });
  const data = await request(register ? "/auth/register" : "/auth/login", body);
  token = data.token;
  return data.name;
}
export async function signOut() {
  try {
    await request("/auth/logout", undefined, "POST");
  } finally {
    token = "";
    window.dispatchEvent(new Event("signed-out"));
  }
}
function form(files, fields = {}) {
  const body = new FormData();
  for (const file of files) {
    if (file.size > 5242880) throw Error("Each file must be 5 MB or smaller.");
    body.append("resume", file);
  }
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  return body;
}
export const extractText = (file) => request("/extract-text", form([file]));
export const analyzeResume = ({ file, resumeText, jobs, save }) =>
  request(
    "/analyze",
    form(file ? [file] : [], {
      resumeText: file ? "" : resumeText,
      jobs: JSON.stringify(jobs),
      save,
    }),
  );
export const compareResumes = ({ file1, file2, jobDescription }) =>
  request(
    "/compare",
    form([file1, file2], {
      jobs: JSON.stringify(jobDescription.trim() ? [jobDescription] : []),
    }),
  );
export const getHistory = (before) =>
  request("/history" + (before ? "?before=" + encodeURIComponent(before) : ""));
export const getAnalysisById = (id) => request("/history/" + id);
export const deleteAnalysis = (id) =>
  request("/history/" + id, undefined, "DELETE");
export const clearAllHistory = () => request("/history", undefined, "DELETE");

export const studioRequest = (payload) =>
  request(
    "/studio",
    new Blob([JSON.stringify(payload)], { type: "application/json" }),
  );
