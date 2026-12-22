import { template } from "./templates.js";
import { z } from "zod";
const sections = ["summary", "experience", "projects", "education", "skills"];
const short = z.string().trim().min(1).max(1400);
const fields = z.object(
  Object.fromEntries(sections.map((key) => [key, z.string().trim().max(6000)])),
);
export const studioInput = z
  .object({
    action: z.enum([
      "build",
      "letter",
      "improve",
      "questions",
      "review",
      "roadmap",
    ]),
    draft: fields,
    role: z.string().trim().max(8000),
    notes: z.string().trim().max(16000).default(""),
    question: short.optional(),
    answer: z.string().trim().min(1).max(4000).optional(),
  })
  .strict()
  .refine(
    (x) =>
      (x.action === "build" ? x.notes : Object.values(x.draft).some(Boolean)) &&
      (!["letter", "roadmap"].includes(x.action) || x.role) &&
      (x.action !== "review" || (x.question && x.answer)),
  );
export function assist({ action, ...input }) {
  return { ...template(action, input), mode: "rules" };
}
