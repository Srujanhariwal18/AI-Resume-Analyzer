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
