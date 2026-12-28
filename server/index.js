import chat from "./chat.js";
import "dotenv/config";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import multer from "multer";
import { ZodError } from "zod";
import { randomUUID } from "node:crypto";
import { connectDB } from "./db.js";
import { auth, limit } from "./security.js";
import sync from "./sync.js";
import analysis from "./routes/analysis.js";

const app = express();
if (process.env.TRUST_PROXY_HOPS)
  app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS));
else if (process.env.RENDER === "true") app.set("trust proxy", 1);
const origins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""));
if (process.env.NODE_ENV !== "development") {
  origins.push("https://ai-resume-analyzer-delta-six.vercel.app");
}
app.use(
  helmet(),
  cors({ origin: origins, methods: ["GET", "POST", "DELETE"] }),
);
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  const id = randomUUID(),
    start = Date.now();
  res.set("X-Request-Id", id);
  if (process.env.NODE_ENV === "production")
    res.on("finish", () =>
      console.log(
        JSON.stringify({
          id,
          method: req.method,
          route: req.route?.path,
          status: res.statusCode,
          ms: Date.now() - start,
        }),
      ),
    );
  next();
});
if (process.env.NODE_ENV === "production")
  app.use(
    express.static(fileURLToPath(new URL("../client/dist/", import.meta.url))),
  );
app.get("/", (_, res) => res.json({ service: "CareerLens" }));
app.get(["/health", "/api/health"], async (_, res) => {
  try {
    const connection = await connectDB();
    await connection.db.command({ ping: 1 });
    res.json({ status: "ready", mode: "rules", sync: "encrypted-v1" });
  } catch {
    res.status(503).json({ status: "degraded", component: "database" });
  }
});
app.use("/api", limit(90), express.json({ limit: "512kb" }));
if (process.env.NODE_ENV === "test" && process.env.ACCOUNTS_ENABLED === "true")
  app.use("/api/auth", auth);
app.use("/api/chat", chat);
app.use("/api/sync", sync);
app.use("/api", analysis);
app.use((_, res) => res.status(404).json({ error: "Route not found." }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.publicStatus || 500,
    message = err.publicStatus
      ? err.message
      : "Request failed. Please try again.";
  if (err instanceof ZodError || err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid input. Check the fields and their lengths.";
  }
  if (err instanceof multer.MulterError) {
    status = 400;
    message = "Invalid upload.";
  }
  if (err.code === "LIMIT_FILE_SIZE" || err.type === "entity.too.large") {
    status = 413;
    message = "Request too large. Each file must be at most 5 MB.";
  }
  if (status >= 500)
    console.error(
      JSON.stringify({ id: res.get("X-Request-Id"), status, type: err.name }),
    );
  if (
    status === 429 &&
    err.retryAfter &&
    req.originalUrl.split("?")[0] === "/api/chat"
  ) {
    res.set("Retry-After", String(err.retryAfter));
    return res
      .status(429)
      .json({ error: message, code: "chat_daily", retryAfter: err.retryAfter });
  }
  res.status(status).json({ error: message });
});
if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
  const server = app.listen(Number(process.env.PORT) || 5000);
  server.requestTimeout = 30000;
}
export default app;
