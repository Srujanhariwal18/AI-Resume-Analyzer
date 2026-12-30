import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { score, compare } from "./scoring.js";
import { disconnectDB } from "./db.js";
import Analysis from "./models/Analysis.js";
import { jsPDF } from "../client/node_modules/jspdf/dist/jspdf.node.min.js";
import JSZip from "jszip";
process.env.NODE_ENV = "test";
process.env.ACCOUNTS_ENABLED = "true";
const { default: app } = await import("./index.js");
let db,
  a,
  b,
  externalCalls = 0;
app.set("trust proxy", "loopback");
const api = request(app);
const nativeFetch = global.fetch;
before(async () => {
  db = await MongoMemoryServer.create();
  process.env.MONGODB_URI = db.getUri();
  global.fetch = async () => {
    externalCalls++;
    throw Error("unexpected outbound request");
  };
  async function register(name) {
    const r = await api
      .post("/api/auth/register")
      .send({ name, password: "long test password" })
      .expect(200);
    return "Bearer " + r.body.token;
  }
  a = await register("alice");
  b = await register("bob");
});
after(async () => {
  global.fetch = nativeFetch;
  await disconnectDB();
  await db?.stop();
  assert.equal(externalCalls, 0);
});
const post = (name = "analyze") =>
  api.post("/api/" + name).set("Authorization", a);
const history = (token, method = "get", id = "") =>
  api[method]("/api/history" + id).set("Authorization", token);
test("private by default and isolated opt-in reports", async () => {
  await api.get("/api/history").expect(401);
  const form = { resumeText: "Built tools" };
  const r = await post().send(form).expect(200);
  assert.equal(r.body.bulletImprovements.length, 0);
  assert.equal(await Analysis.countDocuments(), 0);
  const saved = await post()
    .send({ ...form, save: "true" })
    .expect(200);
  const id = "/" + saved.body._id;
  assert.equal(
    (await post().send({ ...form, save: "true" })).body.cached,
    true,
  );
  assert.equal((await history(b)).body.items.length, 0);
  await history(b, "get", id).expect(404);
  await history(b, "delete", id).expect(404);
  await history(b, "delete").expect(204);
  await history(a, "get", id).expect(200);
  await history(a, "delete", id).expect(204);
});
test("invalid or oversized inputs", async () => {
  await post().send({ resumeText: " " }).expect(400);
  await post()
    .send({ resumeText: "test", jobs: '["a","b","c","d"]' })
    .expect(400);
  await post().attach("resume", Buffer.from("bad"), "wrong.pdf").expect(400);
  await post().attach("resume", Buffer.alloc(5242881), "huge.pdf").expect(413);
});
function pdf(text) {
  const d = new jsPDF();
  if (text) d.text(text, 10, 20);
  return Buffer.from(d.output("arraybuffer"));
}
test("image-only files request readable text", async () => {
  await post().attach("resume", pdf(""), "scan.pdf").expect(422);
  await post("extract-text").attach("resume", pdf(""), "scan.pdf").expect(422);
});
test("two 5 MB PDFs and actual line changes", async () => {
  function padded(text) {
    const data = pdf(text);
    return Buffer.concat([
      data.subarray(0, 8),
      Buffer.alloc(5242880 - data.length, 32),
      data.subarray(8),
    ]);
  }
  const r = await post("compare")
    .attach("resume", padded("Old"), "old.pdf")
    .attach("resume", padded("New"), "new.pdf")
    .expect(200);
  assert.ok(r.body.comparison.improvements.includes("New"));
});
test("DOCX extraction", async () => {
  const zip = new JSZip();
  zip.file(
    "word/document.xml",
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Skills</w:t></w:r></w:p></w:body></w:document>',
  );
  const r = await post("extract-text")
    .attach(
      "resume",
      await zip.generateAsync({ type: "nodebuffer" }),
      "cv.docx",
    )
    .expect(200);
  assert.equal(r.body.text, "Skills");
});
test("scoring benchmarks", () => {
  for (const [text, expected] of [
    ["", 0],
    ["Hello", 15],
    ["Skills\nEducation\nProjects", 45],
    [
      "Education\nExperience\nSkills\na@b.com 1234567890\nBuilt for 10 users\nReduced by 30%\nLed 2 teams\nCreated tools\nDesigned systems",
      100,
    ],
  ]) {
    assert.equal(score(text).overallScore, expected);
    assert.deepEqual(score(text), score(text));
  }
  assert.deepEqual(score("React", "React Python").missing, ["python"]);
  assert.equal(
    compare({ text: "x", overallScore: 10 }, { text: "x", overallScore: 12 })
      .scoreDiff,
    2,
  );
});
test("history cursor and expiration", async () => {
  await post().send({ resumeText: "Skills", save: "true" }).expect(200);
  const user = await Analysis.findOne();
  const row = {
    owner: user.owner,
    resumeFileName: "doc",
    overallScore: 50,
    report: { overallScore: 50 },
  };
  await Analysis.insertMany(Array.from({ length: 21 }, () => ({ ...row })));
  const expired = await Analysis.create({ ...row, expiresAt: new Date(0) });
  await history(a, "get", "/" + expired.id).expect(404);
  const first = (await history(a)).body;
  assert.equal(first.items.length, 20);
  const second = (await history(a, "get", "?before=" + first.next)).body;
  assert.equal(second.items.length, 2);
  assert.equal(second.next, null);
});
test("login and failed credentials", async () => {
  const account = { name: "alice", password: "long test password" };
  await api
    .post("/api/auth/login")
    .send({ ...account, password: "wrong password" })
    .expect(401);
  await api.post("/api/auth/login").send(account).expect(200);
});
test("logout revokes session", async () => {
  await api.post("/api/auth/logout").set("Authorization", b).expect(204);
  await history(b).expect(401);
});

