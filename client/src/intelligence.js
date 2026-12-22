// Normalise only known equivalents. Related concepts can guide study but are not counted as exact experience.
const terms = [
  ["javascript", "js", "ecmascript", "java script"],
  ["typescript", "ts"],
  ["react", "reactjs", "react.js", "react js"],
  ["vue", "vuejs", "vue.js"],
  ["angular", "angularjs"],
  ["next.js", "nextjs"],
  ["node.js", "node", "nodejs", "node js"],
  ["express", "express.js", "expressjs"],
  ["postgresql", "postgres", "psql"],
  ["mongodb", "mongo"],
  ["mysql"],
  ["sql", "structured query language"],
  ["rest", "restful", "rest api", "rest apis"],
  ["api", "apis"],
  ["aws", "amazon web services"],
  ["azure", "microsoft azure"],
  ["gcp", "google cloud", "google cloud platform"],
  ["kubernetes", "k8s"],
  ["machine learning", "ml"],
  ["artificial intelligence", "ai"],
  ["nlp", "natural language processing"],
  ["deep learning"],
  ["power bi", "powerbi"],
  ["excel", "microsoft excel"],
  ["ux", "user experience"],
  ["ui", "user interface"],
  ["accessibility", "a11y"],
  ["css", "css3"],
  ["html", "html5"],
  ["tailwind", "tailwindcss", "tailwind css"],
  ["ci/cd", "cicd", "continuous integration and continuous delivery"],
  ["git"],
  ["github"],
  ["python"],
  ["java"],
  ["c#"],
  ["c++"],
  [".net"],
  ["pandas"],
  ["tableau"],
  ["figma"],
  ["testing"],
  ["jest"],
  ["agile"],
  ["scrum"],
  ["leadership"],
  ["communication"],
  ["collaboration"],
  ["mentoring"],
  ["analytics"],
  ["linux"],
  ["security"],
  ["networking"],
  ["design systems"],
  ["prototyping"],
  ["market research"],
  ["product management"],
  ["data analysis"],
  ["user research"],
  ["statistics"],
  ["sales"],
  ["seo"],
  ["marketing"],
  ["project management"],
  ["finance"],
  ["accounting"],
  ["research"],
  ["writing"],
  ["strategy"],
  ["planning"],
  ["operations"],
  ["budgeting"],
  ["customer service"],
  ["data structures"],
  ["algorithms"],
  ["spring boot"],
  ["spark"],
  ["tensorflow"],
  ["pytorch"],
  ["swift"],
  ["kotlin"],
  ["android"],
  ["ios"],
  ["flutter"],
  ["redis"],
  ["graphql"],
  ["django"],
  ["flask"],
  ["fastapi"],
  ["rust"],
  ["golang", "go"],
  ["php"],
  ["ruby"],
  ["salesforce"],
  ["crm"],
  ["automation"],
  ["front-end", "front end", "frontend"],
  ["back-end", "back end", "backend"],
  ["full-stack", "full stack", "fullstack"],
];
const aliases = new Map(terms.flatMap((a) => a.map((t) => [t, a[0]])));
const skills = new Set(terms.map((t) => t[0]));
const ignore = new Set(
  "the for with and our from are you this have will that your job role should must years experience skills required ability work using can who team looking able all into they their about including plus good strong applicants responsibilities requirements knowledge working developer development engineer senior junior intern company day candidates ideal position essential join familiar understanding be new building on build develop proficiency seeking preferred demonstrated design maintain software applications minimum relevant use manage equivalent excellent need professional passion".split(
    " ",
  ),
);
export function tokens(s = "") {
  const words = (
    s.toLowerCase().match(/[,;|·\n]|\.net\b|ci\/cd|[\p{L}][\p{L}\d+#.-]*/gu) ||
    []
  ).map((x) => x.replace(/[.-]+$/, ""));
  const out = [];
  for (let i = 0; i < words.length; i++) {
    let term;
    for (let n = Math.min(5, words.length - i); n > 0; n--) {
      term = aliases.get(words.slice(i, i + n).join(" "));
      if (term) {
        i += n - 1;
        break;
      }
    }
    if (term) out.push(term);
    else if (
      words[i].length >= 3 &&
      words[i].length < 45 &&
      !ignore.has(words[i])
    )
      out.push(words[i]);
  }
  return out;
}
export const roles = {
  "Frontend developer": [
    "React JS CSS accessibility",
    "HTML TypeScript JavaScript React",
    "Vue UI CSS Tailwind frontend testing",
  ],
  "Backend developer": [
    "Python Django PostgreSQL REST",
    "Node.js Express MongoDB Redis API",
    "Java SQL Spring Boot AWS backend",
  ],
  "Data analyst": [
    "Excel SQL Tableau analytics",
    "Power BI Python statistics data analysis",
    "SQL reporting dashboards pandas",
  ],
  "ML engineer": [
    "Python PyTorch machine learning",
    "NLP TensorFlow deep learning",
    "statistics data pandas algorithms AI",
  ],
  "Product designer": [
    "Figma UX prototyping",
    "user research UI design systems",
    "accessibility interfaces user experience Figma",
  ],
  "Cloud engineer": [
    "AWS Linux networking",
    "Kubernetes CI/CD Azure",
    "GCP infrastructure automation security",
  ],
  "Mobile developer": [
    "Swift iOS UI",
    "Android Kotlin mobile",
    "Flutter mobile apps testing",
  ],
  "Product manager": [
    "strategy product management leadership",
    "market research planning collaboration",
    "roadmap agile analytics customer",
  ],
  "Marketing specialist": [
    "SEO marketing analytics",
    "writing content campaigns",
    "market research sales communication CRM",
  ],
  "Operations analyst": [
    "budgeting finance operations",
    "project management Excel planning",
    "accounting customer service salesforce",
  ],
};
export const profiles = Object.fromEntries(
  Object.entries(roles).map(([r, examples]) => [
    r,
    [...new Set(tokens(examples.join(" ")).filter((t) => skills.has(t)))],
  ]),
);
// Multinomial naive Bayes fitted to a small labelled set in the browser.
const classes = Object.entries(roles).map(([name, docs]) => {
  const bag = tokens(docs.join(" "));
  const counts = new Map();
  for (const word of bag) counts.set(word, (counts.get(word) || 0) + 1);
  return { name, counts, size: bag.length };
});
const vocab = new Set(classes.flatMap((c) => [...c.counts.keys()]));
export function recommend(text) {
  const words = [...new Set(tokens(text).filter((w) => vocab.has(w)))];
  return classes
    .map((c) => ({
      name: c.name,
      evidence: words.filter((w) => c.counts.has(w)),
      rank: words.reduce(
        (v, w) =>
          v + Math.log(((c.counts.get(w) || 0) + 1) / (c.size + vocab.size)),
        0,
      ),
    }))
    .filter((x) => x.evidence.length)
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 3);
}
const percent = (a, b) => (b ? Math.round((100 * a) / b) : 0);
export function match(text, job) {
  const terms = new Set(tokens(text)),
    target = [...new Set(tokens(job))];
  const matched = target.filter((t) => terms.has(t)),
    missing = target.filter((t) => !terms.has(t));
  const required = target.filter((t) => skills.has(t)),
    gap = required.filter((t) => !terms.has(t));
  return {
    matched,
    missing,
    required,
    gap,
    total: target.length,
    coverage: percent(matched.length, target.length),
    relevance: percent(required.length - gap.length, required.length),
  };
}
export const labels = {
  summary: "Profile",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  skills: "Skills",
  certifications: "Certifications",
  achievements: "Achievements",
};
const headings = {
  summary: "summary|profile|objective|about me",
  experience:
    "(?:professional |work |relevant )?experience|internships?|employment(?: history)?",
  projects: "(?:personal |academic |selected )?projects?",
  skills: "(?:technical |core |key )?skills|technologies|competencies",
  education: "education|qualifications|academic background",
  certifications: "certifications?|certificates?|licenses",
  achievements: "achievements?|awards?",
};
const headers = Object.entries(headings).map(([key, exp]) => [
  key,
  new RegExp("^(?:" + exp + ")\\s*(?:[:–-]\\s*|$)", "i"),
]);
const heading = (line) => headers.find(([, pattern]) => pattern.test(line));
export const blank = () =>
  Object.fromEntries(Object.keys(labels).map((k) => [k, ""]));
export function organize(text) {
  const fields = blank();
  let name = "",
    contact = "",
    section = "summary";
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const [i, line] of lines.entries()) {
    const h = heading(line);
    let rest = line;
    if (h) {
      section = h[0];
      rest = line.replace(h[1], "");
    } else if (
      i < 4 &&
      /@|https?:\/\/|(?:\+?\d[\d ()-]{8,}\d)/i.test(line) &&
      !h &&
      section === "summary"
    ) {
      contact = [contact, line].filter(Boolean).join(" · ");
      continue;
    } else if (
      !i &&
      lines.length > 1 &&
      line.length < 55 &&
      !/[.:,]/.test(line) &&
      /@|\d{8,}/.test(lines.slice(1, 4).join(""))
    ) {
      name = line;
      continue;
    } else if (
      /^(?:b\.?tech|bachelor|m\.?sc|university|master of)\b/i.test(line)
    )
      section = "education";
    else if (/^skills?\s+/i.test(line)) {
      section = "skills";
      rest = line.replace(/^skills?\s+/i, "");
    } else if (
      section === "summary" &&
      /^(?:built|created|implemented|designed|developed)\b/i.test(line)
    )
      section = "projects";
    if (rest)
      fields[section] = [fields[section], rest].filter(Boolean).join("\n");
  }
  return { fields, name, contact };
}
export function asText({ fields, name, contact, order }) {
  return [
    name,
    contact,
    ...order
      .filter((k) => fields[k].trim())
      .map((k) => labels[k] + "\n" + fields[k]),
  ]
    .filter(Boolean)
    .join("\n");
}
export function polish(key, value) {
  if (key === "skills")
    return [
      ...new Set(
        value
          .split(/[,;|·\n]+/)
          .map((s) => s.trim().replace(/\.$/, ""))
          .filter(Boolean),
      ),
    ].join(" · ");
  if (key === "summary")
    return value
      .trim()
      .replace(/\s+/g, " ")
      .replace(/([a-z])$/i, "$1.");
  return value
    .split("\n")
    .map((l) =>
      l
        .trim()
        .replace(/^[-•*▪]\s*/, "")
        .replace(
          /^I (built|led|developed|created|designed|managed|tested|implemented|improved)\b/i,
          (_, s) => s[0].toUpperCase() + s.slice(1),
        )
        .replace(/^responsible for managing\b/i, "Managed")
        .replace(/^responsible for developing\b/i, "Developed"),
    )
    .map((l) =>
      l && ["experience", "projects", "achievements"].includes(key)
        ? "• " + l
        : l,
    )
    .join("\n");
}
const usage = [
  [/\b([a-z]+)\s+\1\b/i, "Remove the repeated word."],
  [
    /\b(?:I has|we has|they has|I is|we is|I are|they is|was were|have went|have did|has been work)\b/i,
    "Check subject and verb agreement.",
  ],
  [
    /\b(?:a [aeio][a-z]+|an [bcdfgjklmpqrstvwxyz][a-z]+)\b/i,
    "Check whether the next sound needs a or an.",
  ],
  [/\s[,.;!?]|[,;][a-zA-Z]|[!?]{2,}/, "Review punctuation and spacing."],
  [
    /\b(?:teh|recieve|experiance|managment|succesful|acheived|responsibile|seperate)\b/i,
    "Check spelling.",
  ],
  [
    /\b(?:go-getter|synergy|rockstar|hardworking|results[- ]driven|team player|highly motivated)\b/i,
    "Replace a buzzword with a concrete example.",
  ],
  [
    /^(?:[-•*]\s*)?(?:helped|worked on|responsible for|did|assisted)\b/i,
    "Start with a specific action you took.",
  ],
];
const metric =
  /\b\d+(?:\.\d+)?\s*(?:%|x\b|users?\b|hours?\b|requests?\b|customers?\b|clients?\b|projects?\b|ms\b|seconds?\b|days?\b|teams?\b|people\b)|[$€₹]\d/i;
