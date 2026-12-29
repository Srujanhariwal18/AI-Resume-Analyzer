import { useState, useRef, useEffect } from "react";
import { fresh } from "./state";
import { Search } from "lucide-react";
export function Navigate({ pages, go, view }) {
  const dialog = useRef(null),
    [term, set] = useState("");
  function open() {
    set("");
    dialog.current.showModal();
  }
  useEffect(() => {
    function key(e) {
      if (document.querySelector("dialog[open]")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const list = Object.entries(pages).filter(([id, p]) =>
    (
      p[0] +
      " " +
      id +
      (id === "discover" ? " x-ray transformation universe timeline" : "")
    )
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  );
  function choose(id) {
    dialog.current.close();
    go(id);
  }
  return (
    <>
      <button
        className="ghost"
        title="Find tools (Ctrl + K)"
        aria-label="Find tools"
        onClick={open}
      >
        <Search />
      </button>
      <dialog
        ref={dialog}
        className="panel"
        aria-label="Tool finder"
        onKeyDown={(e) => {
          if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
          e.preventDefault();
          const items = [...dialog.current.querySelectorAll("input,button")];
          items[
            (items.indexOf(document.activeElement) +
              (e.key === "ArrowDown" ? 1 : -1) +
              items.length) %
              items.length
          ].focus();
        }}
      >
        <div className="flow">
          <label>
            Search tools
            <input
              autoFocus
              value={term}
              onChange={(e) => set(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && list.length) choose(list[0][0]);
              }}
            />
          </label>
          {list.map(([id, [name, Icon]]) => (
            <button key={id} onClick={() => choose(id)}>
              <Icon />
              {name}
            </button>
          ))}
          {!list.length && "No matches"}
          <button onClick={() => dialog.current.close()}>Close search</button>
        </div>
      </dialog>
      {view !== "landing" && (
        <nav className="dock" aria-label="Shortcuts">
          {["home", "analyze", "build", "jobs", "hub"].map((id, i) => {
            const Icon = pages[id][1];
            return (
              <button
                key={id}
                aria-current={view === id ? "page" : undefined}
                onClick={() => go(id)}
              >
                <Icon />
                {["Home", "Review", "Edit", "Jobs", "Lab"][i]}
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
}
export function Progress({ data, go, patch }) {
  const applied = data.jobs.filter((x) => x.stage !== "Saved"),
    offers = applied.filter((x) => x.stage === "Offer").length;
  const [step, next] = useState(0);
  const tour = [
    ["analyze", "Review a resume against a real job description."],
    ["build", "Edit the strongest evidence and save a named copy."],
    ["hub", "Practice missing skills and document your credentials."],
    ["interview", "Rehearse an answer, then compare your scores."],
    ["jobs", "Add an application and a follow-up date."],
  ];
  return (
    <section className="panel flow">
      <div className="bar">
        <h2>Placement progress</h2>
        <button onClick={() => patch({ compact: !data.compact })}>
          {data.compact ? "Show trends" : "Hide trends"}
        </button>
      </div>
      {!data.compact && (
        <div className="metrics">
          {[
            ["Resume reviews", data.audits, "analyze"],
            ["Interview practice", data.practice, "interview"],
          ].map(([title, rows, id]) => (
            <button key={id} onClick={() => go(id)}>
              <b>{title}</b>
              <span>
                {rows.length
                  ? "Latest " +
                    rows[0].score +
                    "% · Average " +
                    Math.round(
                      rows.reduce((a, b) => a + b.score, 0) / rows.length,
                    ) +
                    "%"
                  : "Start your first session"}
              </span>
              <span className="spark" aria-label="Last ten scores">
                {rows
                  .slice(0, 10)
                  .reverse()
                  .map((x, i) => (
                    <i
                      key={i}
                      title={x.date + " · " + x.score + "%"}
                      style={{ height: Math.max(4, x.score) + "%" }}
                    />
                  ))}
              </span>
            </button>
          ))}
          <button onClick={() => go("jobs")}>
            <b>Offer rate</b>
            <span>
              {applied.length
                ? Math.round((100 * offers) / applied.length) +
                  "% · " +
                  offers +
                  " of " +
                  applied.length +
                  " applications"
                : "No applications yet"}
            </span>
            <progress
              aria-label="Offers"
              value={offers}
              max={applied.length || 1}
            />
          </button>
        </div>
      )}
      <details>
        <summary>Quick start & appearance</summary>
        <div className="row">
          <label>
            Button color
            <select
              value={data.accent === "Plum" ? "" : data.accent || ""}
              onChange={(e) => patch({ accent: e.target.value || undefined })}
            >
              <option value="">Ocean blue</option>
              <option>Mint</option>
              <option>Blue</option>
              <option value="Orange">Burnt orange</option>
            </select>
          </label>
          <p>
            {step + 1}/5 · {tour[step][1]}
          </p>
          <button onClick={() => go(tour[step][0])}>Open tool</button>
          <button onClick={() => next((step + 1) % 5)}>Next tip</button>
        </div>
      </details>
    </section>
  );
}
export function Drafts({ data, edit, patch }) {
  const [name, set] = useState("");
  const { library = [] } = data;
  const entry = library.find((x) => x.name === name.trim());
  return (
    <details className="panel">
      <summary>My resumes · {library.length}/10</summary>
      <p>
        Save a named copy of the current editor. Loading a copy can be undone.
      </p>
      <div className="row">
        <label>
          Draft name
          <input
            value={name}
            maxLength={80}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <button
          disabled={!name.trim() || (!entry && library.length >= 10)}
          onClick={() => {
            if (entry && !confirm("Replace this saved copy?")) return;
            patch({
              library: [
                { name: name.trim(), resume: data.resume },
                ...library.filter((x) => x !== entry),
              ],
            });
            set("");
          }}
        >
          {entry ? "Replace copy" : "Save named copy"}
        </button>
        <button onClick={() => edit(fresh().resume)}>New blank resume</button>
      </div>
      {library.map((x) => (
        <div className="bar item" key={x.name}>
          <b>{x.name}</b>
          <div className="row">
            <button
              onClick={() => {
                edit(x.resume);
                set(x.name);
              }}
            >
              Load copy
            </button>
            <button
              onClick={() =>
                confirm("Delete this named copy?") &&
                patch({ library: library.filter((y) => x !== y) })
              }
            >
              Delete copy
            </button>
          </div>
        </div>
      ))}
    </details>
  );
}
