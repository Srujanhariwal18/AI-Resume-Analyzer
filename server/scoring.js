const sections = {
  Experience:
    /^(?:(?:professional|work|relevant|employment|internship) )?(?:experience|employment history|internships?)\b/im,
  Education: /^(?:education|qualifications|academic background)\b/im,
  Skills:
    /^(?:(?:technical|core|key) )?(?:skills|competencies|technologies)\b/im,
  Projects: /^(?:(?:personal|academic|selected) )?projects?\b/im,
};
function tokens(s) {
  return new Set(
    (s.toLowerCase().match(/[\p{L}][\p{L}\d+#.-]*/gu) || [])
      .map((x) => x.replace(/[.-]+$/, ""))
      .filter(
        (x) =>
          x.length >= 3 &&
          !/^(the|for|with|and|our|from|are|you|this|have|will|that|your|job|role|should|must|years|experience|skills|required|ability|work|using|can|who|team|looking|have|able|all|into|they|their|about|including|plus|good|strong)$/.test(
            x,
          ),
      ),
  );
}
export function score(text, job = "") {
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const clean = lines.join("\n");
  const detected = {
    Email: /\S+@\S+\.\S+/.test(clean),
    Phone: /\+?\d[\d ().-]{7,}\d/.test(clean),
  };
  for (const [key, re] of Object.entries(sections))
    detected[key] = re.test(clean);
  const metrics = lines.filter((l) =>
    /\d+(?:\.\d+)?\s*(?:%|x\b|users?\b|hours?\b|requests?\b|customers?\b|clients?\b|projects?\b|ms\b|seconds?\b|days?\b|teams?\b)|[$€₹]\d/i.test(
      l,
    ),
  ).length;
  const bullets = lines.filter((l) =>
    /^(?:[-•*▪]|built|created|managed|improved|led|implemented|developed|designed|reduced|delivered|increased|automated)\s/i.test(
      l,
    ),
  ).length;
  const terms = tokens(text),
    keywords = [...tokens(job)],
    matched = keywords.filter((t) => terms.has(t));
  const coverage = keywords.length ? matched.length / keywords.length : null;
  const parts = [
    ["Contact details", 15, (+detected.Email + +detected.Phone) / 2],
    [
      "Education, skills and experience or projects",
      30,
      (+detected.Education +
        +detected.Skills +
        Number(detected.Experience || detected.Projects)) /
        3,
    ],
    ["Measurable outcomes (up to three lines)", 20, Math.min(1, metrics / 3)],
    [
      "Bullets or action verbs (up to five lines)",
      20,
      Math.min(1, bullets / 5),
    ],
    [
      "Lines at most 160 characters",
      15,
      lines.filter((l) => l.length <= 160).length / Math.max(1, lines.length),
    ],
  ];
  if (coverage !== null) {
    for (const part of parts) part[1] *= 0.8;
    parts.push(["First role keyword coverage", 20, coverage]);
  }
  const breakdown = parts.map(([label, max, ratio]) => ({
    label,
    max,
    points: Math.round(max * ratio),
  }));
  return {
    detected,
    breakdown,
    overallScore: breakdown.reduce((sum, p) => sum + p.points, 0),
    matched,
    missing: keywords.filter((t) => !terms.has(t)),
  };
}
export function compare(a, b) {
  const lines = (s) =>
    s
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  function difference(left, right) {
    const counts = new Map();
    for (const line of lines(right))
      counts.set(line, (counts.get(line) || 0) + 1);
    return lines(left).filter((line) => {
      if (!counts.get(line)) return true;
      counts.set(line, counts.get(line) - 1);
      return false;
    });
  }
  const added = difference(b.text, a.text),
    removed = difference(a.text, b.text);
  const scoreDiff = b.overallScore - a.overallScore;
  const summary =
    added.length +
    " lines added and " +
    removed.length +
    " removed. Showing up to 30 of each. Score changed by " +
    (scoreDiff > 0 ? "+" : "") +
    scoreDiff +
    " points.";
  return {
    scoreDiff,
    summary,
    improvements: added.slice(0, 30),
    regressions: removed.slice(0, 30),
  };
}
