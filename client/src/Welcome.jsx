import { useState, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Moon,
  Sun,
  ScanLine,
  Play,
  Check,
  Sparkles,
  FilePenLine,
  Map,
  Mic,
  Mail,
  BriefcaseBusiness,
  MessagesSquare,
  Orbit,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { Navigate } from "./Widgets";
import { sample, sampleJob } from "./state";
import { assess, match } from "./intelligence";
const features = [
  [
    "discover",
    Orbit,
    "Career DNA",
    "See which skills connect you to your next role.",
    "Explore roles",
  ],
  [
    "build",
    FilePenLine,
    "Live builder",
    "Watch your edits take shape on the page.",
    "Edit a draft",
  ],
  [
    "analyze",
    ScanLine,
    "Job match",
    "Compare your skills with a job description.",
    "Check a match",
  ],
  [
    "interview",
    Mic,
    "Interview prep",
    "Rehearse timed answers and review your progress.",
    "Practice now",
  ],
  [
    "roadmap",
    Map,
    "Skill roadmap",
    "Pick a target role and plan your next project.",
    "Plan a project",
  ],
  [
    "jobs",
    BriefcaseBusiness,
    "Job tracker",
    "Stay ahead of interviews and follow-ups.",
    "Track a job",
  ],
  [
    "letter",
    Mail,
    "Cover letter",
    "Turn a relevant project into a tailored introduction.",
    "Write a letter",
  ],
  [
    "chat",
    MessagesSquare,
    "AI coach",
    "Ask for feedback with local tips or optional free AI.",
    "Ask the coach",
  ],
];
export function Tour({ go, ask }) {
  const ref = useRef(),
    [step, set] = useState(0);
  const [id, Icon, title, desc, action] = features[step];
  return (
    <>
      <button
        onClick={() => {
          set(0);
          ref.current.showModal();
        }}
      >
        <Play />
        Take a tour
      </button>
      <dialog ref={ref} aria-label="Studio tour" className="panel">
        <div className="flow" aria-live="polite">
          <div className="bar">
            Studio tour · {step + 1} / {features.length}
            <button aria-label="Close tour" onClick={() => ref.current.close()}>
              <X />
            </button>
          </div>
          <Icon />
          <h2>{title}</h2>
          <p>{desc}</p>
          <button
            className="primary"
            onClick={() => {
              ref.current.close();
              id === "chat" ? ask() : go(id);
            }}
          >
            {action}
          </button>
          <div className="row">
            <button disabled={!step} onClick={() => set(step - 1)}>
              Back
            </button>
            <button
              onClick={() =>
                step === features.length - 1
                  ? ref.current.close()
                  : set(step + 1)
              }
            >
              {step === features.length - 1 ? "Finish" : "Next"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
function Illustration({ level }) {
  const [tip, setTip] = useState(0);
  const hints = [
    ["Stronger impact", "Keep the 700-student result."],
    ["Skill gap", "Add TypeScript if you use it."],
    ["Show your process", "How did you cut load time?"],
  ];
  const score = assess(sample, [sampleJob], level).score;
  return (
    <div className="orbitArt" role="group" aria-label="Example resume analysis">
      <div className="orbitRing" />
      <svg className="flight" aria-hidden="true" viewBox="0 0 210 130">
        <path
          d="M5 128C-4 64 62 34 80 57S24 95 43 51Q62 8 146 25"
          stroke="#ed7917"
          strokeWidth="3"
          strokeDasharray="6 8"
          strokeLinecap="round"
          fill="none"
        />
        <g>
          <path d="M125 21 204 3 164 69 156 38Z" fill="#ff831b" />
          <path d="m156 38 48-35-42 44-12 10Z" fill="#c75909" />
          <path d="m150 57 12-10 2 22Z" fill="#ffb54b" />
        </g>
      </svg>
      <div className="sheet">
        <div className="identity">
          <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r="28" fill="#ffe39a" />
            <path fill="#182c49" d="M11 41Q6 6 28 6T45 41Z" />
            <path fill="#1961de" d="M6 45Q27 25 50 45Q28 67 6 45" />
            <path fill="#edb395" d="M23 30v9q5 7 10 0v-9Z" />
            <path fill="#edb395" d="M17 20q10-1 14-8l9 9q-1 15-12 15T17 20" />
            <path
              stroke="#3a2526"
              strokeWidth="2"
              d="M23 22v2m10-2v2m-8 5q3 3 6 0"
              fill="none"
            />
          </svg>
          <div>
            <strong>Maya Shah</strong>Frontend Developer
          </div>
        </div>
        <small>EXPERIENCE</small>
        <b>Product engineering intern</b>
        <div className="ink" />
        <div className="ink shortInk" />
        <div className="laser" />
        <div className="proof">
          <Check /> Built a React course finder for 700 students.
        </div>
        <small>SKILLS</small>
        <div className="skillStrip">
          {["React", "JavaScript", "CSS", "Git"].map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <small>EDUCATION</small>
        <b>B.Tech in Computer Science</b>
        <div className="ink shortInk" />
      </div>
      <div className="floatScore">
        <div style={{ "--score": score + "%" }}>
          <strong>{score}</strong>
        </div>
        Resume score
      </div>
      <button
        className="floatNote"
        onClick={() => setTip((tip + 1) % hints.length)}
        aria-label={hints[tip].join(" ") + " Show next sample insight"}
      >
        <Sparkles />
        <span aria-live="polite" key={tip}>
          <b>{hints[tip][0]}</b>
          <br />
          {hints[tip][1]}
        </span>
        <ArrowRight />
      </button>
      <span className="sampleLabel">Sample analysis · Maya Shah</span>
    </div>
  );
}
export default function Welcome({
  main,
  pages,
  go,
  theme,
  dark,
  saved,
  ask,
  example,
  level,
}) {
  const [menu, set] = useState(false);
  const burger = useRef(null);
  return (
    <div className="welcome">
      <div
        className="topline wrap"
        onKeyDown={(e) => {
          if (e.key === "Escape" && menu) {
            set(false);
            burger.current.focus();
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) set(false);
        }}
      >
        <strong className="wordmark">
          <img src="/icon.svg" width="38" height="38" alt="" />
          CareerLens
        </strong>
        <div className={"jump " + (menu ? "expanded" : "")}>
          {["Features", "AI coach", "How it works", "FAQ"].map((t) => (
            <button
              key={t}
              onClick={() => {
                set(false);
                const section = document.getElementById(t.replaceAll(" ", "-"));
                section.focus({ preventScroll: true });
                section.scrollIntoView({
                  behavior: window.matchMedia(
                    "(prefers-reduced-motion: reduce)",
                  ).matches
                    ? "instant"
                    : "smooth",
                });
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="actions">
          <Navigate {...{ pages, go }} view="landing" />
          <button
            className="ghost"
            aria-label={dark ? "Light mode" : "Dark mode"}
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="spaceLink"
            aria-label="Open workspace"
            onClick={() => go("home")}
          >
            <span>Open workspace</span> <ArrowUpRight />
          </button>
          <button
            ref={burger}
            className="burger"
            aria-expanded={menu}
            aria-label="Page menu"
            onClick={() => set(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <main ref={main} tabIndex={-1} className="intro">
        <section
          className="stage"
          onPointerMove={(e) => {
            if (e.pointerType === "mouse")
              e.currentTarget.style.setProperty("--spot", e.clientX + "px");
          }}
        >
          <div className="wrap spread">
            <div>
              <span className="eyeline">
                <Sparkles /> Resume & career studio
              </span>
              <h1>
                Your next role
                <br />
                starts with a{" "}
                <em>
                  better resume.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 460 25"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M4 20 Q170 -3 454 12 Q247 10 128 22"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                  </svg>
                </em>
              </h1>
              <p>
                Find gaps, improve your wording and tailor your resume to the
                job you want.
              </p>
              <div className="row">
                <button className="primary" onClick={() => go("analyze")}>
                  Analyze resume <ArrowRight />
                </button>
                <button aria-label="Try a sample" onClick={example}>
                  <Play fill="currentColor" />
                  Try a sample
                </button>
              </div>
              <div className="trust">
                <ShieldCheck />
                Free to use · No login · Local analysis
              </div>
            </div>
            <Illustration level={level} />
          </div>
        </section>
        <section className="wrap blockArea" id="Features" tabIndex={-1}>
          <div className="bar">
            <h2>Your career tools</h2>
            <Tour go={go} ask={ask} />
          </div>
          <div className="tiles">
            {features.map(([id, I, t, d, a]) => (
              <button key={id} onClick={() => (id === "chat" ? ask() : go(id))}>
                <I />
                {id === "discover" && <Constellation />}
                <strong>{t}</strong>
                <span>{d}</span>
                <b>
                  {a} <ArrowUpRight />
                </b>
              </button>
            ))}
          </div>
        </section>
        <section id="AI-coach" tabIndex={-1} className="wrap coachBand">
          <div>
            <span className="eyeline">
              <Sparkles />
              CareerLens AI
            </span>
            <h2>Stuck on a sentence?</h2>
            <p>
              Start with a question. Add only what you want to share, then
              review before sending.
            </p>
            <button className="primary" onClick={() => ask()}>
              Chat with the coach <ArrowRight />
            </button>
          </div>
          <div className="quickQuestions">
            {[
              ["bullets", "Improve a resume bullet", FilePenLine],
              ["match", "Check my fit for a job", ScanLine],
              ["interview", "Ask me an interview question", Mic],
            ].map(([id, title, I]) => (
              <button key={id} onClick={() => ask(id)}>
                <I />
                {title}
                <ArrowUpRight />
              </button>
            ))}
          </div>
        </section>
        <Walkthrough example={example} />
        <section className="wrap blockArea answers" id="FAQ" tabIndex={-1}>
          <div>
            <h2>Frequently asked questions</h2>
            <p>More on privacy, files and your results.</p>
            <button
              aria-label={"Storage settings. " + saved}
              onClick={() => go("settings")}
            >
              <ShieldCheck />
              Storage settings <ArrowUpRight />
            </button>
          </div>
          <div>
            {[
              [
                "Which files can I upload?",
                "Choose a PDF or DOCX up to 5 MB, or paste the text directly into the analyzer.",
              ],
              [
                "Do I need an account?",
                "No. Start with the sample or use your own resume.",
              ],
              [
                "Where does my resume go?",
                "Resume scoring runs in your browser. Optional cloud chat sends your message and selected context to the server. Manage storage in Settings.",
              ],
              [
                "What does the score mean?",
                "It measures writing and structure signals. It cannot predict an interview or hiring decision.",
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="wrap launchPad">
          <div>
            <h2>Ready for your next role?</h2>
            <p>Check your resume or start with a blank page.</p>
            <div className="row">
              <button className="primary" onClick={() => go("analyze")}>
                Check my resume <ArrowRight />
              </button>
              <button onClick={() => go("build")}>
                Start building <FilePenLine />
              </button>
            </div>
          </div>
        </section>
      </main>
      <footer className="siteEnd">
        <div className="wrap">
          <div className="footerGrid">
            <div>
              <strong className="wordmark">
                <img src="/icon.svg" width="36" height="36" alt="" />
                CareerLens
              </strong>
              <p>Your personal career studio.</p>
            </div>
            {[
              ["Resume tools", ["analyze", "build", "compare", "letter"]],
              ["Career tools", ["portfolio", "interview", "roadmap", "jobs"]],
              ["Workspace", ["home", "discover", "hub", "settings"]],
            ].map(([heading, ids]) => (
              <div key={heading}>
                <b>{heading}</b>
                {ids.map((id) => (
                  <a key={id} href={"#" + id}>
                    {pages[id][0]}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <div className="bar">
            <span>CareerLens · Free to use without an account</span>
            <button
              onClick={() => {
                main.current.focus({ preventScroll: true });
                window.scrollTo(0, 0);
              }}
            >
              Back to top <ArrowUpRight />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Constellation() {
  return (
    <svg className="starMap" aria-hidden="true" viewBox="0 0 200 180">
      {[1, 0.72, 0.44].map((size) => (
        <path
          key={size}
          transform={"translate(100 90) scale(" + size + ")"}
          d="M0 -82 71 -41 71 41 0 82 -71 41 -71 -41Z"
          fill="none"
          stroke="currentColor"
          opacity=".32"
        />
      ))}
      <path
        d="M100 15 139 67 166 128 100 139 65 110 39 55Z"
        fill="#388bff"
        fillOpacity=".3"
        stroke="currentColor"
        strokeWidth="3"
      />
      {[
        [100, 15],
        [139, 67],
        [166, 128],
        [100, 139],
        [65, 110],
        [39, 55],
      ].map(([x, y]) => (
        <circle
          key={y}
          cx={x}
          cy={y}
          r="6"
          stroke="var(--card)"
          fill="#ff8a22"
        />
      ))}
    </svg>
  );
}
const walkthrough = [
  [
    "Bring your resume",
    "Upload a PDF or Word file, or paste your text.",
    "Maya Shah",
    "Frontend developer building accessible tools for students.",
  ],
  [
    "Compare a job",
    "See which skills match and which need evidence.",
    "Frontend developer",
    sampleJob,
  ],
  [
    "Sharpen a bullet",
    "Show what you built and who used it.",
    "Experience",
    "Built a course finder in React for 700 students.",
  ],
];
function Walkthrough({ example }) {
  const [index, select] = useState(0);
  const result = match(sample, sampleJob);
  const [, , title, body] = walkthrough[index];
  return (
    <section id="How-it-works" className="walk" tabIndex={-1}>
      <div className="wrap walkGrid">
        <div>
          <h2>How it works</h2>
          {walkthrough.map(([name, desc], i) => (
            <button
              key={name}
              aria-pressed={i === index}
              onClick={() => select(i)}
            >
              <b>0{i + 1}</b>
              <span>
                <strong>{name}</strong>
                {desc}
              </span>
            </button>
          ))}
        </div>
        <div className="walkStage">
          <div className="walkPaper">
            <div className="bar">
              <span>Sample resume</span>
              <b>{index + 1} / 3</b>
            </div>
            <div aria-live="polite">
              <div key={index} className="walkContent">
                <h3>{title}</h3>
                {index === 2 && <del>Worked on a student website.</del>}
                <p>{body}</p>
                {index === 0 && (
                  <div className="sampleLines">
                    <i />
                    <i />
                    <i />
                  </div>
                )}
                {index === 1 && (
                  <p>
                    <b>Skills to check</b> · {result.gap.join(", ")}
                  </p>
                )}
                {index === 2 && <b>Action + tool + reach</b>}
              </div>
            </div>
            <button
              className="primary"
              onClick={() => (index === 2 ? example() : select(index + 1))}
            >
              {
                [
                  "See the job match",
                  "Compare the rewrite",
                  "Open sample report",
                ][index]
              }
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
