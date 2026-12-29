import { addDays, money, startOfWeek, today } from "../lib/constants.js";
import Section from "./Section.jsx";

export default function OverviewSection({ expenses, open, onToggle, onRefresh }) {
  const now = today();
  const weekStart = startOfWeek(now);
  const nextWeek = addDays(weekStart, 7);
  const yearStart = now.slice(0, 4) + "-01-01";
  const nextYear = Number(now.slice(0, 4)) + 1 + "-01-01";

  const total = (arr) => arr.reduce((s, x) => s + Number(x.amount), 0);
  const inRange = (date, start, end) => date >= start && date < end;

  const todayTotal = total(expenses.filter((e) => e.date === now));
  const weekTotal = total(expenses.filter((e) => inRange(e.date, weekStart, nextWeek)));
  const monthTotal = total(expenses.filter((e) => e.date.startsWith(now.slice(0, 7))));
  const yearSum = total(expenses.filter((e) => inRange(e.date, yearStart, nextYear)));
  const yearDaysElapsed =
    Math.floor(
      (new Date(now + "T12:00:00") - new Date(yearStart + "T12:00:00")) / 86400000
    ) + 1;
  const dailyAvgTotal = yearDaysElapsed > 0 ? yearSum / yearDaysElapsed : 0;

  const todayLabel = new Date().toLocaleDateString("en-BD", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <Section
      title="Expense overview"
      subtitle={todayLabel}
      open={open}
      onToggle={onToggle}
    >
      <div className="section-toolbar">
        <span className="muted">Overall totals across all household expenses</span>
        <button className="secondary btn-small" type="button" onClick={onRefresh}>
          Refresh
        </button>
      </div>
      <div className="grid analytics-grid" aria-label="Expense totals">
        <div className="stat">
          <div className="stat-label">
            <span className="dot" aria-hidden="true" />
            <small>Today</small>
          </div>
          <strong>{money(todayTotal)}</strong>
          <div className="stat-note">Spent today</div>
        </div>
        <div className="stat">
          <div className="stat-label">
            <span className="dot" aria-hidden="true" />
            <small>This Week</small>
          </div>
          <strong>{money(weekTotal)}</strong>
          <div className="stat-note">Monday to Sunday</div>
        </div>
        <div className="stat">
          <div className="stat-label">
            <span className="dot" aria-hidden="true" />
            <small>This Month</small>
          </div>
          <strong>{money(monthTotal)}</strong>
          <div className="stat-note">Current calendar month</div>
        </div>
        <div className="stat">
          <div className="stat-label">
            <span className="dot" aria-hidden="true" />
            <small>This Year</small>
          </div>
          <strong>{money(yearSum)}</strong>
          <div className="stat-note">Current calendar year</div>
        </div>
        <div className="stat">
          <div className="stat-label">
            <span className="dot" aria-hidden="true" />
            <small>Average</small>
          </div>
          <strong>{money(dailyAvgTotal)}</strong>
          <div className="stat-note">Per day this year</div>
        </div>
      </div>
    </Section>
  );
}