test("role keyword coverage and fact-preserving suggestions", async () => {
  const { coach } = await import("./coach.js");
  const result = coach(
    { name: "text", text: "React JavaScript\nI built a dashboard for 4 teams" },
    ["React Java SQL", "JavaScript", "React SQL"],
  );
  assert.deepEqual(
    result.jobMatches.map((j) => j.matchScore),
    [33, 100, 50],
  );
  assert.deepEqual(result.jobMatch.matchedSkills, ["react"]);
  assert.deepEqual(result.jobMatch.missingSkills, ["java", "sql"]);
  assert.equal(
    result.bulletImprovements[0].suggested,
    "Built a dashboard for 4 teams",
  );
});
test("shared quota charges comparison units", async () => {
  const { quota } = await import("./security.js");
  await quota("test", 2, 2);
  await assert.rejects(
    quota("test", 2),
    (e) => e.publicStatus === 429 && e.retryAfter > 0 && e.retryAfter <= 86400,
  );
});

test("readiness uses built-in rules", async () => {
  const r = await api.get("/api/health").expect(200);
  assert.equal(r.body.mode, "rules");
});
test("studio requires context", async () => {
  await api.post("/api/studio").send({}).expect(400);
  for (const action of ["letter", "review"])
    await post("studio")
      .send({
        action,
        role: "",
        draft: {
          summary: "Student",
          skills: "",
          experience: "",
          projects: "",
          education: "",
        },
      })
      .expect(400);
});
test("production preflight allows CareerLens and rejects unrelated origins", async () => {
  const origin = "https://ai-resume-analyzer-delta-six.vercel.app";
  const preflight = (site) =>
    api
      .options("/api/studio")
      .set("Origin", site)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "authorization,content-type");
  await preflight(origin)
    .expect(204)
    .expect("Access-Control-Allow-Origin", origin);
  assert.equal(
    (await preflight(origin + ".example.org")).headers[
      "access-control-allow-origin"
    ],
    undefined,
  );
});

test("guests can analyze without saving or accessing any history", async () => {
  const count = await Analysis.countDocuments();
  await api
    .post("/api/analyze")
    .set("X-Forwarded-For", "192.0.2.30")
    .send({ resumeText: "React" })
    .expect(200);
  await api
    .post("/api/analyze")
    .set("X-Forwarded-For", "192.0.2.30")
    .send({ resumeText: "React", save: "true" })
    .expect(403);
  await api.delete("/api/history").expect(401);
  assert.equal(await Analysis.countDocuments(), count);
});

