import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB, databaseStatus } from "./db.js";
import analysisRoutes from "./routes/analysis.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*") || origin.endsWith(".vercel.app")) {
      return callback(null, true);
    }
    return callback(new Error("Origin is not allowed by CORS."));
  },
}));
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

app.get("/api/health", (_req, res) => {
  const database = databaseStatus();
  res.status(database.connected ? 200 : 503).json({
    status: database.connected ? "ok" : "degraded",
    database,
  });
});

app.use("/api", analysisRoutes);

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

