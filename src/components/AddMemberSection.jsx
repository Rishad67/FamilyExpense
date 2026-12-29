import { useState } from "react";
import Section from "./Section.jsx";

export default function AddMemberSection({
  members,
  onAddMember,
  onNotify,
  open,
  onToggle,
}) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      await onAddMember(trimmed);
      setName("");
      setMessage({ text: "Member added.", error: false });
      onNotify("Member added.");
    } catch (err) {
      const text = err.message || "Could not add member.";
      setMessage({ text, error: true });
      onNotify(text, true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section
      title="Members"
      afterTitle={
        <div className="member-list">
          {members.length ? (
            members.map((m) => (
              <span className="chip" key={m.id}>
                {m.name}
              </span>
            ))
          ) : (
            <span className="member-empty">No members added yet.</span>
          )}
        </div>
      }
      open={open}
      onToggle={onToggle}
    >
      <form className="member-form" onSubmit={handleSubmit} style={{ marginTop: 0 }}>
        <div className="field">
          <label htmlFor="newMember">Member name</label>
          <input
            id="newMember"
            required
            maxLength={60}
            placeholder="e.g. Ayesha"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <button type="submit" disabled={busy}>
          Add member
        </button>
      </form>
      {message && (
        <div
          className={`muted stack-sm${message.error ? " error" : ""}`}
          role="status"
          aria-live="polite"
        >
          {message.text}
        </div>
      )}
    </Section>
  );
}
