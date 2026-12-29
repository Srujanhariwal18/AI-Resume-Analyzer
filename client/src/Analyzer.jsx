import Insights from "./Insights";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  ArrowRight,
  UploadCloud,
  FileText,
  Plus,
  Download,
  X,
  ScanLine,
  ShieldCheck,
  PenLine,
} from "lucide-react";
import { assess, organize } from "./intelligence";
import { extract } from "./files";
import { today } from "./state";

export function Upload({
  onFile,
  title = "Drop your resume here",
  busy = () => {},
}) {
  const [status, set] = useState(""),
    [error, fail] = useState(""),
    [hover, over] = useState(false);
  const lock = useRef(false);
  const [lang, pickLang] = useState("eng");
  async function open(file) {
    if (!file || lock.current) return;
    lock.current = true;
    busy(true);
    fail("");
    try {
      const layout = [];
      const text = await extract(file, set, lang, layout);
      onFile(text, file.name, layout);
    } catch (e) {
      fail(e.message);
    } finally {
      lock.current = false;
      busy(false);
      set("");
    }
  }
  return (
    <div>
      <label
        className={"drop " + (hover ? "hover" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          over(true);
        }}
        onDragLeave={() => over(false)}
        onDrop={(e) => {
          e.preventDefault();
          over(false);
          open(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          aria-label={title}
          disabled={!!status}
          accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
          onChange={(e) => {
            open(e.target.files[0]);
            e.target.value = "";
          }}
        />
        <UploadCloud />
        <strong role="status">{status || title}</strong>
        <span>Browse files · PDF, DOCX, TXT, PNG or JPEG · 5 MB</span>
      </label>
      <label>
        Scan language
        <select
          value={lang}
          disabled={!!status}
          onChange={(e) => pickLang(e.target.value)}
        >
          <option value="eng">English</option>
          <option value="hin">Hindi</option>
          <option value="kan">Kannada</option>
        </select>
      </label>
      <small>
        OCR files download on demand. Scoring uses English headings.
      </small>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function Ring({ score }) {
  return (
    <div className="ring" style={{ "--arc": score * 3.6 + "deg" }}>
      <strong>
        {score}
        <small> / 100</small>
      </strong>
    </div>
  );
}
function Report({ layout, text, name, jobs, r, transfer, go, patch }) {
  const [spells, set] = useState(null);
  useEffect(() => {
    let live = true;
    import("./spell")
      .then((m) => m.spelling(text))
      .then((v) => {
        if (live) set(v);
      })
      .catch(() => {
        if (live) set(false);
      });
    return () => {
      live = false;
    };
  }, [text]);
  const print = async () => {
    const { generatePdfReport } = await import("./utils/generatePdfReport");
    const matches = r.matches.map((m, i) => ({
      title: "Role " + (i + 1),
      matchScore: m.coverage,
      matchedSkills: m.matched.slice(0, 45),
      missingSkills: m.missing.slice(0, 45),
    }));
    generatePdfReport({
      overallScore: r.score,
      resumeFileName: name.slice(0, 50),
      jobMatch: matches[0],
      jobMatches: matches,
      strengths: r.breakdown.map((p) => p.label + " " + p.points + "/" + p.max),
      atsWarnings: r.breakdown
        .filter((p) => p.points < p.max)
        .map((p) => p.tip),
      formattingIssues: [
        ...r.issues.slice(0, 20).map((x) => "Line " + x.line + " - " + x.hint),
        ...(spells || []).map((w) => "Check spelling of " + w.word),
      ],
      bulletImprovements: r.edits.filter((e) => e.original.length < 240),
    });
  };
  return (
    <div className="flow">
      <div className="panel row report">
        <Ring score={r.score} />
        <div>
          <h2>Resume readiness</h2>
          <p>
            {r.words} words · {r.bullets} action lines · {r.quantified}{" "}
            measurable outcomes
          </p>
          <small>
            Based on extracted text. This score cannot predict a hiring
            decision.
          </small>
        </div>
        <div className="row">
          <button onClick={print}>
            <Download />
            Export PDF
          </button>
          <button className="primary" onClick={transfer}>
            <PenLine />
            Edit in builder
          </button>
        </div>
      </div>
      <button onClick={() => go("discover")}>
        Explore Resume X-Ray and Career DNA
      </button>
      <Insights {...{ text, r, jobs, layout }} />
      <div className="split">
        <section className="panel flow">
          <h2>How your score was calculated</h2>
          <p>
            The first role sets the target. Categories without usable job terms
            are redistributed across the other checks.
          </p>
          {r.breakdown.map((p) => (
            <div key={p.label}>
              <div className="bar">
                <b>{p.label}</b>
                <strong>
                  {p.points} / {p.max}
                </strong>
              </div>
              <progress aria-label={p.label} max={p.max} value={p.points} />
              {p.points < p.max && <small>{p.tip}</small>}
            </div>
          ))}
        </section>
        <div className="flow">
          {r.matches.map((m, i) => (
            <section className="panel flow" key={i}>
              <div className="bar">
                <h2>Role {i + 1} · Keyword coverage</h2>
                <strong>{m.total ? m.coverage + "%" : "No terms"}</strong>
              </div>
              <p>{jobs.filter((j) => j.trim())[i].slice(0, 150)}</p>
              <small>
                Matches include recognized aliases such as JS and JavaScript.
              </small>
              <div className="row chips">
                {m.matched.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <h3>Skills to verify</h3>
              <p>
                {m.gap.join(", ") ||
                  (m.required.length
                    ? "All recognized skills are present."
                    : "No specific skills recognized.")}
              </p>
              {m.missing.length > 0 && (
                <details>
                  <summary>
                    {m.missing.length} terms missing from your text
                  </summary>
                  <p>{m.missing.join(", ")}</p>
                </details>
              )}
              <button
                onClick={() => {
                  patch({ target: jobs.filter((j) => j.trim())[i] });
                  go("roadmap");
                }}
              >
                Plan my practice <ArrowRight />
              </button>
            </section>
          ))}
          <section className="panel flow">
            <h2>Roles to explore</h2>
            <p>
              Suggestions from a small browser-trained classifier. Use these as
              starting points.
            </p>
            {r.roles.map((role) => (
              <div className="item" key={role.name}>
                <b>{role.name}</b>
                <p>{role.evidence.join(" · ")}</p>
              </div>
            ))}
            {!r.roles.length && (
              <p>Add more specific skills to see related roles.</p>
            )}
          </section>
        </div>
      </div>
      <div className="panel flow">
        <h2>Language & formatting</h2>
        <p>
          English usage checks and spelling suggestions can flag names or
          technical terms. Verify before editing.
        </p>
        {r.issues.length === 0 && <p>No common wording issues detected.</p>}
        {r.issues.slice(0, 25).map((x, i) => (
          <div className="item" key={i}>
            <b>
              Line {x.line} · {x.hint}
            </b>
            <p>
              <mark>{x.text.slice(0, 260)}</mark>
            </p>
          </div>
        ))}
        <h3>Spelling</h3>
        {spells === null ? (
          <p>Checking words…</p>
        ) : spells === false ? (
          <p>Dictionary unavailable. Reconnect and reload.</p>
        ) : spells.length ? (
          spells.map((x) => (
            <p key={x.word}>
              <b>{x.word}</b> → {x.suggestions.join(", ") || "Check this word"}
            </p>
          ))
        ) : (
          <p>No likely spelling errors found.</p>
        )}
        {r.edits.map((x, i) => (
          <div className="tip" key={i}>
            <span>
              {x.original} → <b>{x.suggested}</b>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
function Compare({ level }) {
  const [pair, change] = useState(["", ""]),
    [role, set] = useState("");
  const [a, b] = useMemo(
    () => pair.map((t) => assess(t, [role], level)),
    [pair, role, level],
  );
  const difference = (l, r) => {
    const items = r.split("\n").map((x) => x.trim());
    return l
      .split("\n")
      .map((x) => x.trim())
      .filter((line) => {
        const i = items.indexOf(line);
        if (i === -1) return !!line;
        items.splice(i, 1);
        return false;
      });
  };
  return (
    <div className="flow">
      <label>
        Job description (optional)
        <textarea
          value={role}
          maxLength={12000}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <div className="split">
        {pair.map((text, i) => {
          const update = (t) =>
            change((old) => old.map((v, k) => (k === i ? t : v)));
          return (
            <section className="panel flow" key={i}>
              <h2>{i ? "Revised" : "Original"}</h2>
              <Upload
                onFile={update}
                title={i ? "Upload revised resume" : "Upload original resume"}
              />
              <label htmlFor={"version" + i}>Version {i + 1}</label>
              <textarea
                id={"version" + i}
                rows={6}
                maxLength={60000}
                value={text}
                onChange={(e) => update(e.target.value)}
              />
              {text && (
                <p>
                  Readiness {i ? b.score : a.score}/100{" "}
                  {role.trim() &&
                    " · Keywords " + (i ? b : a).matches[0].coverage + "%"}
                </p>
              )}
            </section>
          );
        })}
      </div>
      {pair.every((s) => s.trim()) && (
        <section className="panel flow">
          <h2>
            Score change · {b.score > a.score ? "+" : ""}
            {b.score - a.score} points
          </h2>
          {[1, 0].map((i) => (
            <div key={i}>
              <h3>{i ? "Added" : "Removed"}</h3>
              <p className="pre">
                {difference(pair[i], pair[1 - i])
                  .slice(0, 30)
                  .join("\n") || "None"}
              </p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
export default function Analyzer({ compare, data, patch, source, load, go }) {
  const { text, name, jobs, result } = source;
  const [paste, mode] = useState(!!text),
    [pending, busy] = useState(false);
  const r = useMemo(
    () => (result ? assess(text, jobs, data.level) : null),
    [result, text, jobs, data.level],
  );
  const change = (next) => load((old) => ({ ...old, ...next, result: false }));
  const transfer = () => {
    const parsed = organize(text);
    if (
      (Object.values(data.resume.fields).some(Boolean) ||
        data.resume.name ||
        data.resume.contact) &&
      !confirm("Replace current builder draft? A version will be saved.")
    )
      return;
    patch({
      resume: { ...data.resume, ...parsed },
      target: jobs.find((j) => j.trim()) || "",
      versions:
        Object.values(data.resume.fields).some(Boolean) ||
        data.resume.name ||
        data.resume.contact
          ? [
              { date: new Date().toLocaleString(), resume: data.resume },
              ...data.versions,
            ].slice(0, 10)
          : data.versions,
    });
    go("build");
  };
  if (compare) return <Compare level={data.level} />;
  if (result)
    return (
      <div className="flow">
        <div className="bar">
          <b>{name}</b>
          <button onClick={() => change({})}>Edit inputs</button>
        </div>
        <Report
          layout={source.layout}
          {...{ r, text, jobs, name, go, patch, transfer }}
        />
      </div>
    );
  return (
    <div className="flow">
      <div className="split">
        <section className="panel flow">
          <h2>1. Your resume</h2>
          <label>
            Career stage
            <select
              value={data.level || "experienced"}
              onChange={(e) => patch({ level: e.target.value })}
            >
              <option value="experienced">Experienced</option>
              <option value="student">Student or fresher</option>
            </select>
          </label>
          <div className="row">
            <button
              disabled={pending}
              aria-pressed={!paste}
              onClick={() => mode(false)}
            >
              <UploadCloud />
              Upload file
            </button>
            <button
              disabled={pending}
              aria-pressed={paste}
              onClick={() => mode(true)}
            >
              <FileText />
              Paste text
            </button>
          </div>
          {!paste && (
            <Upload
              busy={busy}
              onFile={(text, name, layout) => {
                change({ text, name, layout });
                mode(true);
              }}
            />
          )}
          {(paste || text) && (
            <label>
              {name}
              <textarea
                rows={11}
                maxLength={60000}
                placeholder="Paste your resume content here"
                value={text}
                onChange={(e) =>
                  change({ text: e.target.value, name: "Pasted resume" })
                }
              />
            </label>
          )}
          <p className="tip">
            <ShieldCheck />
            Processed on this device, including scan recognition. Review
            extracted text before scoring.
          </p>
        </section>
        <section className="panel flow">
          <h2>2. Job descriptions</h2>
          <p>
            Optional · Compare up to three roles. The first one influences your
            readiness score.
          </p>
          {jobs.map((job, i) => (
            <div key={i}>
              <div className="bar">
                <label htmlFor={"role" + i}>Role {i + 1}</label>
                {jobs.length > 1 && (
                  <button
                    aria-label={"Remove role " + (i + 1)}
                    onClick={() =>
                      change({ jobs: jobs.filter((_, k) => i !== k) })
                    }
                  >
                    <X />
                  </button>
                )}
              </div>
              <textarea
                id={"role" + i}
                rows={5}
                maxLength={12000}
                value={job}
                placeholder="Paste the job requirements"
                onChange={(e) =>
                  change({
                    jobs: jobs.map((j, k) => (k === i ? e.target.value : j)),
                  })
                }
              />
            </div>
          ))}
          {jobs.length < 3 && (
            <button onClick={() => change({ jobs: [...jobs, ""] })}>
              <Plus />
              Add role
            </button>
          )}
        </section>
      </div>
      <button
        className="primary end"
        id="start-analysis-btn"
        disabled={!text.trim() || pending}
        onClick={() => {
          const score = assess(text, jobs, data.level).score;
          patch({
            audits: [{ name, date: today(), score }, ...data.audits].slice(
              0,
              30,
            ),
            target: jobs.find((j) => j.trim()) || "",
          });
          load({ ...source, result: true });
          window.scrollTo(0, 0);
        }}
      >
        <ScanLine />
        Analyze resume
      </button>
    </div>
  );
}
