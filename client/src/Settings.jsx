import Connections from "./Connections";
import { Protection } from "./device";
import { useState } from "react";
import { Cloud, HardDrive, ShieldCheck, Download, Trash2 } from "lucide-react";
import { save } from "./files";
import { schema, fresh } from "./state";
import { sync, createCode } from "./vault";
export default function Settings({
  data,
  secure,
  encrypt,
  ready,
  replace,
  remember,
  toggle,
  offline,
  patch,
}) {
  const [message, set] = useState(""),
    [pending, busy] = useState(false),
    [code, enter] = useState(""),
    [version, rev] = useState(null);
  function restore(value) {
    const found = schema.safeParse(value);
    if (!found.success)
      throw Error("This is not a supported CareerLens backup.");
    if (
      !confirm(
        "Replace the workspace on this device? Export first to keep current edits.",
      )
    )
      return false;
    replace(found.data);
    return true;
  }
  async function action(type) {
    if (
      type === "remove" &&
      !confirm(
        "Permanently remove the encrypted cloud copy? Your device will keep its local workspace.",
      )
    )
      return;
    busy(true);
    set(
      navigator.onLine
        ? "Connecting to backup storage…"
        : "Transfer queued for up to one minute. Keep Settings open.",
    );
    try {
      const r = await sync(type, code, version, data);
      if (
        type === "read" &&
        !restore({ ...r.data, chats: data.chats, syncRef: r.syncRef })
      ) {
        set("Restore cancelled.");
        return;
      }
      if (type === "remove") {
        patch({ syncRef: undefined });
        rev(null);
        enter("");
        set("Cloud copy deleted.");
        return;
      }
      if (type === "write") patch({ syncRef: r.syncRef });
      rev(r.version);
      set(
        (type === "read" ? "Workspace restored." : "Encrypted backup saved.") +
          " Version " +
          r.version +
          " expires " +
          new Date(r.expiresAt).toLocaleDateString() +
          ". Keep your code safe.",
      );
    } catch (e) {
      set(e.message);
    } finally {
      busy(false);
    }
  }
  return (
    <div className="split">
      <fieldset disabled={pending} className="panel flow">
        <HardDrive />
        <h2>On this device</h2>
        <Protection {...{ secure, encrypt, remember, ready }} />
        <p>
          Autosave keeps your draft, versions, tracker and practice in this
          browser. Lock encrypted workspaces before sharing the device. JSON
          exports are readable by anyone with the file. Uploaded source files
          are never saved.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={remember}
            onChange={() => toggle(!remember)}
          />
          Autosave on this device
        </label>
        <p>
          {offline
            ? "Offline app files are ready."
            : "Offline files are still loading or unavailable. Use HTTPS and allow browser storage."}
        </p>
        <button
          onClick={() =>
            save("careerlens.json", JSON.stringify(data), "application/json")
          }
        >
          <Download />
          Export readable JSON
        </button>
        <label>
          Import a workspace JSON
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files[0];
              e.target.value = "";
              if (!f) return;
              rev(null);
              enter("");
              try {
                if (f.size > 16000000) throw Error();
                if (restore(JSON.parse(await f.text())))
                  set("Local workspace imported.");
              } catch {
                set("Choose a valid CareerLens JSON export under 16 MB.");
              }
            }}
          />
        </label>
        <button
          className="danger"
          onClick={() => {
            if (
              confirm(
                "Erase workspace data in this browser? Cloud copies are separate.",
              )
            ) {
              replace(fresh());
              set("Local workspace cleared.");
              enter("");
              rev(null);
            }
          }}
        >
          <Trash2 />
          Clear workspace
        </button>
      </fieldset>
      <section className="panel flow">
        <Cloud />
        <h2>Encrypted sync</h2>
        <p>
          Move between devices without an account. Create a code, keep a private
          copy and upload. On another device, enter the code and restore. Upload
          again after edits using the same code. Only the most recent backup
          revision is remembered.
        </p>
        <p className="tip">
          <ShieldCheck />
          Anyone with this code can read, update or delete the backup. It cannot
          be recovered. Copies expire 30 days after upload.
        </p>
        <fieldset disabled={pending} className="flow">
          <label>
            Recovery code
            <input
              type="password"
              autoComplete="off"
              value={code}
              onChange={(e) => {
                enter(e.target.value.trim());
                rev(null);
              }}
              placeholder="Paste a saved code"
            />
          </label>
          <div className="row">
            <button
              onClick={() => {
                if (
                  !code ||
                  confirm(
                    "Start a new backup? Keep a copy of the old code first.",
                  )
                ) {
                  enter(createCode());
                  rev(0);
                  set("Copy the new code before leaving this page.");
                }
              }}
            >
              New code
            </button>
            <button
              disabled={!code}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code);
                  set("Code copied. Store it securely.");
                } catch {
                  save("careerlens-recovery.txt", code, "text/plain");
                }
              }}
            >
              Copy code
            </button>
          </div>
          <div className="row">
            <button
              className="primary"
              disabled={!code || (version === null && !data.syncRef)}
              onClick={() => action("write")}
            >
              Upload encrypted
            </button>
            <button disabled={!code} onClick={() => action("read")}>
              Restore backup
            </button>
            <button
              className="danger"
              disabled={!code}
              onClick={() => action("remove")}
            >
              Delete cloud copy
            </button>
          </div>
        </fieldset>
        <p role="status">{message}</p>
      </section>
      <Connections />
    </div>
  );
}
