import { score } from "./scoring.js";
import { fail } from "./security.js";

function roleMatch(text, job, index) {
  const { matched, missing } = score(text, job);
  const count = matched.length + missing.length;
  return {
    title: "Role " + (index + 1),
    matchScore: count ? Math.round((100 * matched.length) / count) : 0,
    matchedSkills: matched,
    missingSkills: missing,
  };
}
export function coach(doc, jobs = []) {
  const text = doc.text?.trim();
  if (!text)
    throw fail(
      422,
      "No readable text found. Paste your resume or upload a text-based PDF or DOCX.",
    );
  const report = score(text, jobs[0]);
  const strengths = [],
    atsWarnings = [],
    formattingIssues = [],
    bulletImprovements = [];
  const d = report.detected;
  if (d.Email && d.Phone)
    strengths.push("Both email and phone details were detected.");
  else
    atsWarnings.push(
      "Check that your " +
        (!d.Email && !d.Phone
          ? "email address and phone number"
          : !d.Email
            ? "email address"
            : "phone number") +
        " appear as selectable text.",
    );
  for (const key of ["Education", "Skills"])
    if (!d[key])
      atsWarnings.push(
        "Use a clear " + key + " heading so parsers can identify the section.",
      );
  if (!d.Experience && !d.Projects)
    atsWarnings.push(
      "Add an Experience or Projects heading above your work examples.",
    );
  else strengths.push("A work or project section is clearly labeled.");
  if (report.breakdown[2].points > 0)
    strengths.push(
      "The resume includes measurable details. Check that each number explains your contribution.",
    );
  else
    atsWarnings.push(
      "Consider describing scale, time saved or outcomes where you can verify them.",
    );
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (lines.some((l) => l.length > 160))
    formattingIssues.push(
      "Some lines exceed 160 characters. Break dense paragraphs into shorter bullets.",
    );
  if (lines.some((l) => l.includes("\uFFFD")))
    formattingIssues.push(
      "Some characters did not extract cleanly. Check the source font or export a new PDF.",
    );
  for (const original of lines) {
    const plain = original.replace(/^[-•*▪]\s*/, "");
    const suggested = plain
      .replace(
        /^I (built|implemented|created|designed|developed|managed|led|tested|improved)\b/i,
        (_, verb) => verb[0].toUpperCase() + verb.slice(1),
      )
      .replace(/^was responsible for managing\b/i, "Managed")
      .replace(/^responsible for developing\b/i, "Developed")
      .replace(/^responsible for testing\b/i, "Tested");
    if (plain !== suggested)
      bulletImprovements.push({
        original,
        suggested,
        reason: "Lead with the action and preserve the original facts.",
      });
    if (bulletImprovements.length === 6) break;
  }
  const jobMatches = jobs.map((job, i) => roleMatch(text, job, i));
  return {
    ...report,
    text,
    resumeFileName: doc.name,
    strengths,
    atsWarnings,
    formattingIssues,
    bulletImprovements,
    jobMatches,
    jobMatch: jobMatches[0] || null,
    visual: false,
    mode: "rules",
  };
}
