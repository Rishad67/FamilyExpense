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
    <section className="auth-page">
      <div className="auth-card">
        <aside className="auth-hero">
          <div className="auth-logo-tile">
            <img
              className="auth-logo"
              src="/icon.svg"
              alt="Family Expense Ledger logo"
              width="64"
              height="64"
            />
          </div>
          <div className="auth-hero-copy">
            <h2>Shared household expenses, simply tracked.</h2>
          </div>
        </aside>

        <div className="auth-form-panel">
          <h2>Sign in</h2>
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-field">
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
            </div>
            <div className="auth-field">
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
            </div>
            <button className="wide auth-submit" type="submit" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <div
            className={`auth-message${message?.error ? " error" : ""}`}
            role="status"
            aria-live="polite"
          >
            {message?.text || ""}
          </div>
        </div>
      </div>
    </section>
  );
}
