import { z } from "zod";
const jobs = z.array(z.string().trim().min(1).max(12000)).max(3);
export const input = z
  .object({
    resumeText: z.string().trim().max(60000).default(""),
    jobs: z
      .string()
      .max(74000)
      .default("[]")
      .transform((value, ctx) => {
        try {
          return JSON.parse(value);
        } catch {
          ctx.addIssue({ code: "custom", message: "Invalid jobs" });
          return z.NEVER;
        }
      })
      .pipe(jobs),
    save: z.enum(["true", "false"]).default("false"),
  })
  .strict();
const list = z.array(z.string().trim().min(1).max(500)).max(20);
const percent = z.number().int().min(0).max(100);
export const feedback = z.object({
  transcript: z.string().max(60000).optional(),
  strengths: list,
  atsWarnings: list,
  formattingIssues: list,
  bulletImprovements: z
    .array(
      z.object({
        original: z.string().min(1).max(500),
        suggested: z.string().min(1).max(500),
        reason: z.string().max(500),
      }),
    )
    .max(10),
  jobMatches: z
    .array(
      z.object({
        title: z.string().max(60),
        hardSkillsScore: percent,
        softSkillsScore: percent,
        experienceScore: percent,
        matchedSkills: list,
        missingSkills: list,
      }),
    )
    .max(3),
});
