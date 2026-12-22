import { Suspense, useState, useEffect } from "react";
import { signIn } from "../api";
import App from "../App";
export default function Account() {
  const [user, setUser] = useState("");
  const [register, toggle] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    function reset() {
      setUser("");
      toggle(false);
    }
    window.addEventListener("signed-out", reset);
    return () => window.removeEventListener("signed-out", reset);
  }, []);
  async function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      setUser(await signIn(register, data.get("name"), data.get("password")));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (user)
    return (
      <Suspense fallback={<p className="p-8">Loading workspace…</p>}>
        <App user={user} />
      </Suspense>
    );
  return (
    <main className="min-h-screen bg-slate-50 grid place-items-center p-5">
      <form
        onSubmit={submit}
        className="saas-card w-full max-w-md bg-white rounded-2xl p-8 space-y-5 text-sm text-slate-700"
      >
        <div className="font-display font-extrabold text-xl text-slate-900">
          career<span className="text-blue-600">lens</span>
        </div>
        <h1 className="font-bold text-2xl">
          {register ? "Create your account" : "Sign in to your workspace"}
        </h1>
        <p>
          Review your resume, compare versions and choose which reports to keep.
        </p>
        <label className="block">
          Username
          <input
            required
            name="name"
            pattern="[a-zA-Z0-9_\-]{3,40}"
            autoComplete="username"
            className="block w-full border rounded-lg p-3 mt-1"
          />
        </label>
        {register && <p>Use 3–40 letters, digits, underscores or hyphens.</p>}
        <label className="block">
          Password (12–128 characters)
          <input
            required
            type="password"
            minLength={12}
            maxLength={128}
            name="password"
            autoComplete={register ? "new-password" : "current-password"}
            className="block w-full border rounded-lg p-3 mt-1"
          />
        </label>
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className="bg-blue-600 text-white font-bold w-full p-3 rounded-lg"
        >
          {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
        </button>
        <button
          disabled={busy}
          type="button"
          className="text-blue-700"
          onClick={() => {
            toggle(!register);
            setError("");
          }}
        >
          {register ? "Already registered? Sign in" : "Create an account"}
        </button>
        <p className="text-xs text-slate-500">
          Sessions end on refresh or after eight hours. Keep your password safe.
          Self-service recovery is unavailable.
        </p>
      </form>
    </main>
  );
}
