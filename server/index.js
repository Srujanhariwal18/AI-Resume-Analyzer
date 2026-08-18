import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB, databaseStatus } from "./db.js";
import analysisRoutes from "./routes/analysis.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Enable CORS for all origins with full method and header support
app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
  })
);
app.options("*", cors());

app.use(express.json({ limit: "10mb" }));

// Middleware to ensure DB connection is ready
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("Database connection failed during request:", err.message);
    next(err);
  }
});

// Root ping endpoint
app.get("/", (_req, res) => {
  const database = databaseStatus();
  res.json({
    status: "ok",
    message: "AI Resume Analyzer Backend API is running.",
    database,
  });
});

// Health check endpoints
app.get("/health", (_req, res) => {
  const database = databaseStatus();
  res.status(database.connected ? 200 : 503).json({
    status: database.connected ? "ok" : "degraded",
    database,
  });
});

app.get("/api/health", (_req, res) => {
  const database = databaseStatus();
  res.status(database.connected ? 200 : 503).json({
    status: database.connected ? "ok" : "degraded",
    database,
  });
});

// Mount API routes
app.use("/api", analysisRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler (always returns JSON with CORS)
app.use((err, _req, res, _next) => {
  console.error("Server Error:", err);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    error: err.message || "An unexpected server error occurred.",
  });
});

async function connectDatabase() {
  try {
    await connectDB();
  } catch (error) {
    console.error(`MongoDB unavailable: ${error.message}`);
  }
}

// Recover automatically from a temporary network outage.
setInterval(() => {
  if (!databaseStatus().connected) {
    connectDatabase();
  }
}, 30_000).unref();

if (!process.env.VERCEL) {
  async function start() {
    try {
      await connectDB();
      console.log("Database connected successfully.");
    } catch (error) {
      console.error(`Initial database connection pending/failed: ${error.message}`);
    }
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  }
  start();
}

export default app;

