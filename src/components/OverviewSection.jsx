import { money, today } from "../lib/constants.js";
import Section from "./Section.jsx";

export default function OverviewSection({ expenses, open, onToggle, onRefresh }) {
  const now = today();
  const yearStart = now.slice(0, 4) + "-01-01";
  const nextYear = Number(now.slice(0, 4)) + 1 + "-01-01";

  const total = (arr) => arr.reduce((s, x) => s + Number(x.amount), 0);
  const inRange = (date, start, end) => date >= start && date < end;

  const todayTotal = total(expenses.filter((e) => e.date === now));
  const monthTotal = total(expenses.filter((e) => e.date.startsWith(now.slice(0, 7))));
  const yearSum = total(expenses.filter((e) => inRange(e.date, yearStart, nextYear)));
  const allTimeTotal = total(expenses);
  const yearDaysElapsed =
    Math.floor(
      (new Date(now + "T12:00:00") - new Date(yearStart + "T12:00:00")) / 86400000
    ) + 1;
  const yearMonthsElapsed = new Date(now + "T12:00:00").getMonth() + 1;
  const recordedYears = new Set(
    expenses.map((e) => (e.date ? e.date.slice(0, 4) : "")).filter(Boolean)
  ).size;
  const dailyAvg = yearDaysElapsed > 0 ? yearSum / yearDaysElapsed : 0;
  const monthlyAvg = yearMonthsElapsed > 0 ? yearSum / yearMonthsElapsed : 0;
  const yearlyAvg = recordedYears > 0 ? allTimeTotal / recordedYears : 0;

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
      side={
        <button
          className="secondary btn-small"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRefresh();
          }}
        >
          Refresh
        </button>
      }
      open={open}
      onToggle={onToggle}
    >
      <div className="analytics-groups">
        <div className="stat-group">
          <h3 className="stat-group-title">Totals</h3>
          <div className="grid analytics-grid" aria-label="Expense totals">
            <div className="stat">
              <div className="stat-label">
                <span className="dot" aria-hidden="true" />
                <small>Today</small>
              </div>
              <strong>{money(todayTotal)}</strong>
            </div>
            <div className="stat">
              <div className="stat-label">
                <span className="dot" aria-hidden="true" />
                <small>This Month</small>
              </div>
              <strong>{money(monthTotal)}</strong>
            </div>
            <div className="stat">
              <div className="stat-label">
                <span className="dot" aria-hidden="true" />
                <small>This Year</small>
              </div>
              <strong>{money(yearSum)}</strong>
            </div>
          </div>
        </div>

        <div className="stat-group">
          <h3 className="stat-group-title">Averages</h3>
          <div className="grid analytics-grid" aria-label="Expense averages">
            <div className="stat" title="This year total divided by days elapsed this year">
              <div className="stat-label">
                <span className="dot" aria-hidden="true" />
                <small>Daily</small>
              </div>
              <strong>{money(dailyAvg)}</strong>
            </div>
            <div className="stat" title="This year total divided by months elapsed this year">
              <div className="stat-label">
                <span className="dot" aria-hidden="true" />
                <small>Monthly</small>
              </div>
              <strong>{money(monthlyAvg)}</strong>
            </div>
            <div className="stat" title="All-time total divided by years with recorded expenses">
              <div className="stat-label">
                <span className="dot" aria-hidden="true" />
                <small>Yearly</small>
              </div>
              <strong>{money(yearlyAvg)}</strong>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
