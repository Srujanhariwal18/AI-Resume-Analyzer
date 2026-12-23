import { tailor } from "../Insights";
import { Drafts } from "../Widgets";
import { useEffect, useRef, useState, useMemo } from "react";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Undo2,
  Redo2,
  Download,
  Printer,
  History,
  ScanLine,
} from "lucide-react";
import { Upload } from "../Analyzer";
import { assess, organize, asText, polish, labels } from "../intelligence";
import { templates, safeLink, sample } from "../state";
import { save, exportDocx } from "../files";

function Paper({ resume }) {
  const {
    font,
    margin,
    size,
    spacing,
    template,
    color,
    order,
    name,
    contact,
    fields,
    link,
  } = resume;
  const [qr, set] = useState("");
  const url = safeLink(link);
  useEffect(() => {
    let valid = true;
    set("");
    if (url)
      import("qrcode")
        .then((m) => m.default.toDataURL(url, { width: 120, margin: 1 }))
        .then((src) => {
          if (valid) set(src);
        })
        .catch(() => {});
    return () => {
      valid = false;
    };
  }, [url]);
  return (
    <article
      className={"paper printable " + template}
      aria-label="Live preview"
      style={{
        "--ink": color,
        "--pad": margin + "px",
        fontFamily: font,
        fontSize: size,
        lineHeight: spacing,
      }}
    >
      <div className="mast">
        {qr && <img src={qr} width="74" height="74" alt="Portfolio QR code" />}
        <h2>{name || "Your name"}</h2>
        <p>{contact}</p>
        {url && <a href={url}>{link}</a>}
      </div>
      {order
        .filter((k) => fields[k].trim())
        .map((k) => (
          <section key={k}>
            <h3>{labels[k]}</h3>
            <p>{fields[k]}</p>
          </section>
        ))}
      {!Object.values(fields).some(Boolean) && (
        <p className="noPrint">
          Start typing or import a resume to fill this preview.
        </p>
      )}
    </article>
  );
}
export default function Studio({ data, patch, review, source }) {
  const r = data.resume,
    { fields, order } = r;
  const [family, filter] = useState("All"),
    [focus, toggle] = useState(false);
  const [undo, back] = useState([]),
    [redo, forward] = useState([]),
    [changes, suggest] = useState(null);
  const [drag, grab] = useState(null),
    [message, say] = useState(""),
    [pending, busy] = useState(false);
  const text = asText(r),
    score = useMemo(
      () => assess(text, [data.target], data.level).score,
      [text, data.target, data.level],
    );
  function edit(values) {
    back([...undo, r].slice(-50));
    forward([]);
    patch({ resume: { ...r, ...values } });
    suggest(null);
    say("");
  }
  function travel(dir) {
    const prev = dir ? redo : undo;
    if (!prev.length) return;
    patch({ resume: prev.at(-1) });
    back(dir ? [...undo, r] : undo.slice(0, -1));
    forward(dir ? redo.slice(0, -1) : [...redo, r]);
    suggest(null);
  }
  function move(from, to) {
    if (!order.includes(from) || to < 0 || to >= order.length) return;
    const next = order.filter((k) => k !== from);
    next.splice(to, 0, from);
    edit({ order: next });
  }
  function importText(content, notes = false) {
    const parsed = organize(
      notes
        ? content.replace(
            /(?<=[.!?])\s+(?=(?:built|created|projects?|skills|education|experience|developed|designed)\b)/gi,
            "\n",
          )
        : content,
    );
    if (notes) {
      parsed.name = parsed.name || r.name;
      parsed.contact = parsed.contact || r.contact;
    }
    if (
      (Object.values(fields).some(Boolean) || r.name || r.contact) &&
      !confirm("Replace your draft? You can undo this change.")
    )
      return;
    edit(parsed);
    say("Imported. Check names, headings and section placement.");
  }
  const field = (key, value) => edit({ fields: { ...fields, [key]: value } });
  const input = (k, maxLength = 600) => ({
    value: r[k],
    maxLength,
    onChange: (e) => edit({ [k]: e.target.value }),
  });
  const valid = !!text.trim();
  return (
    <div className={focus ? "flow focused" : "flow"}>
      <div className="bar toolbar" id="editor-start">
        <button
          className="jump"
          onClick={() => document.querySelector(".preview").scrollIntoView()}
        >
          Preview · {score}/100
        </button>
        <div className="row">
          <button disabled={!undo.length} onClick={() => travel(false)}>
            <Undo2 />
            Undo
          </button>
          <button disabled={!redo.length} onClick={() => travel(true)}>
            <Redo2 />
            Redo
          </button>
          <button
            disabled={!valid}
            onClick={() => {
              patch({
                versions: [
                  { date: new Date().toLocaleString(), resume: r },
                  ...data.versions,
                ].slice(0, 10),
              });
              say("Version saved. The latest ten are kept.");
            }}
          >
            <History />
            Save version
          </button>
        </div>
        <div className="row">
          <button
            disabled={!valid}
            onClick={() =>
              save(
                "Resume.docx",
                exportDocx(text, Object.values(labels)),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
              )
            }
          >
            <Download />
            DOCX
          </button>
          <button disabled={!valid} onClick={() => window.print()}>
            <Printer />
            Print / PDF
          </button>
          <button
            className="primary"
            disabled={!valid}
            onClick={() => review(text, data.target)}
          >
            <ScanLine />
            Open in analyzer
          </button>
        </div>
      </div>
      {message && (
        <p role="status" className="tip">
          {message}
        </p>
      )}
      <div className="row">
        <button aria-pressed={focus} onClick={() => toggle(!focus)}>
          {focus ? "Exit focus" : "Focus mode"}
        </button>
        {data.target.trim() && (
          <button
            onClick={() => {
              edit({ fields: tailor(fields, data.target) });
              say(
                "Reordered matching skills and standalone project bullets. Review or undo.",
              );
            }}
          >
            Prioritize target skills
          </button>
        )}
      </div>
      <Drafts data={data} edit={edit} patch={patch} />
      <div className="split builder">
        <div className="flow">
          <details className="panel">
            <summary>Import or build from notes</summary>
            <div className="flow">
              <Upload
                title="Import a resume"
                busy={busy}
                onFile={(t) => importText(t)}
              />
              <div className="row">
                <button disabled={pending} onClick={() => importText(sample)}>
                  Use sample
                </button>
                {source.text && (
                  <button
                    disabled={pending}
                    onClick={() => importText(source.text)}
                  >
                    Use analyzer text
                  </button>
                )}
              </div>
              <label>
                Resume notes
                <textarea
                  rows={4}
                  value={data.notes}
                  maxLength={16000}
                  onChange={(e) => patch({ notes: e.target.value })}
                  placeholder="Use headings such as Skills and Projects, or start each project with Built…"
                />
              </label>
              <button
                disabled={pending || !data.notes.trim()}
                onClick={() => importText(data.notes, true)}
              >
                Build draft
              </button>
            </div>
          </details>
          <details className="panel">
            <summary>Templates & typography · {r.template}</summary>
            <div className="flow">
              <label>
                Browse templates
                <select value={family} onChange={(e) => filter(e.target.value)}>
                  <option>All</option>
                  <option>Traditional</option>
                  <option>Creative</option>
                  <option>Minimal</option>
                </select>
              </label>
              <div className="styles">
                {templates
                  .filter(
                    (t, i) =>
                      family === "All" ||
                      {
                        Traditional: [0, 1, 4, 10],
                        Creative: [2, 3, 6, 8],
                        Minimal: [5, 7, 9, 11],
                      }[family].includes(i),
                  )
                  .map((t) => (
                    <button
                      key={t}
                      aria-pressed={r.template === t}
                      onClick={() => edit({ template: t })}
                    >
                      <span
                        className={"swatch " + t}
                        aria-hidden="true"
                        style={{ "--ink": r.color }}
                      >
                        <i />
                        <i />
                        <i />
                      </span>
                      {t}
                    </button>
                  ))}
              </div>
              <div className="split">
                <label>
                  Font
                  <select {...input("font")}>
                    {["Arial", "Georgia", "Verdana", "Courier New"].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Accent
                  <input type="color" {...input("color")} />
                </label>
              </div>
              {[
                ["size", "Text size", 10, 18, 1],
                ["spacing", "Line height", 1, 2, 0.1],
                ["margin", "Margins", 12, 64, 2],
              ].map(([key, title, min, max, step]) => (
                <label key={key}>
                  {title} · {r[key]}
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={r[key]}
                    onChange={(e) => edit({ [key]: Number(e.target.value) })}
                  />
                </label>
              ))}
              <button
                onClick={() =>
                  edit({
                    margin: 16,
                    size: 11,
                    spacing: 1.2,
                    template: "Compact",
                  })
                }
              >
                Compact for one page
              </button>
              <small>
                Check pagination in Print / PDF. Long resumes may span multiple
                pages.
              </small>
            </div>
          </details>
          <details className="panel">
            <summary>Versions · {data.versions.length} / 10</summary>
            {!data.versions.length && (
              <p>Save a version to compare or restore it later.</p>
            )}
            {data.versions.map((v, i) => (
              <div className="item flow" key={i}>
                <b>
                  {v.date} · {v.resume.name || v.resume.template}
                </b>
                <details>
                  <summary>Compare with current</summary>
                  <p>
                    Then {assess(asText(v.resume), [data.target]).score} / Now{" "}
                    {score}
                  </p>
                  {order
                    .filter((k) => v.resume.fields[k] !== fields[k])
                    .map((k) => (
                      <div key={k}>
                        <b>{labels[k]}</b>
                        <p>Then · {v.resume.fields[k]}</p>
                        <p>Now · {fields[k]}</p>
                      </div>
                    ))}
                </details>
                <div className="row">
                  <button onClick={() => edit(v.resume)}>Restore</button>
                  <button
                    onClick={() => {
                      if (confirm("Remove this version?"))
                        patch({
                          versions: data.versions.filter((_, j) => i !== j),
                        });
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </details>
          <section className="panel flow">
            <h2>Personal details</h2>
            <label>
              Full name
              <input {...input("name", 100)} />
            </label>
            <label>
              Contact details
              <input
                {...input("contact", 60000)}
                placeholder="Email · phone · city"
              />
            </label>
            <label>
              Portfolio URL for QR code
              <input type="url" {...input("link")} placeholder="https://…" />
            </label>
            {r.link && !safeLink(r.link) && (
              <small>Use a complete HTTP or HTTPS link.</small>
            )}
            <label>
              Target role or job description
              <textarea
                maxLength={12000}
                value={data.target}
                onChange={(e) => patch({ target: e.target.value })}
              />
            </label>
          </section>
          <section className="panel flow">
            <div className="bar">
              <h2>Sections</h2>
              <button
                onClick={() =>
                  suggest(
                    order
                      .map((key) => ({ key, text: polish(key, fields[key]) }))
                      .filter((v) => v.text !== fields[v.key]),
                  )
                }
              >
                Suggest edits
              </button>
            </div>
            {changes &&
              (!changes.length ? (
                <p>Formatting looks consistent.</p>
              ) : (
                changes.map((c) => (
                  <div className="item" key={c.key}>
                    <b>{labels[c.key]}</b>
                    <p className="pre">{c.text}</p>
                    <button
                      onClick={() => {
                        field(c.key, c.text);
                        suggest(changes.filter((x) => x !== c));
                      }}
                    >
                      Apply edit
                    </button>
                  </div>
                ))
              ))}
            <small>
              Drag the grip or use arrows to reorder. Empty sections stay
              hidden.
            </small>
            {order.map((key, i) => (
              <div
                key={key}
                className={"sectionEdit " + (drag === key ? "moving" : "")}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  move(drag, i);
                  grab(null);
                }}
              >
                <div className="bar">
                  <label htmlFor={key}>
                    <span
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", key);
                        grab(key);
                      }}
                      onDragEnd={() => grab(null)}
                    >
                      <GripVertical />
                    </span>
                    {labels[key]}
                  </label>
                  <div className="row">
                    <button
                      className="ghost"
                      aria-label={"Move " + labels[key] + " up"}
                      disabled={!i}
                      onClick={() => move(key, i - 1)}
                    >
                      <ArrowUp />
                    </button>
                    <button
                      className="ghost"
                      aria-label={"Move " + labels[key] + " down"}
                      disabled={i === order.length - 1}
                      onClick={() => move(key, i + 1)}
                    >
                      <ArrowDown />
                    </button>
                  </div>
                </div>
                <textarea
                  id={key}
                  value={fields[key]}
                  rows={key === "experience" ? 5 : 3}
                  maxLength={60000}
                  onChange={(e) => field(key, e.target.value)}
                  placeholder={
                    key === "skills"
                      ? "Separate skills with commas"
                      : "Add " + labels[key].toLowerCase() + "…"
                  }
                />
              </div>
            ))}
          </section>
        </div>
        <div className="preview">
          <div className="bar">
            <h2>Live preview</h2>
            <button
              className="jump"
              onClick={() =>
                document.getElementById("editor-start").scrollIntoView()
              }
            >
              Edit
            </button>
            <span className="pill" aria-live="polite">
              Readiness {score}/100
            </span>
          </div>
          <Paper resume={r} />
        </div>
      </div>
    </div>
  );
}
