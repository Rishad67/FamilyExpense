import { useCallback, useEffect, useRef, useState } from "react";
import { supabase, supabaseConfigured } from "./lib/supabase.js";
import { addDays, defaultFilters, today } from "./lib/constants.js";
import Header from "./components/Header.jsx";
import AuthView from "./components/AuthView.jsx";
import OverviewSection from "./components/OverviewSection.jsx";
import LedgerSection from "./components/LedgerSection.jsx";
import TrashPage from "./components/TrashPage.jsx";
import ExpenseFormSection from "./components/ExpenseFormSection.jsx";
import ManagePage from "./components/ManagePage.jsx";

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [trash, setTrash] = useState([]);
  const [descriptions, setDescriptions] = useState([]);
  // "home" (dashboard) or a separate page: "trash" / "manage"
  const [view, setView] = useState("home");
  const [filters, setFilters] = useState(defaultFilters);
  const [openSections, setOpenSections] = useState({
    overview: true,
    ledger: false,
    expense: false,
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

    // Trash keeps deleted items for 30 days; older entries are cleared here.
    // Non-fatal if the trash table does not exist yet (run the updated
    // schema.sql in Supabase).
    const retentionCutoff = new Date(Date.now() - 30 * 86400000).toISOString();
    await supabase.from("trash").delete().lt("deleted_at", retentionCutoff);
    const t = await supabase
      .from("trash")
      .select(
        "id,original_id,description,for_member_id,category,amount,date,deleted_at,members(name)"
      )
      .order("deleted_at", { ascending: false });
    setTrash(t.error ? [] : t.data || []);

    // Descriptions (dropdown choices per category). Non-fatal if the table
    // does not exist yet (run section 6 of the updated schema.sql).
    const d = await supabase
      .from("descriptions")
      .select("id,text,category")
      .order("category")
      .order("text");
    setDescriptions(d.error ? [] : d.data || []);
  }, []);

  // Load data on login; clear in-memory data and reset filters on logout.
  useEffect(() => {
    if (!isLoggedIn) {
      setMembers([]);
      setExpenses([]);
      setTrash([]);
      setDescriptions([]);
      setView("home");
      setFilters(defaultFilters());
      setOpenSections({
        overview: true,
        expense: true,
        ledger: false,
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
      member: "general",
      from: prev.from && minDate < prev.from ? minDate : prev.from,
      to: prev.to && maxDate > prev.to ? maxDate : prev.to,
    }));
    setOpenSections((prev) => ({ ...prev, ledger: true }));
    scrollLedgerRef.current = true;

    await loadData();
  }

  async function handleDeleteExpense(id) {
    const expense = expenses.find((e) => e.id === id);
    if (!expense) return;
    if (expense.date < addDays(today(), -30)) {
      notify("Expenses older than 30 days cannot be deleted.", true);
      return;
    }
    if (!window.confirm("Delete this expense? It will be kept in Trash for 30 days.")) return;
    try {
      // Copy to Trash first so a failed copy never loses the record.
      const { error: trashError } = await supabase.from("trash").insert({
        original_id: expense.id,
        description: expense.description,
        for_member_id: expense.for_member_id,
        category: expense.category,
        amount: expense.amount,
        date: expense.date,
        created_at: expense.created_at,
      });
      if (trashError) throw trashError;
      const { error } = await supabase.from("expenses").delete().eq("id", id);
      if (error) throw error;
      await loadData();
      notify("Expense deleted. Find it in Trash for the next 30 days.");
    } catch (err) {
      notify(err.message || "Could not delete expense.", true);
    }
  }

  async function handleRestoreExpense(trashId) {
    const item = trash.find((t) => t.id === trashId);
    if (!item) return;
    try {
      const row = {
        description: item.description,
        for_member_id: item.for_member_id,
        category: item.category,
        amount: item.amount,
        date: item.date,
        created_at: item.created_at,
      };
      if (item.original_id) row.id = item.original_id;
      const { error: restoreError } = await supabase.from("expenses").insert(row);
      if (restoreError) throw restoreError;
      const { error: removeError } = await supabase
        .from("trash")
        .delete()
        .eq("id", item.id);
      if (removeError) throw removeError;

      // Show the restored row in the ledger, widening the date filter if needed.
      setView("home");
      setFilters((prev) => ({
        ...prev,
        from: prev.from && item.date < prev.from ? item.date : prev.from,
        to: prev.to && item.date > prev.to ? item.date : prev.to,
      }));
      setOpenSections((prev) => ({ ...prev, ledger: true }));
      scrollLedgerRef.current = true;

      await loadData();
      notify("Expense restored.");
    } catch (err) {
      notify(err.message || "Could not restore expense.", true);
    }
  }

  async function handleAddMember(name) {
    const { error } = await supabase.from("members").insert({ name });
    if (error) throw error;
    await loadData();
  }

  async function handleDeleteMember(id) {
    if (!window.confirm("Delete this member? Their expenses will become All Members.")) return;
    try {
      const { error } = await supabase.from("members").delete().eq("id", id);
      if (error) throw error;
      await loadData();
      notify("Member deleted.");
    } catch (err) {
      notify(err.message || "Could not delete member.", true);
    }
  }

  async function handleAddDescription(text, category) {
    const { error } = await supabase
      .from("descriptions")
      .insert({ text, category });
    if (error) throw error;
    await loadData();
  }

  async function handleDeleteDescription(id) {
    if (!window.confirm("Delete this description?")) return;
    try {
      const { error } = await supabase.from("descriptions").delete().eq("id", id);
      if (error) throw error;
      await loadData();
      notify("Description deleted.");
    } catch (err) {
      notify(err.message || "Could not delete description.", true);
    }
  }

  return (
    <>
      <Header
        isLoggedIn={isLoggedIn}
        onLogout={handleLogout}
        view={view}
        trashCount={trash.length}
        onToggleView={(target) =>
          setView((v) => (v === target ? "home" : target))
        }
      />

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
        ) : view === "trash" ? (
          <TrashPage
            trash={trash}
            onRestore={handleRestoreExpense}
            onBack={() => setView("home")}
          />
        ) : view === "manage" ? (
          <ManagePage
            members={members}
            descriptions={descriptions}
            onAddMember={handleAddMember}
            onDeleteMember={handleDeleteMember}
            onAddDescription={handleAddDescription}
            onDeleteDescription={handleDeleteDescription}
            onNotify={notify}
            onBack={() => setView("home")}
          />
        ) : (
          <section>
            <div className="sections-stack">
              <OverviewSection
                expenses={expenses}
                open={openSections.overview}
                onToggle={() => toggleSection("overview")}
                onRefresh={handleRefresh}
              />
              <ExpenseFormSection
                members={members}
                descriptions={descriptions}
                onSaveExpenses={handleSaveExpenses}
                onNotify={notify}
                open={openSections.expense}
                onToggle={() => toggleSection("expense")}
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
