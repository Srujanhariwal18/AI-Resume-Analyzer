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

// Retry connection setup once. Never replay a write or an authentication failure.
export async function connectWithRetry(open) {
  try {
    return await open();
  } catch (error) {
    const transient =
      [
        "ENOTFOUND",
        "EAI_AGAIN",
        "ETIMEOUT",
        "ECONNREFUSED",
        "ESERVFAIL",
      ].includes(error.code) || error.name === "MongooseServerSelectionError";
    if (!transient || error.code === 18) throw error;
    await new Promise((resolve) => setTimeout(resolve, 500));
    return open();
  }
}

export async function connectDB(options = {}) {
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

  connectionPromise = connectWithRetry(() =>
    mongoose.connect(uri, {
      ...options,
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    }),
  )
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
