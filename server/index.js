import "dotenv/config";

if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
  console.error("GEMINI_API_KEY is missing — add it to server/.env and restart the server");
  process.exit(1);
}

import express from "express";
import cors from "cors";
import { connectDB } from "./db.js";
import analysisRoutes from "./routes/analysis.js";

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigin = process.env.CLIENT_URL || "http://localhost:5173";
console.log("CORS allowed origin:", allowedOrigin);
app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: "10mb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", message: "AI Resume Analyzer API is running." });
});

// Routes
app.use("/api", analysisRoutes);

// Start listening immediately, then connect to DB in the background
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

// DB connection is non-blocking — analysis endpoints that need it will handle errors individually
connectDB();
