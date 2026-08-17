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
  if (!uri) {
    throw new Error("MONGODB_URI is required. Add a valid MongoDB connection string to server/.env.");
  }

  mongoose.set("strictQuery", true);

  connectionPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    })
    .then((connection) => {
      console.log(`✅ MongoDB connected to ${connection.connection.host}/${connection.connection.name}`);
      return connection;
    })
    .catch((error) => {
      connectionPromise = null;
      throw new Error(`MongoDB connection failed: ${error.message}`);
    });

  return connectionPromise;
}

export async function disconnectDB() {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
