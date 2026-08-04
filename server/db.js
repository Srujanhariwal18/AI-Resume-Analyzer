import "dotenv/config";
import mongoose from "mongoose";

let mongoMemoryServer = null;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const isProd = process.env.NODE_ENV === "production";

  if (uri && uri.trim() !== "") {
    try {
      await mongoose.connect(uri);
      console.log("✅ MongoDB connected via MONGODB_URI.");
      return;
    } catch (err) {
      console.error("❌ MongoDB URI connection failed:", err.message);
      if (isProd) {
        console.error(
          "🔴 In production, a valid MONGODB_URI is required. " +
          "Set it in your Render environment variables and ensure " +
          "your IP is whitelisted in MongoDB Atlas Network Access."
        );
        return; // Don't crash the server — endpoints needing DB will handle errors individually
      }
    }
  }

  // Fallback to in-memory MongoDB — DEVELOPMENT ONLY
  if (isProd) {
    console.warn(
      "⚠️  No MONGODB_URI set in production. History features will not persist. " +
      "Add MONGODB_URI to your Render environment variables."
    );
    return;
  }

  try {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    mongoMemoryServer = await MongoMemoryServer.create();
    const memoryUri = mongoMemoryServer.getUri();
    await mongoose.connect(memoryUri);
    console.log("✅ Standalone In-Memory MongoDB running & connected at:", memoryUri);
  } catch (err) {
    console.warn("⚠️  Could not start MongoMemoryServer:", err.message);
  }
}


export async function disconnectDB() {
  await mongoose.disconnect();
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
}
