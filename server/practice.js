import { score } from "./scoring.js";

// Keep practice available when the model times out. These are templates, never AI evaluations.
export function practice(action, { draft, role, answer }) {
  const text = Object.values(draft).join("\n");
  const example = (
    draft.projects ||
    draft.experience ||
    draft.skills ||
    text.trim()
  )
    .split("\n")[0]
    .slice(0, 140);
  const focus = role.split("\n")[0].slice(0, 120) || "your next role";
  if (action === "questions")
    return {
      fallback: true,
      questions: [
        "Your resume mentions “" +
          example +
          "”. What was your individual contribution and how did you measure its effect?",
        "For “" +
          focus +
          "”, how would you handle a requirement that changed just before delivery?",
        "Describe a disagreement about a decision. How did you resolve it and what would you do differently?",
      ],
    };
  if (action === "review") {
    const length = answer.split(/\s+/).length;
    const quantified = /\d/.test(answer);
    return {
      fallback: true,
      strength:
        "Your answer has " +
        length +
        " words. " +
        (quantified
          ? "It contains a number. Check that its meaning is clear."
          : "It has no numeric detail."),
      improvement:
        length < 25
          ? "Add a concrete example, your action and the outcome."
          : "Check that the answer identifies your own decision and explains its impact.",
      followUp: quantified
        ? "How was the result measured?"
        : "What evidence showed that your approach worked?",
    };
  }
  const { missing, matched } = score(text, role);
  const gap = missing
    .slice(0, 5)
    .map((t) => t.slice(0, 40))
    .join(", ");
  const evidence = gap
    ? "Terms absent from the draft: " +
      gap +
      ". Confirm which are skills you need."
    : "Choose one requirement to demonstrate in more depth. Shared terms include " +
      matched.slice(0, 4).join(", ") +
      ".";
  const weeks = [
    [
      "Select a target",
      evidence,
      "Read the role description and choose one skill you cannot yet demonstrate.",
      "Write a specific task and three success criteria.",
    ],
    [
      "Guided practice",
      "Use the requirement chosen in week one.",
      "Complete a tutorial and repeat the exercise without instructions.",
      "Save an independent example and explain one mistake.",
    ],
    [
      "Project",
      "Show how the new skill supports the role.",
      "Build a small work sample around the chosen task.",
      "Test the result against your three criteria.",
    ],
    [
      "Demonstrate progress",
      "Connect the result to a real requirement.",
      "Request feedback and revise the sample.",
      "Prepare a short demonstration and one evidence-based resume bullet.",
    ],
  ].map(([skill, evidence, practice, milestone]) => ({
    skill,
    evidence,
    practice,
    milestone,
  }));
  return { fallback: true, weeks };
}
