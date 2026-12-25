import { BASE_URL } from "./api";
const hex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
export function createCode() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}
export async function unlock(code) {
  if (!/^[a-f0-9]{64}$/.test(code))
    throw Error("Enter the full 64-character recovery code.");
  const bytes = Uint8Array.from(code.match(/../g), (b) => parseInt(b, 16));
  const key = await crypto.subtle.importKey(
    "raw",
    bytes,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
  const token = hex(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
  );
  return { token, key };
}
export async function seal(key, data, max = 299970) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  if (bytes.length > max)
    throw Error(
      "Backup is too large. Remove older versions or export a local file instead.",
    );
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes),
  );
  let raw = String.fromCharCode(...iv);
  for (let i = 0; i < encrypted.length; i += 8192)
    raw += String.fromCharCode(...encrypted.subarray(i, i + 8192));
  return btoa(raw);
}
export async function openVault(key, payload) {
  const all = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0));
  const decoded = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: all.slice(0, 12) },
    key,
    all.slice(12),
  );
  return JSON.parse(new TextDecoder().decode(decoded));
}
export async function sync(action, code, version, data) {
  const { key, token } = await unlock(code.trim());
  const id = hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
    ),
  );
  const body = { action, token };
  if (action === "write") {
    const { syncRef, chats, ...snapshot } = data;
    if (version !== 0 && syncRef?.id !== id)
      throw Error(
        "Restore this backup on this device first, or create a new code to save a separate copy.",
      );
    body.payload = await seal(key, snapshot);
    body.version = version === 0 ? 0 : syncRef.version;
  }
  let r;
  try {
    if (!navigator.onLine)
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          window.removeEventListener("online", resume);
          reject(Error());
        }, 60000);
        function resume() {
          clearTimeout(timeout);
          resolve();
        }
        window.addEventListener("online", resume, { once: true });
      });
    for (let i = 0; i < 3; i++) {
      r = await fetch(BASE_URL + "/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(85000),
        cache: "no-store",
      });
      if (![429, 502, 503, 504].includes(r.status) || i === 2) break;
      const delay = Number(r.headers.get("Retry-After") || 0);
      if (!Number.isFinite(delay) || delay > 10) break;
      await new Promise((resolve) =>
        setTimeout(resolve, Math.max(delay * 1000, 1500 * 2 ** i)),
      );
    }
  } catch {
    throw Error(
      "Sync unavailable. Check your connection and try again. Your local edits are still here.",
    );
  }
  if (r.status === 204) return {};
  if (r.status === 429)
    throw Error("Backup busy. Try again later. Keep a local export.");
  const result = await r.json().catch(() => null);
  if (!r.ok || !result)
    throw Error(result?.error || "Sync failed. Please try again.");
  return {
    ...result,
    syncRef: { id, version: result.version },
    data: action === "read" ? await openVault(key, result.payload) : undefined,
  };
}
