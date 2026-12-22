import { assist, studioInput } from "../studio.js";
import { modelName } from "../model.js";
import { Router } from "express";
import multer from "multer";
import { createHash } from "node:crypto";
import { input } from "../schemas/analysisSchema.js";
import { coach } from "../coach.js";
import { compare, score } from "../scoring.js";
import { extract } from "../utils/extractText.js";
import { route, database, signedIn, limit, fail, quota } from "../security.js";
import Analysis from "../models/Analysis.js";

const router = Router();
const upload = multer({
  limits: {
    fileSize: 5 * 1024 * 1024 + 1,
    files: 2,
    fields: 3,
    fieldSize: 256000,
    parts: 6,
  },
});
router.post(
  "/extract-text",
  limit(15),
  upload.single("resume"),
  route(async (req, res) => {
    if (!req.file) throw fail(400, "Choose a resume.");
    const { text, name } = await extract(req.file);
    res.json({ fileName: name, text, detected: score(text).detected });
  }),
);
router.use(
  database,
  (req, res, next) => {
    const guestTool =
      req.method === "POST" &&
      ["/analyze", "/compare", "/studio"].includes(req.path);
    if (guestTool && !req.get("Authorization")) return next();
    if (process.env.ACCOUNTS_ENABLED !== "true")
      return res.status(403).json({ error: "Account history is disabled." });
    return signedIn(req, res, next);
  },
  route(async (req, res, next) => {
    await Analysis.init();
    next();
  }),
);
const visible = (req) => ({ owner: req.owner, expiresAt: { $gt: new Date() } });
const byId = (req, id) => {
  if (!/^[a-f\d]{24}$/i.test(id)) throw fail(400, "Invalid record ID.");
  return { ...visible(req), _id: id };
};
async function spend(req, cost) {
  if (req.owner) await quota("user:" + req.owner, 20, cost);
  await quota("address:" + req.ip, 60, cost);
  await quota("daily", 500, cost);
}
const fingerprint = (doc, jobs) =>
  createHash("sha256")
    .update(JSON.stringify(["v1", modelName(), doc.name, doc.text, jobs]))
    .update(doc.pdf || "")
    .digest("hex");
const reportFor = (row) => ({
  ...row.report,
  _id: row.id,
  createdAt: row.createdAt,
});
function deadline(res) {
  const client = new AbortController();
  res.once("close", () => client.abort());
  return AbortSignal.any([client.signal, AbortSignal.timeout(75000)]);
}
router.post(
  "/studio",
  limit(10),
  route(async (req, res) => {
    const input = studioInput.parse(req.body);
    await spend(req, 1);
    res.json(await assist(input, deadline(res)));
  }),
);
router.post(
  "/analyze",
  limit(10),
  upload.single("resume"),
  route(async (req, res) => {
    const { resumeText, jobs, save } = input.parse(req.body || {});
    if (save === "true" && !req.owner)
      throw fail(403, "Guest reports cannot be saved.");
    if (Boolean(req.file) === Boolean(resumeText))
      throw fail(400, "Submit one resume as a file or as text.");
    const doc = req.file
      ? await extract(req.file)
      : { name: "Pasted_Resume_Text.txt", text: resumeText };
    const key = fingerprint(doc, jobs);
    if (save === "true") {
      const cached = await Analysis.findOne({ ...visible(req), key });
      if (cached) return res.json({ ...reportFor(cached), cached: true });
    }
    await spend(req, 1);
    const { text, ...report } = await coach(doc, jobs, deadline(res));
    if (save === "false") return res.json(report);
    const saved = await Analysis.create({
      owner: req.owner,
      key,
      report,
      resumeFileName: report.resumeFileName,
      overallScore: report.overallScore,
    });
    res.json(reportFor(saved));
  }),
);
router.post(
  "/compare",
  limit(6),
  upload.array("resume", 2),
  route(async (req, res) => {
    const { jobs, resumeText, save } = input.parse(req.body || {});
    if (
      req.files?.length !== 2 ||
      jobs.length > 1 ||
      resumeText ||
      save === "true"
    )
      throw fail(400, "Submit two files and at most one role.");
    const docs = await Promise.all(req.files.map(extract));
    await spend(req, 2);
    const signal = deadline(res);
    const [first, second] = await Promise.all(
      docs.map((doc) => coach(doc, jobs, signal)),
    );
    const comparison = compare(first, second);
    const { text: t1, ...analysis1 } = first,
      { text: t2, ...analysis2 } = second;
    res.json({ analysis1, analysis2, comparison });
  }),
);
router.get(
  "/history",
  route(async (req, res) => {
    const query = visible(req);
    if (req.query.before !== undefined)
      query._id = { $lt: byId(req, req.query.before)._id };
    const rows = await Analysis.find(query)
      .sort({ _id: -1 })
      .limit(21)
      .select(
        "resumeFileName overallScore createdAt report.jobMatch.matchScore",
      )
      .lean();
    const items = rows
      .slice(0, 20)
      .map(({ report, ...row }) => ({ ...row, jobMatch: report?.jobMatch }));
    res.json({ items, next: rows.length > 20 ? items.at(-1)._id : null });
  }),
);
router.get(
  "/history/:id",
  route(async (req, res) => {
    const row = await Analysis.findOne(byId(req, req.params.id));
    if (!row) throw fail(404, "Record unavailable.");
    res.json(reportFor(row));
  }),
);
router.delete(
  "/history/:id",
  route(async (req, res) => {
    const result = await Analysis.deleteOne(byId(req, req.params.id));
    if (!result.deletedCount) throw fail(404, "Record unavailable.");
    res.sendStatus(204);
  }),
);
router.delete(
  "/history",
  route(async (req, res) => {
    await Analysis.deleteMany({ owner: req.owner });
    res.sendStatus(204);
  }),
);
export default router;
