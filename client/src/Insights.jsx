import { useState } from "react";
import { match, tokens, organize, asText, labels } from "./intelligence";
import { save } from "./files";
const groups = [
  ["relational databases", "postgresql", "sql", "mysql", "sqlite"],
  ["cloud", "aws", "azure", "gcp"],
  ["front-end", "react", "vue", "angular", "next.js"],
  ["visualization", "power bi", "tableau", "data visualization"],
  ["spreadsheets", "excel", "google sheets"],
  ["testing", "playwright", "jest", "selenium"],
  ["python", "django", "pandas", "flask"],
  ["automation", "ci/cd", "github actions"],
  ["api", "rest", "graphql"],
  ["communication", "mentoring", "collaboration"],
];
export function related(text, gaps) {
  const available = new Set(tokens(text));
  return gaps.flatMap((skill) =>
    groups
      .filter((g) => g.includes(skill))
      .flatMap((g) =>
        g.filter((t) => available.has(t)).map((t) => skill + " ↔ " + t),
      ),
  );
}
export function tailor(content, target) {
  const rank = (s) => match(s, target).matched.length;
  const fields = { ...content };
  fields.skills = fields.skills
    .split(/[,;·\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .sort((a, b) => rank(b) - rank(a))
    .join(", ");
  const projects = fields.projects.split("\n");
  if (projects.every((l) => /^[-•*]/.test(l)))
    fields.projects = projects.sort((a, b) => rank(b) - rank(a)).join("\n");
  return fields;
}
export default function Insights({ text, r, jobs, layout }) {
  const [filter, choose] = useState("all");
  const first = r.matches[0];
  const notes = new Map();
  for (const issue of r.issues) notes.set(issue.line, issue.hint);
  const proof = new Set(r.examples);
  const warm = first ? related(text, first.gap) : [];
  const input = organize(text);
  const draft = asText({
    ...input,
    order: Object.keys(labels),
    fields: tailor(input.fields, jobs.find((j) => j.trim()) || ""),
  });
  const words = text.split(/\s+/);
  const sentences = text.split(/[.!?\n]+/).filter((s) => s.trim());
  return (
    <section className="panel flow">
      <div className="bar">
        <h2>Evidence review</h2>
        <span className="pill">{r.duplicates} duplicate lines</span>
      </div>
      {r.confidence < 1 && (
        <p className="tip">
          Evidence adjustment · {Math.round(r.confidence * 100)}% of rubric
          points retained. Use at least two distinct action lines with five or
          more words and remove duplicates.
        </p>
      )}
      <p>
        {Math.round(words.length / Math.max(1, sentences.length))} words per
        sentence or line on average. {r.quantified} of {r.bullets} action lines
        include a measurable outcome.
      </p>
      {first && (
        <>
          <p>
            Skills in action lines ·{" "}
            {first.proven.join(", ") || "None detected"}
          </p>
          <p>
            Listed without supporting actions ·{" "}
            {first.required
              .filter(
                (s) => !first.gap.includes(s) && !first.proven.includes(s),
              )
              .join(", ") || "None"}
          </p>
          {warm.length > 0 && (
            <p>
              Related concepts to explore, excluded from exact matches ·{" "}
              {warm.join(" · ")}
            </p>
          )}
        </>
      )}
      <details>
        <summary>Resume heatmap & improvement checklist</summary>
        <label>
          Show lines
          <select value={filter} onChange={(e) => choose(e.target.value)}>
            <option value="all">All lines</option>
            <option value="warning">Needs attention</option>
            <option value="proof">Action evidence</option>
          </select>
        </label>
        <div className="reading">
          {text.split("\n").map((line, i) => {
            const warning = notes.get(i + 1),
              action = proof.has(line.trim().replace(/^[-•*▪]\s*/, ""));
            const kind = warning ? "warning" : action ? "proof" : "neutral";
            if (!line.trim() || (filter !== "all" && kind !== filter))
              return null;
            return (
              <p key={i} className={kind}>
                <b>{i + 1} · </b>
                {line}
                {warning ? (
                  <small>Check · {warning}</small>
                ) : action ? (
                  <small>Action evidence</small>
                ) : null}
              </p>
            );
          })}
        </div>
        {r.breakdown
          .filter((p) => p.points < p.max)
          .map((p) => (
            <label className="check" key={p.label}>
              <input type="checkbox" />
              {p.tip}
            </label>
          ))}
      </details>
      <details>
        <summary>ATS parsing simulation</summary>
        <p>
          Approximate reading order and fields. Individual hiring systems can
          differ.
        </p>
        {layout?.map((l, i) => (
          <p key={i}>
            Page {i + 1} · {l}
          </p>
        ))}
        <div className="reading">
          <p>Detected name · {input.name || "Missing"}</p>
          <p>Contact · {input.contact || "Missing"}</p>
          {Object.entries(input.fields).map(([k, v]) => (
            <div key={k}>
              <b>{labels[k]}</b>
              <p className="pre">{v || "Missing"}</p>
            </div>
          ))}
        </div>
      </details>
      <details>
        <summary>Tailor or anonymize a copy</summary>
        <p>
          Ranks skills and standalone project bullets for the first target.
          Check section placement before sharing.
        </p>
        <p className="pre reading">{draft}</p>
        <div className="row">
          <button onClick={() => save("tailored.txt", draft, "text/plain")}>
            Download target draft
          </button>
          <button
            onClick={() =>
              save(
                "redacted.txt",
                text
                  .replace(/^[^\n]+/, "[Header removed]")
                  .replace(
                    /\S+@\S+|https?:\/\/\S+|\+?\d[\d ().-]{8,}\d/g,
                    "[Removed]",
                  ),
                "text/plain",
              )
            }
          >
            Remove header & contacts
          </button>
        </div>
        <small>
          Check the copy for remaining names, locations and identifying details.
        </small>
      </details>
    </section>
  );
}
