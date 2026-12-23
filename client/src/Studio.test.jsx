import { it, expect } from "vitest";
import {
  asText,
  assess,
  match,
  organize,
  polish,
  recommend,
  labels,
} from "./intelligence";
import { fresh, schema, sample, sampleJob, safeLink } from "./state";
import { bank, evaluate } from "./practice";
import { createCode, unlock, seal, openVault } from "./vault";
it("resolves aliases without conflating distinct languages", () => {
  const r = match(
    "React.js JS PostgreSQL Amazon Web Services C++",
    "React JavaScript Postgres AWS C++ Java C#",
  );
  expect(r.matched).toEqual([
    "react",
    "javascript",
    "postgresql",
    "aws",
    "c++",
  ]);
  expect(r.gap).toEqual(["java", "c#"]);
  expect(match("React, JS", "JavaScript").coverage).toBe(100);
  expect(match("React JS", "JavaScript").coverage).toBe(0);
  expect(match("JavaScript", "java").coverage).toBe(0);
});
it("normalizes the eight weights, flags language and scores the first role", () => {
  expect(assess("").score).toBe(0);
  for (const jobs of [
    [],
    ["and the"],
    ["management"],
    [sampleJob],
    ["React", "Figma", "Java"],
  ]) {
    const r = assess(sample, jobs);
    expect(r.breakdown.reduce((s, p) => s + p.max, 0)).toBe(100);
    expect(r.score).toBeGreaterThan(40);
    expect(r.score).toBeLessThanOrEqual(100);
  }
  expect(assess(sample, [sampleJob]).breakdown.map((p) => p.max)).toEqual([
    25, 20, 15, 15, 10, 5, 5, 5,
  ]);
  expect(
    assess("I has the the experiance\n2025-2020").issues.length,
  ).toBeGreaterThanOrEqual(4);
  expect(assess("Skills\nReact", ["React", "SQL"]).score).toBeGreaterThan(
    assess("Skills\nReact", ["SQL", "React"]).score,
  );
});
it("parses and polishes editable sections", () => {
  const r = organize(sample);
  expect(r.name).toBe("Maya Shah");
  expect(r.fields.skills).toContain("SQL");
  expect(polish("skills", "React, React, CSS")).toBe("React · CSS");
  expect(asText({ ...fresh().resume, ...r })).toContain("B.Tech");
  expect(
    organize("Student.\nBuilt tools.\nSkills Python").fields.projects,
  ).toBe("Built tools.");
});
it("scores interview evidence and fits a role from local training examples", () => {
  expect(Object.keys(bank).length).toBeGreaterThanOrEqual(35);
  expect(
    evaluate("When our team had to get faster I built an app and saved 5 hours")
      .score,
  ).toBe(100);
  expect(recommend("JS React CSS accessibility")[0].name).toBe(
    "Frontend developer",
  );
  expect(recommend("")).toEqual([]);
});
it("rejects unsafe portfolio links and malformed version imports", () => {
  expect(safeLink("javascript:alert(1)")).toBe("");
  expect(safeLink("https://example.com")).toContain("example.com");
  const d = fresh();
  d.resume.order = Object.keys(labels).map(() => "skills");
  expect(schema.safeParse(d).success).toBe(false);
});
it("round-trips an encrypted workspace and rejects an unrelated code", async () => {
  const code = createCode(),
    { token, key } = await unlock(code);
  expect(token).not.toBe(code);
  const data = { ...fresh(), bio: sample };
  const payload = await seal(key, data);
  expect(payload).not.toContain("Maya");
  expect(await openVault(key, payload)).toEqual(data);
  await expect(
    openVault((await unlock(createCode())).key, payload),
  ).rejects.toThrow();
  await expect(seal(key, { oversize: "x".repeat(310000) })).rejects.toThrow();
});
