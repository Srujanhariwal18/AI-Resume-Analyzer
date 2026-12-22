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
    throw new Error(
      "MONGODB_URI is required. Add a valid MongoDB connection string to the server environment.",
    );
  }

  mongoose.set("strictQuery", true);

  connectionPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    })
    .then(() => mongoose.connection)
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
}

export async function disconnectDB() {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
