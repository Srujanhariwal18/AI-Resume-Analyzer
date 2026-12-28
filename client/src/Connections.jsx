import { useState } from "react";
import { BASE_URL } from "./api";
export default function Connections() {
  const [note, set] = useState(""),
    [busy, wait] = useState(false);
  async function checkAI() {
    wait(true);
    set("Checking AI configuration…");
    try {
      const r = await fetch(BASE_URL + "/chat/verify", {
        cache: "no-store",
        signal: AbortSignal.timeout(65000),
      });
      if (!r.ok) throw Error();
      const info = await r.json();
      const message = {
        accepted:
          "OpenRouter accepted the key. Free model availability can still vary.",
        rejected:
          "OpenRouter rejected the key. Update the backend variable on Render and redeploy.",
        missing: "No usable OpenRouter key detected on the server.",
        unknown:
          "OpenRouter could not verify the key right now. Try again later.",
      }[info.state];
      if (!message) throw Error();
      set(
        message +
          (info.variable ? " Active variable · " + info.variable + "." : "") +
          (info.multiple
            ? " Multiple key variables detected. Only the active one is used."
            : ""),
      );
    } catch {
      set("Could not check AI availability. Try later.");
    } finally {
      wait(false);
    }
  }
  async function check() {
    wait(true);
    set("Waiting for server…");
    try {
      const r = await fetch(BASE_URL + "/health", {
        cache: "no-store",
        signal: AbortSignal.timeout(45000),
      });
      if (!r.ok)
        throw Error(
          r.status === 429
            ? "Rate limited. Try again later."
            : "Backup service unavailable.",
        );
      const data = await r.json();
      set(
        data.sync === "encrypted-v1"
          ? "Backup service ready"
          : "Check backup compatibility.",
      );
    } catch (e) {
      set(
        e.name === "Error"
          ? e.message
          : "Could not reach backup storage. Local tools remain available.",
      );
    } finally {
      wait(false);
    }
  }
  async function install(lang) {
    wait(true);
    set("Saving language files…");
    try {
      if (!navigator.serviceWorker?.controller) throw Error();
      const paths =
        lang === "dictionary"
          ? ["/language/en.dic", "/language/en.aff"]
          : [
              "/ocr/worker.min.js",
              "/ocr/core.js",
              "/ocr/" + lang + ".traineddata.gz",
            ];
      for (const p of paths) {
        const r = await fetch(p);
        if (!r.ok) throw Error();
        await r.arrayBuffer();
        if (!(await caches.match(p))) throw Error();
      }
      set("Pack ready offline · " + lang);
    } catch {
      set("Reload once online after the app is ready, then retry.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel flow">
      <h2>Connection & offline files</h2>
      <button disabled={busy} onClick={checkAI}>
        Check AI configuration
      </button>
      <button onClick={check} disabled={busy}>
        Check backup service
      </button>
      <p>Prepare optional language files before going offline.</p>
      <div className="row">
        {Object.entries({
          eng: "English OCR",
          kan: "Kannada OCR",
          hin: "Hindi OCR",
          dictionary: "Spelling",
        }).map(([id, name]) => (
          <button disabled={busy} key={id} onClick={() => install(id)}>
            {name}
          </button>
        ))}
      </div>
      <p role="status">{note}</p>
    </section>
  );
}
