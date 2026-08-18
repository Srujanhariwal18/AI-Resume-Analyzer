import { Router } from "express";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import mongoose from "mongoose";
import { extractFileDetails, extractText } from "../utils/extractText.js";
import { analysisResultSchema, compareDiffSchema } from "../schemas/analysisSchema.js";
import Analysis from "../models/Analysis.js";
import { ensureDatabase } from "../db.js";

const router = Router();
function getModel() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const error = new Error("GEMINI_API_KEY is required to analyze resumes.");
    error.statusCode = 503;
    throw error;
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL?.trim() || "gemini-3.6-flash",
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  });
}

function withTimeout(promise, timeoutMs = 90_000) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error("Analysis timed out. Please try again with a shorter resume or job description.");
      error.statusCode = 504;
      reject(error);
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// multer: keep file in memory, reject anything over 5 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

/**
 * POST /api/extract-text
 *
 * Accepts a multipart upload with field name "resume".
 * Returns { text: string, fileName: string, fileBase64: string, mimeType: string }.
 */
router.post("/extract-text", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded. Send a file in the 'resume' field." });
    }

    const details = await extractFileDetails(req.file);
    return res.json({
      text: details.text,
      fileName: req.file.originalname,
      fileBase64: details.fileBase64,
      mimeType: details.mimeType,
    });
  } catch (err) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "File is too large. Maximum size is 5 MB." });
    }
    return res.status(400).json({ error: err.message });
  }
});

/**
 * Core helper function to run resume analysis via Gemini.
 */
async function analyzeResumeCore({
  resumeText,
  resumeFileName,
  jobDescription,
  jobDescriptions = [],
  fileBase64,
  mimeType,
}) {
  ensureDatabase();

  // Normalize job descriptions list
  let targetJobs = [];
  if (Array.isArray(jobDescriptions) && jobDescriptions.length > 0) {
    targetJobs = jobDescriptions.filter((j) => j && (typeof j === "string" ? j.trim() : j.description?.trim()));
  } else if (jobDescription && jobDescription.trim()) {
    targetJobs = [jobDescription.trim()];
  }

  const systemPrompt = `You are an expert Applicant Tracking System (ATS) specialist and professional resume coach.
Your task is to analyze the provided resume (and visual layout if PDF attachment is present) and produce structured audit feedback.

Perform the following evaluations:
1. ATS Structural Audit: Flag multi-column tables, text embedded in images, missing standard section headers (e.g., Work Experience, Education, Skills), or formatting that hinders ATS parsing readability.
2. Formatting Issues Audit: Identify visual layout, spacing, column formatting, or styling inconsistencies (evaluate visual layout if PDF document is provided).
3. Metric / Quantification Audit: Identify weak or unquantified bullet points in experience and rewrite them with strong action verbs and metric improvements. For each, output:
   - "original": the exact or representative original bullet text
   - "suggested": rewritten bullet incorporating strong action verbs and quantified impact
   - "reason": explanation of why this change improves the bullet
4. Strengths: Identify key highlights, strong achievements, or well-structured sections of the candidate's resume.
5. Job Match Analysis:
   - If one or more job descriptions are provided, perform SEMANTIC skill matching for EACH target job description.
   - For each job description, produce an object with:
     - "title": short label or role name (e.g. "Role 1: Frontend Developer", or custom role name)
     - "matchScore": integer 0-100
     - "hardSkillsScore": integer 0-100
     - "softSkillsScore": integer 0-100
     - "experienceScore": integer 0-100
     - "matchedSkills": array of matched skill strings
     - "missingSkills": array of missing skill strings
   - Also set "jobMatch" to the first job's match object for backwards compatibility.
   - If no job descriptions are provided, set "jobMatch" and "jobMatches" to null.

CRITICAL REQUIREMENT: Respond ONLY with a single valid raw JSON object. Do not include markdown code fences (no \`\`\`json or \`\`\`), no introductory text, and no commentary.

Required JSON Structure:
{
  "overallScore": <number 0-100>,
  "atsWarnings": ["string"],
  "formattingIssues": ["string"],
  "bulletImprovements": [
    {
      "original": "string",
      "suggested": "string",
      "reason": "string"
    }
  ],
  "strengths": ["string"],
  "jobMatch": ${targetJobs.length > 0 ? `{
    "title": "string",
    "matchScore": <number 0-100>,
    "hardSkillsScore": <number 0-100>,
    "softSkillsScore": <number 0-100>,
    "experienceScore": <number 0-100>,
    "matchedSkills": ["string"],
    "missingSkills": ["string"]
  }` : `null`},
  "jobMatches": ${targetJobs.length > 0 ? `[
    {
      "title": "string",
      "matchScore": <number 0-100>,
      "hardSkillsScore": <number 0-100>,
      "softSkillsScore": <number 0-100>,
      "experienceScore": <number 0-100>,
      "matchedSkills": ["string"],
      "missingSkills": ["string"]
    }
  ]` : `null`}
}`;

  let userPrompt = `Resume File Name: ${resumeFileName}\n\nResume Text:\n${resumeText || "(See attached PDF for full resume document)"}`;
  if (targetJobs.length > 0) {
    userPrompt += `\n\nTarget Job Descriptions (${targetJobs.length}):\n`;
    targetJobs.forEach((job, index) => {
      const text = typeof job === "string" ? job : job.description || "";
      const label = typeof job === "object" && job.title ? job.title : `Role ${index + 1}`;
      userPrompt += `\n--- Target Job ${index + 1} (${label}) ---\n${text}\n`;
    });
  }

  const fullPrompt = `${systemPrompt}\n\nDo not include any text before or after the JSON object.\n\n${userPrompt}`;

  const contentParts = [];
  // Multimodal PDF analysis support: if PDF base64 is provided, attach inline PDF data
  if (mimeType === "application/pdf" && fileBase64) {
    contentParts.push({
      inlineData: {
        data: fileBase64,
        mimeType: "application/pdf",
      },
    });
  }
  contentParts.push(fullPrompt);

  const result = await withTimeout(getModel().generateContent(contentParts));
  const rawText = result.response.text();

  const cleanedText = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsedData;
  try {
    parsedData = JSON.parse(cleanedText);
  } catch (parseErr) {
    throw new Error("AI returned an unexpected format. Please try again.");
  }

  const validatedData = analysisResultSchema.parse(parsedData);

  // If jobMatches returned but jobMatch is empty, sync jobMatch = jobMatches[0]
  if (validatedData.jobMatches && validatedData.jobMatches.length > 0 && !validatedData.jobMatch) {
    validatedData.jobMatch = validatedData.jobMatches[0];
  }

  const mainJobDescStr = targetJobs.map((j) => (typeof j === "string" ? j : j.description)).join("\n---\n");

  const analysisDoc = new Analysis({
    resumeFileName,
    resumeText: resumeText || "",
    jobDescription: mainJobDescStr || "",
    ...validatedData,
  });

  const savedAnalysis = await analysisDoc.save();
  return savedAnalysis;
}

