"use client";

import { useMemo } from "react";
import { useCashDashStore } from "@/lib/store";
import {
  cn,
  formatCurrency,
  formatDate,
  formatPercent,
  getMonthTransactions,
  getMonthlyIncome,
  getMonthlyExpenses,
  getGreeting,
  abbreviateNumber,
} from "@/lib/utils";
import { CATEGORY_CONFIG, CHART_COLORS, HEALTH_SCORE_RANGES } from "@/lib/constants";
import { StatCard } from "@/components/ui/stat-card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { MONTHLY_HISTORY } from "@/lib/mock-data";
import type { Transaction, Budget } from "@/lib/types";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  CreditCard,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  Activity,
  Target,
  Shield,
} from "lucide-react";

// ─── Recharts custom tooltip ────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload) return null;
  return (
    <div className="rounded-lg border border-border bg-surface p-3 shadow-xl">
      <p className="text-xs text-muted-foreground">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-sm font-semibold" style={{ color: p.color }}>
          {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
};

// ─── Donut label centre ──────────────────────────────────────────────────────

const DonutCenterLabel = ({ viewBox, total }: any) => {
  const { cx, cy } = viewBox ?? {};
  return (
    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
      <tspan x={cx} dy="-6" className="fill-foreground text-base font-bold" fontSize={14}>
        {abbreviateNumber(total)}
      </tspan>
      <tspan x={cx} dy="18" className="fill-muted-foreground" fontSize={10}>
        spent
      </tspan>
    </text>
  );
};

// ─── Card section header ─────────────────────────────────────────────────────

function CardHeader({
  title,
  action,
  icon,
}: {
  title: string;
  action?: { label: string; href: string };
  icon?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex items-center justify-between">
      <div className="flex items-center gap-2">
        {icon && (
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {icon}
          </div>
        )}
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </h2>
      </div>
      {action && (
        <a
          href={action.href}
          className="text-xs font-medium text-primary transition-colors hover:text-primary/80"
        >
          {action.label} →
        </a>
      )}
    </div>
  );
}

// ─── Health Score helpers ────────────────────────────────────────────────────

function getHealthRange(score: number) {
  return (
    HEALTH_SCORE_RANGES.find((r) => score >= r.min && score <= r.max) ??
    HEALTH_SCORE_RANGES[HEALTH_SCORE_RANGES.length - 1]
  );
}

interface HealthComponent {
  label: string;
  score: number;
  description: string;
}

function HealthComponentRow({ label, score, description }: HealthComponent) {
  const range = getHealthRange(score);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">{description}</span>
          <span className="font-semibold" style={{ color: range.color }}>
            {score}
          </span>
        </div>
      </div>
      <ProgressBar value={score} max={100} color={range.color} size="sm" />
    </div>
  );
}

// ─── Main dashboard ──────────────────────────────────────────────────────────

