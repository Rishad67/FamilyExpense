import { money } from "../lib/constants.js";

export default function TrashPage({ trash, onRestore, onBack }) {
  return (
    <section className="panel trash-page" aria-label="Trash">
      <div className="page-head">
        <button
          className="secondary btn-small"
          type="button"
          onClick={onBack}
          aria-label="Back to expenses"
        >
          ‹ Back
        </button>
        <h2>Trash</h2>
        {trash.length > 0 && (
          <span className="count-pill">
            {`${trash.length} item${trash.length === 1 ? "" : "s"}`}
          </span>
        )}
        <span className="muted page-sub">Kept for 30 days after deletion</span>
      </div>

      <div className="list-wrap">
        {trash.length ? (
          trash.map((t) => (
            <article className="expense-row" key={t.id}>
              <div className="expense-main">
                <div className="expense-title">{t.description}</div>
                <div className="expense-meta">
                  <span className="meta-pill">{t.category}</span>
                  <span className="meta-pill meta-member">
                    {t.members?.name || "All Members"}
                  </span>
                  <span className="meta-pill meta-date">{t.date}</span>
                  · Deleted {t.deleted_at ? t.deleted_at.slice(0, 10) : ""}
                </div>
              </div>
              <div className="amount-tools">
                <strong>{money(t.amount)}</strong>
                <button
                  className="secondary btn-small"
                  type="button"
                  onClick={() => onRestore(t.id)}
                  title="Restore expense"
                  aria-label="Restore expense"
                >
                  Restore
                </button>
              </div>
            </article>
          ))
        ) : (
          <p className="empty-state">Trash is empty.</p>
        )}
      </div>
    </section>
  );
}
