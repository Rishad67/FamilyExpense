export default function Header({
  isLoggedIn,
  onLogout,
  trashView,
  trashCount,
  onToggleTrashView,
}) {
  return (
    <header className="top">
      <div className="top-inner">
        <div className="brand-wrap">
          <div className="brand-mark" aria-hidden="true">
            🌿
          </div>
          <div>
            <div className="brand">Family Expense Ledger</div>
            <div className="sub">Shared household expenses</div>
          </div>
        </div>
        {isLoggedIn && (
          <div className="top-actions">
            <button
              className={`icon-btn${trashView ? " active" : ""}`}
              type="button"
              onClick={onToggleTrashView}
              title={trashView ? "Back to expenses" : "Open trash"}
              aria-label={trashView ? "Back to expenses" : "Open trash"}
              aria-current={trashView ? "page" : undefined}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 6h18" />
                <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
              </svg>
              {trashCount > 0 && (
                <span className="icon-badge" aria-hidden="true">
                  {trashCount}
                </span>
              )}
            </button>
            <button className="secondary" type="button" onClick={onLogout}>
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
