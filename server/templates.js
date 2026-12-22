import { practice } from "./practice.js";
import { fail } from "./security.js";

function organize(notes) {
  const fields = {
    summary: "",
    education: "",
    experience: "",
    projects: "",
    skills: "",
  };
  let section = "summary";
  for (const line of notes
    .split(/\n+|(?<=[.!?])\s+/)
    .map((v) => v.trim())
    .filter(Boolean)) {
    const heading = line.match(
      /^(summary|profile|education|experience|projects?|skills)\s*(?::\s*|$)/i,
    );
    let value = line;
    if (heading) {
      section = heading[1]
        .toLowerCase()
        .replace(/^profile$/, "summary")
        .replace(/^project$/, "projects");
      value = line.slice(heading[0].length);
    } else if (
      /^(bsc|msc|b\.?tech|bachelor|master|degree|university)\b/i.test(line)
    )
      section = "education";
    else if (/^skills?\s/i.test(line)) {
      section = "skills";
      value = line.replace(/^skills?\s+/i, "");
    } else if (
      /^(built|created|developed|designed|implemented)\b/i.test(line) &&
      section !== "experience"
    )
      section = "projects";
    fields[section] = [fields[section], value].filter(Boolean).join("\n");
  }
  if (
    Object.values(fields).some((v) => v.length > 6000) ||
    !Object.values(fields).some(Boolean)
  )
    throw fail(
      422,
      "Please split your notes under section headings or enter them manually.",
    );
  return fields;
}
function polish(section, value) {
  if (section === "skills")
    return [
      ...new Set(
        value
          .split(/[,;|\n]+/)
          .map((v) =>
            v
              .trim()
              .replace(/^[-•]\s*/, "")
              .replace(/\.$/, ""),
          )
          .filter(Boolean),
      ),
    ].join(" · ");
  if (["experience", "projects"].includes(section))
    return value
      .split("\n")
      .map((v) =>
        v
          .trim()
          .replace(/^[-•]\s*/, "")
          .replace(
            /^I (built|created|designed|managed|led|developed)\b/i,
            (_, v) => v[0].toUpperCase() + v.slice(1),
          ),
      )
      .map((v) => (v ? "• " + v : ""))
      .join("\n");
  if (section === "summary")
    return value.replace(/\s+/g, " ").replace(/([a-z])$/i, "$1.");
  return value;
}
export function template(action, input) {
  const { draft, notes, role } = input;
  if (action === "build") return { ...organize(notes), fallback: true };
  if (action === "improve") {
    const changes = Object.entries(draft)
      .filter(([, v]) => v)
      .map(([section, v]) => ({
        section,
        suggested: polish(section, v),
        reason:
          section === "skills"
            ? "Group distinct skills for quick scanning."
            : section === "summary"
              ? "Standardize spacing and punctuation."
              : "Make each line easier to scan.",
      }))
      .filter(
        (c) =>
          c.suggested &&
          c.suggested.length <= 6000 &&
          c.suggested !== draft[c.section],
      );
    return { changes, fallback: true };
  }
  if (action === "letter") {
    const target = role.split(/\n|[.!?]\s/)[0].slice(0, 130);
    const evidence =
      [draft.summary, draft.experience, draft.projects]
        .filter(Boolean)
        .map((v) =>
          v
            .split("\n")[0]
            .replace(/^[-•]\s*/, "")
            .slice(0, 380),
        )
        .join("\n\n") || draft.education;
    return {
      fallback: true,
      letter: [
        "Dear Hiring Team,",
        "I’m writing about your opening for " + target.replace(/\.$/, "") + ".",
        evidence.slice(0, 1600),
        draft.skills
          ? "My skills include " +
            draft.skills.slice(0, 300).replace(/\.$/, "") +
            "."
          : "",
        "I would welcome the chance to discuss how my experience could contribute to your team. Thank you for considering my application.",
        "Sincerely,",
      ]
        .filter(Boolean)
        .join("\n\n"),
    };
  }
  return practice(action, input);
}