test("all studio actions run without external calls or saving history", async () => {
  const count = await Analysis.countDocuments();
  const draft = {
    skills: "React, React, CSS",
    experience: "",
    summary: "Student",
    projects: "Built an app",
    education: "",
  };
  for (const action of [
    "build",
    "improve",
    "letter",
    "questions",
    "review",
    "roadmap",
  ]) {
    const r = await api
      .post("/api/studio")
      .set("X-Forwarded-For", "192.0.2.52")
      .send({
        action,
        draft,
        role: "Frontend developer",
        question: "What changed?",
        answer: "I helped 2 teams.",
        notes: "Student. Built an app. Skills React, CSS.",
      })
      .expect(200);
    assert.equal(r.body.mode, "rules");
    if (action === "questions") assert.equal(r.body.questions.length, 3);
    if (action === "letter") assert.match(r.body.letter, /Frontend developer/);
    if (action === "roadmap") assert.equal(r.body.weeks.length, 4);
    if (action === "review") assert.match(r.body.strength, /number/);
    if (action === "build") assert.equal(r.body.projects, "Built an app.");
    if (action === "improve")
      assert.ok(r.body.changes.some((c) => c.suggested === "React · CSS"));
  }
  assert.equal(await Analysis.countDocuments(), count);
  assert.equal(externalCalls, 0);
});

test("guest sync isolates snapshots, protects concurrent edits, expires and deletes", async () => {
  const send = (body) => api.post("/api/sync").send(body);
  const token = "a".repeat(64),
    payload = "b".repeat(88),
    body = { action: "write", token, payload, version: 0 };
  await send({ ...body, unexpected: true }).expect(400);
  await send({ ...body, token: "bad" }).expect(400);
  await send({ ...body, payload: "x".repeat(400001) }).expect(400);
  const saved = await send(body).expect(200);
  assert.equal(saved.body.version, 1);
  await send({ action: "read", token: "b".repeat(64) }).expect(404);
  const read = await send({ action: "read", token }).expect(200);
  assert.equal(read.body.payload, payload);
  await send(body).expect(409);
  const results = await Promise.all([
    send({ ...body, version: 1 }),
    send({ ...body, version: 1 }),
  ]);
  assert.deepEqual(results.map((x) => x.status).sort(), [200, 409]);
  const Vault = (await import("mongoose")).default.model("GuestBackup");
  const row = await Vault.findOne();
  assert.notEqual(row.id, token);
  await Vault.updateOne({ _id: row.id }, { expiresAt: new Date(0) });
  await send({ action: "read", token }).expect(404);
  await send({ action: "remove", token }).expect(204);
  assert.equal(await Vault.countDocuments(), 0);
});

