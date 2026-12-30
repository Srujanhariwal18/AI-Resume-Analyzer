import { generateLocal } from "./localModel";
import { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  ArrowUp,
  ArrowRight,
  Mic,
  Maximize2,
  Minimize2,
  X,
  Plus,
  Copy,
  History,
  Download,
  RotateCw,
  Square,
  Volume2,
  Paperclip,
  FileText,
  Target,
  MessagesSquare,
  Map as MapIcon,
  Trash2,
} from "lucide-react";
import {
  claimsToCheck,
  splitProfile,
  parseDraft,
  tasks,
  clean,
  ask,
  contextFor,
  offlineTip,
  chatHealth,
  cacheKey,
  deviceReply,
} from "./assistant.js";
import { labels } from "./intelligence";
import { save } from "./files";
import { today } from "./state";
import "./assistant.css";

const destinations = {
  build: "Resume builder",
  analyze: "Resume analyzer",
  letter: "Cover letter",
  hub: "Career lab",
  roadmap: "Skill roadmap",
  jobs: "Job tracker",
  portfolio: "Portfolio",
  interview: "Interview prep",
};
const fields = {
  summary: "summary",
  bullets: "experience",
  projects: "projects",
};
function Icon({ name, children, ...props }) {
  return (
    <button
      type="button"
      className="ghost aiIcon"
      title={name}
      aria-label={name}
      {...props}
    >
      {children}
    </button>
  );
}
function Formatted({ text }) {
  // Render only text and inline emphasis, including inside model-generated links.
  return text.split("\n").map((line, i) => (
    <div key={i} className={/^#/.test(line) ? "aiBold" : ""}>
      {line
        .replace(/^#{1,6}\s+/, "")
        .replace(/^[-*] /, "• ")
        .split(/(\*\*[^*]+\*\*)/)
        .map((s, k) => (k % 2 ? <strong key={k}>{s.slice(2, -2)}</strong> : s))}
      {!line && <br />}
    </div>
  ));
}
function Dictate({ append, notify }) {
  const mic = useRef(null),
    [state, set] = useState("idle");
  useEffect(
    () => () => {
      const rec = mic.current;
      mic.current = null;
      rec?.abort();
    },
    [],
  );
  async function start() {
    if (mic.current) {
      mic.current.stop();
      return;
    }
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    try {
      set("loading");
      if (
        !Speech?.available ||
        (await Speech.available({ langs: ["en-US"], processLocally: true })) !==
          "available"
      )
        throw Error();
      const rec = new Speech();
      if (!("processLocally" in rec)) throw Error();
      mic.current = rec;
      rec.processLocally = true;
      rec.lang = "en-US";
      rec.onresult = (e) => {
        if (mic.current === rec) append(e.results[0][0].transcript);
      };
      rec.onerror = () =>
        notify("Microphone unavailable. Type your message instead.");
      rec.onend = () => {
        mic.current = null;
        set("idle");
      };
      rec.start();
      set("on");
    } catch {
      mic.current = null;
      set("idle");
      notify(
        "Local English dictation is unavailable. Type your question here.",
      );
    }
  }
  return (
    <Icon
      name={state === "on" ? "Stop dictation" : "Dictate on device"}
      disabled={state === "loading"}
      onClick={start}
    >
      {state === "on" ? <Square /> : <Mic />}
    </Icon>
  );
}
export default function Assistant({ data, patch, go, source, view, onClose }) {
  const ref = useRef(),
    scroll = useRef(),
    pending = useRef(null);
  const device = useRef(null);
  const replies = useRef(new Map());
  const [freshReply, forceFresh] = useState(false);
  const [blockedUntil, block] = useState(0);
  const [now, tick] = useState(Date.now);
  const [retryAt, switchAt] = useState(0);
  const waitSeconds = Math.max(0, Math.ceil((blockedUntil - now) / 1000));
  useEffect(() => {
    const end = Math.max(retryAt, blockedUntil);
    if (!end) return;
    const timer = setInterval(() => {
      const time = Date.now();
      tick(time);
      if (time >= end) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [retryAt, blockedUntil]);
  const [onDevice, setOnDevice] = useState(false);
  const [health, setHealth] = useState("Checking cloud…");
  const [waiting, setWaiting] = useState(false);
  const [wide, expand] = useState(false),
    [panel, setPanel] = useState("chat"),
    [question, type] = useState(""),
    [context, attach] = useState(""),
    [language, lang] = useState("Auto"),
    [mode, choose] = useState(
      {
        analyze: "review",
        compare: "match",
        letter: "letter",
        roadmap: "roadmap",
        interview: "interview",
        portfolio: "linkedin",
        jobs: "email",
      }[view] || "coach",
    );
  const [notice, notify] = useState(""),
    [draft, setDraft] = useState(null),
    [edit, change] = useState(""),
    [progress, stream] = useState(null),
    [include, toggle] = useState(true);
  const entry = draft && !onDevice && replies.current.get(cacheKey(draft));
  const cached = entry && entry.expires > Date.now() && !freshReply;
  const [headline, setHeadline] = useState(""),
    [previous, remember] = useState(null);
  const [job, setJob] = useState({ company: "", title: data.track });
  const chats = data.chats || [],
    turns = chats[0] || [],
    last = turns.at(-1);
  const [confirmed, confirmClaims] = useState(false);
  const sourceText = last
    ? [
        last.question,
        previous?.question === last.question ? previous.context : "",
      ].join("\n")
    : "";
  const flags =
    last &&
    (!last.local || last.device) &&
    [
      "resume",
      "summary",
      "bullets",
      "projects",
      "linkedin",
      "letter",
      "email",
    ].includes(last.mode)
      ? claimsToCheck(
          panel === "apply"
            ? edit + " " + (last.mode === "linkedin" ? headline : "")
            : last.answer,
          sourceText,
        )
      : [];
  const destination = tasks[mode][2];
  const [skipLocal, setSkipLocal] = useState(false);
  const history = include
    ? turns
        .filter((t) => !t.local)
        .slice(-6)
        .map((t) => ({
          question: clean(t.question).slice(0, 600),
          answer: clean(t.answer).slice(0, 900),
        }))
    : [];
  const reviewedHistory = onDevice
    ? !include || skipLocal
      ? []
      : turns
          .filter((t) => t.device && t.mode === (draft?.mode || mode))
          .slice(-2)
          .map((t) => ({
            question: clean(t.question).slice(0, 400),
            answer: clean(t.answer).slice(0, 600),
          }))
    : draft?.history || [];
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    d.querySelector('textarea[aria-label="Ask CareerLens"]')?.focus({
      preventScroll: true,
    });
    return () => {
      pending.current?.abort();
      device.current?.terminate();
      device.current = null;
      window.speechSynthesis?.cancel();
      d.close();
    };
  }, []);
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [progress, turns.length, panel]);
  useEffect(() => {
    let active = true,
      ctl;
    async function refresh() {
      if (document.hidden || pending.current) return;
      ctl?.abort();
      const request = (ctl = new AbortController());
      const timeout = setTimeout(() => request.abort(), 10000);
      try {
        const status = await chatHealth(request.signal);
        if (active && ctl === request) setHealth(status);
      } catch {
        if (active && ctl === request) setHealth("Cloud unreachable");
      } finally {
        clearTimeout(timeout);
      }
    }
    refresh();
    const interval = setInterval(refresh, 60000);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    return () => {
      active = false;
      clearInterval(interval);
      ctl?.abort();
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
    };
  }, []);
  function close() {
    onClose();
  }
  function jump(id) {
    close();
    go(id);
  }
  function select(id) {
    choose(id);
    if (!question.trim() || question === tasks[mode][1]) type(tasks[id][1]);
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
    notify("");
  }
  function add(turn) {
    patch({
      chats: [[...turns, turn].slice(-12), ...chats.slice(1)].slice(0, 5),
    });
    type("");
    attach("");
    setPanel("chat");
  }
  function prepare(q = question, m = mode) {
    if (!q.trim()) return;
    notify("");
    forceFresh(false);
    setSkipLocal(false);
    const next = {
      question: clean(q.trim()).slice(0, 2000),
      context: clean(context).slice(0, 5000),
      history,
      retry: true,
      mode: m,
      language,
    };
    // Repeating the last request should not add its own answer as new context.
    if (
      include &&
      last &&
      !last.local &&
      previous &&
      cacheKey({ ...next, history: previous.history }) === cacheKey(previous) &&
      replies.current.get(cacheKey(previous))?.expires > Date.now()
    )
      next.history = previous.history;
    setDraft(next);
    setPanel("preview");
  }
  function local(message, payload) {
    add({
      mode: payload?.mode || mode,
      question: payload?.question || clean(question) || tasks[mode][0],
      answer:
        message +
        "\n\n" +
        offlineTip(data, payload?.mode || mode, payload?.context || context),
      local: true,
    });
  }
  async function send() {
    if (pending.current) return;
    const payload = draft;
    if (!onDevice && !cached && Date.now() < blockedUntil) return;
    remember(payload);
    setDraft(null);
    setPanel("chat");
    notify("");

    if (cached && entry.expires <= Date.now()) {
      forceFresh(true);
      setDraft(payload);
      setPanel("preview");
      return;
    }
    if (cached) {
      add({
        mode: payload.mode,
        question: payload.question,
        answer: entry.answer,
        local: false,
        cached: true,
      });
      return;
    }
    const ctl = new AbortController();
    pending.current = ctl;
    setWaiting(false);
    const slow = setTimeout(() => setWaiting(true), 7000);
    const timer = setTimeout(
      () => ctl.abort("timeout"),
      onDevice ? 300000 : 120000,
    );
    stream({ question: payload.question, answer: "" });
    try {
      if (onDevice) {
        const update = (answer) =>
          stream({ question: payload.question, answer });
        update("Starting local AI…");
        const answer = await generateLocal(
          device,
          { ...payload, history: reviewedHistory },
          tasks[payload.mode][1],
          ctl.signal,
          update,
        );
        add({
          mode: payload.mode,
          question: payload.question,
          answer,
          local: true,
          device: true,
        });
        return;
      }
      if (!navigator.onLine) throw Error("Free cloud chat is offline.");
      const answer = await ask(
        payload,
        ctl.signal,
        (answer) => {
          switchAt(0);
          stream({ question: payload.question, answer });
        },
        (delay) => {
          tick(Date.now());
          switchAt(Date.now() + delay);
        },
      );
      const cache = replies.current;
      cache.set(cacheKey(payload), { answer, expires: Date.now() + 600000 });
      if (cache.size > 12) cache.delete(cache.keys().next().value);
      setHealth("Last reply OK");
      add({
        mode: payload.mode,
        question: payload.question,
        answer,
        local: false,
      });
    } catch (e) {
      switchAt(0);
      if (e.retryAfter) {
        tick(Date.now());
        block(Date.now() + 1000 * e.retryAfter);
      }
      if (!ctl.signal.aborted && !onDevice) {
        setHealth(navigator.onLine ? "Cloud unavailable" : "Offline");
        stream({
          question: payload.question,
          answer: "Checking for on-device AI…",
        });
        const fallback = new AbortController();
        const cancel = () => fallback.abort();
        ctl.signal.addEventListener("abort", cancel, { once: true });
        const deadline = setTimeout(cancel, device.current ? 45000 : 9000);
        let answer = await deviceReply(payload, fallback.signal).catch(
          () => "",
        );
        // A retained worker means the user already downloaded and ran Qwen in this dialog.
        if (!answer && device.current && !fallback.signal.aborted) {
          answer = await generateLocal(
            device,
            payload,
            tasks[payload.mode][1],
            fallback.signal,
            (status) => stream({ question: payload.question, answer: status }),
          ).catch(() => "");
        }
        clearTimeout(deadline);
        ctl.signal.removeEventListener("abort", cancel);
        if (answer && !ctl.signal.aborted && !fallback.signal.aborted) {
          add({
            mode: payload.mode,
            question: payload.question,
            answer,
            local: true,
            device: true,
          });
          return;
        }
      }
      if (ctl.signal.aborted && ctl.signal.reason !== "timeout") {
        type(payload.question);
        attach(payload.context);
        notify("Stopped. Your question is still editable.");
      } else
        local(
          e.message?.startsWith("Free ")
            ? e.message
            : "No free reply was available. Local guidance follows.",
          payload,
        );
    } finally {
      switchAt(0);
      clearTimeout(slow);
      pending.current = null;
      clearTimeout(timer);
      stream(null);
    }
  }
  function saveEdit() {
    const field = fields[last.mode];
    if (last.mode === "letter") patch({ letter: edit });
    else if (last.mode === "linkedin")
      patch({
        bio: edit,
        ...(headline.trim() ? { headline: headline.trim() } : {}),
      });
    else {
      const updates = field ? { [field]: edit } : parseDraft(edit);
      patch({
        resume: {
          ...data.resume,
          fields: { ...data.resume.fields, ...updates },
        },
        versions: [
          { date: today(), resume: data.resume },
          ...data.versions,
        ].slice(0, 10),
      });
    }
    jump(tasks[last.mode][2]);
  }
  function speak(text) {
    const voice = window.speechSynthesis?.getVoices().find(
      (v) =>
        v.localService &&
        v.lang.startsWith(
          {
            Hindi: "hi",
            Kannada: "kn",
            Telugu: "te",
            Tamil: "ta",
            Spanish: "es",
            French: "fr",
          }[language] || "en",
        ),
    );
    if (!voice) return notify("No matching on-device voice is available.");
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }
  function reset() {
    if (turns.length) patch({ chats: [[], ...chats].slice(0, 5) });
    type("");
    attach("");
    notify("");
    replies.current.clear();
    remember(null);
    choose("coach");
    setPanel("chat");
  }
  return (
    <dialog
      className={"assistant" + (wide ? " aiWide" : "")}
      ref={ref}
      aria-label="CareerLens AI"
      onCancel={close}
    >
      <div className="aiTop">
        <div className="aiMark">
          <Sparkles />
        </div>
        <div className="aiTitle">
          <strong>CareerLens AI</strong>
          <small>{onDevice ? "On-device mode" : health}</small>
        </div>
        <Icon name="New conversation" disabled={!!progress} onClick={reset}>
          <Plus />
        </Icon>
        <Icon
          name="Chat history"
          disabled={!!progress}
          onClick={() => setPanel(panel === "history" ? "chat" : "history")}
        >
          <History />
        </Icon>
        <Icon
          name={wide ? "Shrink assistant" : "Expand assistant"}
          onClick={() => expand(!wide)}
        >
          {wide ? <Minimize2 /> : <Maximize2 />}
        </Icon>
        <Icon name="Close assistant" onClick={close}>
          <X />
        </Icon>
      </div>
      {panel === "job" ? (
        <div className="aiBody flow">
          <h2>Save application</h2>
          <label>
            Company
            <input
              value={job.company}
              maxLength={150}
              onChange={(e) => setJob({ ...job, company: e.target.value })}
            />
          </label>
          <label>
            Job title
            <input
              value={job.title}
              maxLength={150}
              onChange={(e) => setJob({ ...job, title: e.target.value })}
            />
          </label>
          <label>
            Application notes
            <textarea
              rows={7}
              value={edit}
              onChange={(e) => change(e.target.value)}
              maxLength={12000}
            />
          </label>
          <button
            className="primary"
            disabled={
              !job.company.trim() ||
              !job.title.trim() ||
              data.jobs.length >= 250
            }
            onClick={() => {
              patch({
                jobs: [
                  {
                    ...job,
                    id: crypto.randomUUID(),
                    stage: "Saved",
                    url: "",
                    date: today(),
                    follow: "",
                    interview: "",
                    notes: edit,
                  },
                  ...data.jobs,
                ],
              });
              jump("jobs");
            }}
          >
            Confirm application
          </button>
          <button onClick={() => setPanel("chat")}>Cancel</button>
        </div>
      ) : panel === "history" ? (
        <div className="aiBody flow">
          <h2>Conversations</h2>
          <p>
            Up to five chats with twelve exchanges each. Included in local JSON
            exports, excluded from cloud backups. Clear chats on shared devices.
          </p>
          {!chats.some((c) => c.length) && <p>No messages yet.</p>}
          {chats.map(
            (c, i) =>
              c.length > 0 && (
                <div className="bar" key={i}>
                  <button
                    onClick={() => {
                      patch({
                        chats: [
                          c,
                          ...chats.filter((x, k) => k !== i && x.length),
                        ],
                      });
                      replies.current.clear();
                      remember(null);
                      type("");
                      attach("");
                      choose(c.at(-1).mode);
                      setPanel("chat");
                    }}
                  >
                    {c[0].question.slice(0, 60)}
                  </button>
                  <Icon
                    name="Export conversation"
                    onClick={() =>
                      save(
                        "conversation.txt",
                        c
                          .map(
                            (t) =>
                              "You\n" +
                              t.question +
                              "\n\n" +
                              (t.device
                                ? "On-device AI"
                                : t.local
                                  ? "Local"
                                  : "CareerLens AI") +
                              "\n" +
                              t.answer,
                          )
                          .join("\n\n"),
                        "text/plain",
                      )
                    }
                  >
                    <Download />
                  </Icon>
                  <Icon
                    name="Delete conversation"
                    onClick={() => {
                      if (confirm("Delete this conversation?")) {
                        replies.current.clear();
                        remember(null);
                        patch({ chats: chats.filter((_, k) => i !== k) });
                      }
                    }}
                  >
                    <Trash2 />
                  </Icon>
                </div>
              ),
          )}
          <button onClick={() => setPanel("chat")}>Back to chat</button>
        </div>
      ) : panel === "apply" ? (
        <div className="aiBody flow">
          <h2>Review changes</h2>
          <p>
            Remove any tools, numbers or results you can’t verify. This replaces{" "}
            {fields[last.mode]
              ? labels[fields[last.mode]]
              : last.mode === "resume"
                ? "the detected resume sections"
                : last.mode === "linkedin"
                  ? "your portfolio bio and any non-empty headline"
                  : "your letter"}
            . Resume edits save the previous version.
          </p>
          {previous?.context && previous.question === last.question && (
            <details>
              <summary>Compare with your reference</summary>
              <div className="aiNote">{previous.context}</div>
            </details>
          )}
          {last.mode === "linkedin" && (
            <label>
              Portfolio headline
              <input
                maxLength={160}
                value={headline}
                onChange={(e) => {
                  confirmClaims(false);
                  setHeadline(e.target.value);
                }}
                placeholder="Leave blank to keep the existing headline"
              />
            </label>
          )}
          <label>
            Suggested text
            <textarea
              rows={12}
              maxLength={last.mode === "linkedin" ? 3000 : 12000}
              value={edit}
              onChange={(e) => {
                confirmClaims(false);
                change(e.target.value);
              }}
            />
          </label>
          {flags.length > 0 && (
            <label className="check">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => confirmClaims(e.target.checked)}
              />
              I verified these details missing from the current notes —{" "}
              {flags.join(", ")}
            </label>
          )}
          <button
            className="primary"
            disabled={
              (flags.length > 0 && !confirmed) ||
              !edit.trim() ||
              (last.mode === "resume" && !Object.keys(parseDraft(edit)).length)
            }
            onClick={saveEdit}
          >
            Apply and open editor
          </button>
          {last.mode === "resume" && (
            <p role="status">
              {Object.keys(parseDraft(edit)).length
                ? "Sections to replace · " +
                  Object.keys(parseDraft(edit))
                    .map((k) => labels[k])
                    .join(", ")
                : "Add standalone headings such as Profile, Skills or Projects before applying."}
            </p>
          )}
          <button onClick={() => setPanel("chat")}>Cancel changes</button>
        </div>
      ) : panel === "preview" ? (
        <>
          <div className="aiBody flow">
            <h2>Review before sending</h2>
            {navigator.gpu && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={onDevice}
                  onChange={(e) => setOnDevice(e.target.checked)}
                />
                Use on-device AI instead of OpenRouter
              </label>
            )}
            {onDevice ? (
              <p>
                Qwen runs on this device. The first use downloads about 300 MB
                from Hugging Face and GitHub. Requires WebGPU and about 1 GB of
                graphics memory. The browser may clear cached files. Your
                message stays here. Only the last two selected exchanges are
                used.
              </p>
            ) : (
              <>
                <p>
                  OpenRouter and a free model provider will process the text
                  below. Check for personal details. Automatic removal can miss
                  names and addresses. If cloud chat fails, a compatible
                  installed browser model or a previously loaded Qwen model may
                  answer locally.
                </p>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={!!draft.retry}
                    onChange={(e) =>
                      setDraft({ ...draft, retry: e.target.checked })
                    }
                  />
                  Allow one retry on a different free OpenRouter route if no
                  answer starts.
                </label>
              </>
            )}
            {entry && entry.expires > Date.now() && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={freshReply}
                  onChange={(e) => forceFresh(e.target.checked)}
                />
                Request a fresh answer instead of using the matching reply from
                this chat
              </label>
            )}
            <small>
              {tasks[draft.mode][0]} · {draft.language}
            </small>
            <label>
              Question to send
              <textarea
                rows={3}
                maxLength={2000}
                value={draft.question}
                onChange={(e) =>
                  setDraft({ ...draft, question: e.target.value })
                }
              />
            </label>
            <label>
              Reference text (optional)
              <textarea
                rows={draft.context ? 6 : 2}
                value={draft.context}
                maxLength={5000}
                onChange={(e) =>
                  setDraft({ ...draft, context: e.target.value })
                }
              />
            </label>
            {reviewedHistory.length > 0 && (
              <>
                <button
                  onClick={() =>
                    onDevice
                      ? setSkipLocal(true)
                      : setDraft({ ...draft, history: [] })
                  }
                >
                  Remove previous exchanges
                </button>
                {reviewedHistory.map((h, i) => (
                  <div className="aiNote" key={i}>
                    {h.question}
                    {"\n"}
                    {h.answer}
                  </div>
                ))}
              </>
            )}
          </div>
          <div className="aiBottom">
            <button
              onClick={() => {
                type(draft.question);
                attach(draft.context);
                setPanel("chat");
              }}
            >
              Back
            </button>
            <button
              className="primary"
              disabled={
                !draft.question.trim() ||
                (!cached && !onDevice && waitSeconds > 0)
              }
              onClick={send}
            >
              {onDevice
                ? "Run on device"
                : cached
                  ? "Reuse cached answer"
                  : waitSeconds
                    ? "Retry in " + waitSeconds + "s"
                    : "Send to OpenRouter"}{" "}
              <ArrowUp />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="aiBody" ref={scroll}>
            {!turns.length && !progress && (
              <div className="aiIntro">
                <small>YOUR CAREER ASSISTANT</small>
                <h2>What are you working on?</h2>
                <p>Choose a starting point or ask your own question.</p>
                <div className="aiGrid">
                  {[
                    ["review", Target],
                    ["resume", FileText],
                    ["interview", MessagesSquare],
                    ["roadmap", MapIcon],
                  ].map(([id, Logo]) => (
                    <button key={id} onClick={() => select(id)}>
                      <Logo />
                      {tasks[id][0]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {turns.map((t, i) => (
              <article key={i}>
                <div className="aiMine">{t.question}</div>
                <small>
                  {t.cached
                    ? "Cached answer"
                    : t.device
                      ? "On-device AI"
                      : t.local
                        ? "Local guidance"
                        : "CareerLens AI"}{" "}
                  · {tasks[t.mode][0]}
                </small>
                <Formatted text={t.answer} />
                {i === turns.length - 1 && flags.length > 0 && (
                  <div className="aiNote">
                    Check these details against your records before using this
                    draft — {flags.join(", ")}
                  </div>
                )}
                <div className="row">
                  <Icon
                    name="Copy reply"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(t.answer);
                        notify("Copied.");
                      } catch {
                        notify("Select the reply to copy it.");
                      }
                    }}
                  >
                    <Copy />
                  </Icon>
                  <Icon name="Read reply aloud" onClick={() => speak(t.answer)}>
                    <Volume2 />
                  </Icon>
                  <button
                    className="plain"
                    onClick={() => window.speechSynthesis?.cancel()}
                  >
                    Stop voice
                  </button>
                  {!progress && i === turns.length - 1 && (
                    <Icon
                      name="Regenerate reply"
                      onClick={() => {
                        forceFresh(true);
                        if (
                          previous?.question === t.question &&
                          previous.mode === t.mode
                        ) {
                          setDraft({
                            ...previous,
                            history: include ? previous.history : [],
                          });
                          setPanel("preview");
                        } else {
                          prepare(t.question, t.mode);
                          setDraft((d) => ({
                            ...d,
                            history: t.local
                              ? d.history
                              : d.history.slice(0, -1),
                          }));
                        }
                      }}
                    >
                      <RotateCw />
                    </Icon>
                  )}
                </div>
              </article>
            ))}
            {last &&
              !progress &&
              (!last.local || last.device) &&
              (["resume", "letter", "linkedin"].includes(last.mode) ||
                fields[last.mode]) && (
                <button
                  onClick={() => {
                    change(
                      last.answer
                        .replace(/^#+\s*|\*\*/gm, "")
                        .slice(0, last.mode === "linkedin" ? 3000 : 12000),
                    );
                    if (last.mode === "linkedin") {
                      const profile = splitProfile(last.answer);
                      setHeadline(profile.headline);
                      change(profile.bio.slice(0, 3000));
                    }
                    confirmClaims(false);
                    setPanel("apply");
                  }}
                >
                  Review in editor <ArrowRight />
                </button>
              )}
            {last &&
              (!last.local || last.device) &&
              !progress &&
              ["email", "letter", "match", "negotiation"].includes(
                last.mode,
              ) && (
                <button
                  onClick={() => {
                    change(last.answer);
                    setPanel("job");
                  }}
                >
                  Add to tracker
                </button>
              )}
            {last &&
              (!last.local || last.device) &&
              !progress &&
              last.mode === "roadmap" && (
                <button
                  onClick={() =>
                    save("study-plan.txt", last.answer, "text/plain")
                  }
                >
                  Download study plan
                </button>
              )}
            {!progress && waitSeconds > 0 && !onDevice && (
              <div className="aiNote">
                Cloud retry in {waitSeconds}s · Local tips remain available.
              </div>
            )}
            {progress && (
              <>
                <div className="aiMine">{progress.question}</div>
                <div role="status">
                  {retryAt
                    ? retryAt > now
                      ? "Switching free routes in " +
                        Math.ceil((retryAt - now) / 1000) +
                        "s"
                      : "Trying another free route…"
                    : progress.answer ||
                      (waiting
                        ? "Still waiting for free AI. You can stop and edit your question."
                        : "Waiting for a free model…")}
                </div>
              </>
            )}
          </div>
          <div className="aiCompose">
            <div className="aiSelect">
              <select
                aria-label="Assistant task"
                disabled={!!progress}
                value={mode}
                onChange={(e) => select(e.target.value)}
              >
                {Object.entries(tasks).map(([k, [title]]) => (
                  <option key={k} value={k}>
                    {title}
                  </option>
                ))}
              </select>
              <select
                aria-label="Reply language"
                value={language}
                onChange={(e) => lang(e.target.value)}
              >
                {[
                  "Auto",
                  "English",
                  "Hindi",
                  "Kannada",
                  "Telugu",
                  "Tamil",
                  "Spanish",
                  "French",
                ].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
            <details>
              <summary>
                <Paperclip /> {context ? "Reference attached" : "Add context"} ·
                optional
              </summary>
              <div className="row">
                {[
                  ["builder", "Builder"],
                  ["scan", "Analyzer"],
                  ["job", "Job description"],
                  ["goal", "Goal"],
                ].map(([k, v]) => (
                  <button
                    key={k}
                    disabled={!!progress || !contextFor(data, source, k)}
                    onClick={() => {
                      const value = contextFor(data, source, k);
                      const full = [context, value].filter(Boolean).join("\n");
                      if (context.includes(value))
                        return notify("Already attached.");
                      if (full.length > 5000 && context)
                        return notify(
                          "Not added. Shorten the reference first to fit 5,000 characters.",
                        );
                      attach(full.slice(0, 5000));
                      notify(
                        full.length > 5000
                          ? "Only the first 5,000 characters fit. Check the reference."
                          : "Reference added for review.",
                      );
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <textarea
                aria-label="Attached context"
                maxLength={5000}
                value={context}
                onChange={(e) => attach(e.target.value)}
                placeholder="Paste job details, skills or notes"
              />
              <small>
                {context.length}/5000 characters · Edit or clear before sending
              </small>
            </details>
            {previous?.context && !context && !progress && (
              <button type="button" onClick={() => attach(previous.context)}>
                Reuse last reference
              </button>
            )}
            {turns.length > 0 && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={include}
                  onChange={() => toggle(!include)}
                />
                {onDevice
                  ? "Include up to 2 local exchanges for this task"
                  : "Include up to 6 earlier cloud exchanges"}
              </label>
            )}
            <div className="aiInput">
              <textarea
                aria-label="Ask CareerLens"
                disabled={!!progress}
                rows={2}
                placeholder={tasks[mode][1]}
                maxLength={2000}
                value={question}
                onChange={(e) => type(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    prepare();
                  }
                }}
              />
              {progress ? (
                <Icon
                  name="Stop answer"
                  onClick={() => pending.current?.abort()}
                >
                  <Square />
                </Icon>
              ) : (
                <>
                  <Dictate
                    append={(v) =>
                      type((q) => (q + " " + v).trim().slice(0, 2000))
                    }
                    notify={notify}
                  />
                  <button
                    className="primary"
                    aria-label="Review message"
                    disabled={!question.trim()}
                    onClick={() => prepare()}
                  >
                    <ArrowUp />
                  </button>
                </>
              )}
            </div>
            <div className="aiFoot">
              <button
                disabled={!!progress}
                onClick={() => {
                  notify("");
                  local("On-device tip");
                }}
              >
                Local tip
              </button>
              <button onClick={() => jump(destination)}>
                {destinations[destination]} <ArrowRight />
              </button>
            </div>
            <small role="status">
              {notice || "Check AI claims against your own experience."}
            </small>
          </div>
        </>
      )}
    </dialog>
  );
}