export default function DashboardPage() {
  const transactions = useCashDashStore((s) => s.transactions);
  const accounts = useCashDashStore((s) => s.accounts);
  const budgets = useCashDashStore((s) => s.budgets);
  const subscriptions = useCashDashStore((s) => s.subscriptions);
  const goals = useCashDashStore((s) => s.goals);
  const debts = useCashDashStore((s) => s.debts);
  const settings = useCashDashStore((s) => s.settings);

  // ── Derived financials ──────────────────────────────────────────────────

  const currentMonthTxns = useMemo(
    () => getMonthTransactions(transactions),
    [transactions]
  );

  const prevMonthDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d;
  }, []);

  const prevMonthTxns = useMemo(
    () => getMonthTransactions(transactions, prevMonthDate),
    [transactions, prevMonthDate]
  );

  const netWorth = useMemo(
    () => accounts.reduce((sum, a) => sum + a.balance, 0),
    [accounts]
  );

  const prevNetWorth = useMemo(() => {
    const prevSnap = MONTHLY_HISTORY[MONTHLY_HISTORY.length - 2];
    return prevSnap ? prevSnap.netWorth : netWorth;
  }, [netWorth]);

  const netWorthChange = useMemo(
    () => ((netWorth - prevNetWorth) / Math.abs(prevNetWorth)) * 100,
    [netWorth, prevNetWorth]
  );

  const monthlyIncome = useMemo(
    () => getMonthlyIncome(currentMonthTxns),
    [currentMonthTxns]
  );

  const prevMonthIncome = useMemo(
    () => getMonthlyIncome(prevMonthTxns),
    [prevMonthTxns]
  );

  const incomeChange = useMemo(
    () =>
      prevMonthIncome > 0
        ? ((monthlyIncome - prevMonthIncome) / prevMonthIncome) * 100
        : 0,
    [monthlyIncome, prevMonthIncome]
  );

  const monthlyExpenses = useMemo(
    () => getMonthlyExpenses(currentMonthTxns),
    [currentMonthTxns]
  );

  const prevMonthExpenses = useMemo(
    () => getMonthlyExpenses(prevMonthTxns),
    [prevMonthTxns]
  );

  const expensesChange = useMemo(
    () =>
      prevMonthExpenses > 0
        ? ((monthlyExpenses - prevMonthExpenses) / prevMonthExpenses) * 100
        : 0,
    [monthlyExpenses, prevMonthExpenses]
  );

  const savingsRate = useMemo(
    () =>
      monthlyIncome > 0
        ? Math.round(((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100)
        : 0,
    [monthlyIncome, monthlyExpenses]
  );

  const prevSavingsRate = useMemo(
    () =>
      prevMonthIncome > 0
        ? Math.round(
            ((prevMonthIncome - prevMonthExpenses) / prevMonthIncome) * 100
          )
        : 0,
    [prevMonthIncome, prevMonthExpenses]
  );

  const savingsRateChange = savingsRate - prevSavingsRate;

  // ── Category spending for donut ─────────────────────────────────────────

  const categorySpending = useMemo(() => {
    const map = new Map<string, number>();
    currentMonthTxns
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        const prev = map.get(t.category) ?? 0;
        map.set(t.category, prev + Math.abs(t.amount));
      });
    return Array.from(map.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        label: CATEGORY_CONFIG[category as keyof typeof CATEGORY_CONFIG]?.label ?? category,
        color: CATEGORY_CONFIG[category as keyof typeof CATEGORY_CONFIG]?.color ?? "#64748B",
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);
  }, [currentMonthTxns]);

  const totalCategorySpend = useMemo(
    () => categorySpending.reduce((s, c) => s + c.amount, 0),
    [categorySpending]
  );

  // ── Recent transactions ─────────────────────────────────────────────────

  const recentTxns = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 8),
    [transactions]
  );

  // ── Health Score ────────────────────────────────────────────────────────

  const healthScores = useMemo(() => {
    // Budget adherence: % of budgets not exceeded (0-100)
    const budgetsOnTrack = budgets.filter((b) => b.spent <= b.allocated).length;
    const budgetAdherence =
      budgets.length > 0
        ? Math.round((budgetsOnTrack / budgets.length) * 100)
        : 80;

    // Savings rate score: 20% rate = 80 score, scales linearly
    const savingsScore = Math.min(Math.round(savingsRate * 2.5), 100);

    // Debt-to-income: total monthly debt payments vs income
    const totalDebtPayments = debts.reduce((s, d) => s + d.minimumPayment, 0);
    const dtiRatio =
      monthlyIncome > 0 ? (totalDebtPayments / monthlyIncome) * 100 : 0;
    const debtScore = Math.max(0, Math.round(100 - dtiRatio * 2));

    // Emergency fund: goal progress for emergency fund goal
    const efGoal = goals.find((g) =>
      g.name.toLowerCase().includes("emergency")
    );
    const efScore = efGoal
      ? Math.min(
          Math.round((efGoal.currentAmount / efGoal.targetAmount) * 100),
          100
        )
      : 30;

    // Spending trend: if current month expenses < previous month = positive
    const spendingTrendScore =
      prevMonthExpenses > 0 && monthlyExpenses <= prevMonthExpenses
        ? Math.min(
            Math.round(
              ((prevMonthExpenses - monthlyExpenses) / prevMonthExpenses) *
                200 +
                70
            ),
            100
          )
        : Math.max(
            0,
            Math.round(
              70 -
                ((monthlyExpenses - prevMonthExpenses) / (prevMonthExpenses || 1)) *
                  100
            )
          );

    const overall = Math.round(
      budgetAdherence * 0.25 +
        savingsScore * 0.25 +
        debtScore * 0.2 +
        efScore * 0.15 +
        spendingTrendScore * 0.15
    );

    return {
      overall,
      budgetAdherence,
      savingsScore,
      debtScore,
      efScore,
      spendingTrendScore,
    };
  }, [budgets, savingsRate, debts, goals, monthlyIncome, monthlyExpenses, prevMonthExpenses]);

  const healthRange = getHealthRange(healthScores.overall);

  // Circle stroke math
  const circleRadius = 54;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDash = (healthScores.overall / 100) * circumference;

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen space-y-6 pb-10">
      {/* Page header */}
      <div
        className="animate-fade-in"
        style={{ animationDelay: "0ms" }}
      >
        <p className="text-sm text-muted-foreground">
          {getGreeting()}, {settings.firstName}. Here is your financial overview.
        </p>
        <h1 className="mt-1 text-2xl font-bold leading-tight">
          <span className="gradient-text">CashDash</span>{" "}
          <span className="text-foreground">Overview</span>
        </h1>
      </div>

      {/* ── Row 1: Stat cards ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: "Net Worth",
            value: netWorth,
            change: netWorthChange,
            icon: <Wallet className="h-5 w-5" />,
            color: "#7C3AED",
            format: "currency" as const,
          },
          {
            title: "Monthly Income",
            value: monthlyIncome,
            change: incomeChange,
            icon: <TrendingUp className="h-5 w-5" />,
            color: "#10B981",
            format: "currency" as const,
          },
          {
            title: "Monthly Expenses",
            value: monthlyExpenses,
            change: expensesChange,
            icon: <TrendingDown className="h-5 w-5" />,
            color: "#F43F5E",
            format: "currency" as const,
          },
          {
            title: "Savings Rate",
            value: savingsRate,
            change: savingsRateChange,
            icon: <PiggyBank className="h-5 w-5" />,
            color: "#F59E0B",
            format: "percent" as const,
          },
        ].map((card, i) => (
          <div
            key={card.title}
            className="animate-fade-in"
            style={{ animationDelay: `${(i + 1) * 80}ms` }}
          >
            <StatCard
              title={card.title}
              value={card.value}
              change={card.change}
              icon={card.icon}
              color={card.color}
              format={card.format}
            />
          </div>
        ))}
      </div>

      {/* ── Row 2: Charts ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Net Worth Trend */}
        <div
          className="glass-card animate-fade-in rounded-xl p-6"
          style={{ animationDelay: "400ms" }}
        >
          <CardHeader
            title="Net Worth Trend"
            icon={<Activity className="h-4 w-4" />}
            action={{ label: "View Analytics", href: "/analytics" }}
          />
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart
              data={MONTHLY_HISTORY}
              margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="netWorthGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(42,42,74,0.5)"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                interval={1}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${abbreviateNumber(v)}`}
                width={52}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="netWorth"
                name="Net Worth"
                stroke="#7C3AED"
                strokeWidth={2.5}
                fill="url(#netWorthGradient)"
                dot={false}
                activeDot={{ r: 4, fill: "#7C3AED", stroke: "#0A0A1A", strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="income"
                name="Income"
                stroke="#10B981"
                strokeWidth={1.5}
                fill="url(#incomeGradient)"
                dot={false}
                activeDot={{ r: 4, fill: "#10B981", stroke: "#0A0A1A", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
          {/* Chart legend */}
          <div className="mt-3 flex items-center gap-5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              <span className="text-xs text-muted-foreground">Net Worth</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-accent-green" />
              <span className="text-xs text-muted-foreground">Income</span>
            </div>
          </div>
        </div>

        {/* Spending by Category */}
        <div
          className="glass-card animate-fade-in rounded-xl p-6"
          style={{ animationDelay: "480ms" }}
        >
          <CardHeader
            title="Spending by Category"
            icon={<DollarSign className="h-4 w-4" />}
            action={{ label: "View Budgets", href: "/budgets" }}
          />
          <div className="flex items-center gap-6">
            <div className="shrink-0">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie
                    data={categorySpending}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={74}
                    paddingAngle={2}
                    dataKey="amount"
                    startAngle={90}
                    endAngle={-270}
                  >
                    {categorySpending.map((entry, i) => (
                      <Cell
                        key={entry.category}
                        fill={entry.color}
                        opacity={0.9}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.[0]) return null;
                      const item = payload[0].payload as (typeof categorySpending)[0];
                      return (
                        <div className="rounded-lg border border-border bg-surface p-2.5 shadow-xl">
                          <p className="text-xs text-muted-foreground">{item.label}</p>
                          <p
                            className="text-sm font-semibold"
                            style={{ color: item.color }}
                          >
                            {formatCurrency(item.amount)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {totalCategorySpend > 0
                              ? ((item.amount / totalCategorySpend) * 100).toFixed(1)
                              : 0}
                            %
                          </p>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="min-w-0 flex-1 space-y-2.5">
              {categorySpending.slice(0, 6).map((cat, i) => (
                <div key={cat.category} className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                    {cat.label}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-foreground">
                    {formatCurrency(cat.amount)}
                  </span>
                </div>
              ))}
              <div className="border-t border-border pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Total Spent
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {formatCurrency(totalCategorySpend)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Row 3: Transactions + Budgets ─────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Transactions */}
        <div
          className="glass-card animate-fade-in rounded-xl p-6"
          style={{ animationDelay: "560ms" }}
        >
          <CardHeader
            title="Recent Transactions"
            icon={<CreditCard className="h-4 w-4" />}
            action={{ label: "View All", href: "/transactions" }}
          />
          <div className="space-y-1">
            {recentTxns.map((txn, i) => {
              const catConfig =
                CATEGORY_CONFIG[txn.category as keyof typeof CATEGORY_CONFIG];
              const isIncome = txn.type === "income";
              const isTransfer = txn.type === "transfer";
              const amountColor = isIncome
                ? "#10B981"
                : isTransfer
                ? "#F59E0B"
                : "#F43F5E";

              return (
                <div
                  key={txn.id}
                  className="animate-fade-in flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-surface-hover"
                  style={{ animationDelay: `${560 + i * 50}ms` }}
                >
                  {/* Category icon dot */}
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                    style={{
                      backgroundColor: `${catConfig?.color ?? "#64748B"}18`,
                      color: catConfig?.color ?? "#64748B",
                    }}
                  >
                    {catConfig?.label?.slice(0, 2).toUpperCase() ?? "??"}
                  </div>

                  {/* Description + date */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {txn.description}
                    </p>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-muted-foreground">
                        {formatDate(txn.date, "MMM d")}
                      </p>
                      <span
                        className="h-1 w-1 rounded-full"
                        style={{ backgroundColor: catConfig?.color ?? "#64748B" }}
                      />
                      <p
                        className="text-xs"
                        style={{ color: catConfig?.color ?? "#64748B" }}
                      >
                        {catConfig?.label ?? txn.category}
                      </p>
                      {txn.isRecurring && (
                        <Badge variant="outline" className="py-0 text-[10px]">
                          Recurring
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold" style={{ color: amountColor }}>
                      {isIncome || isTransfer ? "+" : ""}
                      {formatCurrency(Math.abs(txn.amount))}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Budget Overview */}
        <div
          className="glass-card animate-fade-in rounded-xl p-6"
          style={{ animationDelay: "600ms" }}
        >
          <CardHeader
            title="Budget Overview"
            icon={<Target className="h-4 w-4" />}
            action={{ label: "Manage Budgets", href: "/budgets" }}
          />
          <div className="space-y-4">
            {budgets.slice(0, 8).map((budget, i) => {
              const catConfig =
                CATEGORY_CONFIG[budget.category as keyof typeof CATEGORY_CONFIG];
              const pct = Math.min((budget.spent / budget.allocated) * 100, 100);
              const isOver = budget.spent > budget.allocated;
              const remaining = budget.allocated - budget.spent;

              return (
                <div
                  key={budget.id}
                  className="animate-fade-in space-y-2"
                  style={{ animationDelay: `${600 + i * 40}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: catConfig?.color ?? budget.color }}
                      />
                      <span className="text-sm font-medium text-foreground">
                        {budget.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground">
                        {formatCurrency(budget.spent)}
                      </span>
                      <span className="text-muted-foreground">/</span>
                      <span className="font-medium text-foreground">
                        {formatCurrency(budget.allocated)}
                      </span>
                      {isOver ? (
                        <Badge variant="danger" className="ml-1">
                          Over
                        </Badge>
                      ) : pct >= 85 ? (
                        <Badge variant="warning" className="ml-1">
                          {pct.toFixed(0)}%
                        </Badge>
                      ) : (
                        <span
                          className="ml-1 font-semibold"
                          style={{ color: catConfig?.color ?? budget.color }}
                        >
                          {pct.toFixed(0)}%
                        </span>
                      )}
                    </div>
                  </div>
                  <ProgressBar
                    value={budget.spent}
                    max={budget.allocated}
                    color={catConfig?.color ?? budget.color}
                    size="sm"
                  />
                </div>
              );
            })}
          </div>

          {/* Summary row */}
          <div className="mt-5 flex items-center justify-between rounded-lg bg-surface/60 px-3 py-2.5">
            <span className="text-xs text-muted-foreground">
              {budgets.filter((b) => b.spent <= b.allocated).length} of{" "}
              {budgets.length} budgets on track
            </span>
            <span className="text-xs font-semibold text-accent-green">
              {formatCurrency(
                budgets.reduce((s, b) => s + Math.max(0, b.allocated - b.spent), 0)
              )}{" "}
              remaining
            </span>
          </div>
        </div>
      </div>

      {/* ── Row 4: Financial Health Score ─────────────────────────────── */}
      <div
        className="glass-card animate-fade-in rounded-xl p-6"
        style={{ animationDelay: "700ms" }}
      >
        <CardHeader
          title="Financial Health Score"
          icon={<Shield className="h-4 w-4" />}
          action={{ label: "View Details", href: "/analytics" }}
        />

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Big circular score */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative">
              <svg width="148" height="148" viewBox="0 0 148 148">
                {/* Track */}
                <circle
                  cx="74"
                  cy="74"
                  r={circleRadius}
                  fill="none"
                  stroke="rgba(42,42,74,0.6)"
                  strokeWidth="10"
                />
                {/* Progress */}
                <circle
                  cx="74"
                  cy="74"
                  r={circleRadius}
                  fill="none"
                  stroke={healthRange.color}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${strokeDash} ${circumference}`}
                  strokeDashoffset={circumference / 4}
                  style={{ transition: "stroke-dasharray 1s ease" }}
                />
                {/* Glow ring */}
                <circle
                  cx="74"
                  cy="74"
                  r={circleRadius}
                  fill="none"
                  stroke={healthRange.color}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={`${strokeDash} ${circumference}`}
                  strokeDashoffset={circumference / 4}
                  opacity="0.3"
                  filter="blur(3px)"
                />
              </svg>
              {/* Inner text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className="text-4xl font-extrabold leading-none"
                  style={{ color: healthRange.color }}
                >
                  {healthScores.overall}
                </span>
                <span className="mt-1 text-xs font-semibold text-muted-foreground">
                  / 100
                </span>
              </div>
            </div>
            <div className="mt-3 text-center">
              <p
                className="text-base font-bold"
                style={{ color: healthRange.color }}
              >
                {healthRange.label}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Overall financial health
              </p>
            </div>
          </div>

          {/* Score components */}
          <div className="col-span-1 space-y-4 md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-4">
                <HealthComponentRow
                  label="Budget Adherence"
                  score={healthScores.budgetAdherence}
                  description={`${budgets.filter((b) => b.spent <= b.allocated).length}/${budgets.length} on track`}
                />
                <HealthComponentRow
                  label="Savings Rate"
                  score={healthScores.savingsScore}
                  description={`${savingsRate}% this month`}
                />
                <HealthComponentRow
                  label="Debt-to-Income"
                  score={healthScores.debtScore}
                  description={`${formatCurrency(debts.reduce((s, d) => s + d.minimumPayment, 0))}/mo`}
                />
              </div>
              <div className="space-y-4">
                <HealthComponentRow
                  label="Emergency Fund"
                  score={healthScores.efScore}
                  description={
                    goals.find((g) => g.name.toLowerCase().includes("emergency"))
                      ? `${Math.round(
                          ((goals.find((g) =>
                            g.name.toLowerCase().includes("emergency")
                          )?.currentAmount ?? 0) /
                            (goals.find((g) =>
                              g.name.toLowerCase().includes("emergency")
                            )?.targetAmount ?? 1)) *
                            100
                        )}% funded`
                      : "No goal set"
                  }
                />
                <HealthComponentRow
                  label="Spending Trend"
                  score={healthScores.spendingTrendScore}
                  description={
                    monthlyExpenses < prevMonthExpenses
                      ? `${formatCurrency(prevMonthExpenses - monthlyExpenses)} less than last mo`
                      : monthlyExpenses > prevMonthExpenses
                      ? `${formatCurrency(monthlyExpenses - prevMonthExpenses)} more than last mo`
                      : "Same as last month"
                  }
                />

                {/* Quick insights */}
                <div className="rounded-lg border border-border/50 bg-surface/40 p-3 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Quick Insights
                  </p>
                  {healthScores.budgetAdherence < 80 && (
                    <div className="flex items-start gap-2 text-xs text-muted-foreground">
                      <ArrowDownRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-red" />
                      <span>
                        {budgets.filter((b) => b.spent > b.allocated).length} budget
                        {budgets.filter((b) => b.spent > b.allocated).length !== 1
                          ? "s"
                          : ""}{" "}
                        exceeded this month
                      </span>
                    </div>
                  )}
                  {savingsRate >= 20 && (
                    <div className="flex items-start gap-2 text-xs text-muted-foreground">
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-green" />
                      <span>
                        Saving {savingsRate}% of income — above the 20% benchmark
                      </span>
                    </div>
                  )}
                  {monthlyExpenses < prevMonthExpenses && (
                    <div className="flex items-start gap-2 text-xs text-muted-foreground">
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-green" />
                      <span>
                        Spending down {formatPercent(-expensesChange)} vs last month
                      </span>
                    </div>
                  )}
                  {netWorth > prevNetWorth && (
                    <div className="flex items-start gap-2 text-xs text-muted-foreground">
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>
                        Net worth grew {formatCurrency(netWorth - prevNetWorth)} since
                        last month
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
