import { Router } from "express";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import mongoose from "mongoose";
import { extractText } from "../utils/extractText.js";
import { analysisResultSchema } from "../schemas/analysisSchema.js";
import Analysis from "../models/Analysis.js";

const router = Router();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({
  model: "gemini-3.6-flash",
  generationConfig: { temperature: 0.2 },
});

// multer: keep file in memory, reject anything over 5 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

/**
 * POST /api/extract-text
 *
 * Accepts a multipart upload with field name "resume".
 * Returns { text: string, fileName: string }.
 */
router.post("/extract-text", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded. Send a file in the 'resume' field." });
    }

    const text = await extractText(req.file);
    return res.json({ text, fileName: req.file.originalname });
  } catch (err) {
    // multer limit error
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "File is too large. Maximum size is 5 MB." });
    }
    return res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/analyze
 *
 * Accepts { resumeText, resumeFileName, jobDescription } in the body.
 * Analyzes resume text using Gemini gemini-3.6-flash model, validates structure against Zod schema,
 * saves to MongoDB via Analysis model, and returns the saved document.
 */
router.post("/analyze", async (req, res) => {
  try {
    const { resumeText, resumeFileName, jobDescription } = req.body || {};

    if (!resumeText || !resumeFileName) {
      return res.status(400).json({ error: "resumeText and resumeFileName are required." });
    }

    const systemPrompt = `You are an expert Applicant Tracking System (ATS) specialist and professional resume coach.
Your task is to analyze the provided resume text and produce structured audit feedback.

Perform the following evaluations:
1. ATS Structural Audit: Flag multi-column tables, text embedded in images, missing standard section headers (e.g., Work Experience, Education, Skills), or formatting that hinders ATS parsing readability.
2. Formatting Issues Audit: Identify visual layout or styling inconsistencies separate from ATS parsing issues (e.g., inconsistent bullet point styles, font inconsistencies, irregular date formats).
3. Metric / Quantification Audit: Identify weak or unquantified bullet points in experience and rewrite them with strong action verbs and metric improvements. For each, output:
   - "original": the exact or representative original bullet text
   - "suggested": rewritten bullet incorporating strong action verbs and quantified impact
   - "reason": explanation of why this change improves the bullet
4. Strengths: Identify key highlights, strong achievements, or well-structured sections of the candidate's resume.
5. Job Match Analysis:
   - If a job description is provided, perform SEMANTIC skill matching (e.g. "React.js" satisfies "Frontend Frameworks", not just exact keyword matching).
   - Score matchScore, hardSkillsScore, softSkillsScore, and experienceScore as integers from 0 to 100.
   - List matchedSkills and missingSkills arrays.
   - If no job description is provided, set "jobMatch" to null.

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
  "jobMatch": ${jobDescription ? `{
    "matchScore": <number 0-100>,
    "hardSkillsScore": <number 0-100>,
    "softSkillsScore": <number 0-100>,
    "experienceScore": <number 0-100>,
    "matchedSkills": ["string"],
    "missingSkills": ["string"]
  }` : `null`}
}`;

    let userPrompt = `Resume File Name: ${resumeFileName}\n\nResume Text:\n${resumeText}`;
    if (jobDescription && jobDescription.trim()) {
      userPrompt += `\n\nTarget Job Description:\n${jobDescription}`;
    }

    const fullPrompt = `${systemPrompt}\n\nDo not include any text before or after the JSON object.\n\n${userPrompt}`;
    const result = await model.generateContent(fullPrompt);
    const rawText = result.response.text();

    // Strip markdown code fences if present
    const cleanedText = rawText
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsedData;
    try {
      parsedData = JSON.parse(cleanedText);
    } catch (parseErr) {
      return res.status(502).json({ error: "AI returned an unexpected format. Please try again." });
    }

    // Validate using Zod schema
    const validatedData = analysisResultSchema.parse(parsedData);

    // Save to MongoDB
    const analysisDoc = new Analysis({
      resumeFileName,
      resumeText,
      jobDescription: jobDescription || "",
      ...validatedData,
    });

    const savedAnalysis = await analysisDoc.save();
    return res.json(savedAnalysis);
  } catch (err) {
    if (err instanceof z.ZodError || err?.name === "ZodError") {
      return res.status(502).json({ error: "AI returned an unexpected format. Please try again." });
    }
    return res.status(500).json({ error: err?.message || "An unexpected error occurred during resume analysis." });
  }
});

/**
 * GET /api/history
 *
 * Returns the 20 most recent Analysis documents, sorted newest first,
 * selecting only resumeFileName, overallScore, createdAt, and jobMatch.matchScore.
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
 * GET /api/history/:id
 *
 * Returns the full Analysis document by id, or a 404 if not found, or a 400 if the id is invalid.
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

export default router;


