import { useRef, useState } from "react";
import { CATEGORIES, defaultExpenseForm, money } from "../lib/constants.js";
import Section from "./Section.jsx";

export default function ExpenseFormSection({
  members,
  onSaveExpenses,
  onNotify,
  open,
  onToggle,
}) {
  const [form, setForm] = useState(defaultExpenseForm);
  const [drafts, setDrafts] = useState([]);
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const descriptionRef = useRef(null);

  const updateField = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const hasFormInput = Boolean(form.description.trim() || form.amount.trim());
  const saveCount = drafts.length + (hasFormInput ? 1 : 0);
  const saveLabel = saveCount > 1 ? `Save all (${saveCount})` : "Save expense";

  function memberLabel(id) {
    if (!id) return "General";
    return members.find((m) => m.id === id)?.name || "General";
  }

  function readFormRow() {
    const amount = Number(form.amount);
    const description = form.description.trim();
    if (!description) {
      setMessage({ text: "Enter a description.", error: true });
      descriptionRef.current?.focus();
      return null;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage({ text: "Enter an amount greater than zero.", error: true });
      return null;
    }
    if (!form.expenseDate) {
      setMessage({ text: "Select a date.", error: true });
      return null;
    }
    return {
      description,
      for_member_id: form.forMember || null,
      category: form.category,
      amount,
      date: form.expenseDate,
    };
  }

  function handleAddToList() {
    const row = readFormRow();
    if (!row) return;
    const nextDrafts = [...drafts, row];
    setDrafts(nextDrafts);
    setForm(defaultExpenseForm()); // Full reset: fields back to defaults, date back to today.
    setMessage({
      text: `Added to list (${nextDrafts.length} pending). Add more or press Save.`,
      error: false,
    });
    descriptionRef.current?.focus();
  }

  function handleRemoveDraft(index) {
    setDrafts((prev) => prev.filter((_, i) => i !== index));
  }

  function handleClearDrafts() {
    setDrafts([]);
    setMessage({ text: "Pending list cleared.", error: false });
    onNotify("Pending list cleared.");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const rows = drafts.slice();
    if (hasFormInput || rows.length === 0) {
      const current = readFormRow();
      if (!current) return;
      rows.push(current);
    }

    setSaving(true);
    setMessage({
      text: rows.length > 1 ? `Saving ${rows.length} expenses…` : "Saving expense…",
      error: false,
    });
    try {
      await onSaveExpenses(rows);
      setDrafts([]);
      setForm(defaultExpenseForm());
      const doneText =
        rows.length > 1 ? `${rows.length} expenses saved.` : "Expense saved.";
      setMessage({ text: doneText, error: false });
      onNotify(doneText);
    } catch (err) {
      const errText = err.message || "Could not save expense.";
      setMessage({ text: errText, error: true });
      onNotify(errText, true);
    } finally {
      setSaving(false);
    }
  }

  const draftSum = drafts.reduce((s, x) => s + Number(x.amount), 0);

  return (
    <Section
      title="Add expense"
      subtitle="Add one expense directly, or queue several to save together"
      open={open}
      onToggle={onToggle}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="expense-form-grid">
          <div className="span-2">
            <label htmlFor="description">Description</label>
            <input
              ref={descriptionRef}
              id="description"
              maxLength={200}
              required
              placeholder="e.g. Monthly groceries"
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="forMember">For</label>
            <select
              id="forMember"
              value={form.forMember}
              onChange={(e) => updateField("forMember", e.target.value)}
            >
              <option value="">General (whole family)</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="category">Category</label>
            <select
              id="category"
              value={form.category}
              onChange={(e) => updateField("category", e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="amount">Amount (৳)</label>
            <input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              placeholder="e.g. 850"
              value={form.amount}
              onChange={(e) => updateField("amount", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="expenseDate">Date</label>
            <input
              id="expenseDate"
              type="date"
              required
              value={form.expenseDate}
              onChange={(e) => updateField("expenseDate", e.target.value)}
            />
          </div>
        </div>

        <p className="muted form-tip">
          Use <strong>Add to list</strong> to queue multiple expenses, then press{" "}
          <strong>Save</strong> once to update all of them. Or press <strong>Save</strong>{" "}
          directly for a single expense.
        </p>

        <div className="form-actions">
          <button
            className="secondary"
            type="button"
            onClick={handleAddToList}
            disabled={saving}
          >
            Add to list
          </button>
          <button id="saveBtn" type="submit" disabled={saving}>
            {saveLabel}
          </button>
          <div
            className={`muted${message?.error ? " error" : ""}`}
            role="status"
            aria-live="polite"
          >
            {message?.text || ""}
          </div>
        </div>
      </form>

      {drafts.length > 0 && (
        <div className="draft-panel">
          <div className="draft-header">
            <strong>
              {`Pending list · ${drafts.length} expense${drafts.length === 1 ? "" : "s"} · Total ${money(draftSum)}`}
            </strong>
            <button
              className="secondary btn-small"
              type="button"
              onClick={handleClearDrafts}
              disabled={saving}
            >
              Clear list
            </button>
          </div>
          <div className="list-wrap">
            {drafts.map((d, i) => (
              <div className="expense-row" key={`${d.date}-${d.description}-${i}`}>
                <div className="expense-main">
                  <div className="expense-title">{d.description}</div>
                  <div className="expense-meta">
                    <span className="meta-pill">{d.category}</span>For:{" "}
                    {memberLabel(d.for_member_id)} · {d.date}
                  </div>
                </div>
                <div className="amount-tools">
                  <strong>{money(d.amount)}</strong>
                  <button
                    className="danger smallbtn"
                    type="button"
                    onClick={() => handleRemoveDraft(i)}
                    title="Remove from list"
                    aria-label="Remove from list"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="muted draft-hint">
            These items are queued only. Press Save to write them all to the ledger at once.
          </p>
        </div>
      )}
    </Section>
  );
}
