import { useEffect, useState } from "react";
import { addDays, CATEGORIES, money, today } from "../lib/constants.js";
import Section from "./Section.jsx";

const PAGE_SIZE = 20;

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

  // Member filter: "general" (All Members) shows every expense; otherwise only that member's.
  const visible = expenses.filter(
    (e) =>
      (!from || e.date >= from) &&
      (!to || e.date <= to) &&
      (category === "all" || e.category === category) &&
      (member === "general" || e.for_member_id === member)
  );

  const visibleTotal = visible.reduce((s, x) => s + Number(x.amount), 0);
  const emptyText = invalidRange
    ? "From date must be on or before To date."
    : "No expenses found for these filters.";

  const [page, setPage] = useState(1);
  // Any filter change starts again from the first page of results.
  useEffect(() => setPage(1), [from, to, category, member]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  // Clamp in case deletions or refreshes shrink the result set below the current page.
  const currentPage = Math.min(page, totalPages);
  const pageItems = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const update = (key, value) => onFiltersChange({ ...filters, [key]: value });

  // Only expenses dated within the last 30 days may be deleted.
  const deletableFrom = addDays(today(), -30);

  return (
    <Section
      title="Expense ledger"
      side={
        <>
          <span className="count-pill">
            {`${visible.length} record${visible.length === 1 ? "" : "s"}`}
          </span>
          <span
            className="count-pill total-pill"
            title={`Sum of all ${visible.length} matching entries across all pages`}
          >
            {`Total ${money(visibleTotal)}`}
          </span>
        </>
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
            <option value="all">All Categories</option>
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
            <option value="general">All Members</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
        <button
          className="secondary filter-reset-btn"
          type="button"
          onClick={onResetFilters}
        >
          Reset filters
        </button>
      </div>

      <div className="list-wrap">
        {visible.length ? (
          pageItems.map((e) => (
            <article className="expense-row" key={e.id}>
              <div className="expense-main">
                <div className="expense-title">{e.description}</div>
                <div className="expense-meta">
                  <span className="meta-pill">{e.category}</span>
                  <span className="meta-pill meta-member">
                    {e.members?.name || "All Members"}
                  </span>
                  <span className="meta-pill meta-date">{e.date}</span>
                </div>
              </div>
              <div className="amount-tools">
                <strong>{money(e.amount)}</strong>
                <button
                  className="danger smallbtn"
                  type="button"
                  disabled={e.date < deletableFrom}
                  onClick={() => onDeleteExpense(e.id)}
                  title={
                    e.date < deletableFrom
                      ? "Only expenses from the last 30 days can be deleted"
                      : "Delete expense"
                  }
                  aria-label={
                    e.date < deletableFrom
                      ? "Delete unavailable for expenses older than 30 days"
                      : "Delete expense"
                  }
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

      {totalPages > 1 && (
        <nav className="pager" aria-label="Expense list pages">
          <button
            className="secondary btn-small"
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </button>
          <span className="pager-info" aria-current="page">
            Page {currentPage} of {totalPages}
          </span>
          <button
            className="secondary btn-small"
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </Section>
  );
}
