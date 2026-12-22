import test from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { quarantine } from "./migrate.js";
test("quarantine is transactional, repeatable and leaves owned data intact", async () => {
  const replica = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  try {
    await mongoose.connect(replica.getUri());
    const db = mongoose.connection.db;
    const c = db.collection("analyses");
    await c.insertMany([
      { _id: 1, resumeText: "synthetic" },
      { _id: 2, owner: "alice" },
    ]);
    assert.equal((await quarantine(db)).pending, 1);
    assert.equal(await c.countDocuments(), 2);
    assert.deepEqual(await quarantine(db, true), { pending: 0, moved: 1 });
    assert.equal((await quarantine(db, true)).moved, 0);
    assert.equal((await c.findOne()).owner, "alice");
    assert.equal(
      (await db.collection("legacy_resume_quarantine").findOne()).resumeText,
      "synthetic",
    );
  } finally {
    await mongoose.disconnect();
    await replica.stop();
  }
});
