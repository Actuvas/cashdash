"use client";

import { useCashDashStore } from "@/lib/store";
import { cn, formatCurrency, generateId } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import type { DebtAccount, DebtType } from "@/lib/types";
import { useState, useMemo } from "react";
import {
  TrendingDown,
  Plus,
  Edit2,
  Trash2,
  CreditCard,
  GraduationCap,
  Home,
  Car,
  Banknote,
  AlertTriangle,
  Calendar,
  Percent,
  DollarSign,
  ArrowDown,
  Zap,
  Snowflake,
  Calculator,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

// ─── Constants ────────────────────────────────────────────────────────────────

const DEBT_TYPE_LABELS: Record<DebtType, string> = {
  credit_card: "Credit Card",
  student_loan: "Student Loan",
  mortgage: "Mortgage",
  auto_loan: "Auto Loan",
  personal_loan: "Personal Loan",
  medical: "Medical",
  other: "Other",
};

const DEBT_TYPE_OPTIONS: DebtType[] = [
  "credit_card",
  "student_loan",
  "mortgage",
  "auto_loan",
  "personal_loan",
  "medical",
  "other",
];

const PRESET_COLORS = [
  "#7C3AED",
  "#3B82F6",
  "#F59E0B",
  "#10B981",
  "#F43F5E",
  "#EC4899",
  "#06B6D4",
  "#A855F7",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getDebtIcon(type: DebtType, className = "h-5 w-5") {
  switch (type) {
    case "credit_card":
      return <CreditCard className={className} />;
    case "student_loan":
      return <GraduationCap className={className} />;
    case "mortgage":
      return <Home className={className} />;
    case "auto_loan":
      return <Car className={className} />;
    default:
      return <Banknote className={className} />;
  }
}

function getProjectedPayoffDate(balance: number, minimumPayment: number): string {
  if (minimumPayment <= 0 || balance <= 0) return "N/A";
  const months = Math.ceil(balance / minimumPayment);
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function getMonthsToPayoff(balance: number, minimumPayment: number): number {
  if (minimumPayment <= 0 || balance <= 0) return 0;
  return Math.ceil(balance / minimumPayment);
}

function getTotalInterestMinimum(
  balance: number,
  interestRate: number,
  minimumPayment: number
): number {
  if (minimumPayment <= 0 || balance <= 0) return 0;
  const monthlyRate = interestRate / 100 / 12;
  let remaining = balance;
  let totalInterest = 0;
  const maxIterations = 600;
  let iterations = 0;
  while (remaining > 0.01 && iterations < maxIterations) {
    const interest = remaining * monthlyRate;
    totalInterest += interest;
    remaining = remaining + interest - minimumPayment;
    if (remaining < 0) remaining = 0;
    iterations++;
  }
  return totalInterest;
}

function getTotalInterestWithExtra(
  balance: number,
  interestRate: number,
  minimumPayment: number,
  extra: number
): number {
  const payment = minimumPayment + extra;
  return getTotalInterestMinimum(balance, interestRate, payment);
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Strategy = "snowball" | "avalanche";

interface FormState {
  name: string;
  balance: string;
  originalBalance: string;
  interestRate: string;
  minimumPayment: string;
  type: DebtType;
  dueDate: string;
  color: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  balance: "",
  originalBalance: "",
  interestRate: "",
  minimumPayment: "",
  type: "credit_card",
  dueDate: "1",
  color: "#7C3AED",
};

// ─── Subcomponents ────────────────────────────────────────────────────────────

function SummaryCard({
  title,
  value,
  sub,
  icon,
  color,
  delay,
}: {
  title: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  color: string;
  delay: number;
}) {
  return (
    <div
      className="glass-card rounded-xl p-5 stat-shimmer animate-fade-in hover:border-primary/30 transition-all duration-200"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </p>
          <p className="text-2xl font-bold" style={{ color }}>
            {value}
          </p>
          {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
        </div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${color}1A`, color }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

interface TooltipPayload {
  name: string;
  value: number;
  color: string;
}

function CustomChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-surface p-3 shadow-xl text-xs space-y-1">
      <p className="text-muted-foreground font-medium mb-1.5">
        Month {label}
      </p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-semibold text-foreground">
            {formatCurrency(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DebtPage() {
  const { debts, addDebt, updateDebt, deleteDebt } = useCashDashStore();

  const [strategy, setStrategy] = useState<Strategy>("avalanche");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtAccount | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // ─── Derived Summary Stats ─────────────────────────────────────────────────

  const totalDebt = useMemo(
    () => debts.reduce((sum, d) => sum + d.balance, 0),
    [debts]
  );

  const totalOriginal = useMemo(
    () => debts.reduce((sum, d) => sum + d.originalBalance, 0),
    [debts]
  );

  const totalPaidOff = useMemo(
    () => debts.reduce((sum, d) => sum + Math.max(0, d.originalBalance - d.balance), 0),
    [debts]
  );

  const totalMonthlyPayments = useMemo(
    () => debts.reduce((sum, d) => sum + d.minimumPayment, 0),
    [debts]
  );

  const avgInterestRate = useMemo(() => {
    if (debts.length === 0) return 0;
    const totalWeighted = debts.reduce(
      (sum, d) => sum + d.interestRate * d.balance,
      0
    );
    return totalDebt > 0 ? totalWeighted / totalDebt : 0;
  }, [debts, totalDebt]);

  const overallProgress = totalOriginal > 0 ? (totalPaidOff / totalOriginal) * 100 : 0;

  // ─── Strategy Calculations ─────────────────────────────────────────────────

  const snowballDebts = useMemo(
    () => [...debts].sort((a, b) => a.balance - b.balance),
    [debts]
  );

  const avalancheDebts = useMemo(
    () => [...debts].sort((a, b) => b.interestRate - a.interestRate),
    [debts]
  );

  const snowballMonths = useMemo(
    () =>
      snowballDebts.reduce(
        (max, d) => Math.max(max, getMonthsToPayoff(d.balance, d.minimumPayment)),
        0
      ),
    [snowballDebts]
  );

  const avalancheMonths = useMemo(
    () =>
      avalancheDebts.reduce(
        (max, d) => Math.max(max, getMonthsToPayoff(d.balance, d.minimumPayment)),
        0
      ),
    [avalancheDebts]
  );

  const snowballInterest = useMemo(
    () =>
      snowballDebts.reduce(
        (sum, d) => sum + getTotalInterestMinimum(d.balance, d.interestRate, d.minimumPayment),
        0
      ),
    [snowballDebts]
  );

  const avalancheInterest = useMemo(
    () =>
      avalancheDebts.reduce(
        (sum, d) => sum + getTotalInterestMinimum(d.balance, d.interestRate, d.minimumPayment),
        0
      ),
    [avalancheDebts]
  );

  const strategyPayoffDate = (months: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  };

  // ─── Projection Chart Data ─────────────────────────────────────────────────

  const projectionData = useMemo(() => {
    if (debts.length === 0) return [];
    const maxMonths = Math.min(
      debts.reduce(
        (max, d) => Math.max(max, getMonthsToPayoff(d.balance, d.minimumPayment)),
        0
      ),
      120
    );

    const points: Record<string, number | string>[] = [];
    for (let month = 0; month <= maxMonths; month += Math.max(1, Math.floor(maxMonths / 24))) {
      const point: Record<string, number | string> = { month };
      debts.forEach((d) => {
        const monthlyRate = d.interestRate / 100 / 12;
        let remaining = d.balance;
        for (let i = 0; i < month; i++) {
          const interest = remaining * monthlyRate;
          remaining = Math.max(0, remaining + interest - d.minimumPayment);
        }
        point[d.name] = Math.round(remaining);
      });
      points.push(point);
    }
    return points;
  }, [debts]);

  // ─── Interest Cost Analysis ────────────────────────────────────────────────

  const interestRows = useMemo(() => {
    const extraAmounts = [0, 100, 200, 500];
    return extraAmounts.map((extra) => {
      const totalInterest = debts.reduce(
        (sum, d) =>
          sum + getTotalInterestWithExtra(d.balance, d.interestRate, d.minimumPayment, extra),
        0
      );
      const maxMonths = debts.reduce((max, d) => {
        const payment = d.minimumPayment + extra;
        return Math.max(max, getMonthsToPayoff(d.balance, payment));
      }, 0);
      return { extra, totalInterest, months: maxMonths };
    });
  }, [debts]);

  const baselineInterest = interestRows[0]?.totalInterest ?? 0;

  // ─── Modal Handlers ────────────────────────────────────────────────────────

  function openAdd() {
    setEditingDebt(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(debt: DebtAccount) {
    setEditingDebt(debt);
    setForm({
      name: debt.name,
      balance: String(debt.balance),
      originalBalance: String(debt.originalBalance),
      interestRate: String(debt.interestRate),
      minimumPayment: String(debt.minimumPayment),
      type: debt.type,
      dueDate: String(debt.dueDate),
      color: debt.color,
    });
    setModalOpen(true);
  }

  function handleSave() {
    const parsed: DebtAccount = {
      id: editingDebt?.id ?? generateId(),
      name: form.name.trim(),
      balance: parseFloat(form.balance) || 0,
      originalBalance: parseFloat(form.originalBalance) || 0,
      interestRate: parseFloat(form.interestRate) || 0,
      minimumPayment: parseFloat(form.minimumPayment) || 0,
      type: form.type,
      dueDate: parseInt(form.dueDate) || 1,
      color: form.color,
    };
    if (!parsed.name) return;
    if (editingDebt) {
      updateDebt(editingDebt.id, parsed);
    } else {
      addDebt(parsed);
    }
    setModalOpen(false);
  }

  function handleDelete(id: string) {
    deleteDebt(id);
    setDeleteConfirm(null);
    if (editingDebt?.id === id) setModalOpen(false);
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  const activeDebts = strategy === "snowball" ? snowballDebts : avalancheDebts;

  return (
    <div className="space-y-8 p-6">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <TrendingDown className="h-6 w-6 text-accent-red" />
            Debt Tracker
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Track balances, plan payoff strategies, and crush your debt.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white shadow-lg hover:bg-primary-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Debt
        </button>
      </div>

      {/* ── Summary Cards ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard
          title="Total Debt"
          value={formatCurrency(totalDebt)}
          sub={`${debts.length} account${debts.length !== 1 ? "s" : ""}`}
          icon={<DollarSign className="h-5 w-5" />}
          color="#F43F5E"
          delay={0}
        />
        <SummaryCard
          title="Total Paid Off"
          value={formatCurrency(totalPaidOff)}
          sub={`${overallProgress.toFixed(1)}% of original debt`}
          icon={<ArrowDown className="h-5 w-5" />}
          color="#10B981"
          delay={60}
        />
        <SummaryCard
          title="Avg Interest Rate"
          value={`${avgInterestRate.toFixed(2)}%`}
          sub="Weighted by balance"
          icon={<Percent className="h-5 w-5" />}
          color="#F59E0B"
          delay={120}
        />
        <SummaryCard
          title="Monthly Payments"
          value={formatCurrency(totalMonthlyPayments)}
          sub="Minimum payments"
          icon={<Calendar className="h-5 w-5" />}
          color="#7C3AED"
          delay={180}
        />
      </div>

      {/* ── Overall Progress Bar ────────────────────────────────────────────── */}
      {debts.length > 0 && (
        <div
          className="glass-card rounded-xl p-5 animate-fade-in"
          style={{ animationDelay: "240ms" }}
        >
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">Overall Payoff Progress</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Paid{" "}
                <span className="text-accent-green font-medium">
                  {formatCurrency(totalPaidOff)}
                </span>{" "}
                of{" "}
                <span className="font-medium text-foreground">
                  {formatCurrency(totalOriginal)}
                </span>{" "}
                total original debt
              </p>
            </div>
            <span className="text-2xl font-bold text-accent-green">
              {overallProgress.toFixed(1)}%
            </span>
          </div>
          <div className="relative w-full h-4 rounded-full bg-surface overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${Math.min(overallProgress, 100)}%`,
                background: "linear-gradient(90deg, #10B981, #3B82F6)",
              }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>{formatCurrency(totalPaidOff)} paid</span>
            <span>{formatCurrency(totalDebt)} remaining</span>
          </div>
        </div>
      )}

      {/* ── Payoff Strategy Selector ─────────────────────────────────────────── */}
      {debts.length > 0 && (
        <div
          className="glass-card rounded-xl p-5 animate-fade-in"
          style={{ animationDelay: "300ms" }}
        >
          <div className="mb-4 flex items-center gap-2">
            <Calculator className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold text-foreground">
              Payoff Strategy
            </h2>
          </div>

          {/* Toggle */}
          <div className="flex gap-2 mb-5">
            <button
              onClick={() => setStrategy("snowball")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all",
                strategy === "snowball"
                  ? "bg-primary text-white shadow-lg"
                  : "bg-surface text-muted-foreground hover:text-foreground hover:bg-surface-hover"
              )}
            >
              <Snowflake className="h-4 w-4" />
              Snowball
            </button>
            <button
              onClick={() => setStrategy("avalanche")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all",
                strategy === "avalanche"
                  ? "bg-primary text-white shadow-lg"
                  : "bg-surface text-muted-foreground hover:text-foreground hover:bg-surface-hover"
              )}
            >
              <Zap className="h-4 w-4" />
              Avalanche
            </button>
          </div>

          {/* Strategy description */}
          <p className="text-xs text-muted-foreground mb-5">
            {strategy === "snowball"
              ? "Pay minimums on all debts, then put extra cash toward the smallest balance first. Great for motivation as you eliminate accounts quickly."
              : "Pay minimums on all debts, then attack the highest interest rate first. Mathematically optimal — saves the most money over time."}
          </p>

          {/* Comparison cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div
              className={cn(
                "rounded-lg border p-4 transition-all",
                strategy === "snowball"
                  ? "border-primary/40 bg-primary/5"
                  : "border-border bg-surface/50"
              )}
            >
              <div className="flex items-center gap-2 mb-3">
                <Snowflake
                  className={cn(
                    "h-4 w-4",
                    strategy === "snowball" ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span className="text-sm font-medium text-foreground">Snowball</span>
                {strategy === "snowball" && (
                  <Badge variant="default" className="ml-auto text-xs">
                    Active
                  </Badge>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Projected payoff</span>
                  <span className="font-medium text-foreground">
                    {strategyPayoffDate(snowballMonths)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Total interest</span>
                  <span className="font-medium text-accent-amber">
                    {formatCurrency(snowballInterest)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Months to payoff</span>
                  <span className="font-medium text-foreground">{snowballMonths} mo</span>
                </div>
              </div>
            </div>

            <div
              className={cn(
                "rounded-lg border p-4 transition-all",
                strategy === "avalanche"
                  ? "border-primary/40 bg-primary/5"
                  : "border-border bg-surface/50"
              )}
            >
              <div className="flex items-center gap-2 mb-3">
                <Zap
                  className={cn(
                    "h-4 w-4",
                    strategy === "avalanche" ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span className="text-sm font-medium text-foreground">Avalanche</span>
                {strategy === "avalanche" && (
                  <Badge variant="default" className="ml-auto text-xs">
                    Active
                  </Badge>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Projected payoff</span>
                  <span className="font-medium text-foreground">
                    {strategyPayoffDate(avalancheMonths)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Total interest</span>
                  <span className="font-medium text-accent-amber">
                    {formatCurrency(avalancheInterest)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Months to payoff</span>
                  <span className="font-medium text-foreground">{avalancheMonths} mo</span>
                </div>
              </div>
            </div>
          </div>

          {/* Interest savings callout */}
          {snowballInterest > avalancheInterest && (
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-accent-green/10 border border-accent-green/20 p-3">
              <Zap className="h-4 w-4 text-accent-green flex-shrink-0" />
              <p className="text-xs text-accent-green font-medium">
                Avalanche saves you{" "}
                <span className="font-bold">
                  {formatCurrency(snowballInterest - avalancheInterest)}
                </span>{" "}
                in interest vs. Snowball.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Debt Cards ──────────────────────────────────────────────────────── */}
      <div
        className="animate-fade-in"
        style={{ animationDelay: "360ms" }}
      >
        <h2 className="mb-4 text-base font-semibold text-foreground">
          Your Debts
          {debts.length > 0 && (
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              Ordered by {strategy === "snowball" ? "balance (lowest first)" : "interest rate (highest first)"}
            </span>
          )}
        </h2>

        {debts.length === 0 ? (
          <EmptyState
            icon={<TrendingDown className="h-6 w-6" />}
            title="No debts tracked"
            description="Add your first debt account to start tracking balances and planning your payoff strategy."
            action={
              <button
                onClick={openAdd}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Debt
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {activeDebts.map((debt, index) => {
              const paidOff = Math.max(0, debt.originalBalance - debt.balance);
              const paidPercent =
                debt.originalBalance > 0
                  ? (paidOff / debt.originalBalance) * 100
                  : 0;
              const isHighInterest = debt.interestRate > 15;
              const payoffDate = getProjectedPayoffDate(debt.balance, debt.minimumPayment);

              return (
                <div
                  key={debt.id}
                  className="glass-card rounded-xl p-5 animate-fade-in hover:border-primary/20 transition-all duration-200"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div
                      className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: `${debt.color}1A`,
                        color: debt.color,
                      }}
                    >
                      {getDebtIcon(debt.type)}
                    </div>

                    {/* Main content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-semibold text-foreground text-sm truncate">
                          {debt.name}
                        </h3>
                        <Badge variant="outline">
                          {DEBT_TYPE_LABELS[debt.type]}
                        </Badge>
                        {isHighInterest && (
                          <Badge variant="warning">
                            <AlertTriangle className="h-2.5 w-2.5 mr-1" />
                            High APR
                          </Badge>
                        )}
                        {strategy === "snowball" && index === 0 && (
                          <Badge variant="default">
                            <Snowflake className="h-2.5 w-2.5 mr-1" />
                            Target
                          </Badge>
                        )}
                        {strategy === "avalanche" && index === 0 && (
                          <Badge variant="default">
                            <Zap className="h-2.5 w-2.5 mr-1" />
                            Target
                          </Badge>
                        )}
                      </div>

                      {/* Stats row */}
                      <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 mt-2 sm:grid-cols-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Balance</p>
                          <p className="text-sm font-bold text-accent-red">
                            {formatCurrency(debt.balance)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            of {formatCurrency(debt.originalBalance)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Interest Rate</p>
                          <p
                            className={cn(
                              "text-sm font-bold",
                              isHighInterest ? "text-accent-amber" : "text-foreground"
                            )}
                          >
                            {debt.interestRate}%
                          </p>
                          <p className="text-xs text-muted-foreground">APR</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Min Payment</p>
                          <p className="text-sm font-bold text-foreground">
                            {formatCurrency(debt.minimumPayment)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Due day {debt.dueDate}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Payoff Date</p>
                          <p className="text-sm font-bold text-accent-blue">
                            {payoffDate}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            ~{getMonthsToPayoff(debt.balance, debt.minimumPayment)} months
                          </p>
                        </div>
                      </div>

                      {/* Progress */}
                      <div className="mt-3">
                        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                          <span>
                            <span className="text-accent-green font-medium">
                              {formatCurrency(paidOff)}
                            </span>{" "}
                            paid off
                          </span>
                          <span>{paidPercent.toFixed(1)}%</span>
                        </div>
                        <ProgressBar
                          value={paidOff}
                          max={debt.originalBalance}
                          color={debt.color}
                          size="sm"
                        />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-1.5 flex-shrink-0">
                      <button
                        onClick={() => openEdit(debt)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-hover hover:text-foreground transition-colors"
                        title="Edit debt"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(debt.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent-red/10 hover:text-accent-red transition-colors"
                        title="Delete debt"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Payoff Projection Chart ─────────────────────────────────────────── */}
      {debts.length > 0 && projectionData.length > 0 && (
        <div
          className="glass-card rounded-xl p-5 animate-fade-in"
          style={{ animationDelay: "420ms" }}
        >
          <div className="mb-4 flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-accent-red" />
            <h2 className="text-base font-semibold text-foreground">
              Payoff Projection
            </h2>
            <span className="ml-auto text-xs text-muted-foreground">
              Paying minimums only
            </span>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 mb-4">
            {debts.map((d) => (
              <div key={d.id} className="flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: d.color }}
                />
                <span className="text-xs text-muted-foreground">{d.name}</span>
              </div>
            ))}
          </div>

          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={projectionData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <defs>
                {debts.map((d) => (
                  <linearGradient
                    key={d.id}
                    id={`grad-${d.id}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor={d.color} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={d.color} stopOpacity={0.02} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(42,42,74,0.5)" />
              <XAxis
                dataKey="month"
                tick={{ fill: "#94A3B8", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                label={{
                  value: "Months",
                  position: "insideBottom",
                  offset: -2,
                  fill: "#64748B",
                  fontSize: 11,
                }}
              />
              <YAxis
                tick={{ fill: "#94A3B8", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) =>
                  v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`
                }
                width={52}
              />
              <Tooltip content={<CustomChartTooltip />} />
              {debts.map((d) => (
                <Area
                  key={d.id}
                  type="monotone"
                  dataKey={d.name}
                  stroke={d.color}
                  strokeWidth={2}
                  fill={`url(#grad-${d.id})`}
                  dot={false}
                  activeDot={{ r: 4, fill: d.color }}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Interest Cost Analysis ───────────────────────────────────────────── */}
      {debts.length > 0 && (
        <div
          className="glass-card rounded-xl p-5 animate-fade-in"
          style={{ animationDelay: "480ms" }}
        >
          <div className="mb-4 flex items-center gap-2">
            <Calculator className="h-5 w-5 text-accent-amber" />
            <h2 className="text-base font-semibold text-foreground">
              Interest Cost Analysis
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            See how much you can save by paying more than the minimum each month.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-2 text-left text-xs font-medium text-muted-foreground">
                    Extra / Month
                  </th>
                  <th className="pb-2 text-right text-xs font-medium text-muted-foreground">
                    Total Interest
                  </th>
                  <th className="pb-2 text-right text-xs font-medium text-muted-foreground">
                    Interest Saved
                  </th>
                  <th className="pb-2 text-right text-xs font-medium text-muted-foreground">
                    Months to Payoff
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {interestRows.map((row, i) => {
                  const saved = baselineInterest - row.totalInterest;
                  return (
                    <tr
                      key={row.extra}
                      className={cn(
                        "transition-colors hover:bg-surface-hover/50",
                        i === 0 && "text-muted-foreground"
                      )}
                    >
                      <td className="py-2.5 font-medium text-foreground">
                        {row.extra === 0 ? (
                          <span className="text-muted-foreground">Minimums only</span>
                        ) : (
                          <span className="text-accent-green">
                            +{formatCurrency(row.extra)}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right text-accent-amber font-medium">
                        {formatCurrency(row.totalInterest)}
                      </td>
                      <td className="py-2.5 text-right">
                        {saved > 0 ? (
                          <span className="text-accent-green font-semibold">
                            {formatCurrency(saved)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="py-2.5 text-right text-foreground">
                        {row.months > 0 ? `${row.months} mo` : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Add/Edit Modal ───────────────────────────────────────────────────── */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDebt ? "Edit Debt" : "Add Debt"}
        size="lg"
      >
        <div className="space-y-4">
          {/* Name */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Debt Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              placeholder="e.g. Chase Freedom Card"
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none transition-colors"
            />
          </div>

          {/* Type */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Debt Type
            </label>
            <select
              value={form.type}
              onChange={(e) => setField("type", e.target.value as DebtType)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none transition-colors"
            >
              {DEBT_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {DEBT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          {/* Balance / Original Balance */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Current Balance
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  $
                </span>
                <input
                  type="number"
                  value={form.balance}
                  onChange={(e) => setField("balance", e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full rounded-lg border border-border bg-surface pl-7 pr-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Original Balance
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  $
                </span>
                <input
                  type="number"
                  value={form.originalBalance}
                  onChange={(e) => setField("originalBalance", e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full rounded-lg border border-border bg-surface pl-7 pr-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Interest Rate / Minimum Payment */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Interest Rate (APR)
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={form.interestRate}
                  onChange={(e) => setField("interestRate", e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full rounded-lg border border-border bg-surface px-3 pr-8 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none transition-colors"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  %
                </span>
              </div>
              {parseFloat(form.interestRate) > 15 && (
                <p className="mt-1 text-xs text-accent-amber flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  High interest rate
                </p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Minimum Payment
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  $
                </span>
                <input
                  type="number"
                  value={form.minimumPayment}
                  onChange={(e) => setField("minimumPayment", e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full rounded-lg border border-border bg-surface pl-7 pr-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Due Date */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Due Date (Day of Month)
            </label>
            <input
              type="number"
              value={form.dueDate}
              onChange={(e) => setField("dueDate", e.target.value)}
              placeholder="1"
              min="1"
              max="31"
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none transition-colors"
            />
          </div>

          {/* Color */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Color
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setField("color", c)}
                  className={cn(
                    "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
                    form.color === c
                      ? "border-white scale-110"
                      : "border-transparent"
                  )}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
              <input
                type="color"
                value={form.color}
                onChange={(e) => setField("color", e.target.value)}
                className="h-7 w-7 rounded-full cursor-pointer border-0 bg-transparent p-0"
                title="Custom color"
              />
            </div>
          </div>

          {/* Quick preview */}
          {form.balance && form.minimumPayment && (
            <div className="rounded-lg border border-border bg-surface/50 p-3 text-xs space-y-1">
              <p className="font-medium text-foreground mb-1.5">Preview</p>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Projected payoff</span>
                <span className="text-foreground">
                  {getProjectedPayoffDate(
                    parseFloat(form.balance) || 0,
                    parseFloat(form.minimumPayment) || 1
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Months to payoff</span>
                <span className="text-foreground">
                  {getMonthsToPayoff(
                    parseFloat(form.balance) || 0,
                    parseFloat(form.minimumPayment) || 1
                  )}{" "}
                  months
                </span>
              </div>
              {form.originalBalance && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="text-accent-green">
                    {(
                      (Math.max(
                        0,
                        (parseFloat(form.originalBalance) || 0) -
                          (parseFloat(form.balance) || 0)
                      ) /
                        ((parseFloat(form.originalBalance) || 1))) *
                      100
                    ).toFixed(1)}
                    % paid off
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Footer buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <div>
              {editingDebt && (
                <button
                  onClick={() => setDeleteConfirm(editingDebt.id)}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-accent-red hover:bg-accent-red/10 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-surface-hover transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!form.name.trim()}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {editingDebt ? "Save Changes" : "Add Debt"}
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* ── Delete Confirm Modal ─────────────────────────────────────────────── */}
      <Modal
        open={deleteConfirm !== null}
        onClose={() => setDeleteConfirm(null)}
        title="Delete Debt"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">
              {debts.find((d) => d.id === deleteConfirm)?.name ?? "this debt"}
            </span>
            ? This action cannot be undone.
          </p>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setDeleteConfirm(null)}
              className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-surface-hover transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
              className="rounded-lg bg-accent-red px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
