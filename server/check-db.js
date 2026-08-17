import "dotenv/config";
import mongoose from "mongoose";
import { connectDB, disconnectDB } from "./db.js";

async function checkDatabase() {
  try {
    await connectDB();
    await mongoose.connection.db.admin().command({ ping: 1 });
    console.log("MongoDB connection check passed.");
    console.log(`Database: ${mongoose.connection.name}`);
  } catch (error) {
    console.error(`MongoDB connection check failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

checkDatabase();
