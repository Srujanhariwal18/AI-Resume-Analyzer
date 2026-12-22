import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { createHash } from "node:crypto";
import { limit, quota, route, database, fail } from "./security.js";

// Only the hash of an independent, random access token is persisted.
// The AES key stays in the user's recovery code and never reaches the API.
const Vault = mongoose.model(
  "GuestBackup",
  new mongoose.Schema({
    _id: String,
    payload: { type: String, required: true },
    version: { type: Number, required: true },
    expiresAt: { type: Date, expires: 0, required: true },
  }),
);
const token = z.string().regex(/^[a-f0-9]{64}$/);
const request = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read"), token }).strict(),
  z.object({ action: z.literal("remove"), token }).strict(),
  z
    .object({
      action: z.literal("write"),
      token,
      version: z.number().int().min(0).max(1000000),
      payload: z
        .string()
        .min(40)
        .max(400000)
        .regex(/^[A-Za-z0-9+/]+={0,2}$/),
    })
    .strict(),
]);
const router = Router();
router.post(
  "/",
  limit(15),
  database,
  route(async (req, res) => {
    const data = request.parse(req.body);
    const _id = createHash("sha256").update(data.token).digest("hex");
    const visible = { _id, expiresAt: { $gt: new Date() } };
    await Vault.init();
    if (data.action === "remove") {
      await Vault.deleteOne({ _id });
      return res.sendStatus(204);
    }
    if (data.action === "read") {
      const record = await Vault.findOne(visible).lean();
      if (!record) throw fail(404, "Backup not found or expired.");
      return res.json({
        version: record.version,
        payload: record.payload,
        expiresAt: record.expiresAt,
      });
    }
    await quota("sync:" + req.ip, 40);
    await quota("syncTotal", 400);
    const expiresAt = new Date(Date.now() + 30 * 86400000);
    const update = {
      payload: data.payload,
      version: data.version + 1,
      expiresAt,
    };
    const conflict = () =>
      fail(
        409,
        "Backup changed on another device. Download a local copy, then restore the latest backup before uploading.",
      );
    if (data.version === 0) {
      await quota("syncNew:" + req.ip, 5);
      await quota("syncBytes", 10_000_000, data.payload.length);
      try {
        await Vault.create({ _id, ...update });
      } catch (e) {
        if (e.code === 11000) throw conflict();
        throw e;
      }
    } else {
      await quota("syncBytes", 10_000_000, data.payload.length);
      const r = await Vault.updateOne(
        { ...visible, version: data.version },
        { $set: update },
      );
      if (!r.matchedCount) throw conflict();
    }
    res.json({ version: update.version, expiresAt });
  }),
);
export default router;
