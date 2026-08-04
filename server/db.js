import "dotenv/config";
import mongoose from "mongoose";

let mongoMemoryServer = null;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (uri && uri.trim() !== "") {
    try {
      await mongoose.connect(uri);
      console.log("✅ MongoDB connected via MONGODB_URI.");
      return;
    } catch (err) {
      console.error("❌ MongoDB URI connection failed:", err.message);
    }
  }

  // Fallback / Auto-start in-memory MongoDB daemon for zero-config local demo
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
