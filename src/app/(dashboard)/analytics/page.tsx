"use client";

import { useCashDashStore } from "@/lib/store";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";
import { CATEGORY_CONFIG, CHART_COLORS } from "@/lib/constants";
import { MONTHLY_HISTORY } from "@/lib/mock-data";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { Transaction, Category } from "@/lib/types";
import { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, LineChart, Line, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from "recharts";
import {
  BarChart3, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight,
  Calendar, Filter, PieChart as PieIcon,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

type Period = "this_month" | "last_month" | "3_months" | "6_months" | "this_year";

interface CategoryBreakdown {
  category: Category;
  amount: number;
  percentage: number;
  trend: number;
}

interface MerchantSummary {
  name: string;
  total: number;
  count: number;
  average: number;
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border border-border bg-surface p-3 shadow-xl">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-sm font-medium" style={{ color: p.color }}>
          {p.name}: {typeof p.value === "number" ? formatCurrency(p.value) : p.value}
        </p>
      ))}
    </div>
  );
};

const SimpleTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border border-border bg-surface p-3 shadow-xl">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-sm font-medium" style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
};

// ─── Period helpers ───────────────────────────────────────────────────────────

function getPeriodRange(period: Period): { start: Date; end: Date } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  switch (period) {
    case "this_month":
      return {
        start: new Date(year, month, 1),
        end: new Date(year, month + 1, 0),
      };
    case "last_month":
      return {
        start: new Date(year, month - 1, 1),
        end: new Date(year, month, 0),
      };
    case "3_months":
      return {
        start: new Date(year, month - 2, 1),
        end: new Date(year, month + 1, 0),
      };
    case "6_months":
      return {
        start: new Date(year, month - 5, 1),
        end: new Date(year, month + 1, 0),
      };
    case "this_year":
      return {
        start: new Date(year, 0, 1),
        end: new Date(year, 11, 31),
      };
  }
}

function filterTransactionsByPeriod(transactions: Transaction[], period: Period): Transaction[] {
  const { start, end } = getPeriodRange(period);
  return transactions.filter((t) => {
    const d = new Date(t.date);
    return d >= start && d <= end;
  });
}

// ─── Axis / grid shared styles ────────────────────────────────────────────────

