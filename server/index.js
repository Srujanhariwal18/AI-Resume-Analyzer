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

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Origin is not allowed by CORS."));
    },
  })
);
app.use(express.json({ limit: "10mb" }));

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

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  connectDatabase();
});

// Recover automatically from a temporary MongoDB/Atlas network outage.
setInterval(() => {
  if (!databaseStatus().connected) {
    connectDatabase();
  }
}, 30_000).unref();
