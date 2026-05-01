export function fmt(amount) {
  return "₵" + new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount ?? 0);
}

export function fmtDate(dateStr) {
  if (!dateStr) return "";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(dateStr));
}

export const DEFAULT_CATEGORIES = [
  { id: "Food",           icon: "food" },
  { id: "Transport",      icon: "transport" },
  { id: "Housing",        icon: "housing" },
  { id: "Utilities",      icon: "utilities" },
  { id: "Entertainment",  icon: "entertainment" },
  { id: "Shopping",       icon: "shopping" },
  { id: "Healthcare",     icon: "healthcare" },
  { id: "Education",      icon: "education" },
  { id: "Personal Care",  icon: "uncategorized" },
  { id: "Gifts",          icon: "gifts" },
  { id: "Travel",         icon: "travel" },
  { id: "Uncategorized",  icon: "uncategorized" },
];
