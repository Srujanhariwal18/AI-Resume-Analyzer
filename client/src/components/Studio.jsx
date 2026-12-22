import { useState } from "react";
import { studioRequest } from "../api";
import { Sparkles, Printer, Undo2, ArrowRight } from "lucide-react";
import "./studio.css";

const labels = {
  summary: "Profile",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  skills: "Skills",
};
const empty = Object.fromEntries(Object.keys(labels).map((k) => [k, ""]));
const tabs = [
  "Resume builder",
  "Cover letter",
  "Mock interview",
  "Skill roadmap",
];
const hints = {
  summary: "Your focus, experience and goals",
  experience: "Role · Organization · Dates\n• What did you deliver?",
  projects: "Project name and your contribution",
  education: "Degree, school and graduation date",
  skills: "Tools, languages and methods",
};
const initial = {
  letter: "",
  questions: [],
  answers: [],
  reviews: [],
  weeks: [],
  done: [],
  changes: null,
};

function Paper({ draft, name, contact, theme, letter }) {
  return (
    <article className={"paper " + theme} aria-label="Live preview">
      {name && <h2>{name}</h2>}
      {contact && <p className="contact">{contact}</p>}
      {letter ? (
        <p className="letterCopy">{letter}</p>
      ) : (
        Object.entries(labels).map(
          ([key, label]) =>
            draft[key] && (
              <section key={key}>
                <h3>{label}</h3>
                <p>{draft[key]}</p>
              </section>
            ),
        )
      )}
    </article>
  );
}

