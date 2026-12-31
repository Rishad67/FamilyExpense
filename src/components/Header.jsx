export default function Header({
  isLoggedIn,
  onLogout,
  view,
  trashCount,
  onToggleView,
  onNavigateHome,
}) {
  return (
    <header className="top">
      <div className="top-inner">
        <button
          className="brand-wrap brand-home"
          type="button"
          onClick={onNavigateHome}
          title="Go to home"
          aria-label="Go to home"
        >
          <span className="brand-mark" aria-hidden="true">
            🌿
          </span>
          <span>
            <span className="brand">Family Expense Ledger</span>
            <span className="sub">Shared household expenses</span>
          </span>
        </button>
        {isLoggedIn && (
          <div className="top-actions">
            <button
              className={`icon-btn${view === "trash" ? " active" : ""}`}
              type="button"
              onClick={() => onToggleView("trash")}
              title={view === "trash" ? "Back to expenses" : "Open trash"}
              aria-label={view === "trash" ? "Back to expenses" : "Open trash"}
              aria-current={view === "trash" ? "page" : undefined}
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
            <button
              className={`icon-btn${view === "manage" ? " active" : ""}`}
              type="button"
              onClick={() => onToggleView("manage")}
              title={view === "manage" ? "Back to expenses" : "Manage members and descriptions"}
              aria-label={view === "manage" ? "Back to expenses" : "Manage members and descriptions"}
              aria-current={view === "manage" ? "page" : undefined}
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
                <line x1="21" x2="14" y1="4" y2="4" />
                <line x1="10" x2="3" y1="4" y2="4" />
                <line x1="21" x2="12" y1="12" y2="12" />
                <line x1="8" x2="3" y1="12" y2="12" />
                <line x1="21" x2="16" y1="20" y2="20" />
                <line x1="12" x2="3" y1="20" y2="20" />
                <line x1="14" x2="14" y1="2" y2="6" />
                <line x1="8" x2="8" y1="10" y2="14" />
                <line x1="16" x2="16" y1="18" y2="22" />
              </svg>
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
