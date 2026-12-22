const base = (import.meta.env.VITE_API_URL?.trim() || "/api").replace(
  /\/+$/,
  "",
);
export const BASE_URL = base.endsWith("/api") ? base : base + "/api";
