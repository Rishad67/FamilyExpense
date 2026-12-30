export const CATEGORIES = [
  "Personal",
  "Food & groceries",
  "Housing",
  "Utilities",
  "Transport",
  "Medical",
  "Education",
  "Shopping",
  "Asset",
  "Donation",
];

export const money = (n) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(Number(n || 0));

export const today = () => new Date().toLocaleDateString("en-CA");

export function startOfWeek(date) {
  const d = new Date(date + "T12:00:00");
  const day = (d.getDay() + 6) % 7; // Monday is the first day of the week.
  d.setDate(d.getDate() - day);
  return d.toLocaleDateString("en-CA");
}

export function addDays(date, days) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}

export const defaultFilters = () => {
  const now = today();
  return { from: addDays(now, -10), to: now, category: "all", member: "general" };
};

export const defaultExpenseForm = () => ({
  description: "",
  forMember: "",
  category: CATEGORIES[0],
  amount: "",
  expenseDate: today(),
});
