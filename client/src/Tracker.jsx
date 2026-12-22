import { useState } from "react";
import { Plus, CalendarDays } from "lucide-react";
import { stages, today, safeLink } from "./state";
export default function Tracker({ data: { jobs }, patch }) {
  const [draft, edit] = useState(null),
    [filter, find] = useState(""),
    [drag, start] = useState(null);
  const update = (id, stage) =>
    patch({ jobs: jobs.map((j) => (j.id === id ? { ...j, stage } : j)) });
  function save(e) {
    e.preventDefault();
    if (
      !draft.title.trim() ||
      !draft.company.trim() ||
      (draft.url && !safeLink(draft.url))
    )
      return;
    patch({ jobs: [draft, ...jobs.filter((j) => j.id !== draft.id)] });
    edit(null);
  }
  return (
    <div className="flow">
      <div className="bar">
        <input
          className="search"
          aria-label="Filter applications"
          placeholder="Search company or role"
          value={filter}
          onChange={(e) => find(e.target.value)}
        />
        <button
          disabled={!!draft || jobs.length >= 250}
          className="primary"
          onClick={() =>
            edit({
              company: "",
              title: "",
              stage: stages[0],
              url: "",
              date: today(),
              follow: "",
              interview: "",
              id: crypto.randomUUID(),
              notes: "",
            })
          }
        >
          <Plus />
          Add application
        </button>
      </div>
      {draft && (
        <form className="panel flow" onSubmit={save}>
          <h2>Application details</h2>
          <div className="split">
            {[
              ["company", "Company"],
              ["title", "Job title"],
              ["url", "Job link", "url"],
              ["date", "Application date", "date"],
              ["follow", "Follow-up date", "date"],
              ["interview", "Interview time", "datetime-local"],
            ].map(([k, t, type]) => (
              <label key={k}>
                {t}
                <input
                  type={type || "text"}
                  maxLength={600}
                  required={!type}
                  value={draft[k]}
                  onChange={(e) => edit({ ...draft, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          {draft.url && !safeLink(draft.url) && (
            <p role="alert">Enter an HTTP or HTTPS link.</p>
          )}
          <label>
            Stage
            <select
              value={draft.stage}
              onChange={(e) => edit({ ...draft, stage: e.target.value })}
            >
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Notes
            <textarea
              maxLength={60000}
              value={draft.notes}
              onChange={(e) => edit({ ...draft, notes: e.target.value })}
            />
          </label>
          <div className="row">
            <button
              className="primary"
              disabled={!draft.title.trim() || !draft.company.trim()}
            >
              Save application
            </button>
            <button type="button" onClick={() => edit(null)}>
              Cancel
            </button>
            {jobs.some((j) => j.id === draft.id) && (
              <button
                type="button"
                className="danger"
                onClick={() => {
                  if (confirm("Remove this application?")) {
                    patch({ jobs: jobs.filter((j) => j.id !== draft.id) });
                    edit(null);
                  }
                }}
              >
                Remove
              </button>
            )}
          </div>
        </form>
      )}
      <p>
        Drag a card or use its stage menu. Follow-up reminders appear here and
        on Overview.
      </p>
      <div className="board">
        {stages.map((s, i) => {
          const list = jobs.filter(
            (j) =>
              j.stage === s &&
              (j.title + " " + j.company)
                .toLowerCase()
                .includes(filter.toLowerCase()),
          );
          return (
            <section
              className="lane flow"
              key={s}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (drag) update(drag, s);
                start(null);
              }}
            >
              <h3>
                <i className={"dot c" + i} />
                {s} · {list.length}
              </h3>
              {list.map((j) => (
                <article
                  key={j.id}
                  className="panel flow"
                  draggable={!draft}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", j.id);
                    start(j.id);
                  }}
                  onDragEnd={() => start(null)}
                >
                  <button
                    className="job"
                    disabled={!!draft}
                    onClick={() => {
                      edit(j);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <b>{j.title}</b>
                    <span>{j.company}</span>
                  </button>
                  {j.url && safeLink(j.url) && (
                    <a href={safeLink(j.url)} target="_blank" rel="noreferrer">
                      Job posting
                    </a>
                  )}
                  {j.follow && i < 3 && (
                    <small className={j.follow <= today() ? "warn" : ""}>
                      {j.follow <= today() ? "Due · " : "Follow up · "}
                      {j.follow}
                    </small>
                  )}
                  {j.interview && (
                    <small>
                      <CalendarDays /> {j.interview.replace("T", " ")}
                    </small>
                  )}
                  <select
                    aria-label={"Stage at " + j.company}
                    value={j.stage}
                    disabled={!!draft}
                    onChange={(e) => update(j.id, e.target.value)}
                  >
                    {stages.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </article>
              ))}
              {!list.length && <small>Nothing here yet</small>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