const action =
  /^(?:[-•*▪]|(?:I )?(?:built|created|managed|improved|led|implemented|developed|designed|reduced|delivered|increased|automated|tested|collaborated|launched|analyzed|mentored|optimized))\s/i;
export function assess(text, jobs = []) {
  const clean = text.trim(),
    lines = text.split(/\r?\n/),
    issues = [],
    detected = new Set(),
    markers = new Set();
  let quantified = 0,
    bullets = 0,
    long = 0,
    errors = 0,
    dateIssue = false;
  const edits = [];
  lines.forEach((raw, i) => {
    let line = raw.trim();
    if (!line) return;
    const add = (hint) => issues.push({ line: i + 1, hint, text: line });
    const h = heading(line);
    if (h) detected.add(h[0]);
    if (metric.test(line)) quantified++;
    if (action.test(line)) bullets++;
    if (line.length > 160 || line.split(/\s+/).length > 30) {
      long++;
      add("Break this line into shorter statements.");
    }
    if (/^[-•*▪]\s/.test(line)) markers.add(line[0]);
    for (const [re, hint] of usage)
      if (re.test(line)) {
        errors++;
        add(hint);
      }
    for (const range of line.matchAll(
      /\b((?:19|20)\d{2})\s*[-–—]\s*((?:19|20)\d{2})\b/g,
    ))
      if (+range[1] > +range[2]) {
        add("The end year precedes the start year.");
        dateIssue = true;
      }
    const alt = polish("experience", line).replace(/^• /, "");
    if (alt !== line.replace(/^[-•*▪]\s*/, "") && edits.length < 8)
      edits.push({
        original: line,
        suggested: alt,
        reason: "Lead with the action.",
      });
  });
  const email = /[^\s@]{1,80}@[^\s@]{1,200}\.[^\s@]{2,24}/.test(clean),
    phone = /(?:^|[^\d])(?:\+?\d[\d ().-]{7,}\d)(?!\d)/.test(
      clean.replace(/\b\d{4}\s*[-–—]\s*\d{4}\b/g, ""),
    );
  const matches = jobs.filter((j) => j.trim()).map((j) => match(text, j));
  const first = matches[0],
    parts = [];
  function part(label, max, ratio, tip) {
    parts.push({ label, max, ratio: Math.max(0, Math.min(1, ratio)), tip });
  }
  if (first?.total)
    part(
      "Job keywords",
      25,
      first.coverage / 100,
      "Review missing role terms. Include only relevant experience.",
    );
  if (first?.required.length)
    part(
      "Relevant skills",
      20,
      first.relevance / 100,
      "Show a project that demonstrates a required skill.",
    );
  part(
    "Experience & impact",
    15,
    (Math.min(1, quantified / 3) + Math.min(1, bullets / 4)) / 2,
    "Lead with action verbs and show three measurable outcomes where you have evidence.",
  );
  const sections =
    ["skills", "education"].filter((k) => detected.has(k)).length +
    Number(detected.has("experience") || detected.has("projects"));
  part(
    "Resume structure",
    15,
    sections / 3,
    "Use clear Skills, Education and Experience or Projects headings.",
  );
  part(
    "Language & clarity",
    10,
    clean.length < 60 ? 0 : 1 - (errors + long) * 0.15,
    "Review highlighted wording and include enough detail to assess readability.",
  );
  part(
    "Education & credentials",
    5,
    detected.has("education") || detected.has("certifications") ? 1 : 0,
    "Label your education or certifications.",
  );
  part(
    "Contact details",
    5,
    (+email + +phone) / 2,
    "Check that your phone and email are readable.",
  );
  part(
    "Text formatting",
    5,
    clean
      ? 1 -
          Number(markers.size > 1) * 0.35 -
          Number(dateIssue) * 0.35 -
          Number(long > 0) * 0.3
      : 0,
    "Use a consistent bullet style, short lines and chronological date ranges.",
  );
  const total = parts.reduce((a, b) => a + b.max, 0);
  let allocated = 0,
    budget = 0;
  const breakdown = parts.map((p) => {
    budget += p.max;
    const max = Math.round((100 * budget) / total) - allocated;
    allocated += max;
    return { ...p, max, points: Math.round(max * p.ratio) };
  });
  const score = breakdown.reduce((a, b) => a + b.points, 0);
  return {
    score,
    breakdown,
    issues,
    edits,
    matches,
    roles: recommend(clean),
    quantified,
    bullets,
    words: clean ? clean.split(/\s+/).length : 0,
  };
}
