import "dotenv/config";
import dns from "dns";
dns.setDefaultResultOrder("ipv4first");
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {
  console.warn("Could not set custom DNS servers:", e.message);
}
import mongoose from "mongoose";

let connectionPromise = null;
let mongoMemoryServer = null;

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export function databaseStatus() {
  return {
    connected: isDatabaseConnected(),
    state: mongoose.connection.readyState,
    database: mongoose.connection.name || null,
  };
}

export async function connectDB() {
  if (isDatabaseConnected()) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const uri = process.env.MONGODB_URI?.trim();
  const isProd = process.env.NODE_ENV === "production";

  mongoose.set("strictQuery", true);

  if (uri) {
    try {
      connectionPromise = mongoose
        .connect(uri, {
          serverSelectionTimeoutMS: 10_000,
          connectTimeoutMS: 10_000,
        })
        .then((connection) => {
          console.log(`✅ MongoDB connected to ${connection.connection.host}/${connection.connection.name}`);
          return connection;
        });

      return await connectionPromise;
    } catch (error) {
      connectionPromise = null;
      if (isProd) {
        throw new Error(`MongoDB connection failed: ${error.message}`);
      }
      console.warn(`⚠️ MongoDB Atlas connection failed (${error.message}). Falling back to In-Memory MongoDB for local development...`);
    }
  }

  if (isProd) {
    throw new Error("MONGODB_URI is required in production. Add a valid MongoDB connection string to your environment variables.");
  }

  try {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    mongoMemoryServer = await MongoMemoryServer.create();
    const memoryUri = mongoMemoryServer.getUri();
    connectionPromise = mongoose.connect(memoryUri).then((connection) => {
      console.log(`✅ Standalone In-Memory MongoDB running & connected at: ${memoryUri}`);
      return connection;
    });
    return await connectionPromise;
  } catch (memErr) {
    connectionPromise = null;
    throw new Error(`Failed to initialize MongoDB: ${memErr.message}`);
  }
}

export async function disconnectDB() {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
    mongoMemoryServer = null;
  }
}
