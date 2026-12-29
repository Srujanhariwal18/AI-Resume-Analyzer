import { useState } from "react";
import { Tour } from "./Welcome";
import { chatHealth } from "./assistant";
import { today } from "./state";
export default function Focus({ data, go, due, ask }) {
  const [health, set] = useState("Check AI availability");
  const next = data.jobs
    .filter(
      (j) => j.interview >= today() && !["Rejected", "Offer"].includes(j.stage),
    )
    .sort((a, b) => a.interview.localeCompare(b.interview))[0];
  const [task, id] = [
    ["Add a measurable result", "build"],
    ["Practice a project story", "interview"],
    ["Review a missing skill", "roadmap"],
  ][Math.floor(Date.now() / 86400000) % 3];
  return (
    <section className="panel flow">
      <div className="bar">
        <h2>Today’s focus</h2>
        <Tour ask={ask} go={go} />
      </div>
      <div className="focusGrid">
        <button onClick={() => go(id)}>
          Daily challenge<b>{task}</b>
        </button>
        <button onClick={() => go("jobs")}>
          Next interview
          <b>
            {next ? next.company + " · " + next.interview : "Plan an interview"}
          </b>
        </button>
        <button
          onClick={() =>
            go(
              due.length ? "jobs" : data.audits.length ? "discover" : "analyze",
            )
          }
        >
          Recommended
          <b>
            {due.length
              ? "Follow up with " + due[0].company
              : data.audits.length
                ? "Explore Career DNA"
                : "Run a first review"}
          </b>
        </button>
      </div>
      <div className="bar">
        <span>AI availability · Local tips included</span>
        <button
          aria-live="polite"
          disabled={health === "Checking…"}
          onClick={async () => {
            set("Checking…");
            try {
              set(await chatHealth(AbortSignal.timeout(10000)));
            } catch {
              set("Cloud unavailable · Retry");
            }
          }}
        >
          {health}
        </button>
      </div>
    </section>
  );
}
