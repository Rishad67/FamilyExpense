import { useState } from "react";
import { CATEGORIES } from "../lib/constants.js";

export default function ManagePage({
  members,
  descriptions,
  onAddMember,
  onUpdateMember,
  onAddDescription,
  onDeleteDescription,
  onNotify,
  onBack,
}) {
  const [memberName, setMemberName] = useState("");
  const [memberMsg, setMemberMsg] = useState(null);
  const [memberBusy, setMemberBusy] = useState(false);
  // Members are never deleted (expenses may reference them); names can be edited.
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editBusy, setEditBusy] = useState(false);

  const [descText, setDescText] = useState("");
  const [descCategory, setDescCategory] = useState(CATEGORIES[0]);
  const [descMsg, setDescMsg] = useState(null);
  const [descBusy, setDescBusy] = useState(false);

  async function handleAddMember(e) {
    e.preventDefault();
    const trimmed = memberName.trim();
    if (!trimmed) return;
    setMemberBusy(true);
    try {
      await onAddMember(trimmed);
      setMemberName("");
      setMemberMsg({ text: "Member added.", error: false });
      onNotify("Member added.");
    } catch (err) {
      const text = err.message || "Could not add member.";
      setMemberMsg({ text, error: true });
      onNotify(text, true);
    } finally {
      setMemberBusy(false);
    }
  }

  function startEditMember(m) {
    setEditingId(m.id);
    setEditName(m.name);
    setMemberMsg(null);
  }

  async function handleSaveMember(e, id) {
    e.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) return;
    setEditBusy(true);
    try {
      await onUpdateMember(id, trimmed);
      setEditingId(null);
      setMemberMsg({ text: "Member updated.", error: false });
      onNotify("Member updated.");
    } catch (err) {
      const text = err.message || "Could not update member.";
      setMemberMsg({ text, error: true });
      onNotify(text, true);
    } finally {
      setEditBusy(false);
    }
  }

  async function handleAddDescription(e) {
    e.preventDefault();
    const trimmed = descText.trim();
    if (!trimmed) return;
    setDescBusy(true);
    try {
      await onAddDescription(trimmed, descCategory);
      setDescText("");
      setDescMsg({ text: "Description added.", error: false });
      onNotify("Description added.");
    } catch (err) {
      const text = err.message || "Could not add description.";
      setDescMsg({ text, error: true });
      onNotify(text, true);
    } finally {
      setDescBusy(false);
    }
  }

  return (
    <section aria-label="Manage">
      <div className="page-head">
        <button
          className="secondary btn-small"
          type="button"
          onClick={onBack}
          aria-label="Back to expenses"
        >
          ‹ Back
        </button>
        <h2 className="page-title">Manage</h2>
        <span className="muted page-sub">Members and descriptions per category</span>
      </div>

      <div className="manage-layout">
        <div className="panel manage-card">
          <h3 className="manage-title">Members</h3>
          <form className="member-form" onSubmit={handleAddMember}>
            <div className="field">
              <label htmlFor="newMember">Member name</label>
              <input
                id="newMember"
                required
                maxLength={60}
                placeholder="e.g. Ayesha"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
              />
            </div>
            <button type="submit" disabled={memberBusy}>
              Add member
            </button>
          </form>
          {memberMsg && (
            <div
              className={`muted stack-sm${memberMsg.error ? " error" : ""}`}
              role="status"
              aria-live="polite"
            >
              {memberMsg.text}
            </div>
          )}

          <div className="list-wrap manage-list">
            {members.length ? (
              members.map((m) =>
                editingId === m.id ? (
                  <form
                    className="expense-row member-edit-form"
                    key={m.id}
                    onSubmit={(e) => handleSaveMember(e, m.id)}
                  >
                    <input
                      className="member-edit-input"
                      aria-label={`New name for ${m.name}`}
                      required
                      maxLength={60}
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setEditingId(null);
                      }}
                    />
                    <div className="amount-tools">
                      <button
                        className="btn-small"
                        type="submit"
                        disabled={editBusy || !editName.trim()}
                      >
                        Save
                      </button>
                      <button
                        className="secondary btn-small"
                        type="button"
                        disabled={editBusy}
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="expense-row" key={m.id}>
                    <div className="expense-main">
                      <div className="expense-title">{m.name}</div>
                    </div>
                    <div className="amount-tools">
                      <button
                        className="secondary btn-small"
                        type="button"
                        onClick={() => startEditMember(m)}
                        title="Edit member name"
                        aria-label={`Edit member ${m.name}`}
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                )
              )
            ) : (
              <p className="empty-state">No members added yet.</p>
            )}
          </div>
        </div>

        <div className="panel manage-card">
          <h3 className="manage-title">Descriptions</h3>
          <p className="muted manage-hint">
            Saved per category and picked from the dropdown when adding an
            expense. English or Bengali text both work.
          </p>
          <form className="desc-form" onSubmit={handleAddDescription}>
            <div>
              <label htmlFor="descCategory">Category</label>
              <select
                id="descCategory"
                value={descCategory}
                onChange={(e) => setDescCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="descText">Description text</label>
              <input
                id="descText"
                required
                maxLength={200}
                placeholder="e.g. বাজারে চাল কেনা / Rice at bazaar"
                value={descText}
                onChange={(e) => setDescText(e.target.value)}
              />
            </div>
            <button type="submit" disabled={descBusy}>
              Add
            </button>
          </form>
          {descMsg && (
            <div
              className={`muted stack-sm${descMsg.error ? " error" : ""}`}
              role="status"
              aria-live="polite"
            >
              {descMsg.text}
            </div>
          )}

          {CATEGORIES.map((c) => {
            const items = descriptions.filter((d) => d.category === c);
            return (
              <div className="desc-group" key={c}>
                <div className="desc-group-title">
                  {c}
                  <span className="muted"> · {items.length}</span>
                </div>
                {items.length ? (
                  <div className="member-list">
                    {items.map((d) => (
                      <span className="chip desc-chip" key={d.id}>
                        {d.text}
                        <button
                          className="chip-x"
                          type="button"
                          onClick={() => onDeleteDescription(d.id)}
                          title="Delete description"
                          aria-label={`Delete description ${d.text}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="muted">None yet.</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
