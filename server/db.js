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

export function ensureDatabase() {
  if (isDatabaseConnected()) {
    return;
  }

  const error = new Error(
    "Database is unavailable. Verify MONGODB_URI and MongoDB Atlas Network Access, then restart the server."
  );
  error.statusCode = 503;
  throw error;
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
      "MONGODB_URI is required. Add a valid MongoDB connection string to the server environment."
    );
  }

  mongoose.set("strictQuery", true);

  connectionPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    })
    .then((connection) => {
      console.log(
        `MongoDB connected to ${connection.connection.host}/${connection.connection.name}`
      );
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
