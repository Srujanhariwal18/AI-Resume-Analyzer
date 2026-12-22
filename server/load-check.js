import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { disconnectDB } from "./db.js";
import assert from "node:assert/strict";
process.env.NODE_ENV = "test";
process.env.ACCOUNTS_ENABLED = "true";
process.env.GEMINI_API_KEY = "synthetic";
process.env.GEMINI_MODEL = "synthetic";
const db = await MongoMemoryServer.create();
try {
  process.env.MONGODB_URI = db.getUri();
  const { default: app } = await import("./index.js");
  const api = request(app);
  global.fetch = async () =>
    Response.json({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  strengths: [],
                  atsWarnings: [],
                  formattingIssues: [],
                  jobMatches: [],
                  bulletImprovements: [],
                }),
              },
            ],
          },
        },
      ],
    });
  const { body } = await api
    .post("/api/auth/register")
    .send({ name: "benchmark", password: "synthetic fixture" })
    .expect(200);
  const auth = "Bearer " + body.token;
  for (const [name, count, batch, make] of [
    [
      "analysis",
      8,
      8,
      (i) =>
        api
          .post("/api/analyze")
          .send({ resumeText: "Skills React " + i, save: "true" }),
    ],
    ["history", 60, 12, () => api.get("/api/history")],
  ]) {
    const durations = [];
    const started = performance.now();
    for (let i = 0; i < count; i += batch)
      await Promise.all(
        Array.from({ length: batch }, async (_, j) => {
          const t = performance.now();
          const result = await make(i + j)
            .set("Authorization", auth)
            .expect(200);
          if (name === "history") assert.equal(result.body.items.length, 8);
          durations.push(performance.now() - t);
        }),
      );
    durations.sort((a, b) => a - b);
    console.log({
      name,
      count,
      batch,
      p95ms: Math.round(durations[Math.ceil(0.95 * count) - 1]),
      requestsPerSecond: Math.round(
        (count * 1000) / (performance.now() - started),
      ),
    });
  }
} finally {
  await disconnectDB();
  await db.stop();
}
