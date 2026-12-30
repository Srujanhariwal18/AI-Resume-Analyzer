import Welcome from "./Welcome";
import Focus from "./Focus";
const Discover = lazy(() => import("./Discover"));
import { Navigate, Progress } from "./Widgets";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  lazy,
  Suspense,
} from "react";
import {
  Sparkles,
  LayoutDashboard,
  ScanLine,
  FilePenLine,
  GitCompare,
  PanelsTopLeft,
  BriefcaseBusiness,
  Mail,
  Mic,
  Map,
  Settings2,
  Sun,
  Moon,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Menu,
  PanelLeft,
  ShieldCheck,
  HardDrive,
  ChevronRight,
  X,
  UploadCloud,
  WifiOff,
  FileText,
  CalendarDays,
  BarChart3,
  Play,
} from "lucide-react";
import { device, subscribe, Locked } from "./device";
import { fresh, schema, sample, sampleJob, today, stages } from "./state";
import { assess, profiles } from "./intelligence";
import Assistant from "./Assistant.jsx";
const Analyzer = lazy(() => import("./Analyzer"));
const Studio = lazy(() => import("./components/Studio"));
const Career = lazy(() => import("./Career"));
const Settings = lazy(() => import("./Settings"));
const Hub = lazy(() => import("./Hub"));
const pages = {
  landing: ["CareerLens", Sparkles, "CareerLens"],
  discover: ["Career DNA", BarChart3, "Career DNA"],
  hub: ["Career lab", BarChart3, "Career lab"],
  home: ["Overview", LayoutDashboard, "Your workspace"],
  analyze: ["Resume analyzer", ScanLine, "Resume analyzer"],
  build: ["Resume builder", FilePenLine, "Resume builder"],
  compare: ["Compare resumes", GitCompare, "Compare resumes"],
  portfolio: ["Portfolio", PanelsTopLeft, "Portfolio generator"],
  letter: ["Cover letter", Mail, "Cover letter"],
  jobs: ["Job tracker", BriefcaseBusiness, "Job tracker"],
  interview: ["Interview prep", Mic, "Interview practice"],
  roadmap: ["Skill roadmap", Map, "Skill roadmap"],
  settings: ["Settings", Settings2, "Storage & settings"],
};
const tools = [
  ["build", "Edit a live preview with 12 templates."],
  ["jobs", "Track applications and follow-ups."],
  ["interview", "Practice with timed role questions."],
  ["roadmap", "Turn skill gaps into a study plan."],
];
const current = () =>
  Object.hasOwn(pages, location.hash.slice(1))
    ? location.hash.slice(1)
    : "landing";
