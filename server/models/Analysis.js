import mongoose from "mongoose";

const bulletImprovementSchema = new mongoose.Schema(
  {
    original: { type: String, required: true },
    suggested: { type: String, required: true },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema({
  resumeFileName: { type: String, required: true },
  resumeText: { type: String, required: true },
  jobDescription: { type: String, default: "" },
  overallScore: { type: Number, required: true },
  atsWarnings: [String],
  formattingIssues: [String],
  bulletImprovements: [bulletImprovementSchema],
  strengths: [String],
  jobMatch: {
    title: String,
    matchScore: Number,
    hardSkillsScore: Number,
    softSkillsScore: Number,
    experienceScore: Number,
    matchedSkills: [String],
    missingSkills: [String],
  },
  jobMatches: [
    {
      title: String,
      matchScore: Number,
      hardSkillsScore: Number,
      softSkillsScore: Number,
      experienceScore: Number,
      matchedSkills: [String],
      missingSkills: [String],
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Analysis", analysisSchema);