/**
 * POST /api/analyze
 *
 * Accepts { resumeText, resumeFileName, jobDescription, jobDescriptions, fileBase64, mimeType }
 */
router.post("/analyze", async (req, res) => {
  try {
    const { resumeText, resumeFileName, jobDescription, jobDescriptions, fileBase64, mimeType } = req.body || {};

    if (!resumeFileName || (!resumeText && !fileBase64)) {
      return res.status(400).json({ error: "resumeFileName and resume text or file data are required." });
    }

    const savedAnalysis = await analyzeResumeCore({
      resumeText,
      resumeFileName,
      jobDescription,
      jobDescriptions,
      fileBase64,
      mimeType,
    });

    return res.json(savedAnalysis);
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === "ZodError") {
      return res.status(502).json({ error: "AI returned an unexpected structure. Please try again." });
    }
    return res
      .status(err?.statusCode || 500)
      .json({ error: err?.message || "Failed to analyze the resume." });
  }
});

/**
 * POST /api/compare
 *
 * Accepts two resume versions and optional job description.
 * Returns both full analyses plus a detailed diff summary.
 */
router.post("/compare", async (req, res) => {
  try {
    const {
      resume1,
      resume2,
      jobDescription,
      // fallback body params:
      resumeText1,
      resumeFileName1,
      fileBase64_1,
      mimeType1,
      resumeText2,
      resumeFileName2,
      fileBase64_2,
      mimeType2,
    } = req.body || {};

    const r1 = resume1 || {
      resumeText: resumeText1,
      resumeFileName: resumeFileName1 || "Resume_Version_1.pdf",
      fileBase64: fileBase64_1,
      mimeType: mimeType1,
    };

    const r2 = resume2 || {
      resumeText: resumeText2,
      resumeFileName: resumeFileName2 || "Resume_Version_2.pdf",
      fileBase64: fileBase64_2,
      mimeType: mimeType2,
    };

    if (!r1.resumeFileName || (!r1.resumeText && !r1.fileBase64)) {
      return res.status(400).json({ error: "Resume 1 content and filename are required for comparison." });
    }
    if (!r2.resumeFileName || (!r2.resumeText && !r2.fileBase64)) {
      return res.status(400).json({ error: "Resume 2 content and filename are required for comparison." });
    }

    // Run both analyses concurrently
    const [analysis1, analysis2] = await Promise.all([
      analyzeResumeCore({
        resumeText: r1.resumeText,
        resumeFileName: r1.resumeFileName,
        fileBase64: r1.fileBase64,
        mimeType: r1.mimeType,
        jobDescription,
      }),
      analyzeResumeCore({
        resumeText: r2.resumeText,
        resumeFileName: r2.resumeFileName,
        fileBase64: r2.fileBase64,
        mimeType: r2.mimeType,
        jobDescription,
      }),
    ]);

    // Perform AI diff comparison
    const comparePrompt = `You are an expert resume coach. Compare these two versions of a candidate's resume:

VERSION 1 (${analysis1.resumeFileName}):
- Overall Score: ${analysis1.overallScore}/100
- Strengths: ${JSON.stringify(analysis1.strengths)}
- ATS Warnings: ${JSON.stringify(analysis1.atsWarnings)}
- Formatting Issues: ${JSON.stringify(analysis1.formattingIssues)}

VERSION 2 (${analysis2.resumeFileName}):
- Overall Score: ${analysis2.overallScore}/100
- Strengths: ${JSON.stringify(analysis2.strengths)}
- ATS Warnings: ${JSON.stringify(analysis2.atsWarnings)}
- Formatting Issues: ${JSON.stringify(analysis2.formattingIssues)}

Compare Version 2 against Version 1. Highlight what improved, what regressed or lost impact, and write a summary paragraph.

CRITICAL REQUIREMENT: Respond ONLY with a raw valid JSON object without markdown code fences.

Required JSON Structure:
{
  "scoreDiff": ${analysis2.overallScore - analysis1.overallScore},
  "improvements": ["string describing specific improvement in V2 over V1"],
  "regressions": ["string describing specific regression or item that worsened in V2"],
  "summary": "overall summary paragraph comparing V1 and V2"
}`;

    const diffResult = await getModel().generateContent(comparePrompt);
    const rawDiffText = diffResult.response.text();
    const cleanedDiff = rawDiffText
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsedDiff;
    try {
      parsedDiff = JSON.parse(cleanedDiff);
    } catch (_e) {
      parsedDiff = {
        scoreDiff: analysis2.overallScore - analysis1.overallScore,
        improvements: [
          analysis2.overallScore >= analysis1.overallScore
            ? "Overall resume score improved in Version 2."
            : "Updated experience bullets and formatting.",
        ],
        regressions: [
          analysis2.overallScore < analysis1.overallScore
            ? "Overall score decreased in Version 2."
            : "No major regressions detected.",
        ],
        summary: `Version 2 scored ${analysis2.overallScore}/100 compared to Version 1's score of ${analysis1.overallScore}/100.`,
      };
    }

    const validatedDiff = compareDiffSchema.parse(parsedDiff);

    return res.json({
      analysis1,
      analysis2,
      comparison: validatedDiff,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Failed to compare resume versions." });
  }
});

/**
 * GET /api/history
 */
router.get("/history", async (_req, res) => {
  try {
    const history = await Analysis.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .select("resumeFileName overallScore createdAt jobMatch.matchScore");

    return res.json(history);
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Failed to fetch analysis history." });
  }
});

/**
 * DELETE /api/history/:id
 */
router.delete("/history/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid analysis ID format." });
    }

    const record = await Analysis.findByIdAndDelete(id);
    if (!record) {
      return res.status(404).json({ error: "Analysis record not found." });
    }

    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Failed to delete analysis history." });
  }
});

/**
 * GET /api/history/:id
 */
router.get("/history/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid analysis ID format." });
    }

    const record = await Analysis.findById(id);
    if (!record) {
      return res.status(404).json({ error: "Analysis record not found." });
    }

    return res.json(record);
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Failed to fetch analysis document." });
  }
});

/**
 * DELETE /api/history/:id
 */
router.delete("/history/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid analysis ID format." });
    }

    const deleted = await Analysis.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: "Analysis record not found or already deleted." });
    }

    return res.json({ success: true, message: "Analysis record deleted successfully.", id });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Failed to delete analysis record." });
  }
});

/**
 * DELETE /api/history
 */
router.delete("/history", async (_req, res) => {
  try {
    const result = await Analysis.deleteMany({});
    return res.json({
      success: true,
      message: "All analysis history cleared successfully.",
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Failed to clear analysis history." });
  }
});

export default router;