test("career assistant enforces consent, free-only routing and streamed output", async () => {
  const payload = {
    question: "How to practice?",
    language: "Auto",
    mode: "coach",
    context: "",
    history: [],
    consent: true,
  };
  const old = global.fetch,
    alias = process.env.OpenRouter,
    key = process.env.OPENROUTER_API_KEY;
  try {
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OpenRouter;
    await api.post("/api/chat").send(payload).expect(503);
    await api.get("/api/chat/verify").expect(200, { state: "missing" });
    process.env.OpenRouter = "sk-or-test-alias";
    let checks = 0;
    global.fetch = async (url, options) => {
      checks++;
      assert.equal(url, "https://openrouter.ai/api/v1/key");
      assert.equal(options.headers.Authorization, "Bearer sk-or-test-alias");
      assert.equal(options.redirect, "error");
      return Response.json({ data: { label: "private", usage: 123 } });
    };
    for (let i = 0; i < 2; i++)
      await api
        .get("/api/chat/verify")
        .expect((res) => {
          assert.ok(Number.isFinite(res.body.checkedAt));
          delete res.body.checkedAt;
        })
        .expect(200, {
          state: "accepted",
          variable: "OpenRouter",
          multiple: false,
        });
    assert.equal(checks, 1);
    process.env.OPENROUTER_API_KEY = "sk-or-test-bad";
    global.fetch = async () => new Response("secret", { status: 401 });
    await api
      .get("/api/chat/verify")
      .expect((res) => {
        assert.ok(Number.isFinite(res.body.checkedAt));
        delete res.body.checkedAt;
      })
      .expect(200, {
        state: "rejected",
        variable: "OPENROUTER_API_KEY",
        multiple: true,
        formatWarning: true,
      });
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = async () => Response.json({ data: { label: "private" } });
    await api
      .get("/api/chat/verify")
      .set("X-Forwarded-For", "127.0.0.18")
      .expect(200);
    await api.get("/api/chat/status").expect(200, {
      configured: true,
      model: "openrouter/free",
      dailyLimit: 40,
    });
    await api
      .post("/api/chat")
      .send({ ...payload, model: "custom" })
      .expect(400);
    await api
      .post("/api/chat")
      .send({ ...payload, consent: false })
      .expect(400);
    global.fetch = async (url, options) => {
      assert.equal(options.headers.Authorization, "Bearer sk-or-test-alias");
      assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
      const body = JSON.parse(options.body);
      assert.equal(body.model, "openrouter/free");
      assert.equal(body.models, undefined);
      assert.equal(body.reasoning, undefined);
      assert.match(
        body.messages[0].content,
        /Never infer priority, proficiency, tools, methods or results/,
      );
      assert.equal(body.provider.max_price.completion, 0);
      assert.equal(body.provider.max_price.prompt, 0);
      assert.equal(body.provider.data_collection, "deny");
      return new Response(
        'data: {"choices":[{"delta":{"content":"Practice"}}]}\n\ndata: [DONE]\n\n',
      );
    };
    const reply = await api
      .post("/api/chat")
      .set("X-Forwarded-For", "127.0.0.9")
      .send(payload)
      .expect(200);
    assert.deepEqual(
      reply.text
        .trim()
        .split("\n")
        .map((x) => JSON.parse(x)),
      [{ text: "Practice" }, { done: true }],
    );
    const tried = [];
    global.fetch = async (url, options) => {
      const body = JSON.parse(options.body);
      tried.push(body.model);
      if (tried.length === 2)
        assert.deepEqual(body.reasoning, { effort: "low", exclude: true });
      if (tried.length === 1)
        return Response.json(
          { error: { message: "provider temporarily busy" } },
          { status: 429, headers: { "retry-after": "1" } },
        );
      return new Response(
        'data: {"choices":[{"delta":{"content":"Recovered"}}]}\n\ndata: [DONE]\n\n',
      );
    };
    const recovered = await api
      .post("/api/chat")
      .set("X-Forwarded-For", "127.0.0.10")
      .set("Accept", "application/x-ndjson")
      .send({ ...payload, retry: true })
      .expect(200);
    assert.match(recovered.text, /Recovered/);
    assert.ok(JSON.parse(recovered.text.split("\n")[0]).retryMs >= 1000);
    assert.deepEqual(tried, ["openrouter/free", "particle-ai/particle-1:free"]);
    assert.equal(
      (await api.get("/api/chat/status")).body.lastCheck.state,
      "online",
    );
    global.fetch = async () => {
      tried.push("limit");
      return Response.json({ error: { message: "daily" } }, { status: 429 });
    };
    await api
      .post("/api/chat")
      .set("X-Forwarded-For", "127.0.0.11")
      .send({ ...payload, retry: true })
      .expect(429);
    assert.equal(tried.length, 3);
    let hits = 0;
    global.fetch = async () => {
      hits++;
      return new Response("private", { status: 401 });
    };
    for (let i = 0; i < 2; i++)
      await api
        .post("/api/chat")
        .set("X-Forwarded-For", "127.0.0.22")
        .send(payload)
        .expect(503);
    const failed = await api
      .get("/api/chat/verify")
      .set("X-Forwarded-For", "127.0.0.18")
      .expect(200);
    assert.equal(failed.body.state, "rejected");
    assert.equal(hits, 1);
  } finally {
    global.fetch = old;
    if (alias !== undefined) process.env.OpenRouter = alias;
    else delete process.env.OpenRouter;
    if (key) process.env.OPENROUTER_API_KEY = key;
    else delete process.env.OPENROUTER_API_KEY;
  }
});

