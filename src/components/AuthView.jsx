import { useState } from "react";

export default function AuthView({ configured, onSignIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!configured) {
      setMessage({
        text: "Configure Supabase credentials in .env or src/lib/supabase.js first.",
        error: true,
      });
      return;
    }
    setBusy(true);
    setMessage({ text: "Signing in…", error: false });
    try {
      await onSignIn(email, password);
      setMessage(null);
    } catch (err) {
      setMessage({ text: err.message || "Sign in failed.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel auth-wrap">
      <span className="section-kicker">Welcome</span>
      <h2>Family sign in</h2>
      <p className="auth-intro">
        Sign in with your shared family account to view and manage household expenses.
      </p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          placeholder="family@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="wide" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="muted stack-sm">
        Create the shared account in Supabase Authentication → Users before signing in.
      </p>
      <div
        className={`muted stack-sm${message?.error ? " error" : ""}`}
        role="status"
        aria-live="polite"
      >
        {message?.text || ""}
      </div>
    </section>
  );
}
