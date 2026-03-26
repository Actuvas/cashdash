import type { Category } from "./types";

export const APP_NAME = "CashDash";
export const APP_TAGLINE = "Your money, zero mystery.";

export const CATEGORY_CONFIG: Record<
  Category,
  { label: string; icon: string; color: string; bgColor: string }
> = {
  housing: {
    label: "Housing",
    icon: "Home",
    color: "#7C3AED",
    bgColor: "bg-purple-500/10",
  },
  transportation: {
    label: "Transport",
    icon: "Car",
    color: "#3B82F6",
    bgColor: "bg-blue-500/10",
  },
  food: {
    label: "Food & Dining",
    icon: "UtensilsCrossed",
    color: "#F59E0B",
    bgColor: "bg-amber-500/10",
  },
  utilities: {
    label: "Utilities",
    icon: "Zap",
    color: "#EAB308",
    bgColor: "bg-yellow-500/10",
  },
  insurance: {
    label: "Insurance",
    icon: "Shield",
    color: "#06B6D4",
    bgColor: "bg-cyan-500/10",
  },
  healthcare: {
    label: "Healthcare",
    icon: "Heart",
    color: "#EC4899",
    bgColor: "bg-pink-500/10",
  },
  savings: {
    label: "Savings",
    icon: "PiggyBank",
    color: "#10B981",
    bgColor: "bg-emerald-500/10",
  },
  debt: {
    label: "Debt Payments",
    icon: "CreditCard",
    color: "#EF4444",
    bgColor: "bg-red-500/10",
  },
  personal: {
    label: "Personal",
    icon: "User",
    color: "#8B5CF6",
    bgColor: "bg-violet-500/10",
  },
  entertainment: {
    label: "Entertainment",
    icon: "Gamepad2",
    color: "#F97316",
    bgColor: "bg-orange-500/10",
  },
  education: {
    label: "Education",
    icon: "GraduationCap",
    color: "#14B8A6",
    bgColor: "bg-teal-500/10",
  },
  gifts: {
    label: "Gifts",
    icon: "Gift",
    color: "#D946EF",
    bgColor: "bg-fuchsia-500/10",
  },
  income: {
    label: "Income",
    icon: "DollarSign",
    color: "#22C55E",
    bgColor: "bg-green-500/10",
  },
  investment: {
    label: "Investments",
    icon: "TrendingUp",
    color: "#6366F1",
    bgColor: "bg-indigo-500/10",
  },
  subscriptions: {
    label: "Subscriptions",
    icon: "RefreshCw",
    color: "#A855F7",
    bgColor: "bg-purple-400/10",
  },
  travel: {
    label: "Travel",
    icon: "Plane",
    color: "#0EA5E9",
    bgColor: "bg-sky-500/10",
  },
  shopping: {
    label: "Shopping",
    icon: "ShoppingBag",
    color: "#E11D48",
    bgColor: "bg-rose-500/10",
  },
  other: {
    label: "Other",
    icon: "MoreHorizontal",
    color: "#64748B",
    bgColor: "bg-slate-500/10",
  },
};

export const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  checking: "Checking",
  savings: "Savings",
  credit: "Credit Card",
  investment: "Investment",
  cash: "Cash",
  loan: "Loan",
};

export const HEALTH_SCORE_RANGES = [
  { min: 80, max: 100, label: "Excellent", color: "#10B981", emoji: "fire" },
  { min: 60, max: 79, label: "Good", color: "#22C55E", emoji: "thumbsup" },
  { min: 40, max: 59, label: "Fair", color: "#F59E0B", emoji: "warning" },
  { min: 20, max: 39, label: "Needs Work", color: "#F97316", emoji: "muscle" },
  { min: 0, max: 19, label: "Critical", color: "#EF4444", emoji: "alert" },
];

export const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/transactions", label: "Transactions", icon: "ArrowLeftRight" },
  { href: "/budgets", label: "Budgets", icon: "PieChart" },
  { href: "/subscriptions", label: "Subscriptions", icon: "RefreshCw" },
  { href: "/analytics", label: "Analytics", icon: "BarChart3" },
  { href: "/goals", label: "Goals", icon: "Target" },
  { href: "/debt", label: "Debt Tracker", icon: "TrendingDown" },
  { href: "/cashflow", label: "Cash Flow", icon: "Activity" },
  { href: "/settings", label: "Settings", icon: "Settings" },
];

export const CHART_COLORS = [
  "#7C3AED",
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#06B6D4",
  "#F97316",
  "#8B5CF6",
  "#14B8A6",
  "#D946EF",
  "#6366F1",
  "#E11D48",
  "#0EA5E9",
  "#22C55E",
  "#EAB308",
  "#A855F7",
  "#64748B",
];