test("assistant rejects incomplete responses instead of accepting partial drafts", async () => {
  const { parseReply } = await import("./chat.js");
  for (const reason of ["length", "content_filter", "error"]) {
    const packet = {
      choices: [{ delta: { content: "Partial" }, finish_reason: reason }],
    };
    const stream = new Response(
      "data: " + JSON.stringify(packet) + "\n\ndata: [DONE]\n\n",
    );
    await assert.rejects(async () => {
      for await (const chunk of parseReply(stream.body)) void chunk;
    });
  }
});

test("free provider throttling exposes timing but no upstream payload", async () => {
  const { providerLimit } = await import("./chat.js");
  const result = await providerLimit(
    new Response(
      JSON.stringify({
        error: { message: "free-models-per-day sample_private_text" },
      }),
      { headers: { "Retry-After": "180" } },
    ),
  );
  assert.deepEqual(result, {
    code: "daily",
    retryAfter: 180,
    error: "Free daily provider allowance reached.",
  });
});

test("busy endpoints cool down without enabling paid routes", async () => {
  const { createFreeRouter } = await import("./chat.js");
  const routes = createFreeRouter(),
    seen = new Set();
  routes.busy("openrouter/free", 600, 1);
  assert.deepEqual(
    routes.attemptPlan(routes.select(1), true, 1),
    [16000, 28000],
  );
  for (let i = 0; i < 7; i++) {
    const id = routes.select(1);
    assert.match(id, /:free$/);
    seen.add(id);
    routes.busy(id, 600, 1);
  }
  assert.equal(seen.size, 7);
  assert.equal(routes.select(500000, "openrouter/free"), null);
  const fallback = routes.select(500000);
  assert.deepEqual(routes.attemptPlan(fallback, true, 500000), [72000]);
  assert.deepEqual(routes.attemptPlan(fallback, true, 600001), [44000, 28000]);
  assert.deepEqual(routes.attemptPlan(fallback, false, 600001), [72000]);
  assert.equal(routes.select(500000), "openrouter/free");
  assert.equal(routes.select(600001), "openrouter/free");
});

test("retry delays respect provider and account limits", async () => {
  const { retryDelay } = await import("./chat.js");
  for (const code of ["daily", "provider_limit"])
    assert.equal(retryDelay(429, { code }), null);
  assert.equal(
    retryDelay(429, { code: "provider_busy", retryAfter: 300 }),
    null,
  );
  assert.equal(retryDelay(401), null);
  assert.ok(retryDelay(429, { code: "provider_busy", retryAfter: 4 }) >= 4000);
});

test("provider access diagnostics disclose only safe categories", async () => {
  const { accessReason } = await import("./chat.js");
  for (const [status, message, expected] of [
    [401, "private", "key_rejected"],
    [402, "private", "account_limit"],
    [403, "unsupported region", "region"],
    [403, "private", "access_denied"],
  ]) {
    assert.equal(
      await accessReason(Response.json({ error: { message } }, { status })),
      expected,
    );
  }
});

test("normalizes pasted backend keys without changing the token", async () => {
  const { normalizeKey } = await import("./chat.js");
  assert.equal(normalizeKey('  "Bearer sk-or-test" '), "sk-or-test");
  assert.equal(normalizeKey(undefined), undefined);
});

test("prefer a successful free route until a busy signal or expiry", async () => {
  const { createFreeRouter } = await import("./chat.js");
  const routes = createFreeRouter();
  const first = routes.select(0);
  assert.equal(first, "openrouter/free");
  routes.succeeded("openrouter/free", 1);
  assert.equal(routes.select(30000), "openrouter/free");
  routes.busy("openrouter/free", 5, 30001);
  assert.equal(routes.select(30002), "particle-ai/particle-1:free");
  routes.succeeded("openrouter/free", 40000);
  assert.equal(routes.select(340001), first);
  routes.succeeded("paid", 340002);
  assert.equal(routes.select(340003), first);
});
