import { z } from "zod";

export const bulletImprovementSchema = z.object({
  original: z.string(),
  suggested: z.string(),
  reason: z.string(),
});

export const jobMatchSchema = z.object({
  title: z.string().optional(),
  matchScore: z.number().min(0).max(100),
  hardSkillsScore: z.number().min(0).max(100),
  softSkillsScore: z.number().min(0).max(100),
  experienceScore: z.number().min(0).max(100),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
});

export const analysisResultSchema = z.object({
  overallScore: z.number().min(0).max(100),
  atsWarnings: z.array(z.string()),
  formattingIssues: z.array(z.string()),
  bulletImprovements: z.array(bulletImprovementSchema),
  strengths: z.array(z.string()),
  jobMatch: jobMatchSchema.nullable().optional(),
  jobMatches: z.array(jobMatchSchema).optional().nullable(),
});

export const compareDiffSchema = z.object({
  scoreDiff: z.number(),
  improvements: z.array(z.string()),
  regressions: z.array(z.string()),
  summary: z.string(),
});

