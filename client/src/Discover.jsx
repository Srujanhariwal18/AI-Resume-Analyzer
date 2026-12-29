import { useState } from "react";
import { sample, sampleJob } from "./state";
import {
  assess,
  asText,
  organize,
  profiles,
  match,
  labels,
  polish,
} from "./intelligence";
const axes = [
  "Skills",
  "Communication",
  "Experience",
  "Projects",
  "Leadership",
  "Job readiness",
];
function Radar({ values }) {
  function points(v) {
    return v
      .map((n, i) =>
        [
          120 + n * Math.sin((i * Math.PI) / 3),
          120 - n * Math.cos((i * Math.PI) / 3),
        ].join(","),
      )
      .join(" ");
  }
  return (
    <div className="dnaPair">
      <svg viewBox="0 0 240 240" aria-hidden="true">
        {[25, 50, 75, 100].map((n) => (
          <polygon
            key={n}
            points={points(values.map(() => n))}
            stroke="var(--line)"
            fill="none"
          />
        ))}
        <polygon
          points={points(values)}
          fill="var(--accent)"
          fillOpacity=".25"
          stroke="var(--accent)"
          strokeWidth="3"
        />
        {points(values.map(() => 112))
          .split(" ")
          .map((p, i) => (
            <text
              key={i}
              x={p.split(",")[0]}
              y={Number(p.split(",")[1]) + 5}
              fill="currentColor"
              textAnchor="middle"
            >
              {i + 1}
            </text>
          ))}
      </svg>
      <div>
        {axes.map((a, i) => (
          <div className="bar" key={a}>
            <span>
              {i + 1}. {a}
            </span>
            <strong>{values[i]}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
function Transform({ text, r }) {
  const original =
    r.edits[0]?.original ||
    text.split("\n").find((x) => /^[•*-]/.test(x)) ||
    text.split("\n")[0];
  const [draft, edit] = useState(
    r.edits[0]?.suggested || polish("experience", original),
  );
  const [split, set] = useState(50);
  return (
    <section className="panel flow">
      <h2>Resume transformation</h2>
      <p>
        Compare one line. Edit the suggestion to keep it accurate. This preview
        leaves your original unchanged.
      </p>
      <label>
        Proposed wording
        <textarea
          value={draft}
          maxLength={2000}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      <div className="wipe" style={{ "--cut": split + "%" }}>
        <div>
          <b>Before</b>
          <p>{original}</p>
        </div>
        <div>
          <b>After</b>
          <p>{draft}</p>
        </div>
      </div>
      <label>
        Reveal original · {split}%
        <input
          type="range"
          value={split}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <details>
        <summary>Read both versions</summary>
        <p>Before · {original}</p>
        <p>After · {draft}</p>
      </details>
    </section>
  );
}
function Timeline({ data, go }) {
  return (
    <section className="panel flow">
      <div className="bar">
        <h2>Version timeline</h2>
        <button onClick={() => go("build")}>Open builder</button>
      </div>
      {!data.versions.length && (
        <p>Save a builder snapshot to compare it with your current draft.</p>
      )}
      {data.versions.map(({ date, resume }, i) => {
        const keys = ["name", "contact", ...Object.keys(labels)];
        const field = (r, k) => r.fields[k] ?? r[k];
        const changes = keys.filter(
          (k) => field(resume, k) !== field(data.resume, k),
        );
        return (
          <details key={i}>
            <summary>
              {date} · {changes.length} fields changed since snapshot
            </summary>
            {changes.map((k) => (
              <div key={k}>
                <b>{labels[k] || k}</b>
                <p>
                  <del>{field(resume, k) || "Empty"}</del>
                </p>
                <p>
                  <ins>{field(data.resume, k) || "Empty"}</ins>
                </p>
              </div>
            ))}
          </details>
        );
      })}
    </section>
  );
}
export default function Discover({ data, source, go, patch }) {
  const inputs = {
    "Current analysis": source.result ? source.text : "",
    "Builder draft": asText(data.resume),
    "Sample resume": sample,
  };
  const [choice, set] = useState(
    Object.keys(inputs).find((k) => inputs[k].trim()),
  );
  const text = inputs[choice],
    { fields } = organize(text);
  const target =
    choice === "Sample resume"
      ? sampleJob
      : (choice === "Current analysis" && source.jobs[0]?.trim()) ||
        profiles[data.track]?.join(" ") ||
        sampleJob;
  const r = assess(text, [target], data.level);
  const [selected, pick] = useState("");
  const role = selected || r.roles[0]?.name || data.track;
  const fit = match(text, profiles[role].join(" "));
  const keywords = match(text, target);
  const values = [
    keywords.relevance,
    Math.round((100 * r.quantified) / Math.max(1, r.bullets)),
    fields.experience ? 100 : 0,
    fields.projects ? 100 : 0,
    /\b(led|mentored|managed|coordinated)\b/i.test(text) ? 100 : 0,
    r.score,
  ];
  return (
    <div className="flow dna">
      <label>
        Resume source
        <select
          value={choice}
          onChange={(e) => {
            set(e.target.value);
            pick("");
          }}
        >
          {Object.keys(inputs)
            .filter((k) => inputs[k].trim())
            .map((k) => (
              <option key={k}>{k}</option>
            ))}
        </select>
      </label>
      <div className="dnaPair">
        <section className="panel flow">
          <h2>Career DNA signals</h2>
          <Radar values={values} />
          <details>
            <summary>How to read the chart</summary>
            <p>
              Skills measures recognized target skills present. Communication
              measures bullets with numbers. Experience and projects mark
              detected content. Leadership checks for led, mentored, managed or
              coordinated. Job readiness uses your resume score. These are
              writing signals, not assessments of your abilities.
            </p>
            <p>Target · {target}</p>
          </details>
        </section>
        <section className="panel flow">
          <h2>Career universe</h2>
          <p>Explore roles connected to your resume vocabulary.</p>
          <div className="branches">
            {(r.roles.length
              ? r.roles.map((x) => x.name)
              : Object.keys(profiles).slice(0, 3)
            ).map((name) => (
              <button
                key={name}
                aria-pressed={role === name}
                onClick={() => pick(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <b>
              {role} · {fit.relevance}% skill overlap
            </b>
            <p>Found · {fit.matched.join(", ") || "None"}</p>
            <p>Explore · {fit.gap.join(", ") || "No missing terms"}</p>
          </div>
          <button
            onClick={() => {
              patch({ track: role });
              go("roadmap");
            }}
          >
            Set as goal and open roadmap
          </button>
        </section>
      </div>
      <section className="panel flow">
        <h2>Resume X-Ray</h2>
        <p>Review detected sections and the first line of evidence in each.</p>
        {["summary", "experience", "projects", "skills", "education"].map(
          (k) => {
            const v = fields[k],
              state = !v ? "Missing" : v.length < 30 ? "Review" : "Present";
            return (
              <div className="signal" data-state={state} key={k}>
                <b>
                  {labels[k]} · {state}
                </b>
                <p>
                  {v.split("\n")[0] || "Add relevant evidence if applicable."}
                </p>
              </div>
            );
          },
        )}
        <div className="signal" data-state="Keywords">
          <b>Target keywords</b>
          <p>
            {keywords.matched.join(", ") || "No matches"} · Missing skills ·{" "}
            {keywords.gap.join(", ") || "None"}
          </p>
        </div>
      </section>
      <section className="panel flow">
        <h2>Recruiter glance</h2>
        <p>
          First impression simulation · first 35 words excluding contact lines
        </p>
        <strong>
          {text
            .split("\n")
            .filter((l) => !/@|https:|\d{7}/.test(l))
            .join(" ")
            .trim()
            .split(/\s+/)
            .slice(0, 35)
            .join(" ")}
        </strong>
        <p>
          {r.quantified} quantified bullets across {r.words} words.
        </p>
      </section>
      <Transform key={choice} {...{ text, r }} />
      <Timeline {...{ data, go }} />
    </div>
  );
}
