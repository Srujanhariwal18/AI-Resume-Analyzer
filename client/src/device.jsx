import { useState } from "react";
import { get, update } from "idb-keyval";
import { seal, openVault, createCode, unlock } from "./vault";
import { save } from "./files";
import { schema } from "./state";
const storageKey = "career-workspace-v1";
const channel =
  typeof window !== "undefined" && window.BroadcastChannel
    ? new window.BroadcastChannel("career-version")
    : null;
export function subscribe(f) {
  if (channel) channel.onmessage = f;
  return () => {
    if (channel) channel.onmessage = null;
  };
}
export function device() {
  let revision = null,
    tail = Promise.resolve(),
    key;
  async function load() {
    const value = await get(storageKey);
    revision = value?.revision ?? null;
    return value;
  }
  const store = (data, newKey) => {
    const job = tail.then(async () => {
      const next = crypto.randomUUID();
      const activeKey = newKey || key;
      const record = !data
        ? { empty: true }
        : activeKey
          ? { cipher: await seal(activeKey, data, 16000000) }
          : { snapshot: data };
      await update(storageKey, (previous) => {
        if ((previous?.revision ?? null) !== revision) throw Error("conflict");
        return { ...record, revision: next };
      });
      revision = next;
      key = activeKey;
      channel?.postMessage(next);
    });
    tail = job.catch(() => {});
    return job;
  };
  return {
    load,
    store,
    async decode(code, cipher) {
      const unlocked = await unlock(code.trim());
      const value = schema.parse(await openVault(unlocked.key, cipher));
      key = unlocked.key;
      return value;
    },
  };
}
export function Locked({ open }) {
  const [code, set] = useState(""),
    [error, fail] = useState(false);
  return (
    <main>
      <section className="panel flow">
        <h1>Private workspace</h1>
        <label>
          Local recovery code
          <input
            type="password"
            autoComplete="off"
            value={code}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <button
          className="primary"
          onClick={() => open(code).catch(() => fail(true))}
        >
          Unlock on device
        </button>
        {error && <p role="alert">Check the local recovery code.</p>}
      </section>
    </main>
  );
}
export function Protection({ secure, encrypt, remember, ready }) {
  const [code, set] = useState(""),
    [msg, say] = useState("");
  return (
    <div className="flow item">
      <h3>Device encryption</h3>
      {secure ? (
        <button
          disabled={!ready || !remember}
          onClick={() => location.reload()}
        >
          Lock workspace
        </button>
      ) : (
        <>
          <p>
            Keep this device code separately from cloud backups. You need it
            after each reload. Lost codes cannot be reset.
          </p>
          <button
            disabled={!remember || !ready}
            onClick={() => {
              const c = createCode();
              save("CareerLens-device-code.txt", c, "text/plain");
              set(c);
            }}
          >
            Download device code
          </button>
          {code && (
            <button
              disabled={!ready || !remember}
              onClick={async () => {
                if (confirm("Did you keep the downloaded code somewhere safe?"))
                  try {
                    await encrypt((await unlock(code)).key);
                  } catch {
                    say(
                      "Could not encrypt. Check for newer changes in other tabs.",
                    );
                  }
              }}
            >
              Encrypt local data
            </button>
          )}
        </>
      )}
      <p role="status">{msg}</p>
    </div>
  );
}