const AXIS_STYLE = { fill: "#64748B", fontSize: 12 };
const GRID_STROKE = "#2A2A4A";

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const { transactions, budgets, subscriptions } = useCashDashStore();
  const [period, setPeriod] = useState<Period>("this_month");

  const PERIOD_LABELS: Record<Period, string> = {
    this_month: "This Month",
    last_month: "Last Month",
    "3_months": "Last 3 Months",
    "6_months": "Last 6 Months",
    this_year: "This Year",
  };

  // Filtered transactions for current period
  const periodTxns = useMemo(
    () => filterTransactionsByPeriod(transactions, period),
    [transactions, period]
  );

  // Current month expense transactions only
  const expenses = useMemo(
    () => periodTxns.filter((t) => t.type === "expense"),
    [periodTxns]
  );

  const totalExpenses = useMemo(
    () => expenses.reduce((s, t) => s + Math.abs(t.amount), 0),
    [expenses]
  );

  const totalIncome = useMemo(
    () => periodTxns.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
    [periodTxns]
  );

  // Last month transactions for trend comparison
  const lastMonthTxns = useMemo(
    () => filterTransactionsByPeriod(transactions, "last_month"),
    [transactions]
  );
  const lastMonthExpenses = useMemo(
    () => lastMonthTxns.filter((t) => t.type === "expense"),
    [lastMonthTxns]
  );

  // ── Category breakdown ──────────────────────────────────────────────────────

  const categoryBreakdown = useMemo<CategoryBreakdown[]>(() => {
    const categoryMap = new Map<Category, number>();
    expenses.forEach((t) => {
      const key = t.category;
      categoryMap.set(key, (categoryMap.get(key) ?? 0) + Math.abs(t.amount));
    });

    const lastMonthMap = new Map<Category, number>();
    lastMonthExpenses.forEach((t) => {
      const key = t.category;
      lastMonthMap.set(key, (lastMonthMap.get(key) ?? 0) + Math.abs(t.amount));
    });

    return Array.from(categoryMap.entries())
      .map(([category, amount]) => {
        const lastAmt = lastMonthMap.get(category) ?? 0;
        const trend = lastAmt > 0 ? ((amount - lastAmt) / lastAmt) * 100 : 0;
        return {
          category,
          amount,
          percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
          trend,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [expenses, lastMonthExpenses, totalExpenses]);

  // ── Donut pie data ──────────────────────────────────────────────────────────

  const pieData = useMemo(
    () =>
      categoryBreakdown.slice(0, 8).map((cb) => ({
        name: CATEGORY_CONFIG[cb.category].label,
        value: cb.amount,
        color: CATEGORY_CONFIG[cb.category].color,
        category: cb.category,
      })),
    [categoryBreakdown]
  );

  // ── Daily spending trend for current month ──────────────────────────────────

  const dailyTrendData = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Current month daily totals
    const currentMap = new Map<number, number>();
    const lastMap = new Map<number, number>();

    transactions
      .filter((t) => {
        const d = new Date(t.date);
        return t.type === "expense" && d.getFullYear() === year && d.getMonth() === month;
      })
      .forEach((t) => {
        const day = new Date(t.date).getDate();
        currentMap.set(day, (currentMap.get(day) ?? 0) + Math.abs(t.amount));
      });

    transactions
      .filter((t) => {
        const d = new Date(t.date);
        return (
          t.type === "expense" &&
          d.getFullYear() === year &&
          d.getMonth() === month - 1
        );
      })
      .forEach((t) => {
        const day = new Date(t.date).getDate();
        lastMap.set(day, (lastMap.get(day) ?? 0) + Math.abs(t.amount));
      });

    const result = [];
    let runningSum = 0;

    for (let day = 1; day <= Math.min(daysInMonth, now.getDate()); day++) {
      const daily = currentMap.get(day) ?? 0;
      runningSum += daily;

      // Rolling 7-day average
      let windowSum = 0;
      let windowCount = 0;
      for (let w = Math.max(1, day - 6); w <= day; w++) {
        windowSum += currentMap.get(w) ?? 0;
        windowCount++;
      }

      result.push({
        day: `Mar ${day}`,
        spending: daily,
        avg7: windowCount > 0 ? windowSum / windowCount : 0,
        lastMonth: lastMap.get(day) ?? 0,
      });
    }

    return result;
  }, [transactions]);

  // ── Top merchants ───────────────────────────────────────────────────────────

  const topMerchants = useMemo<MerchantSummary[]>(() => {
    const merchantMap = new Map<string, { total: number; count: number }>();
    expenses.forEach((t) => {
      const existing = merchantMap.get(t.description);
      if (existing) {
        existing.total += Math.abs(t.amount);
        existing.count += 1;
      } else {
        merchantMap.set(t.description, { total: Math.abs(t.amount), count: 1 });
      }
    });

    return Array.from(merchantMap.entries())
      .map(([name, { total, count }]) => ({
        name,
        total,
        count,
        average: count > 0 ? total / count : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [expenses]);

  // ── Radar data: spending vs budget ─────────────────────────────────────────

  const radarData = useMemo(() => {
    return budgets.slice(0, 8).map((b) => ({
      category: CATEGORY_CONFIG[b.category].label,
      spent: b.spent,
      budget: b.allocated,
    }));
  }, [budgets]);

  // ── Key insights ────────────────────────────────────────────────────────────

  const biggestCategory = categoryBreakdown[0];

  const foodCurrent = categoryBreakdown.find((c) => c.category === "food")?.amount ?? 0;
  const foodLastMonth = lastMonthExpenses
    .filter((t) => t.category === "food")
    .reduce((s, t) => s + Math.abs(t.amount), 0);
  const foodChange = foodLastMonth > 0 ? ((foodCurrent - foodLastMonth) / foodLastMonth) * 100 : 0;

  const activeSubscriptions = subscriptions.filter((s) => s.status === "active");
  const subscriptionTotal = activeSubscriptions.reduce((s, sub) => {
    if (sub.frequency === "monthly") return s + sub.amount;
    if (sub.frequency === "yearly") return s + sub.amount / 12;
    if (sub.frequency === "weekly") return s + sub.amount * 4.33;
    if (sub.frequency === "quarterly") return s + sub.amount / 3;
    return s;
  }, 0);

  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

  // ── Monthly history slice for bar chart based on period ────────────────────

  const barChartData = useMemo(() => {
    switch (period) {
      case "this_month":
      case "last_month":
        return MONTHLY_HISTORY.slice(-2);
      case "3_months":
        return MONTHLY_HISTORY.slice(-3);
      case "6_months":
        return MONTHLY_HISTORY.slice(-6);
      case "this_year":
        return MONTHLY_HISTORY;
      default:
        return MONTHLY_HISTORY;
    }
  }, [period]);

  return (
    <div className="space-y-6 pb-8">
      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div
        className="animate-fade-in flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
        style={{ animationDelay: "0ms" }}
      >
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Deep insights into your spending patterns
          </p>
        </div>

        {/* Period selector */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1">
          <Calendar className="ml-2 h-4 w-4 text-muted-foreground" />
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200",
                period === p
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-surface-hover"
              )}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Summary stat row ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          {
            label: "Total Income",
            value: totalIncome,
            color: "#10B981",
            icon: <ArrowUpRight className="h-4 w-4" />,
          },
          {
            label: "Total Expenses",
            value: totalExpenses,
            color: "#F43F5E",
            icon: <ArrowDownRight className="h-4 w-4" />,
          },
          {
            label: "Net Savings",
            value: totalIncome - totalExpenses,
            color: "#7C3AED",
            icon: <TrendingUp className="h-4 w-4" />,
          },
          {
            label: "Savings Rate",
            value: savingsRate,
            color: "#3B82F6",
            icon: <BarChart3 className="h-4 w-4" />,
            isPercent: true,
          },
        ].map((stat, i) => (
          <div
            key={stat.label}
            className="glass-card animate-fade-in rounded-xl p-4"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-1.5 text-xl font-bold text-foreground">
                  {stat.isPercent ? `${savingsRate.toFixed(1)}%` : formatCurrency(stat.value)}
                </p>
              </div>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${stat.color}1A`, color: stat.color }}
              >
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Income vs Expenses Bar Chart ─────────────────────────────────────── */}
      <div
        className="glass-card animate-fade-in rounded-2xl p-6"
        style={{ animationDelay: "120ms" }}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Income vs Expenses</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Monthly comparison with net savings
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
              <span className="text-muted-foreground">Income</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-[#F43F5E]" />
              <span className="text-muted-foreground">Expenses</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-0.5 w-4 bg-[#7C3AED]" />
              <span className="text-muted-foreground">Net Savings</span>
            </div>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={barChartData} barCategoryGap="30%" barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey="month" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
            <YAxis
              tick={AXIS_STYLE}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="income" name="Income" fill="#10B981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expenses" name="Expenses" fill="#F43F5E" radius={[4, 4, 0, 0]} />
            <Line
              type="monotone"
              dataKey="savings"
              name="Net Savings"
              stroke="#7C3AED"
              strokeWidth={2.5}
              dot={{ fill: "#7C3AED", r: 4, strokeWidth: 2, stroke: "#0A0A1A" }}
              activeDot={{ r: 6 }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ── Spending by Category (Donut + List) ──────────────────────────────── */}
      <div
        className="grid grid-cols-1 animate-fade-in gap-6 lg:grid-cols-2"
        style={{ animationDelay: "180ms" }}
      >
        {/* Donut Chart */}
        <div className="glass-card rounded-2xl p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-foreground">Spending by Category</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {PERIOD_LABELS[period]} breakdown
            </p>
          </div>

          {pieData.length > 0 ? (
            <div className="flex flex-col items-center gap-4">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0];
                      return (
                        <div className="rounded-lg border border-border bg-surface p-3 shadow-xl">
                          <p className="text-xs text-muted-foreground mb-1">{d.name}</p>
                          <p className="text-sm font-semibold" style={{ color: (d.payload as any).color }}>
                            {formatCurrency(d.value as number)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {totalExpenses > 0
                              ? `${(((d.value as number) / totalExpenses) * 100).toFixed(1)}% of total`
                              : "0%"}
                          </p>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Donut center total */}
              <div className="-mt-4 flex flex-col items-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Spent</p>
                <p className="text-2xl font-bold text-foreground">{formatCurrency(totalExpenses)}</p>
              </div>

              {/* Legend row */}
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
                {pieData.slice(0, 6).map((d) => (
                  <div key={d.category} className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
                    <span className="text-xs text-muted-foreground">{d.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-48 items-center justify-center text-muted-foreground text-sm">
              No expense data for this period
            </div>
          )}
        </div>

        {/* Category breakdown list */}
        <div className="glass-card rounded-2xl p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-foreground">Category Breakdown</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Sorted by spending amount</p>
          </div>

          <div className="space-y-3 overflow-y-auto" style={{ maxHeight: 360 }}>
            {categoryBreakdown.map((cb, i) => {
              const config = CATEGORY_CONFIG[cb.category];
              const trendUp = cb.trend > 0;
              return (
                <div key={cb.category} className="group">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-xs"
                        style={{ backgroundColor: `${config.color}1A`, color: config.color }}
                      >
                        {i + 1}
                      </div>
                      <span className="text-sm font-medium text-foreground">{config.label}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-foreground">
                        {formatCurrency(cb.amount)}
                      </span>
                      <div
                        className={cn(
                          "flex items-center gap-0.5 text-xs font-medium",
                          trendUp ? "text-accent-red" : "text-accent-green"
                        )}
                      >
                        {trendUp ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3" />
                        )}
                        <span>{Math.abs(cb.trend).toFixed(0)}%</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <ProgressBar
                        value={cb.amount}
                        max={totalExpenses}
                        color={config.color}
                        size="sm"
                      />
                    </div>
                    <span className="w-9 text-right text-xs text-muted-foreground">
                      {cb.percentage.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}

            {categoryBreakdown.length === 0 && (
              <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
                No expense data for this period
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Spending Trends (Area Chart) ─────────────────────────────────────── */}
      <div
        className="glass-card animate-fade-in rounded-2xl p-6"
        style={{ animationDelay: "240ms" }}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Daily Spending Trend</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Current month with 7-day rolling average
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" />
              <span className="text-muted-foreground">Daily Spend</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-0.5 w-4 bg-[#10B981]" />
              <span className="text-muted-foreground">7-Day Avg</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-0.5 w-4 border-t-2 border-dashed border-[#F59E0B]" />
              <span className="text-muted-foreground">Last Month</span>
            </div>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={dailyTrendData}>
            <defs>
              <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
            <XAxis
              dataKey="day"
              tick={AXIS_STYLE}
              axisLine={false}
              tickLine={false}
              interval={4}
            />
            <YAxis
              tick={AXIS_STYLE}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `$${v}`}
            />
            <Tooltip content={<SimpleTooltip />} />
            <Area
              type="monotone"
              dataKey="spending"
              name="Daily Spend"
              stroke="#7C3AED"
              strokeWidth={2}
              fill="url(#spendGradient)"
            />
            <Line
              type="monotone"
              dataKey="avg7"
              name="7-Day Avg"
              stroke="#10B981"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="lastMonth"
              name="Last Month"
              stroke="#F59E0B"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── Top Merchants + Spending Radar ──────────────────────────────────── */}
      <div
        className="grid grid-cols-1 animate-fade-in gap-6 lg:grid-cols-2"
        style={{ animationDelay: "300ms" }}
      >
        {/* Top Merchants */}
        <div className="glass-card rounded-2xl p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-foreground">Top Merchants</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              By total spend, {PERIOD_LABELS[period].toLowerCase()}
            </p>
          </div>

          <div className="space-y-1">
            {topMerchants.map((merchant, i) => (
              <div
                key={merchant.name}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-hover"
              >
                {/* Rank badge */}
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                  {i + 1}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{merchant.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {merchant.count} {merchant.count === 1 ? "transaction" : "transactions"} &middot;{" "}
                    {formatCurrency(merchant.average)} avg
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">
                    {formatCurrency(merchant.total)}
                  </p>
                  <div className="mt-0.5 h-1 w-16 overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${topMerchants[0] ? (merchant.total / topMerchants[0].total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}

            {topMerchants.length === 0 && (
              <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
                No transactions for this period
              </div>
            )}
          </div>
        </div>

        {/* Spending Radar */}
        <div className="glass-card rounded-2xl p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-foreground">Budget vs Actual</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Spending vs allocated across categories
            </p>
          </div>

          <div className="flex flex-col items-center">
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius={100}>
                <PolarGrid stroke={GRID_STROKE} />
                <PolarAngleAxis dataKey="category" tick={{ fill: "#64748B", fontSize: 11 }} />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, "auto"]}
                  tick={false}
                  axisLine={false}
                />
                <Radar
                  name="Budget"
                  dataKey="budget"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.12}
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                />
                <Radar
                  name="Spent"
                  dataKey="spent"
                  stroke="#7C3AED"
                  fill="#7C3AED"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12, color: "#64748B" }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="rounded-lg border border-border bg-surface p-3 shadow-xl">
                        {payload.map((p, i) => (
                          <p key={i} className="text-sm font-medium" style={{ color: p.color }}>
                            {p.name}: {formatCurrency(p.value as number)}
                          </p>
                        ))}
                      </div>
                    );
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── Key Insights ─────────────────────────────────────────────────────── */}
      <div
        className="animate-fade-in"
        style={{ animationDelay: "360ms" }}
      >
        <div className="mb-4 flex items-center gap-2">
          <PieIcon className="h-4 w-4 text-primary" />
          <h2 className="text-base font-semibold text-foreground">Key Insights</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Insight 1: Biggest expense */}
          {biggestCategory && (
            <div className="glass-card rounded-xl border-l-4 p-4" style={{ borderLeftColor: CATEGORY_CONFIG[biggestCategory.category].color }}>
              <div className="flex items-start gap-3">
                <div
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm"
                  style={{
                    backgroundColor: `${CATEGORY_CONFIG[biggestCategory.category].color}1A`,
                    color: CATEGORY_CONFIG[biggestCategory.category].color,
                  }}
                >
                  <TrendingUp className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Top Expense
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground leading-snug">
                    Your biggest expense is{" "}
                    <span style={{ color: CATEGORY_CONFIG[biggestCategory.category].color }}>
                      {CATEGORY_CONFIG[biggestCategory.category].label}
                    </span>{" "}
                    at {formatCurrency(biggestCategory.amount)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Insight 2: Food trend */}
          <div
            className="glass-card rounded-xl border-l-4 p-4"
            style={{ borderLeftColor: foodChange <= 0 ? "#10B981" : "#F43F5E" }}
          >
            <div className="flex items-start gap-3">
              <div
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm"
                style={{
                  backgroundColor: foodChange <= 0 ? "#10B9811A" : "#F43F5E1A",
                  color: foodChange <= 0 ? "#10B981" : "#F43F5E",
                }}
              >
                {foodChange <= 0 ? (
                  <TrendingDown className="h-4 w-4" />
                ) : (
                  <TrendingUp className="h-4 w-4" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Food Trend
                </p>
                <p className="mt-1 text-sm font-medium text-foreground leading-snug">
                  {foodChange <= 0
                    ? `Spending ${Math.abs(foodChange).toFixed(0)}% less on Food vs last month`
                    : `Spending ${Math.abs(foodChange).toFixed(0)}% more on Food vs last month`}
                </p>
              </div>
            </div>
          </div>

          {/* Insight 3: Subscriptions */}
          <div className="glass-card rounded-xl border-l-4 border-l-[#A855F7] p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#A855F71A] text-sm text-[#A855F7]">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Subscriptions
                </p>
                <p className="mt-1 text-sm font-medium text-foreground leading-snug">
                  <span className="text-[#A855F7]">{formatCurrency(subscriptionTotal)}/mo</span>{" "}
                  across {activeSubscriptions.length} active services
                </p>
              </div>
            </div>
          </div>

          {/* Insight 4: Savings rate */}
          <div
            className="glass-card rounded-xl border-l-4 p-4"
            style={{ borderLeftColor: savingsRate >= 20 ? "#10B981" : savingsRate >= 10 ? "#F59E0B" : "#F43F5E" }}
          >
            <div className="flex items-start gap-3">
              <div
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm"
                style={{
                  backgroundColor:
                    savingsRate >= 20 ? "#10B9811A" : savingsRate >= 10 ? "#F59E0B1A" : "#F43F5E1A",
                  color: savingsRate >= 20 ? "#10B981" : savingsRate >= 10 ? "#F59E0B" : "#F43F5E",
                }}
              >
                <ArrowUpRight className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Savings Rate
                </p>
                <p className="mt-1 text-sm font-medium text-foreground leading-snug">
                  {savingsRate >= 20
                    ? `Excellent! Saving ${savingsRate.toFixed(1)}% of income`
                    : savingsRate >= 10
                      ? `Good — saving ${savingsRate.toFixed(1)}% of income`
                      : `Low savings rate of ${savingsRate.toFixed(1)}% — aim for 20%`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
