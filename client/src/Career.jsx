import Voice from "./Voice";
import { useState, useEffect } from "react";
import {
  Download,
  Printer,
  Clock,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import Tracker from "./Tracker";
import { labels, match, profiles, asText } from "./intelligence";
import { safeLink, today } from "./state";
import { bank, behavior, evaluate, quizzes, resource } from "./practice";
import { save, escapeHTML } from "./files";

function Role({ data, patch }) {
  return (
    <label>
      Role track
      <select
        value={data.track}
        onChange={(e) => patch({ track: e.target.value })}
      >
        {Object.keys(bank).map((r) => (
          <option key={r}>{r}</option>
        ))}
      </select>
    </label>
  );
}
function Roadmap({ data, patch, source }) {
  const [fromFile, useFile] = useState(Boolean(source.text));
  const track = data.track;
  const baseline =
    track === "Data analyst"
      ? [
          "excel",
          "sql",
          "python",
          "power bi",
          "statistics",
          "pandas",
          "tableau",
        ]
      : profiles[track];
  const text = fromFile ? source.text : asText(data.resume);
  const requested = Object.keys(profiles).some(
    (k) => k.toLowerCase() === data.target.trim().toLowerCase(),
  )
    ? []
    : match(text, data.target).required;
  const options = [...new Set([...requested, ...baseline])];
  const result = match(text, options.join(", "));
  options.sort(
    (a, b) => Number(result.gap.includes(b)) - Number(result.gap.includes(a)),
  );
  const days = data.days || 30;
  const tasks = [
    [
      "Understand",
      "Explain the core idea in your own words and list three success criteria.",
    ],
    [
      "Practice",
      "Complete a guided exercise. Repeat it without copying the example.",
    ],
    [
      "Build",
      "Create a small project that demonstrates this skill and test one edge case.",
    ],
    [
      "Present",
      "Record a two-minute walkthrough and write one verifiable resume bullet.",
    ],
  ];
  const plan = Array.from({ length: (days / 30) * 4 }, (_, i) => {
    const [step, detail] = tasks[i % 4];
    const skill = options[i % options.length];
    return { step, detail, skill, id: track + "-" + skill + "-" + i };
  });
  const done = plan.filter((p) => data.done.includes(p.id)).length;
  return (
    <div className="flow">
      <section className="panel flow">
        <div className="split">
          <Role {...{ data, patch }} />
          <label>
            Compare against
            <select
              value={fromFile ? "source" : "resume"}
              onChange={(e) => useFile(e.target.value === "source")}
            >
              <option value="resume">Builder draft</option>
              {source.text && <option value="source">Analyzer input</option>}
            </select>
          </label>
        </div>
        <label>
          Target job description (optional)
          <textarea
            value={data.target}
            maxLength={12000}
            onChange={(e) => patch({ target: e.target.value })}
            placeholder="Leave empty to use typical track skills."
          />
        </label>
        <p>
          {!text.trim()
            ? "No resume yet. Start with the role requirements."
            : result.gap.length
              ? "Skills absent from your text · " + result.gap.join(", ")
              : "Practice the skills in your target role."}
        </p>
        <div className="bar">
          <h2>
            {track} · {days} days
          </h2>
          <label>
            Duration
            <select
              value={days}
              onChange={(e) => patch({ days: +e.target.value })}
            >
              {[30, 60, 90].map((n) => (
                <option key={n} value={n}>
                  {n} days
                </option>
              ))}
            </select>
          </label>
          <b>
            {done} of {plan.length} milestones
          </b>
        </div>
        <progress
          aria-label="Roadmap progress"
          value={done}
          max={plan.length}
        />
      </section>
      <div className="split">
        {plan.map(({ step, detail, skill, id }, i) => {
          const [name, href] = resource(skill);
          return (
            <section className="panel flow" key={id}>
              <div className="kicker">
                Week {i + 1} · {step}
              </div>
              <h2 className="capitalize">{skill}</h2>
              <small>
                {i < 2 ? "Foundation" : i < 6 ? "Intermediate" : "Advanced"} ·{" "}
                {i
                  ? "First review " + plan[i - 1].skill
                  : "Start with the fundamentals"}
              </small>
              <p>{detail}</p>
              <a href={href} target="_blank" rel="noreferrer">
                {name} <ExternalLink />
              </a>
              <label className="check">
                <input
                  type="checkbox"
                  checked={data.done.includes(id)}
                  onChange={(e) =>
                    patch({
                      done: e.target.checked
                        ? [...data.done, id].slice(-500)
                        : data.done.filter((v) => v !== id),
                    })
                  }
                />
                Completed week {i + 1}
              </label>
            </section>
          );
        })}
      </div>
    </div>
  );
}
function Quiz() {
  const [index, set] = useState(0),
    [answers, pick] = useState({});
  const [category, title, answersList, right, why] = quizzes[index];
  const answered = index in answers;
  return (
    <section className="panel flow">
      <div className="bar">
        <h2>{category} quiz</h2>
        <strong>
          {quizzes.filter((q, i) => answers[i] === q[3]).length} /{" "}
          {quizzes.length} correct
        </strong>
      </div>
      <p>{title}</p>
      <div className="row">
        {answersList.map((a, i) => (
          <button
            key={a}
            aria-pressed={answers[index] === i}
            disabled={answered}
            onClick={() => pick({ ...answers, [index]: i })}
          >
            {a}
          </button>
        ))}
      </div>
      {answered && (
        <>
          <p role="status">
            {answers[index] === right ? "Correct. " : "Try again next time. "}
            {why}
          </p>
          <button
            onClick={() => {
              if (index === quizzes.length - 1) pick({});
              set((index + 1) % quizzes.length);
            }}
          >
            {index === quizzes.length - 1 ? "Restart quiz" : "Next quiz"}
          </button>
        </>
      )}
    </section>
  );
}
function Interview({ data, patch }) {
  const [index, set] = useState(0),
    [answer, enter] = useState(""),
    [report, review] = useState(null),
    [end, time] = useState(null),
    [remaining, tick] = useState(120);
  const example = data.resume.fields.projects.split("\n")[0].slice(0, 120);
  const questions = [
    ...behavior,
    ...bank[data.track],
    ...(example ? ["What was your contribution to “" + example + "”?"] : []),
  ];
  const question = questions[index] || questions[0];
  useEffect(() => {
    if (!end) return;
    const interval = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      tick(left);
      if (!left) time(null);
    }, 250);
    return () => clearInterval(interval);
  }, [end]);
  function reset(i) {
    set(i);
    time(null);
    tick(120);
    review(null);
    enter("");
  }
  const prev = data.practice.find((r) => r.question === question);
  const change = (values) => {
    patch(values);
    reset(0);
  };
  return (
    <div className="flow">
      <div className="split">
        <section className="panel flow">
          <Role data={data} patch={change} />
          <label>
            Question bank
            <select value={index} onChange={(e) => reset(+e.target.value)}>
              {questions.map((q, i) => (
                <option key={q} value={i}>
                  {i < 4
                    ? "Behavioral"
                    : i < 4 + bank[data.track].length
                      ? "Technical"
                      : "Project"}{" "}
                  {i + 1} · {q}
                </option>
              ))}
            </select>
          </label>
          <h2>{question}</h2>
          <div className="row">
            <button
              onClick={() => {
                if (end) time(null);
                else {
                  if (!remaining) tick(120);
                  time(Date.now() + (remaining || 120) * 1000);
                }
              }}
            >
              <Clock />
              {end ? "Pause" : "Start timer"}
            </button>
            <b>
              {remaining
                ? remaining + " seconds"
                : "Time’s up. Finish your answer."}
            </b>
          </div>
          <button
            onClick={() =>
              reset(
                (index +
                  1 +
                  Math.floor(Math.random() * (questions.length - 1))) %
                  questions.length,
              )
            }
          >
            Shuffle question
          </button>
          <Voice
            key={question}
            question={question}
            answer={answer}
            enter={(v) => {
              enter(v);
              review(null);
            }}
          />
          <label>
            Your answer
            <textarea
              rows={6}
              value={answer}
              maxLength={4000}
              onChange={(e) => {
                enter(e.target.value);
                review(null);
              }}
            />
          </label>
          <div className="row">
            <button
              className="primary"
              disabled={!answer.trim() || !!report}
              onClick={() => {
                const { parts, score } = evaluate(
                  answer,
                  question,
                  index >= behavior.length &&
                    index < behavior.length + bank[data.track].length,
                );
                review({ parts, score, before: prev?.score });
                time(null);
                patch({
                  practice: [
                    { date: today(), question, answer, score },
                    ...data.practice,
                  ].slice(0, 40),
                });
              }}
            >
              Review answer
            </button>
            <button onClick={() => reset((index + 1) % questions.length)}>
              Next question <ArrowRight />
            </button>
          </div>
        </section>
        <section className="panel flow">
          <h2>
            {index < behavior.length ||
            index >= behavior.length + bank[data.track].length
              ? "STAR feedback"
              : "Technical reasoning"}
          </h2>
          <p>
            Checks for situation, task, action and result cues. For technical
            answers, verify correctness separately.
          </p>
          {report && (
            <>
              <h3>
                {report.score}% of cues found{" "}
                {report.before != null && " · Last time " + report.before + "%"}
              </h3>
              {report.parts.map((p) => (
                <p key={p.label}>
                  <b>{p.label}</b> · {p.found ? "Cue found" : p.tip}
                </p>
              ))}
              <p>
                {answer.split(/\s+/).length} words ·{" "}
                {/\d/.test(answer)
                  ? "Explain how you measured the result."
                  : "Can you quantify your impact?"}
              </p>
            </>
          )}
          <h3>Practice history</h3>
          {!data.practice.length && (
            <p>Review an answer to start your performance history.</p>
          )}
          {data.practice.slice(0, 8).map((item, i) => (
            <details key={i}>
              <summary>
                {item.date} · {item.score}% · {item.question}
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </section>
      </div>
      <Quiz />
    </div>
  );
}
function Portfolio({ data, patch, go }) {
  const { resume: r } = data;
  const title = r.name || "My portfolio",
    url = safeLink(data.website || r.link);
  const sections = r.order
    .filter((k) => k !== "summary" && r.fields[k])
    .map((k) => [labels[k], r.fields[k]]);
  const intro = data.bio || r.fields.summary;
  function download() {
    const esc = escapeHTML;
    const html =
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      esc(title) +
      "</title><style>body{background:#f3f7f6;color:#13352f;font:17px/1.65 system-ui;max-width:800px;margin:8vh auto;padding:0 6vw;overflow-wrap:anywhere}p{white-space:pre-wrap}h1{font-size:clamp(2rem,8vw,4rem);line-height:1.1}h2,a,b{color:#08695d}section{padding:1rem 0;border-top:1px solid #b7d4cc}</style><main><b>" +
      esc(data.headline) +
      "</b><h1>" +
      esc(title) +
      "</h1><p>" +
      esc(intro) +
      "</p>" +
      (url ? '<a href="' + esc(url) + '">' + esc(url) + "</a>" : "") +
      sections
        .map(
          ([h, t]) =>
            "<section><h2>" + esc(h) + "</h2><p>" + esc(t) + "</p></section>",
        )
        .join("") +
      "</main></html>";
    save("portfolio.html", html, "text/html");
  }
  return (
    <div className="split">
      <section className="panel flow">
        <h2>Portfolio details</h2>
        <p>
          Build a standalone website from your resume. Contact details are
          omitted. Review all content before publishing.
        </p>
        <label>
          Headline
          <input
            value={data.headline}
            maxLength={160}
            onChange={(e) => patch({ headline: e.target.value })}
          />
        </label>
        <label>
          Introduction
          <textarea
            rows={6}
            value={data.bio}
            placeholder={r.fields.summary || "Tell your story"}
            maxLength={3000}
            onChange={(e) => patch({ bio: e.target.value })}
          />
        </label>
        <label>
          Featured link
          <input
            value={data.website}
            placeholder={r.link || "https://…"}
            onChange={(e) => patch({ website: e.target.value })}
            maxLength={500}
          />
        </label>
        <div className="row">
          <button onClick={() => go("build")}>Edit resume</button>
          <button
            className="primary"
            disabled={
              !(sections.length || intro || data.headline) ||
              (!!data.website && !url)
            }
            onClick={download}
          >
            <Download />
            Download HTML
          </button>
        </div>
      </section>
      <section className="panel flow site">
        <div className="kicker">{data.headline}</div>
        <h1>{title}</h1>
        <p className="pre">{intro}</p>
        {url && (
          <a href={url} target="_blank" rel="noreferrer">
            {url}
          </a>
        )}
        {sections.map(([h, t]) => (
          <div className="item" key={h}>
            <h2>{h}</h2>
            <p className="pre">{t}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
function Letter({ data, patch, go }) {
  const { resume: r, letter, target } = data;
  const [company, set] = useState(""),
    [tone, choose] = useState("Formal");
  function draft() {
    const role = target.split("\n")[0].slice(0, 120);
    const opening =
      tone === "Formal"
        ? "I am applying for the " + role + " position"
        : tone === "Warm"
          ? "I would love to join your team as a " + role
          : "I’m interested in your " + role + " opening";
    const priorities = target
      .split(/\n|\. /)
      .filter((x) =>
        /responsible|maintain|manage|lead|build|design|develop|support|collaborate/i.test(
          x,
        ),
      )
      .slice(0, 3);
    const proof = [r.fields.experience, r.fields.projects, r.fields.education]
      .filter(Boolean)
      .map((x) => x.split("\n").slice(0, 2).join("\n"))
      .join("\n\n");
    patch({
      letter: [
        "Dear Hiring Team,",
        opening + (company ? " at " + company : "") + ".",
        priorities?.length
          ? "I am especially interested in this responsibility — " +
            priorities[0].replace(/^[-• ]+/, "").slice(0, 200)
          : "",
        r.fields.summary,
        proof,
        r.fields.skills
          ? "My skills include " + r.fields.skills.replace(/\.$/, "") + "."
          : "",
        "Thank you for your time. I would welcome the chance to discuss how I can contribute.",
        (tone === "Warm" ? "Best wishes," : "Sincerely,") + "\n" + r.name,
      ]
        .filter(Boolean)
        .join("\n\n"),
    });
  }
  return (
    <div className="split">
      <section className="panel flow">
        <h2>Tailor your letter</h2>
        <label>
          Target role or job description
          <textarea
            value={target}
            maxLength={12000}
            onChange={(e) => patch({ target: e.target.value })}
          />
        </label>
        <label>
          Company
          <input value={company} onChange={(e) => set(e.target.value)} />
        </label>
        <label>
          Template
          <select value={tone} onChange={(e) => choose(e.target.value)}>
            <option>Formal</option>
            <option>Warm</option>
            <option>Direct</option>
          </select>
        </label>
        <p>
          Uses your builder draft and the first line of the target. Review the
          evidence and role before sending.
        </p>
        <div className="row">
          <button onClick={() => go("build")}>Open builder</button>
          <button
            className="primary"
            disabled={!target.trim() || !Object.values(r.fields).some(Boolean)}
            onClick={() => {
              if (!letter || confirm("Replace your current letter?")) draft();
            }}
          >
            Draft letter
          </button>
        </div>
      </section>
      <section className="panel flow">
        <label>
          Letter text
          <textarea
            rows={18}
            value={letter}
            maxLength={60000}
            onChange={(e) => patch({ letter: e.target.value })}
          />
        </label>
        <button disabled={!letter} onClick={() => window.print()}>
          <Printer />
          Print / PDF
        </button>
        <div className="printable printOnly pre">{letter}</div>
      </section>
    </div>
  );
}
export default function Career(props) {
  const Page = {
    jobs: Tracker,
    roadmap: Roadmap,
    interview: Interview,
    portfolio: Portfolio,
    letter: Letter,
  }[props.page];
  return <Page {...props} />;
}
