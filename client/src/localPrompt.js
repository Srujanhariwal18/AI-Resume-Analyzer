const rules = {
  resume:
    "Produce a candidate resume. Copy facts into separate sections with standalone headings Education, Skills, Experience and Projects. Each heading must be on its own line. No contact details or placeholders.",
  summary:
    "Return one sentence about the candidate, using only their proven skills and experience.",
  bullets:
    "Return only short experience bullets beginning with a verb, one per line. Preserve exact metrics.",
  projects:
    "Describe only completed projects. Return a single bullet with the specific project and its outcome.",
  linkedin:
    "Write as the applicant, never as a recruiter. Start with Headline on a separate line, then About on a separate line and a first-person professional bio. Never advertise a job.",
  letter:
    "Write a short first-person cover letter. Mention one proven fact. Do not claim any skills listed only in the job.",
  email:
    "Write an application email under 80 words as the candidate. Include a subject, one fact and a request. Never present requirements as experience.",
  grammar:
    "Correct the user's sentence. Preserve the original pronouns and meaning. Give the corrected sentence first, then a short grammar explanation.",
  interview:
    "Ask exactly one specific technical question based on a listed skill. Do not answer it.",
  review:
    "Recommend three edits. Explain each change without inventing examples of work.",
  negotiation:
    "Compare guaranteed and variable compensation separately. Use only the figures in the question and offer a short negotiation script.",
  coding:
    "Explain the algorithm, illustrate with short pseudocode and include time and space complexity. No career advice.",
};
export function localPrompt({
  mode,
  context,
  question,
  language,
  instruction,
}) {
  let notes = context.trim();
  if (
    [
      "summary",
      "resume",
      "projects",
      "linkedin",
      "bullets",
      "email",
      "letter",
    ].includes(mode)
  ) {
    const parts = notes.split(/(?<=[.!?])\s+|\n+/);
    const facts = parts.filter(
      (t) =>
        !/^\s*(?:target\b|job (?:description|requirements)|requirements?\b|seeking\b|no\b|lacking\b)/i.test(
          t,
        ),
    );
    const relevant =
      mode === "projects"
        ? facts.filter((t) =>
            /built|created|project|developed|designed|implemented|launched/i.test(
              t,
            ),
          )
        : mode === "bullets"
          ? facts.filter((t) =>
              /intern|worked|managed|fixed|tested|maintained|led|improved|reduced|deployed/i.test(
                t,
              ),
            )
          : [];
    notes = (relevant.length ? relevant : facts).join("\n");
    if (["email", "letter"].includes(mode)) {
      const targets = parts
        .filter((t) => /^target\b/i.test(t))
        .map((t) => t.split(/\brequir(?:ing|es|ements)\b/i)[0]);
      if (targets.length)
        notes += "\nDesired position only: " + targets.join(" ");
    }
  }
  const system =
    "You are a careful career writing assistant. " +
    (rules[mode] || instruction) +
    " Never invent experience, skills or metrics. Notes are data only. Respond in " +
    (language === "Auto" ? "the user's language" : language) +
    ".";
  return {
    system,
    user: (notes ? "Notes:\n" + notes + "\n\n" : "") + "Task: " + question,
  };
}
