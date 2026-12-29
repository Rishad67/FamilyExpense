import { useCallback, useEffect, useRef, useState } from "react";
import { supabase, supabaseConfigured } from "./lib/supabase.js";
import { defaultFilters } from "./lib/constants.js";
import Header from "./components/Header.jsx";
import AuthView from "./components/AuthView.jsx";
import OverviewSection from "./components/OverviewSection.jsx";
import LedgerSection from "./components/LedgerSection.jsx";
import ExpenseFormSection from "./components/ExpenseFormSection.jsx";
import AddMemberSection from "./components/AddMemberSection.jsx";

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [filters, setFilters] = useState(defaultFilters);
  const [openSections, setOpenSections] = useState({
    overview: true,
    ledger: false,
    expense: false,
    member: false,
  });
  const [toast, setToast] = useState(null);

  const toastTimerRef = useRef(null);
  const ledgerRef = useRef(null);
  const scrollLedgerRef = useRef(false);

  const notify = useCallback((text, error = false) => {
    setToast({ text, error });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  // Auth session bootstrap + subscription.
  useEffect(() => {
    if (!supabaseConfigured || !supabase) {
      setAuthReady(true);
      setIsLoggedIn(false);
      return;
    }

    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setIsLoggedIn(Boolean(data.session));
        setAuthReady(true);
      })
      .catch(() => {
        if (!active) return;
        setIsLoggedIn(false);
        setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setIsLoggedIn(Boolean(session));
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const loadData = useCallback(async () => {
    if (!supabase) throw new Error("Supabase is not configured.");
    const [m, e] = await Promise.all([
      supabase.from("members").select("id,name").order("name"),
      supabase
        .from("expenses")
        .select("id,description,for_member_id,category,amount,date,members(name)")
        .order("date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1000),
    ]);
    if (m.error) throw m.error;
    if (e.error) throw e.error;
    setMembers(m.data || []);
    setExpenses(e.data || []);
  }, []);

  // Load data on login; clear in-memory data and reset filters on logout.
  useEffect(() => {
    if (!isLoggedIn) {
      setMembers([]);
      setExpenses([]);
      setFilters(defaultFilters());
      setOpenSections({
        overview: true,
        ledger: false,
        expense: false,
        member: false,
      });
      return;
    }
    loadData().catch((err) => notify(err.message || "Could not load data.", true));
  }, [isLoggedIn, loadData, notify]);

  // Re-fetch data when returning to the tab so updates from family members appear automatically.
  useEffect(() => {
    if (!isLoggedIn) return;
    let lastAutoRefresh = 0;
    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      const nowTs = Date.now();
      if (nowTs - lastAutoRefresh < 5000) return;
      lastAutoRefresh = nowTs;
      loadData().catch(() => {
        // Keep existing data if offline or a transient refresh fails.
      });
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [isLoggedIn, loadData]);

  // Scroll to the ledger after React has committed the open section and new rows.
  useEffect(() => {
    if (!scrollLedgerRef.current) return;
    scrollLedgerRef.current = false;
    ledgerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  function toggleSection(key) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleSignIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  async function handleRefresh() {
    try {
      await loadData();
      notify("Records refreshed.");
    } catch (err) {
      notify(err.message || "Could not refresh records.", true);
    }
  }

  async function handleSaveExpenses(rows) {
    const { error } = await supabase.from("expenses").insert(rows);
    if (error) throw error;

    const dates = rows.map((r) => r.date).sort();
    const minDate = dates[0];
    const maxDate = dates[dates.length - 1];

    // Show the saved rows in the ledger without leaving a narrow category/member filter active.
    setFilters((prev) => ({
      ...prev,
      category: "all",
      member: "all",
      from: prev.from && minDate < prev.from ? minDate : prev.from,
      to: prev.to && maxDate > prev.to ? maxDate : prev.to,
    }));
    setOpenSections((prev) => ({ ...prev, ledger: true }));
    scrollLedgerRef.current = true;

    await loadData();
  }

  async function handleDeleteExpense(id) {
    if (!window.confirm("Delete this expense?")) return;
    try {
      const { error } = await supabase.from("expenses").delete().eq("id", id);
      if (error) throw error;
      await loadData();
      notify("Expense deleted.");
    } catch (err) {
      notify(err.message || "Could not delete expense.", true);
    }
  }

  async function handleAddMember(name) {
    const { error } = await supabase.from("members").insert({ name });
    if (error) throw error;
    await loadData();
  }

  return (
    <>
      <Header isLoggedIn={isLoggedIn} onLogout={handleLogout} />

      <main>
        {!supabaseConfigured && (
          <section className="notice">
            Setup required: configure Supabase credentials in .env (see .env.example)
            or src/lib/supabase.js and run schema.sql in Supabase SQL Editor.
          </section>
        )}

        {!authReady ? (
          <section className="panel auth-wrap">
            <p className="muted">Checking session…</p>
          </section>
        ) : !isLoggedIn ? (
          <AuthView configured={supabaseConfigured} onSignIn={handleSignIn} />
        ) : (
          <section>
            <div className="sections-stack">
              <OverviewSection
                expenses={expenses}
                open={openSections.overview}
                onToggle={() => toggleSection("overview")}
                onRefresh={handleRefresh}
              />
              <LedgerSection
                expenses={expenses}
                members={members}
                filters={filters}
                onFiltersChange={setFilters}
                onResetFilters={() => setFilters(defaultFilters())}
                onDeleteExpense={handleDeleteExpense}
                open={openSections.ledger}
                onToggle={() => toggleSection("ledger")}
                sectionRef={ledgerRef}
              />
              <ExpenseFormSection
                members={members}
                onSaveExpenses={handleSaveExpenses}
                onNotify={notify}
                open={openSections.expense}
                onToggle={() => toggleSection("expense")}
              />
              <AddMemberSection
                members={members}
                onAddMember={handleAddMember}
                onNotify={notify}
                open={openSections.member}
                onToggle={() => toggleSection("member")}
              />
            </div>
            <div className="footer">
              Family Expense Ledger · BDT (৳) · Shared household records
            </div>
          </section>
        )}
      </main>

      {toast && (
        <div
          className={`toast show${toast.error ? " error" : ""}`}
          role="status"
          aria-live="polite"
        >
          {toast.text}
        </div>
      )}
    </>
  );
}
