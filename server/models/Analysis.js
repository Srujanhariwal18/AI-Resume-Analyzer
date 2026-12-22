import mongoose from "mongoose";
const schema = new mongoose.Schema({
  key: String,
  owner: { type: mongoose.ObjectId, required: true },
  resumeFileName: { type: String, required: true },
  overallScore: { type: Number, required: true },
  report: { type: mongoose.Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now },
  expiresAt: {
    type: Date,
    required: true,
    expires: 0,
    default: () => new Date(Date.now() + 30 * 86400000),
  },
});
schema.index({ owner: 1, _id: -1 });
schema.index({ owner: 1, key: 1 });
export default mongoose.model("Analysis", schema);
