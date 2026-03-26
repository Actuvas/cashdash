"use client";

import { useCashDashStore } from "@/lib/store";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";
import { MONTHLY_HISTORY } from "@/lib/mock-data";
import { CATEGORY_CONFIG, CHART_COLORS } from "@/lib/constants";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { Transaction } from "@/lib/types";
import { useState, useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  Legend,
  ComposedChart,
} from "recharts";
import {
  Activity,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Wallet,
  Calendar,
  ArrowRight,
  Shield,
  AlertTriangle,
  Zap,
} from "lucide-react";

// ─── Color constants ──────────────────────────────────────────────────────────

const C_INCOME = "#10B981";
const C_EXPENSE = "#F43F5E";
const C_NET = "#7C3AED";
const C_PROJECTED = "#3B82F6";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function toYMD(d: Date): string {
  return d.toISOString().split("T")[0];
}

function shortDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

// ─── Custom tooltip ───────────────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-surface p-3 shadow-2xl min-w-[160px]">
      <p className="text-xs font-semibold text-muted-foreground mb-2">{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center justify-between gap-4 text-xs">
          <span style={{ color: p.color ?? p.fill }} className="font-medium">
            {p.name}
          </span>
          <span className="font-semibold text-foreground">
            {formatCurrency(Math.abs(p.value ?? 0))}
          </span>
        </div>
      ))}
    </div>
  );
};

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({
  title,
  subtitle,
  icon,
  badge,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {icon && (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {icon}
          </div>
        )}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted-foreground/70">{subtitle}</p>
          )}
        </div>
      </div>
      {badge}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function CashFlowPage() {
  const transactions = useCashDashStore((s) => s.transactions);
  const accounts = useCashDashStore((s) => s.accounts);
  const budgets = useCashDashStore((s) => s.budgets);
  const subscriptions = useCashDashStore((s) => s.subscriptions);
  const goals = useCashDashStore((s) => s.goals);
  const debts = useCashDashStore((s) => s.debts);

  const [forecastDays, setForecastDays] = useState<30 | 60 | 90>(30);

  // ── Base date anchored to mock data "today" ──────────────────────────────
  const today = useMemo(() => new Date("2026-03-26"), []);
  const todayStr = toYMD(today);

  // ── Checking balance ────────────────────────────────────────────────────
  const checkingBalance = useMemo(
    () =>
      accounts
        .filter((a) => a.type === "checking")
        .reduce((s, a) => s + a.balance, 0),
    [accounts]
  );

  // ── Liquid assets (checking + savings + cash) ───────────────────────────
  const liquidAssets = useMemo(
    () =>
      accounts
        .filter((a) => a.type === "checking" || a.type === "savings" || a.type === "cash")
        .reduce((s, a) => s + a.balance, 0),
    [accounts]
  );

  // ── Current month transactions ───────────────────────────────────────────
  const currentMonthTxns = useMemo(() => {
    const y = today.getFullYear();
    const m = today.getMonth();
    return transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getFullYear() === y && d.getMonth() === m;
    });
  }, [transactions, today]);

  // ── Monthly income & expenses from history ───────────────────────────────
  const avgMonthlyExpenses = useMemo(() => {
    const total = MONTHLY_HISTORY.reduce((s, h) => s + h.expenses, 0);
    return total / MONTHLY_HISTORY.length;
  }, []);

  const avgMonthlyIncome = useMemo(() => {
    const total = MONTHLY_HISTORY.reduce((s, h) => s + h.income, 0);
    return total / MONTHLY_HISTORY.length;
  }, []);

  const avgDailySpend = useMemo(() => avgMonthlyExpenses / 30, [avgMonthlyExpenses]);

  // ── Upcoming bills this month (remaining days) ───────────────────────────
  const monthEnd = useMemo(() => {
    return new Date(today.getFullYear(), today.getMonth() + 1, 0);
  }, [today]);

  const daysRemaining = useMemo(
    () => daysBetween(today, monthEnd) + 1,
    [today, monthEnd]
  );

  // Recurring transactions that bill monthly, not yet seen this month
  const upcomingRecurring = useMemo(() => {
    const recurringThisMonth = currentMonthTxns.filter((t) => t.isRecurring);
    const seenDescriptions = new Set(recurringThisMonth.map((t) => t.description.toLowerCase()));

    // find all recurring from history that haven't hit this month yet
    const historicRecurring = transactions.filter(
      (t) =>
        t.isRecurring &&
        t.type === "expense" &&
        !seenDescriptions.has(t.description.toLowerCase()) &&
        new Date(t.date) < today
    );

    // deduplicate by description
    const seen = new Set<string>();
    return historicRecurring.filter((t) => {
      const key = t.description.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [transactions, currentMonthTxns, today]);

  const upcomingBillsTotal = useMemo(
    () => upcomingRecurring.reduce((s, t) => s + Math.abs(t.amount), 0),
    [upcomingRecurring]
  );

  // Active subscriptions billing this month
  const activeSubsThisMonth = useMemo(
    () =>
      subscriptions.filter((s) => {
        if (s.status !== "active") return false;
        const next = new Date(s.nextBillDate);
        // bills within 30 days = relevant
        return daysBetween(today, next) <= 30 && next >= today;
      }),
    [subscriptions, today]
  );

  const subsTotal = useMemo(
    () => activeSubsThisMonth.reduce((s, sub) => s + sub.amount, 0),
    [activeSubsThisMonth]
  );

  // Budget remaining (unspent budget amounts)
  const budgetRemaining = useMemo(
    () =>
      budgets.reduce((s, b) => s + Math.max(0, b.allocated - b.spent), 0),
    [budgets]
  );

  // ── Safe to Spend ────────────────────────────────────────────────────────
  const safeToSpend = useMemo(
    () => checkingBalance - upcomingBillsTotal - subsTotal,
    [checkingBalance, upcomingBillsTotal, subsTotal]
  );

  const safePerDay = useMemo(
    () => (daysRemaining > 0 ? safeToSpend / daysRemaining : 0),
    [safeToSpend, daysRemaining]
  );

  const safeStatus: "healthy" | "tight" | "danger" = useMemo(() => {
    if (safeToSpend > 500) return "healthy";
    if (safeToSpend >= 100) return "tight";
    return "danger";
  }, [safeToSpend]);

  const safeStatusColor =
    safeStatus === "healthy" ? C_INCOME : safeStatus === "tight" ? "#F59E0B" : C_EXPENSE;

  // ── 30-day waterfall / projection data ──────────────────────────────────
  const waterfallData = useMemo(() => {
    const data: {
      label: string;
      date: string;
      income: number;
      expense: number;
      balance: number;
      projected: boolean;
    }[] = [];

    let runningBalance = checkingBalance;

    // Build a map of actual past transactions by date
    const pastByDate = new Map<string, { income: number; expense: number }>();
    transactions.forEach((t) => {
      const dStr = t.date;
      if (!pastByDate.has(dStr)) pastByDate.set(dStr, { income: 0, expense: 0 });
      const entry = pastByDate.get(dStr)!;
      if (t.type === "income") entry.income += t.amount;
      else if (t.type === "expense") entry.expense += Math.abs(t.amount);
    });

    // Build subscription lookup: date string -> amount
    const subByDate = new Map<string, number>();
    activeSubsThisMonth.forEach((sub) => {
      const d = sub.nextBillDate.split("T")[0];
      subByDate.set(d, (subByDate.get(d) ?? 0) + sub.amount);
    });

    for (let i = 0; i < forecastDays; i++) {
      const dayDate = addDays(today, i - 5); // show 5 days of past context
      if (i === 0) {
        // reset to current balance at start
        runningBalance = checkingBalance;
      }
      const dStr = toYMD(dayDate);
      const isPast = dStr < todayStr;
      const isToday = dStr === todayStr;
      const isProjected = !isPast && !isToday;

      let income = 0;
      let expense = 0;

      if (isPast || isToday) {
        const actual = pastByDate.get(dStr);
        if (actual) {
          income = actual.income;
          expense = actual.expense;
        }
      } else {
        // Projected: subscriptions on that day + average daily spend
        const subAmt = subByDate.get(dStr) ?? 0;
        expense = avgDailySpend + subAmt;

        // Biweekly paycheck projection (every 14 days from last known income)
        // Last paycheck was 2026-03-26 (tx-1), project +14 days = April 9
        const lastPaycheck = new Date("2026-03-26");
        const daysSinceLastPay = daysBetween(lastPaycheck, dayDate);
        if (daysSinceLastPay > 0 && daysSinceLastPay % 14 === 0) {
          income = 4250; // biweekly paycheck
        }
      }

      runningBalance = runningBalance + income - expense;

      data.push({
        label: shortDate(dayDate),
        date: dStr,
        income,
        expense,
        balance: Math.round(runningBalance * 100) / 100,
        projected: isProjected,
      });
    }

    return data;
  }, [
    transactions,
    activeSubsThisMonth,
    checkingBalance,
    avgDailySpend,
    today,
    todayStr,
    forecastDays,
  ]);

  // ── Monthly trend with savings rate ─────────────────────────────────────
  const trendData = useMemo(() =>
    MONTHLY_HISTORY.map((h) => ({
      ...h,
      net: h.income - h.expenses,
      savingsRate: Math.round(((h.income - h.expenses) / h.income) * 100),
    })),
  []);

  // ── Upcoming expenses list (next 30 days) ────────────────────────────────
  const upcomingExpenses = useMemo(() => {
    const items: {
      id: string;
      label: string;
      amount: number;
      date: string;
      confidence: "confirmed" | "estimated";
      category: string;
    }[] = [];

    // Active subscriptions
    activeSubsThisMonth.forEach((sub) => {
      items.push({
        id: sub.id,
        label: sub.name,
        amount: sub.amount,
        date: sub.nextBillDate,
        confidence: "confirmed",
        category: sub.category,
      });
    });

    // Recurring transactions from history not yet billed
    upcomingRecurring.forEach((t) => {
      // Estimate they'll bill in the next 7-20 days
      const estimatedDate = addDays(today, 5 + Math.floor(Math.random() * 15));
      items.push({
        id: t.id + "-upcoming",
        label: t.description,
        amount: Math.abs(t.amount),
        date: toYMD(estimatedDate),
        confidence: "confirmed",
        category: t.category,
      });
    });

    // Estimated variable spending buckets
    const variableItems = [
      { label: "Groceries", amount: avgDailySpend * 7, category: "food", days: 7 },
      { label: "Transportation", amount: 60, category: "transportation", days: 14 },
      { label: "Dining Out", amount: 80, category: "food", days: 10 },
      { label: "Shopping", amount: 75, category: "shopping", days: 20 },
    ];
    variableItems.forEach((v, i) => {
      items.push({
        id: `variable-${i}`,
        label: v.label,
        amount: v.amount,
        date: toYMD(addDays(today, v.days)),
        confidence: "estimated",
        category: v.category,
      });
    });

    return items.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [activeSubsThisMonth, upcomingRecurring, avgDailySpend, today]);

  // ── Income streams ───────────────────────────────────────────────────────
  const incomeStreams = useMemo(() => {
    const map = new Map<string, { label: string; total: number; count: number; color: string }>();
    transactions
      .filter((t) => t.type === "income")
      .forEach((t) => {
        const key = t.description;
        const cfg = CATEGORY_CONFIG[t.category as keyof typeof CATEGORY_CONFIG];
        const existing = map.get(key);
        if (existing) {
          existing.total += t.amount;
          existing.count += 1;
        } else {
          map.set(key, {
            label: t.description,
            total: t.amount,
            count: 1,
            color: cfg?.color ?? "#10B981",
          });
        }
      });

    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [transactions]);

  const totalIncomeStreams = useMemo(
    () => incomeStreams.reduce((s, i) => s + i.total, 0),
    [incomeStreams]
  );

  // ── Financial runway ─────────────────────────────────────────────────────
  const runwayMonths = useMemo(
    () =>
      avgMonthlyExpenses > 0
        ? Math.floor(liquidAssets / avgMonthlyExpenses)
        : 0,
    [liquidAssets, avgMonthlyExpenses]
  );

  const emergencyGoal = useMemo(
    () => goals.find((g) => g.name.toLowerCase().includes("emergency")),
    [goals]
  );

  const threeMonthTarget = useMemo(() => avgMonthlyExpenses * 3, [avgMonthlyExpenses]);
  const sixMonthTarget = useMemo(() => avgMonthlyExpenses * 6, [avgMonthlyExpenses]);

  const emergencyFundBalance = emergencyGoal?.currentAmount ?? 0;

  // ── Smart insights ───────────────────────────────────────────────────────
  const insights = useMemo(() => {
    const latestHistory = MONTHLY_HISTORY[MONTHLY_HISTORY.length - 1];
    const prevHistory = MONTHLY_HISTORY[MONTHLY_HISTORY.length - 2];
    const savingsRate = latestHistory
      ? Math.round(((latestHistory.income - latestHistory.expenses) / latestHistory.income) * 100)
      : 0;

    // Dining budget overspend potential
    const diningBudget = budgets.find((b) => b.category === "food");
    const diningOverage = diningBudget
      ? Math.max(0, diningBudget.spent - diningBudget.allocated * 0.7)
      : 0;

    // Months to emergency fund goal
    const efGoal = goals.find((g) => g.name.toLowerCase().includes("emergency"));
    let monthsToEF = 0;
    if (efGoal) {
      const remaining = efGoal.targetAmount - efGoal.currentAmount;
      const monthlySavings = avgMonthlyIncome - avgMonthlyExpenses;
      monthsToEF = monthlySavings > 0 ? Math.ceil(remaining / monthlySavings) : 999;
    }

    const efDate = new Date(today);
    efDate.setMonth(efDate.getMonth() + monthsToEF);
    const efDateStr = efDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    // End-of-month spending spike estimate
    const recentHighSpend = transactions
      .filter((t) => {
        const d = new Date(t.date);
        return (
          d.getDate() >= 24 &&
          t.type === "expense" &&
          d.getMonth() === today.getMonth() - 1
        );
      })
      .reduce((s, t) => s + Math.abs(t.amount), 0);

    return [
      {
        id: "runway",
        icon: <Shield className="h-4 w-4" />,
        color: C_NET,
        title: "Financial Runway",
        body: `You have ${runwayMonths} months of runway based on liquid assets and current spending.`,
        action: "Build emergency fund to reach 6 months",
      },
      {
        id: "savings-trajectory",
        icon: <TrendingUp className="h-4 w-4" />,
        color: C_INCOME,
        title: "Emergency Fund Timeline",
        body:
          efGoal && monthsToEF < 999
            ? `At your current savings rate, you will reach your Emergency Fund goal by ${efDateStr}.`
            : "Set a savings goal to track your emergency fund progress.",
        action: "Increase monthly contributions to get there sooner",
      },
      {
        id: "dining",
        icon: <AlertTriangle className="h-4 w-4" />,
        color: "#F59E0B",
        title: "Food Spending Opportunity",
        body:
          diningBudget
            ? `You are at ${Math.round((diningBudget.spent / diningBudget.allocated) * 100)}% of your food budget. Staying under ${formatCurrency(diningBudget.allocated)} saves ${formatCurrency(Math.max(0, diningBudget.spent - diningBudget.allocated * 0.8) + 20)}/month.`
            : "Track food spending to identify savings opportunities.",
        action: "Review dining transactions to cut back",
      },
      {
        id: "subscriptions",
        icon: <Zap className="h-4 w-4" />,
        color: C_PROJECTED,
        title: "Subscription Load",
        body: `You have ${subscriptions.filter((s) => s.status === "active").length} active subscriptions totaling ${formatCurrency(subscriptions.filter((s) => s.status === "active").reduce((sum, s) => sum + (s.frequency === "monthly" ? s.amount : s.amount / 12), 0))}/month.`,
        action: "Audit subscriptions for unused services",
      },
    ];
  }, [
    budgets,
    goals,
    transactions,
    avgMonthlyIncome,
    avgMonthlyExpenses,
    runwayMonths,
    subscriptions,
    today,
  ]);

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen space-y-6 pb-12">

      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div className="animate-fade-in" style={{ animationDelay: "0ms" }}>
        <p className="text-sm text-muted-foreground">
          Predict, plan, and never be caught off guard.
        </p>
        <h1 className="mt-1 text-2xl font-bold leading-tight">
          <span className="gradient-text">Cash Flow</span>{" "}
          <span className="text-foreground">Forecast</span>
        </h1>
      </div>

      {/* ── Row 1: Stat strip ────────────────────────────────────────────── */}
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-in"
        style={{ animationDelay: "80ms" }}
      >
        <StatCard
          title="Liquid Assets"
          value={liquidAssets}
          icon={<Wallet className="h-5 w-5" />}
          color="#7C3AED"
        />
        <StatCard
          title="Avg Monthly Income"
          value={avgMonthlyIncome}
          icon={<TrendingUp className="h-5 w-5" />}
          color={C_INCOME}
        />
        <StatCard
          title="Avg Monthly Expenses"
          value={avgMonthlyExpenses}
          icon={<TrendingDown className="h-5 w-5" />}
          color={C_EXPENSE}
        />
        <StatCard
          title="Upcoming Bills (30d)"
          value={upcomingBillsTotal + subsTotal}
          icon={<Calendar className="h-5 w-5" />}
          color="#F59E0B"
        />
      </div>

      {/* ── Safe to Spend widget ─────────────────────────────────────────── */}
      <div
        className="animate-fade-in"
        style={{ animationDelay: "160ms" }}
      >
        <div
          className="glass-card rounded-2xl p-7 relative overflow-hidden"
          style={{
            border: `1px solid ${safeStatusColor}30`,
            boxShadow: `0 0 40px ${safeStatusColor}12`,
          }}
        >
          {/* Background glow orb */}
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-10 blur-3xl"
            style={{ backgroundColor: safeStatusColor }}
          />

          <div className="relative grid grid-cols-1 gap-6 md:grid-cols-3 items-center">
            {/* Big number */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-2">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${safeStatusColor}20` }}
                >
                  <Wallet className="h-5 w-5" style={{ color: safeStatusColor }} />
                </div>
                <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Safe to Spend
                </p>
                <Badge
                  variant={
                    safeStatus === "healthy"
                      ? "success"
                      : safeStatus === "tight"
                      ? "warning"
                      : "danger"
                  }
                >
                  {safeStatus === "healthy"
                    ? "Healthy"
                    : safeStatus === "tight"
                    ? "Tight"
                    : "Low Funds"}
                </Badge>
              </div>

              <p
                className="text-6xl font-black leading-none tracking-tight gradient-text"
                style={
                  safeStatus !== "healthy"
                    ? {
                        background: `linear-gradient(135deg, ${safeStatusColor}, ${safeStatusColor}99)`,
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text",
                      }
                    : undefined
                }
              >
                {formatCurrency(Math.max(0, safeToSpend))}
              </p>

              <p className="mt-3 text-sm text-muted-foreground max-w-md">
                Checking balance after upcoming bills and subscriptions. Covers the{" "}
                <span className="text-foreground font-medium">{daysRemaining} days</span>{" "}
                remaining in March.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div
                  className="flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold"
                  style={{
                    backgroundColor: `${safeStatusColor}18`,
                    color: safeStatusColor,
                  }}
                >
                  <Calendar className="h-4 w-4" />
                  <span>Per day: {formatCurrency(Math.max(0, safePerDay))}</span>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-border/30 px-4 py-1.5 text-sm text-muted-foreground">
                  <DollarSign className="h-4 w-4" />
                  <span>
                    Bills coming: {formatCurrency(upcomingBillsTotal + subsTotal)}
                  </span>
                </div>
              </div>
            </div>

            {/* Breakdown mini-list */}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Calculation
              </p>
              {[
                {
                  label: "Checking balance",
                  value: checkingBalance,
                  color: C_INCOME,
                  prefix: "+",
                },
                {
                  label: "Recurring bills",
                  value: upcomingBillsTotal,
                  color: C_EXPENSE,
                  prefix: "-",
                },
                {
                  label: "Active subscriptions",
                  value: subsTotal,
                  color: "#F59E0B",
                  prefix: "-",
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-lg bg-surface/50 px-3 py-2"
                >
                  <span className="text-xs text-muted-foreground">{row.label}</span>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: row.color }}
                  >
                    {row.prefix}
                    {formatCurrency(row.value)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-border pt-2 px-3">
                <span className="text-xs font-semibold text-foreground">
                  Safe to Spend
                </span>
                <span
                  className="text-sm font-bold"
                  style={{ color: safeStatusColor }}
                >
                  {formatCurrency(Math.max(0, safeToSpend))}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Waterfall + Monthly Trend ────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">

        {/* Cash Flow Waterfall (3/5 width) */}
        <div
          className="glass-card animate-fade-in rounded-xl p-6 xl:col-span-3"
          style={{ animationDelay: "240ms" }}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <SectionHeader
              title="30-Day Cash Flow Projection"
              subtitle="Actual + projected income and expenses"
              icon={<Activity className="h-4 w-4" />}
            />
            <div className="flex items-center gap-1 rounded-lg bg-surface/60 p-1">
              {([30, 60, 90] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setForecastDays(d)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-medium transition-all",
                    forecastDays === d
                      ? "bg-primary text-white shadow"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={waterfallData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={C_NET} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={C_NET} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(42,42,74,0.4)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                interval={forecastDays === 30 ? 4 : forecastDays === 60 ? 8 : 14}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) =>
                  v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`
                }
                width={48}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="income"
                name="Income"
                fill={C_INCOME}
                opacity={0.85}
                radius={[3, 3, 0, 0]}
                maxBarSize={12}
              />
              <Bar
                dataKey="expense"
                name="Expenses"
                fill={C_EXPENSE}
                opacity={0.75}
                radius={[3, 3, 0, 0]}
                maxBarSize={12}
              />
              <Line
                type="monotone"
                dataKey="balance"
                name="Balance"
                stroke={C_NET}
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4, fill: C_NET, stroke: "#0A0A1A", strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-5">
            {[
              { color: C_INCOME, label: "Income" },
              { color: C_EXPENSE, label: "Expenses" },
              { color: C_NET, label: "Running Balance" },
            ].map((l) => (
              <div key={l.label} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: l.color }}
                />
                <span className="text-xs text-muted-foreground">{l.label}</span>
              </div>
            ))}
            <div className="ml-auto flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm opacity-40" style={{ backgroundColor: C_NET }} />
              <span className="text-xs text-muted-foreground">Projected (semi-transparent)</span>
            </div>
          </div>
        </div>

        {/* Monthly Trend (2/5 width) */}
        <div
          className="glass-card animate-fade-in rounded-xl p-6 xl:col-span-2"
          style={{ animationDelay: "320ms" }}
        >
          <SectionHeader
            title="Monthly Trend"
            subtitle="6-month income vs expenses"
            icon={<TrendingUp className="h-4 w-4" />}
          />

          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={trendData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="incomeAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={C_INCOME} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={C_INCOME} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="expenseAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={C_EXPENSE} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={C_EXPENSE} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(42,42,74,0.4)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 10, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => v.split(" ")[0]}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                width={38}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="income"
                name="Income"
                stroke={C_INCOME}
                strokeWidth={2}
                fill="url(#incomeAreaGrad)"
                dot={false}
                activeDot={{ r: 3, fill: C_INCOME }}
              />
              <Area
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke={C_EXPENSE}
                strokeWidth={2}
                fill="url(#expenseAreaGrad)"
                dot={false}
                activeDot={{ r: 3, fill: C_EXPENSE }}
              />
              <Line
                type="monotone"
                dataKey="net"
                name="Net"
                stroke={C_NET}
                strokeWidth={1.5}
                strokeDasharray="4 3"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>

          {/* Savings rates */}
          <div className="mt-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Savings Rate by Month
            </p>
            {trendData.slice(-3).map((m) => (
              <div key={m.month} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{m.month}</span>
                  <span
                    className="font-semibold"
                    style={{ color: m.savingsRate >= 20 ? C_INCOME : "#F59E0B" }}
                  >
                    {m.savingsRate}%
                  </span>
                </div>
                <ProgressBar
                  value={m.savingsRate}
                  max={50}
                  color={m.savingsRate >= 20 ? C_INCOME : "#F59E0B"}
                  size="sm"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Upcoming Expenses + Income Streams ──────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">

        {/* Upcoming Expenses (3/5) */}
        <div
          className="glass-card animate-fade-in rounded-xl p-6 lg:col-span-3"
          style={{ animationDelay: "400ms" }}
        >
          <SectionHeader
            title="Upcoming Expenses"
            subtitle="Next 30 days — confirmed and estimated"
            icon={<Calendar className="h-4 w-4" />}
            badge={
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {formatCurrency(
                    upcomingExpenses.reduce((s, e) => s + e.amount, 0)
                  )}
                </span>
                total projected
              </div>
            }
          />

          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {upcomingExpenses.map((expense, i) => {
              const catCfg =
                CATEGORY_CONFIG[expense.category as keyof typeof CATEGORY_CONFIG];
              const daysUntil = daysBetween(today, new Date(expense.date));

              return (
                <div
                  key={expense.id}
                  className="animate-fade-in flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface/60"
                  style={{ animationDelay: `${400 + i * 30}ms` }}
                >
                  {/* Category pill */}
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                    style={{
                      backgroundColor: `${catCfg?.color ?? "#64748B"}20`,
                      color: catCfg?.color ?? "#64748B",
                    }}
                  >
                    {(catCfg?.label ?? expense.category).slice(0, 2).toUpperCase()}
                  </div>

                  {/* Label */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-foreground truncate">
                        {expense.label}
                      </p>
                      <Badge
                        variant={expense.confidence === "confirmed" ? "info" : "warning"}
                        className="shrink-0"
                      >
                        {expense.confidence === "confirmed" ? "Confirmed" : "Estimated"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(expense.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                      {" "}
                      <span className="text-muted-foreground/60">
                        {daysUntil === 0
                          ? "(today)"
                          : daysUntil === 1
                          ? "(tomorrow)"
                          : `(in ${daysUntil} days)`}
                      </span>
                    </p>
                  </div>

                  {/* Amount */}
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-accent-red">
                      -{formatCurrency(expense.amount)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Income Streams (2/5) */}
        <div
          className="glass-card animate-fade-in rounded-xl p-6 lg:col-span-2"
          style={{ animationDelay: "480ms" }}
        >
          <SectionHeader
            title="Income Streams"
            subtitle="Sources and reliability"
            icon={<DollarSign className="h-4 w-4" />}
          />

          <div className="space-y-4">
            {incomeStreams.map((stream, i) => {
              const pct =
                totalIncomeStreams > 0
                  ? (stream.total / totalIncomeStreams) * 100
                  : 0;
              const color = CHART_COLORS[i % CHART_COLORS.length];

              return (
                <div
                  key={stream.label}
                  className="animate-fade-in space-y-2"
                  style={{ animationDelay: `${480 + i * 50}ms` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-sm font-medium text-foreground truncate">
                        {stream.label}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold" style={{ color }}>
                        {formatCurrency(stream.total)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {stream.count}x recorded
                      </p>
                    </div>
                  </div>
                  <ProgressBar
                    value={stream.total}
                    max={totalIncomeStreams}
                    color={color}
                    size="sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    {pct.toFixed(1)}% of total income
                  </p>
                </div>
              );
            })}
          </div>

          {/* Total */}
          <div className="mt-5 flex items-center justify-between rounded-lg bg-surface/60 px-3 py-2.5 border border-border/40">
            <span className="text-xs text-muted-foreground">Total Recorded</span>
            <span className="text-sm font-bold text-accent-green">
              {formatCurrency(totalIncomeStreams)}
            </span>
          </div>
        </div>
      </div>

      {/* ── Financial Runway ─────────────────────────────────────────────── */}
      <div
        className="glass-card animate-fade-in rounded-xl p-6"
        style={{ animationDelay: "560ms" }}
      >
        <SectionHeader
          title="Financial Runway"
          subtitle="How long you can sustain if income stops"
          icon={<Shield className="h-4 w-4" />}
        />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Big runway number */}
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="relative">
              {/* Outer ring */}
              <svg width="140" height="140" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r="58"
                  fill="none"
                  stroke="rgba(42,42,74,0.6)"
                  strokeWidth="9"
                />
                <circle
                  cx="70"
                  cy="70"
                  r="58"
                  fill="none"
                  stroke={runwayMonths >= 6 ? C_INCOME : runwayMonths >= 3 ? "#F59E0B" : C_EXPENSE}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.min((runwayMonths / 12) * 364.4, 364.4)} 364.4`}
                  strokeDashoffset={91.1}
                  style={{ transition: "stroke-dasharray 1s ease" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className="text-4xl font-extrabold leading-none"
                  style={{
                    color:
                      runwayMonths >= 6
                        ? C_INCOME
                        : runwayMonths >= 3
                        ? "#F59E0B"
                        : C_EXPENSE,
                  }}
                >
                  {runwayMonths}
                </span>
                <span className="text-xs font-medium text-muted-foreground mt-1">
                  months
                </span>
              </div>
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-foreground">
                {runwayMonths >= 6
                  ? "Excellent runway"
                  : runwayMonths >= 3
                  ? "Good foundation"
                  : "Build your buffer"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {formatCurrency(liquidAssets)} liquid /{" "}
                {formatCurrency(avgMonthlyExpenses)}/mo
              </p>
            </div>
          </div>

          {/* Emergency fund targets */}
          <div className="lg:col-span-2 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Emergency Fund Progress
            </p>

            {/* 3-month target */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    3-Month Target
                  </span>
                  {emergencyFundBalance >= threeMonthTarget && (
                    <Badge variant="success">Reached</Badge>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-sm font-semibold text-foreground">
                    {formatCurrency(emergencyFundBalance)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {" "}/ {formatCurrency(threeMonthTarget)}
                  </span>
                </div>
              </div>
              <ProgressBar
                value={emergencyFundBalance}
                max={threeMonthTarget}
                color={emergencyFundBalance >= threeMonthTarget ? C_INCOME : "#F59E0B"}
                size="md"
              />
              <p className="text-xs text-muted-foreground">
                {emergencyFundBalance >= threeMonthTarget
                  ? "3-month goal achieved."
                  : `${formatCurrency(threeMonthTarget - emergencyFundBalance)} to go for 3-month safety net.`}
              </p>
            </div>

            {/* 6-month target */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    6-Month Target
                  </span>
                  {emergencyFundBalance >= sixMonthTarget && (
                    <Badge variant="success">Reached</Badge>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-sm font-semibold text-foreground">
                    {formatCurrency(emergencyFundBalance)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {" "}/ {formatCurrency(sixMonthTarget)}
                  </span>
                </div>
              </div>
              <ProgressBar
                value={emergencyFundBalance}
                max={sixMonthTarget}
                color={emergencyFundBalance >= sixMonthTarget ? C_INCOME : C_NET}
                size="md"
              />
              <p className="text-xs text-muted-foreground">
                {emergencyFundBalance >= sixMonthTarget
                  ? "6-month goal fully funded."
                  : `${formatCurrency(sixMonthTarget - emergencyFundBalance)} to reach full 6-month cushion.`}
              </p>
            </div>

            {/* Context row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: "Liquid Assets",
                  value: formatCurrency(liquidAssets),
                  color: C_NET,
                },
                {
                  label: "Monthly Burn",
                  value: formatCurrency(avgMonthlyExpenses),
                  color: C_EXPENSE,
                },
                {
                  label: "Runway",
                  value: `${runwayMonths} mo`,
                  color:
                    runwayMonths >= 6
                      ? C_INCOME
                      : runwayMonths >= 3
                      ? "#F59E0B"
                      : C_EXPENSE,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg bg-surface/50 px-3 py-2.5 text-center"
                >
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="text-sm font-bold mt-0.5" style={{ color: stat.color }}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Smart Insights ───────────────────────────────────────────────── */}
      <div className="animate-fade-in" style={{ animationDelay: "640ms" }}>
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Zap className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Smart Insights
            </h2>
            <p className="text-xs text-muted-foreground/70">
              AI-powered recommendations based on your patterns
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {insights.map((insight, i) => (
            <div
              key={insight.id}
              className="glass-card animate-fade-in rounded-xl p-5 flex flex-col gap-3 hover:border-primary/20 transition-all duration-200 group"
              style={{
                animationDelay: `${640 + i * 80}ms`,
                borderColor: `${insight.color}20`,
              }}
            >
              {/* Icon + title */}
              <div className="flex items-start gap-3">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110"
                  style={{
                    backgroundColor: `${insight.color}18`,
                    color: insight.color,
                  }}
                >
                  {insight.icon}
                </div>
                <p
                  className="text-sm font-semibold leading-tight"
                  style={{ color: insight.color }}
                >
                  {insight.title}
                </p>
              </div>

              {/* Body */}
              <p className="text-xs leading-relaxed text-muted-foreground flex-1">
                {insight.body}
              </p>

              {/* Action */}
              <div
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200 group-hover:gap-2.5"
                style={{
                  backgroundColor: `${insight.color}10`,
                  color: insight.color,
                }}
              >
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                <span>{insight.action}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
