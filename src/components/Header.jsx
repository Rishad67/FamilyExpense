export default function Header({ isLoggedIn, onLogout }) {
  return (
    <header className="top">
      <div className="top-inner">
        <div className="brand-wrap">
          <div className="brand-mark" aria-hidden="true">
            🌿
          </div>
          <div>
            <div className="brand">Family Expense Ledger</div>
            <div className="sub">A simple shared household expense record</div>
          </div>
        </div>
        {isLoggedIn && (
          <button
            className="secondary"
            type="button"
            onClick={onLogout}
          >
            Sign out
          </button>
        )}
      </div>
    </header>
  );
}
