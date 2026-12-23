import { useState } from "react";
import { profiles, match, asText, recommend } from "./intelligence";
import { resource } from "./practice";
import { today } from "./state";
const challenges = [
  "Arrays · Find a pair with a target sum",
  "Strings · Group anagrams",
  "Stacks · Validate nested brackets",
  "Search · Locate the first matching index",
  "Lists · Reverse a linked list",
  "Trees · Traverse by level",
  "Graphs · Count connected components",
  "Dynamic programming · Count paths in a grid",
];
const cards = [
  [
    "When is binary search safe?",
    "When the search predicate is monotone, for example in a sorted array. Each step discards half the remaining range.",
  ],
  [
    "How do you find the shortest unweighted path?",
    "Use breadth-first search and record the first predecessor for each visited node.",
  ],
  [
    "How can you prove impact on a resume?",
    "Record the baseline, intervention, measured change and time window. Only use verified numbers.",
  ],
  [
    "What makes an experiment trustworthy?",
    "Define the metric first, use a comparison group and check for confounding factors.",
  ],
  [
    "What is the difference between precision and recall?",
    "Precision measures how many positive predictions were correct. Recall measures how many actual positives you found.",
  ],
  [
    "What makes a request idempotent?",
    "Repeating the same request has the same intended effect as making it once.",
  ],
];
function Profile({ data }) {
  const [user, set] = useState(""),
    [profile, paste] = useState(""),
    [msg, say] = useState(""),
    [repos, show] = useState([]),
    [loading, wait] = useState(false);
  async function inspect() {
    wait(true);
    show([]);
    say("Reading public projects…");
    try {
      const r = await fetch(
        "https://api.github.com/users/" +
          encodeURIComponent(user.trim()) +
          "/repos?sort=updated&per_page=100",
        {
          signal: AbortSignal.timeout(12000),
          credentials: "omit",
          referrerPolicy: "no-referrer",
        },
      );
      if (!r.ok) throw Error();
      const projects = (await r.json()).filter((p) => !p.fork);
      show(projects);
      say(
        projects.length +
          " original projects among the latest 100 public repositories. " +
          projects.filter((p) => p.description).length +
          " have descriptions.",
      );
    } catch {
      say(
        "Could not retrieve repositories. Check the username or paste project details below.",
      );
    } finally {
      wait(false);
    }
  }
  const text =
    profile +
    " " +
    repos
      .map((p) => [p.description, p.language, ...(p.topics || [])].join(" "))
      .join(" ");
  const gaps = match(text, profiles[data.track].join(" ")).gap;
  return (
    <section className="panel flow">
      <h2>Profile review</h2>
      <label>
        GitHub username
        <input
          value={user}
          maxLength={39}
          onChange={(e) => {
            set(e.target.value);
            show([]);
            say("");
          }}
          disabled={loading}
        />
      </label>
      <small>
        Only the username goes to GitHub when you check. You can also work
        offline by pasting text.
      </small>
      <button
        disabled={loading || !/^[a-z\d-]{1,39}$/i.test(user.trim())}
        onClick={inspect}
      >
        Review public projects
      </button>
      <p role="status">{msg}</p>
      {repos.slice(0, 5).map((p) => (
        <p key={p.id}>
          <b>{p.name}</b> ·{" "}
          {!p.description
            ? "Add a project description"
            : !p.homepage
              ? "Consider a demo link"
              : "Description and demo linked"}
        </p>
      ))}
      <label>
        LinkedIn profile or project details
        <textarea
          rows={5}
          maxLength={15000}
          value={profile}
          onChange={(e) => paste(e.target.value)}
        />
      </label>
      {text.trim() && (
        <div aria-live="polite">
          {profile.trim() && (
            <>
              <p>
                {/about|summary/i.test(profile)
                  ? "Summary heading found"
                  : "Add an About section with your role and specialty."}
              </p>
              <p>
                {/\d+[%+]|\d+ (users|hours|clients)/i.test(profile)
                  ? "Impact figure found"
                  : "Include a verified outcome in Experience."}
              </p>
              <p>
                {/https?:\/\//.test(profile)
                  ? "Work link found"
                  : "Link a project or demo in Featured."}
              </p>
            </>
          )}
          <p>
            Skills to substantiate for {data.track} ·{" "}
            {gaps.join(", ") || "All tracked terms found"}
          </p>
        </div>
      )}
    </section>
  );
}
export default function Hub({ data, patch, go }) {
  const { dsa = [], certificates = [], revisionCards = {} } = data;
  const [name, set] = useState(""),
    [expiry, date] = useState(""),
    [revealed, flip] = useState(false);
  const due = cards.findIndex(
    (_, i) => !revisionCards[i] || revisionCards[i].next <= today(),
  );
  function schedule(pass) {
    const days = pass ? Math.min(60, (revisionCards[due]?.days || 1) * 2) : 1;
    const next = new Date();
    next.setDate(next.getDate() + days);
    patch({
      revisionCards: {
        ...revisionCards,
        [due]: { days, next: next.toLocaleDateString("sv-SE") },
      },
    });
    flip(false);
  }
  const text = asText(data.resume),
    skills = profiles[data.track],
    gap = match(text, skills.join(" ")).gap;
  return (
    <div className="flow">
      <div className="split">
        <section className="panel flow">
          <h2>Explore career paths</h2>
          <label>
            Career goal
            <select
              value={data.track}
              onChange={(e) => patch({ track: e.target.value })}
            >
              {Object.keys(profiles).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {recommend(text).map((x) => (
            <button key={x.name} onClick={() => patch({ track: x.name })}>
              {x.name} · {x.evidence.slice(0, 3).join(", ")}
            </button>
          ))}
          <h3>Portfolio challenges</h3>
          {(gap.length ? gap : skills).slice(0, 3).map((s, i) => {
            const [label, url] = resource(s);
            return (
              <div className="item" key={s}>
                <b>{s}</b>
                <p>
                  {
                    [
                      "Use this skill to solve a campus problem. Interview three users and publish a prototype.",
                      "Compare two approaches on a public dataset and document the trade-offs.",
                      "Improve an existing project and publish a before-and-after case study.",
                    ][i]
                  }
                </p>
                <a href={url} target="_blank" rel="noreferrer">
                  {label} ↗
                </a>
              </div>
            );
          })}
          <button className="primary" onClick={() => go("roadmap")}>
            Plan my learning
          </button>
        </section>
        <Profile data={data} />
      </div>
      <div className="split">
        <section className="panel flow">
          <h2>Coding practice</h2>
          <progress
            max={challenges.length}
            value={dsa.length}
            aria-label="Coding progress"
          />
          <b>
            {dsa.length} of {challenges.length} solved
          </b>
          {challenges.map((c, i) => (
            <label className="row" key={c}>
              <input
                type="checkbox"
                checked={dsa.includes(i)}
                onChange={() =>
                  patch({
                    dsa: dsa.includes(i)
                      ? dsa.filter((x) => x !== i)
                      : [...dsa, i],
                  })
                }
              />
              {c}
            </label>
          ))}
        </section>
        <div className="flow">
          <section className="panel flow">
            <h2>Revision cards</h2>
            {due < 0 ? (
              "All caught up. Come back on " +
              Object.values(revisionCards)
                .map((c) => c.next)
                .sort()[0]
            ) : (
              <>
                <b>{cards[due][0]}</b>
                {revealed ? (
                  <>
                    <p>{cards[due][1]}</p>
                    <div className="row">
                      <button onClick={() => schedule(false)}>
                        Review tomorrow
                      </button>
                      <button onClick={() => schedule(true)}>Remembered</button>
                    </div>
                  </>
                ) : (
                  <button onClick={() => flip(true)}>Reveal answer</button>
                )}
              </>
            )}
          </section>
          <section className="panel flow">
            <h2>Certifications</h2>
            <label>
              Credential name
              <input
                value={name}
                maxLength={150}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <label>
              Expires on (optional)
              <input
                type="date"
                value={expiry}
                onChange={(e) => date(e.target.value)}
              />
            </label>
            <button
              disabled={!name.trim() || certificates.length >= 50}
              onClick={() => {
                patch({
                  certificates: [
                    ...certificates,
                    { name: name.trim(), expiry },
                  ],
                });
                set("");
                date("");
              }}
            >
              Add credential
            </button>
            {certificates.map((c, i) => (
              <div className="bar" key={i}>
                <span>
                  {c.name}{" "}
                  {c.expiry &&
                    (c.expiry < today() ? " · Expired " : " · Until ") +
                      c.expiry}
                </span>
                <button
                  onClick={() =>
                    patch({
                      certificates: certificates.filter((_, j) => j !== i),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
