import { CATEGORIES, money } from "../lib/constants.js";
import Section from "./Section.jsx";

export default function LedgerSection({
  expenses,
  members,
  filters,
  onFiltersChange,
  onResetFilters,
  onDeleteExpense,
  open,
  onToggle,
  sectionRef,
}) {
  const { from, to, category, member } = filters;
  const invalidRange = Boolean(from && to && from > to);

  const visible = expenses.filter(
    (e) =>
      (!from || e.date >= from) &&
      (!to || e.date <= to) &&
      (category === "all" || e.category === category) &&
      (member === "all" ||
        (member === "general"
          ? e.for_member_id === null
          : e.for_member_id === member))
  );

  const visibleTotal = visible.reduce((s, x) => s + Number(x.amount), 0);
  const emptyText = invalidRange
    ? "From date must be on or before To date."
    : "No expenses found for these filters.";

  const update = (key, value) => onFiltersChange({ ...filters, [key]: value });

  return (
    <Section
      title="Expense ledger"
      subtitle="Filter and browse household expense records"
      side={
        <span className="count-pill">
          {`${visible.length} record${visible.length === 1 ? "" : "s"} · ${money(visibleTotal)}`}
        </span>
      }
      open={open}
      onToggle={onToggle}
      sectionRef={sectionRef}
    >
      <div className="filters" aria-label="Expense filters">
        <div className="filter-field">
          <label htmlFor="fromFilter">From</label>
          <input
            id="fromFilter"
            type="date"
            aria-label="From date"
            value={from}
            onChange={(e) => update("from", e.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="toFilter">To</label>
          <input
            id="toFilter"
            type="date"
            aria-label="To date"
            value={to}
            onChange={(e) => update("to", e.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="categoryFilter">Category</label>
          <select
            id="categoryFilter"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => update("category", e.target.value)}
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="memberFilter">Member</label>
          <select
            id="memberFilter"
            aria-label="Filter by member"
            value={member}
            onChange={(e) => update("member", e.target.value)}
          >
            <option value="all">All members &amp; General</option>
            <option value="general">General (whole family)</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="filters-actions">
        <button
          className="secondary btn-small"
          type="button"
          onClick={onResetFilters}
        >
          Reset filters
        </button>
      </div>

      <div className="list-wrap">
        {visible.length ? (
          visible.map((e) => (
            <article className="expense-row" key={e.id}>
              <div className="expense-main">
                <div className="expense-title">{e.description}</div>
                <div className="expense-meta">
                  <span className="meta-pill">{e.category}</span>For:{" "}
                  {e.members?.name || "General"} · {e.date}
                </div>
              </div>
              <div className="amount-tools">
                <strong>{money(e.amount)}</strong>
                <button
                  className="danger smallbtn"
                  type="button"
                  onClick={() => onDeleteExpense(e.id)}
                  title="Delete expense"
                  aria-label="Delete expense"
                >
                  ×
                </button>
              </div>
            </article>
          ))
        ) : (
          <p className="empty-state">{emptyText}</p>
        )}
      </div>
    </Section>
  );
}
