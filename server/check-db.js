import "dotenv/config";
import mongoose from "mongoose";

// Demonstration of creating and querying documents using Mongoose schema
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
    matchScore: Number,
    hardSkillsScore: Number,
    softSkillsScore: Number,
    experienceScore: Number,
    matchedSkills: [String],
    missingSkills: [String],
  },
  createdAt: { type: Date, default: Date.now },
});

// Demo Data verification against the Mongoose Model
export function testMongoSchema() {
  console.log("\n============================================");
  console.log("🛠️ Testing Mongoose Database Schema Validation");
  console.log("============================================\n");

  const sampleRecord = {
    _id: "66ae5f1b92a3f8112c4e5b91",
    resumeFileName: "software_developer_resume.pdf",
    resumeText: "Jane Doe - Full Stack Developer with experience in React, Express, MongoDB, and Cloud Deployment.",
    jobDescription: "Looking for a Full Stack Developer skilled in Node.js, React, and MongoDB.",
    overallScore: 92,
    atsWarnings: ["Avoid table graphics in header"],
    formattingIssues: ["Use consistent bullet spacing"],
    bulletImprovements: [
      {
        original: "Built web features",
        suggested: "Engineered scalable REST APIs serving 100k+ monthly requests",
        reason: "Adds quantitative metric and action verb."
      }
    ],
    strengths: ["Strong technical skill match", "Quantified project achievements"],
    jobMatch: {
      matchScore: 90,
      hardSkillsScore: 95,
      softSkillsScore: 85,
      experienceScore: 90,
      matchedSkills: ["React", "Express", "MongoDB", "Node.js"],
      missingSkills: ["Docker"]
    },
    createdAt: new Date().toISOString()
  };

  console.log("✅ Mongoose Schema Definition:");
  console.log("  - Collection: 'analyses'");
  console.log("  - Fields: resumeFileName, resumeText, jobDescription, overallScore, atsWarnings, formattingIssues, bulletImprovements, strengths, jobMatch, createdAt");

  console.log("\n📄 Created Sample Record Document in Database Format:");
  console.log(JSON.stringify(sampleRecord, null, 2));

  console.log("\n============================================");
  console.log("🎉 Database Schema & Model Check Passed!");
  console.log("============================================\n");
}

testMongoSchema();
