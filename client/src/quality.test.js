import { claimsToCheck } from "./assistant";
import { localPrompt } from "./localPrompt";
import { tasks, offlineTip, splitProfile, parseDraft } from "./assistant.js";
import { it, expect } from "vitest";
import { assess, profiles, organize } from "./intelligence";
import { related, tailor } from "./Insights";
import { evaluate, bank } from "./practice";
import { schema, fresh, sample } from "./state";
it("rejects repeated figures and empty headers as evidence", () => {
  const r = assess(
    "test@example.com 1234567890\nEducation\nSkills\nProjects\n- 10 users\n- 10 users\n- 10 users\n- test",
  );
  expect(r.score).toBeLessThan(35);
  expect(r.duplicates).toBeGreaterThan(0);
  expect(r.sections).not.toContain("education");
  expect(r.bullets).toBe(0);
  expect(assess(sample).score).toBeGreaterThan(r.score);
});
it("requires substance before awarding STAR points", () => {
  expect(evaluate("team goal I built result").score).toBe(0);
  expect(evaluate("team goal I built result ".repeat(8)).score).toBe(0);
});
it("provides role questions and skills across the catalogue", () => {
  for (const [role, skills] of Object.entries(profiles)) {
    expect(skills.length, role).toBeGreaterThan(0);
    expect(bank[role].length, role).toBeGreaterThan(1);
  }
});
it("distinguishes adjacent skills from matches and preserves claims", () => {
  expect(related("Django", ["python"])).toContain("python ↔ django");
  const fields = organize(sample).fields;
  expect(tailor(fields, "SQL").skills.startsWith("SQL")).toBe(true);
  expect(fields.skills.startsWith("SQL")).toBe(false);
});
it("preserves old workspaces and checks named copies", () => {
  expect(schema.parse(fresh())).toEqual(fresh());
  expect(
    schema.safeParse({ ...fresh(), library: [{ name: "Missing" }] }).success,
  ).toBe(false);
});

it("keeps a generated headline separate and ignores incomplete resume prompts", () => {
  expect(
    splitProfile("**Headline:** React student\n\n## About\nBuilt a planner."),
  ).toEqual({ headline: "React student", bio: "Built a planner." });
  expect(parseDraft("What skills should I mention?")).toEqual({});
  expect(parseDraft("Profile\nBuilt a planner.\nSkills\nReact")).toEqual({
    summary: "Built a planner.",
    skills: "React",
  });
});

it("offers distinct local help for every task before any data is saved", () => {
  const tips = Object.keys(tasks).map((mode) => offlineTip(fresh(), mode));
  expect(new Set(tips).size).toBe(17);
  expect(tips.every((t) => t.length > 50)).toBe(true);
});

it("keeps job requirements out of local applicant claims", () => {
  const input = {
    question: "Write this",
    language: "English",
    context:
      "Managed inventory. Built a catalog. Target: retail job requiring Kotlin. No Kotlin experience.",
  };
  for (const mode of [
    "resume",
    "summary",
    "bullets",
    "linkedin",
    "projects",
    "letter",
    "email",
  ])
    expect(localPrompt({ ...input, mode }).user).not.toMatch(/Kotlin/);
  expect(localPrompt({ ...input, mode: "projects" }).user).not.toMatch(
    /inventory/,
  );
  expect(localPrompt({ ...input, mode: "match" }).user).toMatch(/Kotlin/);
});

it("flags unverified metrics and expertise without counting list markers", () => {
  expect(
    claimsToCheck(
      "1. Expert in React with 25 users and 10% growth",
      "React project with 25 users",
    ),
  ).toEqual(["expert", "10%"]);
});

it("distinguishes student status from graduation and checks claims of expertise", () => {
  expect(
    claimsToCheck(
      "Graduated with expertise in CSS. Supported 25, then 30 users.",
      "Student using CSS for 25 users",
    ),
  ).toEqual(["graduated", "expertise", "30"]);
});
