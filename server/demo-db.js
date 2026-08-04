import "dotenv/config";
import { connectDB, disconnectDB } from "./db.js";
import Analysis from "./models/Analysis.js";

async function runDemo() {
  console.log("\n============================================");
  console.log("🚀 Starting MongoDB Database Demonstration");
  console.log("============================================\n");

  // 1. Connect to Database
  await connectDB();

  // 2. Insert sample analysis record
  console.log("\n📝 Inserting sample analysis document into MongoDB...");
  const sampleData = {
    resumeFileName: "john_doe_software_engineer.pdf",
    resumeText: "John Doe - Full Stack Engineer with 5 years experience in React, Node.js, and Cloud Infrastructure.",
    jobDescription: "Looking for a Senior Full Stack Engineer proficient in React, Node.js, and TypeScript.",
    overallScore: 88,
    atsWarnings: [
      "Avoid graphics/tables in section headers to ensure 100% ATS parser accuracy."
    ],
    formattingIssues: [
      "Standardize font sizes between section subheadings."
    ],
    bulletImprovements: [
      {
        original: "Worked on backend APIs",
        suggested: "Engineered high-throughput REST APIs handling 50k+ daily active requests",
        reason: "Adds quantifiable metrics and strong action verbs."
      }
    ],
    strengths: [
      "Clear chronological career progression",
      "Demonstrated experience with React and Node.js core stack"
    ],
    jobMatch: {
      matchScore: 85,
      hardSkillsScore: 90,
      softSkillsScore: 80,
      experienceScore: 85,
      matchedSkills: ["React", "Node.js", "REST APIs", "Full Stack"],
      missingSkills: ["TypeScript", "Docker", "CI/CD"]
    }
  };

  const createdAnalysis = await Analysis.create(sampleData);
  console.log("✅ Analysis document created successfully with ID:", createdAnalysis._id);

  // 3. Query documents from database
  console.log("\n🔍 Querying database for saved analyses...");
  const totalCount = await Analysis.countDocuments();
  console.log(`📊 Total records in MongoDB 'analyses' collection: ${totalCount}`);

  const fetchedItem = await Analysis.findById(createdAnalysis._id);
  console.log("\n📄 Retrieved Document Structure from MongoDB:");
  console.log(JSON.stringify(fetchedItem, null, 2));

  console.log("\n============================================");
  console.log("🎉 MongoDB Database Demo Completed Successfully!");
  console.log("============================================\n");

  await disconnectDB();
  process.exit(0);
}

runDemo().catch((err) => {
  console.error("❌ MongoDB Demo Error:", err);
  process.exit(1);
});
