import { z } from "zod";
import { blank, labels, profiles } from "./intelligence";
export const stages = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
export const templates = [
  "Classic",
  "Ledger",
  "Mint",
  "Column",
  "Journal",
  "Slate",
  "Studio",
  "Outline",
  "Editorial",
  "Compact",
  "Campus",
  "Mono",
];
const keys = Object.keys(labels);
const str = z.string().max(60000);
const short = z.string().max(600);
const resume = z.object({
  fields: z.object(Object.fromEntries(keys.map((k) => [k, str]))),
  name: short,
  contact: str,
  order: z
    .array(z.enum(keys))
    .length(keys.length)
    .refine((a) => new Set(a).size === keys.length),
  template: z.enum(templates),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  font: z.enum(["Arial", "Georgia", "Verdana", "Courier New"]),
  margin: z.number().min(12).max(64),
  size: z.number().min(10).max(18),
  spacing: z.number().min(1).max(2),
  link: short,
});
export const schema = z.object({
  format: z.literal(1),
  chats: z
    .array(
      z
        .array(
          z.object({
            mode: z.enum(
              "coach resume review summary bullets projects match letter email linkedin interview roadmap ideas coding careers negotiation grammar".split(
                " ",
              ),
            ),
            question: z.string().max(2000),
            answer: z.string().max(12000),
            local: z.boolean(),
            device: z.literal(true).optional(),
            cached: z.literal(true).optional(),
          }),
        )
        .max(12),
    )
    .max(5)
    .optional(),
  level: z.enum(["student", "experienced"]).optional(),
  days: z.union([z.literal(30), z.literal(60), z.literal(90)]).optional(),
  compact: z.boolean().optional(),
  accent: z.enum(["Mint", "Blue", "Plum", "Orange"]).optional(),
  library: z
    .array(z.object({ name: short, resume }))
    .max(10)
    .optional(),
  certificates: z
    .array(z.object({ name: short, expiry: short }))
    .max(50)
    .optional(),
  dsa: z.array(z.number().int().min(0).max(7)).max(8).optional(),
  revisionCards: z
    .record(
      z.string().regex(/^[0-5]$/),
      z.object({ days: z.number().min(1).max(60), next: short }),
    )
    .optional(),
  syncRef: z
    .object({
      id: z.string().regex(/^[a-f0-9]{64}$/),
      version: z.number().int().positive(),
    })
    .optional(),
  resume,
  versions: z.array(z.object({ date: short, resume })).max(10),
  target: str,
  notes: str,
  letter: str,
  track: z.enum(Object.keys(profiles)),
  done: z.array(short).max(500),
  practice: z
    .array(
      z.object({
        date: short,
        question: short,
        score: z.number().min(0).max(100),
        answer: str,
      }),
    )
    .max(40),
  jobs: z
    .array(
      z.object({
        id: short,
        company: short,
        title: short,
        stage: z.enum(stages),
        date: short,
        follow: short,
        interview: short,
        url: short,
        notes: str,
      }),
    )
    .max(250),
  audits: z
    .array(
      z.object({ name: short, score: z.number().min(0).max(100), date: short }),
    )
    .max(30),
  bio: str,
  website: short,
  headline: short,
});
export function fresh() {
  return {
    format: 1,
    resume: {
      fields: blank(),
      name: "",
      contact: "",
      order: keys,
      template: "Classic",
      color: "#106e63",
      font: "Arial",
      margin: 32,
      size: 13,
      spacing: 1.5,
      link: "",
    },
    versions: [],
    target: "",
    notes: "",
    letter: "",
    track: "Frontend developer",
    done: [],
    practice: [],
    jobs: [],
    audits: [],
    bio: "",
    website: "",
    headline: "",
  };
}
export const today = () => new Date().toLocaleDateString("sv-SE");
export const sample =
  "Maya Shah\nmaya@example.com · +91 9000000000\nProfile\nFrontend developer building accessible tools for students.\nExperience\nProduct engineering intern, 2024 – 2025\n• I built a course finder in React.js for 700 students.\n• Worked on performance improvements.\nProjects\n• Created a study planner using JavaScript and CSS.\n• Reduced load time by 28%.\nEducation\nB.Tech in Computer Science, 2025\nSkills\nReact, JS, CSS, HTML, Git, SQL";
export const sampleJob =
  "Frontend developer with React, JavaScript, TypeScript, HTML, CSS, Git, accessibility and testing.";
export const safeLink = (value) => {
  try {
    const url = new URL(value);
    if (/^https?:$/.test(url.protocol) && !url.username && !url.password)
      return url.href;
  } catch {}
  return "";
};
