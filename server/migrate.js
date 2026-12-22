import "dotenv/config";
import { connectDB } from "./db.js";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";

// Keep legacy resumes separate until an administrator can establish ownership.
export async function quarantine(db, apply = false) {
  const active = db.collection("analyses");
  const legacy = { owner: null };
  const pending = await active.countDocuments(legacy);
  if (!apply || !pending) return { pending, moved: 0 };
  const archive = db.collection("legacy_resume_quarantine");
  const client = db.client;
  let moved = 0;
  for await (const item of active.find(legacy, { projection: { _id: 1 } })) {
    const session = client.startSession();
    try {
      const changed = await session.withTransaction(async () => {
        const row = await active.findOne(
          { _id: item._id, ...legacy },
          { session },
        );
        if (!row) return false;
        await archive.insertOne(row, { session });
        const result = await active.deleteOne(
          { _id: item._id, ...legacy },
          { session },
        );
        if (result.deletedCount !== 1) throw Error("Concurrent change");
        return true;
      });
      if (changed) moved++;
    } finally {
      await session.endSession();
    }
  }
  return { pending: await active.countDocuments(legacy), moved };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    await connectDB({
      autoIndex: false,
      autoCreate: false,
      serverSelectionTimeoutMS: 10000,
    });
    console.log(
      await quarantine(
        mongoose.connection.db,
        process.argv.includes("--apply"),
      ),
    );
  } catch (e) {
    console.error("Migration failed", e.code || e.name);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