export default function Studio({
  source = "",
  job = "",
  onAnalyze,
  page,
  navigate,
}) {
  const [localTab, setLocalTab] = useState(0);
  const tab = page ?? localTab,
    setTab = navigate ?? setLocalTab;
  const [name, setName] = useState(""),
    [contact, setContact] = useState("");
  const [theme, setTheme] = useState("classic");
  const [notes, setNotes] = useState(""),
    [role, setRole] = useState("");
  const [draft, setDraft] = useState(empty),
    [undo, setUndo] = useState(null);
  const [out, setOut] = useState(initial),
    [pending, setPending] = useState(""),
    [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const hasDraft = Object.values(draft).some((v) => v.trim());
  const patch = (values) => setOut((old) => ({ ...old, ...values }));
  function replace(next, remember = true) {
    if (remember) setUndo(draft);
    else setUndo(null);
    setDraft(next);
    setOut(initial);
    setIndex(0);
    setError("");
  }
  function updateRole(value) {
    setRole(value);
    setError("");
    setOut(initial);
    setIndex(0);
  }
  async function ask(action) {
    if (pending) return;
    setError("");
    setPending(action);
    try {
      const response = await studioRequest({
        action,
        draft,
        role,
        ...(action === "build" ? { notes } : {}),
        ...(action === "review"
          ? { question: out.questions[index], answer: out.answers[index] }
          : {}),
      });
      const { fallback, ...content } = response;
      const data = action === "build" ? content : response;
      if (action === "build") {
        replace(data);
        patch({ templateDraft: !!fallback });
        if (!fallback) setNotes("");
      }
      if (action === "improve")
        patch({ changes: data.changes, templateEdits: !!fallback });
      if (action === "letter")
        patch({
          templateLetter: !!fallback,
          letter: data.letter + (name.trim() ? "\n" + name.trim() : ""),
        });
      if (action === "questions") {
        setIndex(0);
        patch({
          questions: data.questions,
          templateQuestions: !!data.fallback,
          answers: [],
          reviews: [],
        });
      }
      if (action === "review") {
        const reviews = [...out.reviews];
        reviews[index] = data;
        patch({ reviews });
      }
      if (action === "roadmap")
        patch({ weeks: data.weeks, templatePlan: !!data.fallback, done: [] });
    } catch (e) {
      setError({ tab, message: e.message });
    } finally {
      setPending("");
    }
  }
  function apply(change) {
    const remaining = out.changes.filter((c) => c !== change);
    replace({ ...draft, [change.section]: change.suggested });
    patch({
      changes: remaining,
      templateEdits: out.templateEdits,
      templateDraft: out.templateDraft,
    });
  }
  const button = (action, label, disabled = false) => (
    <button
      className="primary"
      disabled={disabled || !!pending}
      onClick={() => ask(action)}
    >
      <Sparkles size={15} />
      {pending === action ? "Working…" : label}
    </button>
  );
  const print = (
    <button
      disabled={tab === 0 ? !hasDraft : !out.letter.trim()}
      onClick={() => window.print()}
    >
      <Printer size={15} /> Print / Save PDF
    </button>
  );
  const feedback = out.reviews[index];
  return (
    <div className="studio">
      <div className="screen">
        <div className="eyebrow text-blue-700">Career studio</div>
        <h1>{tabs[tab]}</h1>
        <div className="tools studio-tabs">
          {tabs.map((label, i) => (
            <button
              key={label}
              aria-pressed={tab === i}
              disabled={!!pending}
              onClick={() => {
                setTab(i);
                setError("");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="note">
          Drafts stay in this tab until refresh. AI actions send draft sections,
          target role and relevant notes or answers to Gemini. Verify suggested
          facts before use.
        </p>
      </div>
      <fieldset disabled={!!pending} className="min-w-0">
        <div className="panel screen">
          <label>
            Target role or job description{" "}
            {tab === 0 || tab === 2 ? "(optional)" : ""}
            <textarea
              rows={2}
              maxLength={8000}
              value={role}
              placeholder="Example: React developer with TypeScript and accessibility experience"
              onChange={(e) => updateRole(e.target.value)}
            />
          </label>
          {job && job !== role && (
            <button onClick={() => updateRole(job.slice(0, 8000))}>
              Use first role from Overview
            </button>
          )}
          <p className="note">
            Changing the role or draft clears dependent suggestions, letters and
            practice results.
          </p>
        </div>
        {((tab === 2 && out.templateQuestions) ||
          (tab === 3 && out.templatePlan)) && (
          <p role="status">
            Gemini was unavailable. This exercise uses a practice template based
            on your inputs.
          </p>
        )}
        {tab === 2 && feedback?.fallback && (
          <p role="status">
            Gemini was unavailable. This feedback uses simple text checks only.
          </p>
        )}
        {((tab === 0 && (out.templateDraft || out.templateEdits)) ||
          (tab === 1 && out.templateLetter)) && (
          <p role="status" className="screen template-note">
            Gemini was unavailable. Review this rule-based{" "}
            {tab === 1
              ? "letter template"
              : out.templateEdits
                ? "formatting advice"
                : "draft from your notes"}{" "}
            before using it.
          </p>
        )}
        {error?.tab === tab && (
          <p role="alert" className="screen my-3 text-red-700">
            {error.message}
          </p>
        )}
        {tab !== 0 && !hasDraft ? (
          <div className="panel">
            <p>Start with your resume so this tool can use your experience.</p>
            <button onClick={() => setTab(0)}>
              Open builder <ArrowRight size={14} />
            </button>
          </div>
        ) : null}
        {tab === 0 && (
          <div className="split">
            <div className="panel screen">
              <div className="row">
                <h2>Build from notes</h2>
                {undo && (
                  <button onClick={() => replace(undo, false)}>
                    <Undo2 size={14} /> Undo
                  </button>
                )}
              </div>
              <textarea
                aria-label="Resume notes"
                rows={4}
                maxLength={16000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Paste your resume or describe your education, work, projects and skills."
              />
              <div className="tools">
                {source && (
                  <button
                    disabled={source.length > 16000}
                    onClick={() => setNotes(source)}
                  >
                    Use Overview text
                  </button>
                )}
                {button(
                  "build",
                  hasDraft ? "Rebuild draft" : "Build with AI",
                  !notes.trim(),
                )}
              </div>
              <h2>Personal details</h2>
              <label>
                Full name
                <input
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                Contact and links
                <input
                  maxLength={400}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Email · Phone · Portfolio"
                />
              </label>
              {Object.entries(labels).map(([k, label]) => (
                <label key={k}>
                  {label}
                  <textarea
                    rows={k === "experience" ? 5 : 3}
                    maxLength={6000}
                    value={draft[k]}
                    placeholder={hints[k]}
                    onChange={(e) =>
                      replace({ ...draft, [k]: e.target.value }, false)
                    }
                  />
                </label>
              ))}
            </div>
            <div className="preview">
              <div className="tools screen">
                <select
                  aria-label="Resume template"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                >
                  <option value="classic">Classic</option>
                  <option value="modern">Modern</option>
                  <option value="minimal">Minimal</option>
                </select>
                {print}
              </div>
              <Paper {...{ draft, name, contact, theme }} />
              <div className="tools screen">
                {button("improve", "Suggest edits", !hasDraft)}
                <button
                  disabled={!hasDraft}
                  onClick={() =>
                    onAnalyze(
                      [
                        name,
                        contact,
                        ...Object.keys(labels)
                          .filter((k) => draft[k])
                          .map((k) => labels[k] + "\n" + draft[k]),
                      ]
                        .filter(Boolean)
                        .join("\n\n"),
                      role,
                    )
                  }
                >
                  Open in analyzer
                </button>
              </div>
              {out.changes?.length === 0 && (
                <p className="note screen">No pending edits.</p>
              )}
              {out.changes?.map((c) => (
                <div className="panel screen" key={c.section}>
                  <h2>{labels[c.section]}</h2>
                  <p>{c.reason}</p>
                  <p className="whitespace-pre-line text-blue-900">
                    {c.suggested}
                  </p>
                  <div className="tools">
                    <button className="primary" onClick={() => apply(c)}>
                      Apply edit
                    </button>
                    <button
                      onClick={() =>
                        patch({ changes: out.changes.filter((x) => x !== c) })
                      }
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {hasDraft && tab === 1 && (
          <div className="split">
            <div className="panel screen">
              <h2>Personalize your letter</h2>
              <p>
                Include the company and position in the target description
                above.
              </p>
              {button(
                "letter",
                out.letter ? "Regenerate letter" : "Draft letter",
                !role.trim(),
              )}
              <label>
                Letter text
                <textarea
                  rows={16}
                  maxLength={5500}
                  value={out.letter}
                  onChange={(e) => patch({ letter: e.target.value })}
                />
              </label>
              {print}
            </div>
            {out.letter && (
              <Paper {...{ draft, name, contact, theme }} letter={out.letter} />
            )}
          </div>
        )}
        {hasDraft && tab === 2 && (
          <div className="panel">
            <div className="row">
              <h2>Three practice questions</h2>
              {button(
                "questions",
                out.questions.length ? "Restart interview" : "Start interview",
              )}
            </div>
            {out.questions.length > 0 && (
              <>
                <div className="tools">
                  {out.questions.map((q, i) => (
                    <button
                      key={i}
                      aria-pressed={index === i}
                      onClick={() => setIndex(i)}
                    >
                      Question {i + 1} {out.reviews[i] ? "✓" : ""}
                    </button>
                  ))}
                </div>
                <h2>{out.questions[index]}</h2>
                <label>
                  Your answer
                  <textarea
                    rows={6}
                    maxLength={4000}
                    value={out.answers[index] || ""}
                    onChange={(e) => {
                      const answers = [...out.answers],
                        reviews = [...out.reviews];
                      answers[index] = e.target.value;
                      reviews[index] = null;
                      patch({ answers, reviews });
                    }}
                  />
                </label>
                {button("review", "Review answer", !out.answers[index]?.trim())}
                {feedback && (
                  <div className="space-y-3">
                    <p>
                      <strong>What worked</strong> · {feedback.strength}
                    </p>
                    <p>
                      <strong>Try next</strong> · {feedback.improvement}
                    </p>
                    <p>
                      <strong>Follow-up</strong> · {feedback.followUp}
                    </p>
                    {index < 2 && (
                      <button onClick={() => setIndex(index + 1)}>
                        Next question →
                      </button>
                    )}
                  </div>
                )}
                {out.reviews.filter(Boolean).length === 3 && (
                  <p role="status">
                    Interview complete. Revisit each question to refine your
                    answers.
                  </p>
                )}
              </>
            )}
          </div>
        )}
        {hasDraft && tab === 3 && (
          <div className="panel">
            <div className="row">
              <h2>Four weeks of practice</h2>
              {button(
                "roadmap",
                out.weeks.length ? "Rebuild plan" : "Create roadmap",
                !role.trim(),
              )}
            </div>
            {!role.trim() && (
              <p>
                Enter a target role to compare its requirements with your draft.
              </p>
            )}
            {out.weeks.length > 0 && (
              <>
                <p>{out.done.length} of 4 milestones complete</p>
                <progress className="w-full" value={out.done.length} max={4} />
              </>
            )}
            {out.weeks.map((w, i) => (
              <section key={i} className="border-t pt-4 space-y-2">
                <h2>
                  Week {i + 1} · {w.skill}
                </h2>
                <p>{w.evidence}</p>
                <p>
                  <strong>Practice</strong> · {w.practice}
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={out.done.includes(i)}
                    onChange={(e) =>
                      patch({
                        done: e.target.checked
                          ? [...out.done, i]
                          : out.done.filter((n) => n !== i),
                      })
                    }
                  />{" "}
                  {w.milestone}
                </label>
              </section>
            ))}
          </div>
        )}
      </fieldset>
    </div>
  );
}
