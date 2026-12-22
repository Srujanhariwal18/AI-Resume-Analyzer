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
process.env.GEMINI_API_KEY = "test";
process.env.GEMINI_MODEL = "test";
const { default: app } = await import("./index.js");
let db,
  a,
  b,
  invalid = false;
app.set("trust proxy", "loopback");
const api = request(app);
const feedback = {
  transcript: "Skills\nReact",
  strengths: [],
  atsWarnings: [],
  formattingIssues: [],
  bulletImprovements: [
    {
      original: "Built tools",
      suggested: "Built tools for 500 users",
      reason: "impact",
    },
  ],
  jobMatches: [],
};
const nativeFetch = global.fetch;
before(async () => {
  db = await MongoMemoryServer.create();
  process.env.MONGODB_URI = db.getUri();
  global.fetch = async () =>
    Response.json({
      candidates: [
        {
          content: {
            parts: [{ text: invalid ? "bad" : JSON.stringify(feedback) }],
          },
        },
      ],
    });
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
test("provider schema failures are sanitized", async () => {
  invalid = true;
  try {
    await post().send({ resumeText: "Text" }).expect(502);
  } finally {
    invalid = false;
  }
});
function pdf(text) {
  const d = new jsPDF();
  if (text) d.text(text, 10, 20);
  return Buffer.from(d.output("arraybuffer"));
}
test("scanned PDF can save without raw text", async () => {
  const r = await post()
    .field("save", "true")
    .attach("resume", pdf(""), "scan.pdf")
    .expect(200);
  assert.equal(r.body.transcribed, true);
  assert.equal(r.body.detected.Skills, true);
  assert.equal(r.body.text, undefined);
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

test("role feedback is grounded in the submitted text", async () => {
  const { coach } = await import("./coach.js");
  const m = {
    title: "Engineer",
    hardSkillsScore: 80,
    softSkillsScore: 60,
    experienceScore: 70,
    matchedSkills: ["React", "Java", "AWS", "Developer"],
    missingSkills: ["SQL"],
  };
  feedback.jobMatches = [m, m, m];
  try {
    const result = await coach(
      { text: "React JavaScript", name: "text" },
      Array(3).fill("React Java SQL Developer"),
      AbortSignal.timeout(1000),
    );
    assert.equal(result.jobMatches.length, 3);
    assert.equal(result.jobMatch.matchScore, 73);
    assert.deepEqual(result.jobMatch.matchedSkills, ["React"]);
    assert.deepEqual(result.jobMatch.missingSkills, ["Java", "SQL"]);
  } finally {
    feedback.jobMatches = [];
  }
});
test("shared quota charges comparison units", async () => {
  const { quota } = await import("./security.js");
  await quota("test", 2, 2);
  await assert.rejects(quota("test", 2), (e) => e.publicStatus === 429);
});

test("optional model defaults, but absent API key fails readiness", async () => {
  const env = { ...process.env };
  try {
    delete process.env.GEMINI_MODEL;
    await api.get("/api/health").expect(200);
    delete process.env.GEMINI_API_KEY;
    await api.get("/api/health").expect(503);
  } finally {
    process.env.GEMINI_MODEL = env.GEMINI_MODEL;
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  }
});

test("studio validates context, excludes invented numbers and leaves history untouched", async () => {
  const draft = {
    summary: "Developer",
    skills: "React",
    projects: "Made a dashboard",
    education: "",
    experience: "",
  };
  const body = { draft, action: "improve", role: "" };
  const count = await Analysis.countDocuments();
  await api.post("/api/studio").send({}).expect(400);
  await post("studio")
    .send({ ...body, action: "letter" })
    .expect(400);
  await post("studio")
    .send({ ...body, action: "review" })
    .expect(400);
  const prior = global.fetch;
  let attempts = 0;
  try {
    global.fetch = async () =>
      ++attempts === 1
        ? new Response("", { status: 503 })
        : Response.json({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        changes: [
                          {
                            section: "projects",
                            suggested: "Built a dashboard for 100 users",
                            reason: "impact",
                          },
                          {
                            section: "summary",
                            suggested: "React developer",
                            reason: "detail",
                          },
                        ],
                      }),
                    },
                  ],
                },
              },
            ],
          });
    const r = await api.post("/api/studio").send(body).expect(200);
    assert.equal(attempts, 2);
    assert.deepEqual(
      r.body.changes.map((x) => x.section),
      ["summary"],
    );
    assert.equal(await Analysis.countDocuments(), count);
  } finally {
    global.fetch = prior;
  }
});

test("practice templates are identified when Gemini is unavailable", async () => {
  const draft = {
    summary: "Junior developer",
    skills: "React",
    experience: "",
    projects: "Portfolio",
    education: "",
  };
  invalid = true;
  try {
    for (const action of ["questions", "review", "roadmap"]) {
      const resp = await post("studio")
        .send({
          action,
          draft,
          role: "React TypeScript",
          answer: "I built a portfolio.",
          question: "What did you build?",
        })
        .expect(200);
      assert.equal(resp.body.fallback, true);
      if (action === "roadmap")
        assert.match(resp.body.weeks[0].evidence, /typescript/);
    }
  } finally {
    invalid = false;
  }
});

test("structured roadmap evidence survives validation", async () => {
  const draft = {
    summary: "Student",
    education: "",
    skills: "JavaScript",
    experience: "",
    projects: "",
  };
  const week = {
    skill: "TypeScript",
    evidence: { role_requirement: "Typed code", resume_shows: "JavaScript" },
    practice: "Convert an app",
    milestone: "Run the compiler",
  };
  const previous = global.fetch;
  try {
    global.fetch = async () =>
      Response.json({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify({ weeks: Array(4).fill(week) }) }],
            },
          },
        ],
      });
    const r = await post("studio")
      .send({ draft, action: "roadmap", role: "TypeScript developer" })
      .expect(200);
    assert.equal(r.body.weeks[0].evidence, "Typed code — JavaScript");
    assert.equal(r.body.fallback, undefined);
  } finally {
    global.fetch = previous;
  }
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

test("provider quota errors return labeled templates and preserve source facts", async () => {
  const previous = global.fetch;
  try {
    global.fetch = async () => new Response("", { status: 429 });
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
      "roadmap",
    ]) {
      const r = await api
        .post("/api/studio")
        .set("X-Forwarded-For", "192.0.2.52")
        .send({
          action,
          draft,
          role: "Frontend developer",
          notes: "Student. Built an app. Skills React, CSS.",
        })
        .expect(200);
      assert.equal(r.body.fallback, true);
      if (action === "build") assert.equal(r.body.projects, "Built an app.");
      if (action === "improve")
        assert.ok(r.body.changes.some((c) => c.suggested === "React · CSS"));
    }
  } finally {
    global.fetch = previous;
  }
});
