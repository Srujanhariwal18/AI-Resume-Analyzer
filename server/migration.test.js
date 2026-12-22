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

test("connection retries transient DNS errors once and leaves auth failures alone", async () => {
  const { connectWithRetry } = await import("./db.js");
  let calls = 0;
  const offline = () => {
    calls++;
    throw Object.assign(Error(), { code: "ENOTFOUND" });
  };
  assert.equal(
    await connectWithRetry(() => (calls === 0 ? offline() : "connected")),
    "connected",
  );
  calls = 0;
  await assert.rejects(connectWithRetry(offline), { code: "ENOTFOUND" });
  assert.equal(calls, 2);
  calls = 0;
  await assert.rejects(
    connectWithRetry(() => {
      calls++;
      throw Object.assign(Error(), { code: 18 });
    }),
    { code: 18 },
  );
  assert.equal(calls, 1);
});
