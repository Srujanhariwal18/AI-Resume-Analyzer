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
export async function seal(key, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  if (bytes.length > 299970)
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
    const { syncRef, ...snapshot } = data;
    if (version !== 0 && syncRef?.id !== id)
      throw Error(
        "Restore this backup on this device first, or create a new code to save a separate copy.",
      );
    body.payload = await seal(key, snapshot);
    body.version = version === 0 ? 0 : syncRef.version;
  }
  let r;
  try {
    r = await fetch(BASE_URL + "/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(85000),
      cache: "no-store",
    });
  } catch {
    throw Error(
      "Sync unavailable. Check your connection and try again. Your local edits are still here.",
    );
  }
  if (r.status === 204) return {};
  const result = await r.json().catch(() => null);
  if (!r.ok || !result)
    throw Error(result?.error || "Sync failed. Please try again.");
  return {
    ...result,
    syncRef: { id, version: result.version },
    data: action === "read" ? await openVault(key, result.payload) : undefined,
  };
}
