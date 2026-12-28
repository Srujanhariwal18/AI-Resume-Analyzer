import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import mongoose from "mongoose";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { connectDB } from "./db.js";

export const fail = (status, message) =>
  Object.assign(new Error(message), { publicStatus: status });
export const route = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
export const limit = (limit, windowMs = 60000) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many requests. Try again later." },
  });
const digest = (value) => createHash("sha256").update(value).digest("hex");
const derive = (password, salt) =>
  promisify(scrypt)(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
const User = mongoose.model(
  "User",
  new mongoose.Schema({
    name: { type: String, unique: true, required: true },
    salt: String,
    key: Buffer,
  }),
);
const expiresAt = { type: Date, expires: 0, required: true };
const Session = mongoose.model(
  "Session",
  new mongoose.Schema({ _id: String, userId: mongoose.ObjectId, expiresAt }),
);
const Usage = mongoose.model(
  "Usage",
  new mongoose.Schema({ _id: String, count: Number, expiresAt }),
);
export async function quota(key, max, cost = 1, period = 86400000) {
  const bucket = Math.floor(Date.now() / period);
  const id = digest(key + ":" + bucket);
  const counter = await Usage.findOneAndUpdate(
    { _id: id },
    {
      $inc: { count: cost },
      $setOnInsert: { expiresAt: new Date((bucket + 1) * period) },
    },
    { upsert: true, returnDocument: "after" },
  );
  if (counter.count > max)
    throw Object.assign(fail(429, "Usage limit reached. Try again later."), {
      retryAfter: Math.max(
        1,
        Math.ceil(((bucket + 1) * period - Date.now()) / 1000),
      ),
    });
  // Release a failed reservation only in the original time bucket.
  return () =>
    Usage.updateOne(
      { _id: id, count: { $gte: cost } },
      { $inc: { count: -cost } },
    ).exec();
}
export const database = route(async (req, res, next) => {
  try {
    await connectDB();
    await Promise.all([User.init(), Session.init(), Usage.init()]);
  } catch {
    throw fail(503, "Account storage unavailable. Please try again later.");
  }
  next();
});
const credentials = z
  .object({
    name: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_-]{3,40}$/),
    password: z.string().min(12).max(128),
  })
  .strict();
export const auth = Router();
let hashing = 0;
auth.post(
  ["/register", "/login"],
  limit(10, 900000),
  database,
  route(async (req, res) => {
    const { name, password } = credentials.parse(req.body);
    await quota("auth:" + req.ip, 15, 1, 900000);
    if (hashing >= 3) throw fail(503, "Please retry sign-in shortly.");
    hashing++;
    try {
      let user;
      if (req.path === "/register") {
        const salt = randomBytes(16).toString("hex");
        const key = await derive(password, salt);
        try {
          user = await User.create({ name, salt, key });
        } catch (e) {
          if (e.code === 11000) throw fail(409, "Username unavailable.");
          throw e;
        }
      } else {
        user = await User.findOne({ name });
        const key = await derive(password, user?.salt || "unavailable");
        if (!user || !timingSafeEqual(key, user.key))
          throw fail(401, "Invalid username or password.");
      }
      const token = randomBytes(32).toString("hex");
      await Session.create({
        _id: digest(token),
        userId: user._id,
        expiresAt: new Date(Date.now() + 8 * 3600000),
      });
      res.json({ name, token });
    } finally {
      hashing--;
    }
  }),
);
export const signedIn = route(async (req, res, next) => {
  const token = req.get("Authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token) throw fail(401, "Sign in to continue.");
  const session = await Session.findOne({
    _id: digest(token),
    expiresAt: { $gt: new Date() },
  });
  if (!session?.userId) throw fail(401, "Session expired. Sign in again.");
  req.owner = session.userId;
  req.sessionId = session._id;
  next();
});
auth.post(
  "/logout",
  database,
  signedIn,
  route(async (req, res) => {
    await Session.deleteOne({ _id: req.sessionId });
    res.sendStatus(204);
  }),
);