function Home({ data, go, patch, example, ask }) {
  const counts = stages.map(
    (stage) => data.jobs.filter((j) => j.stage === stage).length,
  );
  const recent = data.audits.slice(0, 3);
  const due = data.jobs.filter(
    (j) =>
      j.follow &&
      j.follow <= today() &&
      !["Offer", "Rejected"].includes(j.stage),
  );
  return (
    <div className="flow dashboard">
      <section className="hero">
        <div>
          <div className="kicker">
            <ScanLine size={17} /> Resume checkup
          </div>
          <h2>
            {data.resume.name.trim()
              ? "Welcome, " + data.resume.name.trim().split(" ")[0]
              : "Your next step"}
          </h2>
          <p>
            {data.track} · {data.jobs.length} tracked applications
          </p>
          <div className="row">
            <button className="primary" onClick={() => go("analyze")}>
              <UploadCloud />
              Analyze resume
            </button>
            <button className="plain" onClick={example}>
              <Play />
              Try a sample
            </button>
          </div>
        </div>
      </section>
      <Focus {...{ go, data, due, ask }} />
      <Progress data={data} go={go} patch={patch} />
      <div className="bar">
        <h2>Quick tools</h2>
      </div>
      <div className="tiles">
        {tools.map(([id, desc], i) => {
          const [title, Icon] = pages[id];
          return (
            <button className="panel tile" key={id} onClick={() => go(id)}>
              <span className={"ico c" + i}>
                <Icon />
              </span>
              <ArrowUpRight className="corner" />
              <strong>{title}</strong>
              <span>{desc}</span>
            </button>
          );
        })}
      </div>
      <div className="split">
        <section className="panel flow">
          <div className="bar">
            <h2>Application pipeline</h2>
            <button className="plain" onClick={() => go("jobs")}>
              View tracker <ArrowRight />
            </button>
          </div>
          <div className="pipeline">
            {counts.map((v, i) => (
              <div key={i}>
                <i className={"dot c" + i} />
                <strong>{v}</strong>
                <small>{stages[i]}</small>
              </div>
            ))}
          </div>
          {due.length > 0 ? (
            <p className="tip">
              <CalendarDays />
              {due.length} follow-ups due, starting with {due[0].company}.
            </p>
          ) : (
            <p>
              {data.jobs.length
                ? "All caught up on follow-ups."
                : "Add your first opportunity to start tracking progress."}
            </p>
          )}
        </section>
        <section className="panel flow">
          <div className="bar">
            <h2>Recent reviews</h2>
            <BarChart3 />
          </div>
          {recent.length ? (
            recent.map((r, i) => (
              <div key={i} className="bar item">
                <span>
                  {r.name} <small>{r.date}</small>
                </span>
                <strong>{r.score} / 100</strong>
              </div>
            ))
          ) : (
            <div className="empty">
              <FileText />
              <p>Scores from your last three reviews will appear here.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function readPref(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writePref(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch {}
}
export default function App() {
  const [chat, setChat] = useState(false);
  const [data, update] = useState(null),
    [view, show] = useState(current),
    [dark, theme] = useState(readPref("lens-theme") === "night"),
    [collapsed, shrink] = useState(false),
    [open, drawer] = useState(false);
  const [remember, save] = useState(readPref("lens-save") !== "off"),
    [saved, status] = useState(remember ? "Opening…" : "Session only");
  const [offline, cache] = useState(false),
    [online, network] = useState(navigator.onLine);
  const [source, load] = useState({
    text: "",
    jobs: [""],
    name: "Pasted resume",
    result: false,
  });
  const [store] = useState(device),
    [cipher, lock] = useState(""),
    [secure, encrypted] = useState(false),
    [stale, changed] = useState(false);
  useEffect(() => subscribe(() => changed(true)), []);
  const restored = useRef(null);
  const main = useRef(null),
    nav = useRef(null),
    menu = useRef(null);
  useEffect(() => {
    let active = true;
    store
      .load()
      .then((value) => {
        if (active) {
          if (value?.cipher) {
            lock(value.cipher);
            return;
          }
          restored.current =
            value && !value.empty && remember
              ? schema.parse(value.snapshot || value)
              : fresh();
          update(restored.current);
          if (remember) status(value ? "Saved on device" : "Autosave on");
        }
      })
      .catch(() => {
        if (active) {
          save(false);
          status("Storage unavailable");
          update(fresh());
        }
      });
    const route = () => {
      show(current());
      drawer(false);
    };
    const net = () => network(navigator.onLine);
    window.addEventListener("hashchange", route);
    window.addEventListener("online", net);
    window.addEventListener("offline", net);
    navigator.serviceWorker?.ready?.then(() => {
      if (active) cache(true);
    });
    return () => {
      active = false;
      window.removeEventListener("hashchange", route);
      window.removeEventListener("online", net);
      window.removeEventListener("offline", net);
    };
  }, []);
  useLayoutEffect(() => {
    if (!data || !remember || data === restored.current) return;
    let active = true;
    status("Saving…");
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    store
      .store(data)
      .then(() => {
        if (active) {
          window.removeEventListener("beforeunload", warn);
          status("Saved on device");
        }
      })
      .catch(() => {
        if (active) {
          changed(true);
          status("Save failed · export now");
        }
      });
    return () => {
      active = false;
      window.removeEventListener("beforeunload", warn);
    };
  }, [data, remember]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "night" : "day";
    writePref("lens-theme", dark ? "night" : "day");
  }, [dark]);
  useEffect(() => {
    document.title =
      view === "landing"
        ? "CareerLens | Resume and career studio"
        : pages[view][0] + " · CareerLens";
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [view]);
  useEffect(() => {
    if (!open) return;
    nav.current?.querySelector("button")?.focus();
    function key(e) {
      if (e.key === "Escape") {
        drawer(false);
        menu.current?.focus();
      }
      if (e.key === "Tab") {
        const nodes = [...nav.current.querySelectorAll("button")].filter(
          (n) => !!n.offsetWidth,
        );
        const first = nodes[0],
          last = nodes.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  if (cipher)
    return (
      <Locked
        open={async (code) => {
          const d = await store.decode(code, cipher);
          restored.current = d;
          update(d);
          encrypted(true);
          lock("");
          status("Saved on device");
        }}
      />
    );
  if (!data) return <p className="loading">Opening workspace…</p>;
  function toggle(value) {
    if (
      !value &&
      !confirm(
        "Turn off autosave and remove this browser’s saved copy? Your current tab stays open.",
      )
    )
      return;
    restored.current = null;
    save(value);
    writePref("lens-save", value ? "on" : "off");
    if (!value) {
      status("Clearing…");
      store
        .store(null)
        .then(() => status("Session only"))
        .catch(() => status("Could not remove stored copy"));
    }
  }
  const patch = (values) =>
    update((d) => {
      const track =
        values.target &&
        Object.keys(profiles).find(
          (k) => k.toLowerCase() === values.target.trim().toLowerCase(),
        );
      return { ...d, ...values, ...(track ? { track } : {}) };
    });
  const go = (id) => {
    location.hash = id;
    drawer(false);
    show(id);
  };
  function review(text, role, name = "Builder draft") {
    load({ text, jobs: [role], name, result: true });
    patch({
      audits: [
        { name, date: today(), score: assess(text, [role], data.level).score },
        ...data.audits,
      ].slice(0, 30),
    });
    go("analyze");
  }
  const shared = { data, patch, go, review, source, load };
  if (view === "landing")
    return (
      <>
        <Welcome
          {...{ main, pages, go, theme, dark, saved }}
          level={data.level}
          ask={(task) => setChat(task || true)}
          example={() => review(sample, sampleJob, "Sample resume")}
        />
        <button
          aria-label="Ask AI"
          className="aiLaunch primary"
          onClick={() => setChat(true)}
        >
          <Sparkles />
          <span>Ask AI</span>
        </button>
        {chat && (
          <Assistant
            {...shared}
            starter={typeof chat === "string" ? chat : null}
            view={view}
            onClose={() => setChat(false)}
          />
        )}
      </>
    );
  const renderNav = (id) => {
    const [label, Icon] = pages[id];
    return (
      <button
        key={id}
        title={label}
        aria-label={label}
        aria-current={id === view ? "page" : undefined}
        onClick={() => go(id)}
      >
        <Icon />
        <span>{label}</span>
      </button>
    );
  };
  return (
    <div
      data-accent={data.accent}
      className={"shell " + (collapsed ? "mini " : "") + (open ? "opened" : "")}
    >
      {open && (
        <div
          aria-hidden="true"
          className="shade"
          onClick={() => drawer(false)}
        />
      )}
      <aside ref={nav} aria-label="Workspace navigation">
        <div className="brand">
          <img src="/icon.svg" alt="" />
          <span>CareerLens</span>
          <button
            className="mobile"
            aria-label="Close navigation"
            onClick={() => {
              drawer(false);
              menu.current?.focus();
            }}
          >
            <X />
          </button>
        </div>
        <nav>
          {renderNav("home")}
          {renderNav("discover")}
          <small>Resume studio</small>
          {["analyze", "build", "compare", "portfolio", "letter"].map(
            renderNav,
          )}
          <small>Job search</small>
          {["jobs", "interview", "roadmap", "hub"].map(renderNav)}
        </nav>
        <div className="foot">
          {renderNav("settings")}
          <div className="private">
            <ShieldCheck />
            <span>
              <b>Private workspace</b>
              <small>
                {remember ? "Stored in this browser" : "Session only"}
              </small>
            </span>
          </div>
        </div>
      </aside>
      <div className="surface">
        <header>
          <div className="row">
            <button
              className="ghost desktop"
              aria-label="Toggle sidebar"
              onClick={() => shrink(!collapsed)}
            >
              <PanelLeft />
            </button>
            <button
              ref={menu}
              className="ghost mobile"
              aria-label="Open navigation"
              onClick={() => drawer(true)}
            >
              <Menu />
            </button>
            <button className="plain desktop" onClick={() => go("landing")}>
              CareerLens
            </button>
            <ChevronRight className="desktop" />
            <b>{pages[view][0]}</b>
          </div>
          <div className="row">
            <Navigate pages={pages} view={view} go={go} />
            <button
              className="plain syncStatus"
              onClick={() => go("settings")}
              aria-label={"Storage settings. " + saved}
            >
              {online ? <HardDrive /> : <WifiOff />}
              <span>{online ? saved : "Offline · " + saved}</span>
            </button>
            <button
              className="ghost"
              aria-label={dark ? "Light mode" : "Dark mode"}
              onClick={() => theme(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="avatar"
              aria-label="Workspace settings"
              onClick={() => go("settings")}
            >
              {data.resume.name.trim().slice(0, 1).toUpperCase() || "G"}
            </button>
          </div>
        </header>
        <main ref={main} tabIndex={-1}>
          <div className="bar pageTitle">
            <h1>{pages[view][2]}</h1>
            {view === "home" ? (
              <span className="date">
                <CalendarDays />
                {new Date().toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  weekday: "long",
                })}
              </span>
            ) : (
              <button className="plain" onClick={() => go("home")}>
                <ArrowLeft /> Overview
              </button>
            )}
          </div>
          {stale && (
            <div role="alert" className="panel flow">
              This tab may be out of date. Export your edits in Settings before
              reloading. Newer saves are protected.
              <div className="row">
                <button onClick={() => go("settings")}>Export options</button>
                <button onClick={() => location.reload()}>
                  Reload saved version
                </button>
              </div>
            </div>
          )}
          <Suspense fallback={<p role="status">Loading tool…</p>}>
            {view === "home" ? (
              <Home
                ask={(task) => setChat(task || true)}
                {...shared}
                example={() => review(sample, sampleJob, "Sample resume")}
              />
            ) : view === "analyze" || view === "compare" ? (
              <Analyzer key={view} {...shared} compare={view === "compare"} />
            ) : view === "discover" ? (
              <Discover {...shared} />
            ) : view === "build" ? (
              <Studio {...shared} />
            ) : view === "hub" ? (
              <Hub {...shared} />
            ) : view === "settings" ? (
              <Settings
                secure={secure}
                ready={!stale && saved !== "Saving…"}
                encrypt={async (key) => {
                  await store.store(data, key);
                  encrypted(true);
                }}
                {...shared}
                replace={(v) => {
                  update(v);
                  load({
                    text: "",
                    jobs: [""],
                    name: "Pasted resume",
                    result: false,
                  });
                }}
                remember={remember}
                toggle={toggle}
                offline={offline}
              />
            ) : (
              <Career {...shared} key={view} page={view} />
            )}
          </Suspense>
        </main>
        {!open && (
          <button
            aria-label="Ask AI"
            className="aiLaunch primary"
            onClick={() => setChat(true)}
          >
            <Sparkles />
            <span>Ask AI</span>
          </button>
        )}
        {chat && (
          <Assistant
            {...shared}
            starter={typeof chat === "string" ? chat : null}
            view={view}
            onClose={() => setChat(false)}
          />
        )}
      </div>
    </div>
  );
}
