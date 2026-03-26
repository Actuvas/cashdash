"use client";

import { useCashDashStore } from "@/lib/store";
import { cn, formatCurrency, formatDate, generateId } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import type { SavingsGoal } from "@/lib/types";
import { useState } from "react";
import {
  Target,
  Plus,
  Edit2,
  Trash2,
  TrendingUp,
  Calendar,
  DollarSign,
  Gift,
  Home,
  Car,
  Plane,
  Shield,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  Shield,
  Car,
  Plane,
  Home,
  Target,
  Gift,
  Sparkles,
};

const ICON_OPTIONS = [
  { key: "Shield", label: "Emergency" },
  { key: "Car", label: "Car" },
  { key: "Plane", label: "Travel" },
  { key: "Home", label: "Home" },
  { key: "Target", label: "Goal" },
  { key: "Gift", label: "Gift" },
  { key: "Sparkles", label: "Other" },
];

const PRESET_COLORS = [
  "#10B981",
  "#3B82F6",
  "#F59E0B",
  "#7C3AED",
  "#F43F5E",
  "#06B6D4",
  "#A855F7",
  "#F97316",
];

function getIcon(
  iconKey: string,
  className?: string,
  style?: React.CSSProperties
) {
  const Icon = ICON_MAP[iconKey] ?? Target;
  return <Icon className={className} style={style} />;
}

/** Days between today and a deadline string. Negative = past due. */
function daysUntil(deadline: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(deadline);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** Whole months remaining until deadline (minimum 1 to avoid div-by-zero). */
function monthsUntil(deadline: string): number {
  const today = new Date();
  const target = new Date(deadline);
  const diff =
    (target.getFullYear() - today.getFullYear()) * 12 +
    (target.getMonth() - today.getMonth());
  return Math.max(diff, 1);
}

/** Projected date for a given milestone pct based on recent avg monthly contribution. */
function projectedMilestoneDate(
  goal: SavingsGoal,
  milestonePct: number
): string | null {
  const milestoneAmount = goal.targetAmount * (milestonePct / 100);
  if (goal.currentAmount >= milestoneAmount) return null; // already passed

  // Average monthly contribution from last 3 contributions
  const sorted = [...goal.contributions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  if (sorted.length < 2) return null;

  // Group by month and average
  const monthlyMap: Record<string, number> = {};
  for (const c of sorted) {
    const key = c.date.slice(0, 7);
    monthlyMap[key] = (monthlyMap[key] ?? 0) + c.amount;
  }
  const monthlyAmounts = Object.values(monthlyMap);
  const avgMonthly =
    monthlyAmounts.reduce((a, b) => a + b, 0) / monthlyAmounts.length;

  if (avgMonthly <= 0) return null;

  const monthsNeeded = Math.ceil(
    (milestoneAmount - goal.currentAmount) / avgMonthly
  );
  const projected = new Date();
  projected.setMonth(projected.getMonth() + monthsNeeded);
  return projected.toISOString().split("T")[0];
}

/** Build contribution chart data: last 6 months rolling. */
function buildChartData(contributions: SavingsGoal["contributions"]) {
  const now = new Date();
  const months: { month: string; amount: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.toISOString().slice(0, 7);
    const label = d.toLocaleString("en-US", { month: "short" });
    const amount = contributions
      .filter((c) => c.date.startsWith(key))
      .reduce((sum, c) => sum + c.amount, 0);
    months.push({ month: label, amount });
  }
  return months;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function CircularProgress({
  percentage,
  color,
  size = 120,
}: {
  percentage: number;
  color: string;
  size?: number;
}) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="#2A2A4A"
        strokeWidth="8"
        fill="none"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth="8"
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="transition-all duration-1000"
      />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Summary card
// ---------------------------------------------------------------------------

function SummaryCard({
  label,
  value,
  sub,
  accent,
  icon,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="glass-card rounded-xl p-5 flex items-center gap-4">
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: accent ? `${accent}20` : "rgba(124,58,237,0.12)" }}
      >
        <span style={{ color: accent ?? "#7C3AED" }}>{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
        <p className="text-xl font-bold text-foreground truncate">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Milestones timeline
// ---------------------------------------------------------------------------

const MILESTONES = [25, 50, 75, 100] as const;

function MilestonesTimeline({ goal }: { goal: SavingsGoal }) {
  const pct = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);

  return (
    <div className="mt-5 pt-4 border-t border-border">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
        Milestones
      </p>
      <div className="relative">
        {/* Track line */}
        <div className="absolute top-3 left-0 right-0 h-0.5 bg-border" />
        <div
          className="absolute top-3 left-0 h-0.5 transition-all duration-700"
          style={{
            width: `${Math.min(pct, 100)}%`,
            backgroundColor: goal.color,
          }}
        />

        <div className="relative flex justify-between">
          {MILESTONES.map((m) => {
            const done = pct >= m;
            const projected = !done ? projectedMilestoneDate(goal, m) : null;
            return (
              <div key={m} className="flex flex-col items-center gap-1.5">
                {/* Node */}
                <div
                  className={cn(
                    "relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold transition-all duration-500",
                    done
                      ? "border-transparent text-white"
                      : "border-border bg-surface text-muted-foreground"
                  )}
                  style={done ? { backgroundColor: goal.color } : {}}
                >
                  {done ? (
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 10 10"
                      fill="none"
                    >
                      <path
                        d="M1.5 5L3.8 7.5L8.5 2.5"
                        stroke="white"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <span style={{ fontSize: 8 }}>{m}%</span>
                  )}
                </div>

                {/* Labels */}
                <div className="text-center">
                  <p
                    className="text-xs font-semibold"
                    style={{ color: done ? goal.color : undefined }}
                  >
                    {m}%
                  </p>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    {formatCurrency(goal.targetAmount * (m / 100))}
                  </p>
                  {projected && (
                    <p className="text-[9px] text-muted-foreground/70 leading-tight mt-0.5">
                      ~{formatDate(projected, "MMM yyyy")}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Goal card
// ---------------------------------------------------------------------------

function GoalCard({
  goal,
  index,
  onContribute,
  onEdit,
  onDelete,
}: {
  goal: SavingsGoal;
  index: number;
  onContribute: (goal: SavingsGoal) => void;
  onEdit: (goal: SavingsGoal) => void;
  onDelete: (id: string) => void;
}) {
  const pct = Math.min(
    Math.round((goal.currentAmount / goal.targetAmount) * 100),
    100
  );
  const chartData = buildChartData(goal.contributions);
  const remaining = goal.targetAmount - goal.currentAmount;

  const deadlineDays = goal.deadline ? daysUntil(goal.deadline) : null;
  const monthsLeft = goal.deadline ? monthsUntil(goal.deadline) : null;
  const monthlyPace =
    remaining > 0 && monthsLeft ? remaining / monthsLeft : 0;

  const deadlineBadgeVariant =
    deadlineDays === null
      ? "outline"
      : deadlineDays < 0
      ? "danger"
      : deadlineDays < 60
      ? "warning"
      : "success";

  return (
    <div
      className="glass-card rounded-xl p-5 flex flex-col gap-4 hover:border-opacity-80 transition-all duration-300 animate-fade-in group"
      style={{
        animationDelay: `${index * 80}ms`,
        borderColor: `${goal.color}30`,
      }}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl shrink-0"
            style={{ backgroundColor: `${goal.color}20` }}
          >
            {getIcon(goal.icon, "h-5 w-5", { color: goal.color })}
          </div>
          <div>
            <h3 className="font-bold text-foreground text-base leading-tight">
              {goal.name}
            </h3>
            {pct >= 100 && (
              <Badge variant="success" className="mt-0.5 text-[10px]">
                Completed
              </Badge>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={() => onEdit(goal)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-hover transition-colors"
            aria-label="Edit goal"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onDelete(goal.id)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:text-accent-red hover:bg-accent-red/10 transition-colors"
            aria-label="Delete goal"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Circular progress */}
      <div className="flex flex-col items-center gap-1">
        <div className="relative inline-flex items-center justify-center">
          <CircularProgress percentage={pct} color={goal.color} size={120} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className="text-2xl font-bold leading-none"
              style={{ color: goal.color }}
            >
              {pct}%
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              saved
            </span>
          </div>
        </div>

        {/* Amount display */}
        <div className="text-center">
          <p className="text-sm font-semibold text-foreground">
            {formatCurrency(goal.currentAmount)}{" "}
            <span className="text-muted-foreground font-normal">of</span>{" "}
            {formatCurrency(goal.targetAmount)}
          </p>
          {remaining > 0 && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatCurrency(remaining)} remaining
            </p>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-2">
        {/* Deadline */}
        <div className="rounded-lg bg-surface/60 p-2.5">
          <div className="flex items-center gap-1.5 mb-1">
            <Calendar className="h-3 w-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
              Deadline
            </span>
          </div>
          {goal.deadline ? (
            <>
              <p className="text-xs font-semibold text-foreground">
                {formatDate(goal.deadline, "MMM d, yyyy")}
              </p>
              <Badge variant={deadlineBadgeVariant} className="mt-1 text-[9px] px-1.5 py-0">
                {deadlineDays! < 0
                  ? "Overdue"
                  : deadlineDays === 0
                  ? "Today"
                  : `${deadlineDays}d left`}
              </Badge>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">No deadline</p>
          )}
        </div>

        {/* Monthly pace */}
        <div className="rounded-lg bg-surface/60 p-2.5">
          <div className="flex items-center gap-1.5 mb-1">
            <TrendingUp className="h-3 w-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
              Monthly pace
            </span>
          </div>
          {monthlyPace > 0 ? (
            <>
              <p className="text-xs font-semibold text-foreground">
                {formatCurrency(monthlyPace)}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                needed/mo
              </p>
            </>
          ) : (
            <p className="text-xs text-accent-green font-semibold">On track</p>
          )}
        </div>
      </div>

      {/* Mini contribution chart */}
      {goal.contributions.length > 0 && (
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">
            Contribution history
          </p>
          <div className="h-14">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 2, right: 2, left: -30, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id={`gradient-${goal.id}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={goal.color}
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor={goal.color}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 8, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#12122A",
                    border: "1px solid #2A2A4A",
                    borderRadius: 6,
                    fontSize: 10,
                    color: "#F8FAFC",
                  }}
                  formatter={(v) => [formatCurrency(Number(v ?? 0)), "Contributed"]}
                  labelStyle={{ color: "#94A3B8", fontSize: 9 }}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke={goal.color}
                  strokeWidth={1.5}
                  fill={`url(#gradient-${goal.id})`}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Milestones */}
      <MilestonesTimeline goal={goal} />

      {/* Add Funds button */}
      <button
        onClick={() => onContribute(goal)}
        className="flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all duration-200 hover:opacity-90 active:scale-[0.98]"
        style={{
          backgroundColor: `${goal.color}20`,
          color: goal.color,
          border: `1px solid ${goal.color}40`,
        }}
      >
        <DollarSign className="h-4 w-4" />
        Add Funds
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Contribute modal
// ---------------------------------------------------------------------------

function ContributeModal({
  goal,
  onClose,
}: {
  goal: SavingsGoal | null;
  onClose: () => void;
}) {
  const contributeToGoal = useCashDashStore((s) => s.contributeToGoal);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  if (!goal) return null;

  const pct = Math.min(
    Math.round((goal.currentAmount / goal.targetAmount) * 100),
    100
  );

  function handleSubmit() {
    const val = parseFloat(amount);
    if (!amount || isNaN(val) || val <= 0) {
      setError("Enter a valid amount.");
      return;
    }
    contributeToGoal(goal!.id, val);
    setAmount("");
    setError("");
    onClose();
  }

  return (
    <Modal open={!!goal} onClose={onClose} title="Add Funds" size="sm">
      {/* Goal info */}
      <div
        className="flex items-center gap-3 rounded-lg p-3 mb-5"
        style={{ backgroundColor: `${goal.color}12`, border: `1px solid ${goal.color}30` }}
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${goal.color}20` }}
        >
          {getIcon(goal.icon, "h-5 w-5", { color: goal.color })}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground text-sm">{goal.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatCurrency(goal.currentAmount)} of{" "}
            {formatCurrency(goal.targetAmount)}
          </p>
        </div>
        <span
          className="text-sm font-bold shrink-0"
          style={{ color: goal.color }}
        >
          {pct}%
        </span>
      </div>

      {/* Progress */}
      <ProgressBar
        value={goal.currentAmount}
        max={goal.targetAmount}
        color={goal.color}
        size="md"
        className="mb-5"
      />

      {/* Amount input */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-foreground mb-1.5">
          Contribution Amount
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">
            $
          </span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            placeholder="0.00"
            className="w-full rounded-lg border border-border bg-surface px-8 py-2.5 text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:border-transparent"
            style={{ "--tw-ring-color": goal.color } as React.CSSProperties}
            autoFocus
          />
        </div>
        {error && (
          <p className="mt-1.5 text-xs text-accent-red">{error}</p>
        )}
      </div>

      {/* Quick amount shortcuts */}
      <div className="flex gap-2 mb-5">
        {[50, 100, 250, 500].map((preset) => (
          <button
            key={preset}
            onClick={() => {
              setAmount(String(preset));
              setError("");
            }}
            className="flex-1 rounded-lg py-1.5 text-xs font-medium border border-border text-muted-foreground hover:border-opacity-70 hover:text-foreground transition-colors"
            style={{
              borderColor: amount === String(preset) ? goal.color : undefined,
              color: amount === String(preset) ? goal.color : undefined,
              backgroundColor:
                amount === String(preset) ? `${goal.color}10` : undefined,
            }}
          >
            ${preset}
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onClose}
          className="flex-1 rounded-lg border border-border py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-surface-hover transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          className="flex-1 rounded-lg py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-[0.98]"
          style={{ backgroundColor: goal.color }}
        >
          Contribute
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Add / Edit goal modal
// ---------------------------------------------------------------------------

const EMPTY_FORM = {
  name: "",
  targetAmount: "",
  currentAmount: "",
  deadline: "",
  icon: "Target",
  color: "#7C3AED",
};

function GoalFormModal({
  editingGoal,
  onClose,
}: {
  editingGoal: SavingsGoal | "new" | null;
  onClose: () => void;
}) {
  const addGoal = useCashDashStore((s) => s.addGoal);
  const updateGoal = useCashDashStore((s) => s.updateGoal);
  const deleteGoal = useCashDashStore((s) => s.deleteGoal);

  const isNew = editingGoal === "new";
  const existing = !isNew && editingGoal ? editingGoal : null;

  const [form, setForm] = useState(() =>
    existing
      ? {
          name: existing.name,
          targetAmount: String(existing.targetAmount),
          currentAmount: String(existing.currentAmount),
          deadline: existing.deadline ?? "",
          icon: existing.icon,
          color: existing.color,
        }
      : { ...EMPTY_FORM }
  );
  const [errors, setErrors] = useState<Partial<typeof EMPTY_FORM>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!editingGoal) return null;

  function setField<K extends keyof typeof EMPTY_FORM>(
    key: K,
    value: string
  ) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  function validate() {
    const e: Partial<typeof EMPTY_FORM> = {};
    if (!form.name.trim()) e.name = "Name is required.";
    const target = parseFloat(form.targetAmount);
    if (!form.targetAmount || isNaN(target) || target <= 0)
      e.targetAmount = "Enter a valid target amount.";
    const current = parseFloat(form.currentAmount);
    if (form.currentAmount && (isNaN(current) || current < 0))
      e.currentAmount = "Enter a valid amount.";
    return e;
  }

  function handleSave() {
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }

    const payload: Omit<SavingsGoal, "id"> = {
      name: form.name.trim(),
      targetAmount: parseFloat(form.targetAmount),
      currentAmount: parseFloat(form.currentAmount) || 0,
      deadline: form.deadline || undefined,
      icon: form.icon,
      color: form.color,
      contributions: existing?.contributions ?? [],
    };

    if (isNew) {
      addGoal({ ...payload, id: generateId() });
    } else {
      updateGoal(existing!.id, payload);
    }
    onClose();
  }

  function handleDelete() {
    if (!existing) return;
    deleteGoal(existing.id);
    onClose();
  }

  return (
    <Modal
      open={!!editingGoal}
      onClose={onClose}
      title={isNew ? "New Savings Goal" : "Edit Goal"}
      size="md"
    >
      <div className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Goal Name
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setField("name", e.target.value)}
            placeholder="e.g. Emergency Fund"
            className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-accent-red">{errors.name}</p>
          )}
        </div>

        {/* Target and Current amounts */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Target Amount
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                $
              </span>
              <input
                type="number"
                min="1"
                step="1"
                value={form.targetAmount}
                onChange={(e) => setField("targetAmount", e.target.value)}
                placeholder="10,000"
                className="w-full rounded-lg border border-border bg-surface pl-7 pr-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent"
              />
            </div>
            {errors.targetAmount && (
              <p className="mt-1 text-xs text-accent-red">{errors.targetAmount}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Current Amount
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                $
              </span>
              <input
                type="number"
                min="0"
                step="1"
                value={form.currentAmount}
                onChange={(e) => setField("currentAmount", e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-border bg-surface pl-7 pr-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent"
              />
            </div>
            {errors.currentAmount && (
              <p className="mt-1 text-xs text-accent-red">{errors.currentAmount}</p>
            )}
          </div>
        </div>

        {/* Deadline */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Deadline{" "}
            <span className="text-muted-foreground font-normal">(optional)</span>
          </label>
          <input
            type="date"
            value={form.deadline}
            onChange={(e) => setField("deadline", e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent [color-scheme:dark]"
          />
        </div>

        {/* Icon selector */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Icon
          </label>
          <div className="grid grid-cols-7 gap-2">
            {ICON_OPTIONS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setField("icon", key)}
                title={label}
                className="flex flex-col items-center gap-1 rounded-lg p-2 border transition-all duration-150"
                style={{
                  borderColor:
                    form.icon === key ? form.color : "rgba(42,42,74,0.6)",
                  backgroundColor:
                    form.icon === key ? `${form.color}15` : "transparent",
                }}
              >
                {getIcon(
                  key,
                  "h-4 w-4",
                  form.icon === key ? { color: form.color } : { color: "#64748B" }
                )}
                <span
                  className="text-[9px] leading-tight"
                  style={{
                    color: form.icon === key ? form.color : "#64748B",
                  }}
                >
                  {label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Color selector */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Color
          </label>
          <div className="flex gap-2 flex-wrap">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setField("color", c)}
                className="h-7 w-7 rounded-full transition-all duration-150 hover:scale-110"
                style={{
                  backgroundColor: c,
                  outline:
                    form.color === c ? `2px solid ${c}` : "2px solid transparent",
                  outlineOffset: 2,
                }}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 mt-6">
        {!isNew && !confirmDelete && (
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex items-center gap-1.5 rounded-lg border border-accent-red/30 px-3 py-2.5 text-sm font-semibold text-accent-red hover:bg-accent-red/10 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        )}
        {confirmDelete && (
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 rounded-lg bg-accent-red px-3 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Confirm Delete
          </button>
        )}
        <div className="flex gap-3 ml-auto">
          <button
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-surface-hover transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:opacity-90"
            style={{ backgroundColor: form.color }}
          >
            <ArrowRight className="h-4 w-4" />
            {isNew ? "Create Goal" : "Save Changes"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function GoalsPage() {
  const goals = useCashDashStore((s) => s.goals);

  const [contributeTarget, setContributeTarget] = useState<SavingsGoal | null>(
    null
  );
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | "new" | null>(
    null
  );

  // Summary totals
  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
  const overallPct =
    totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  const completedCount = goals.filter(
    (g) => g.currentAmount >= g.targetAmount
  ).length;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Savings Goals</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track your progress toward every financial milestone
          </p>
        </div>
        <button
          onClick={() => setEditingGoal("new")}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Goal
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard
          label="Total Saved"
          value={formatCurrency(totalSaved)}
          sub={`Across ${goals.length} goal${goals.length !== 1 ? "s" : ""}`}
          accent="#10B981"
          icon={<DollarSign className="h-6 w-6" />}
        />
        <SummaryCard
          label="Total Target"
          value={formatCurrency(totalTarget)}
          sub={`${completedCount} goal${completedCount !== 1 ? "s" : ""} completed`}
          accent="#3B82F6"
          icon={<Target className="h-6 w-6" />}
        />
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs text-muted-foreground">Overall Progress</p>
              <p className="text-xl font-bold text-foreground mt-0.5">
                {overallPct}%
              </p>
            </div>
            <div
              className="flex h-12 w-12 items-center justify-center rounded-xl"
              style={{ backgroundColor: "#7C3AED20" }}
            >
              <TrendingUp className="h-6 w-6 text-primary" />
            </div>
          </div>
          <ProgressBar
            value={totalSaved}
            max={totalTarget || 1}
            color="#7C3AED"
            size="md"
          />
          <p className="text-xs text-muted-foreground mt-2">
            {formatCurrency(totalTarget - totalSaved)} left to reach all goals
          </p>
        </div>
      </div>

      {/* Goals grid */}
      {goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-7 w-7" />}
          title="No savings goals yet"
          description="Set your first savings goal to start tracking your financial milestones and build better saving habits."
          action={
            <button
              onClick={() => setEditingGoal("new")}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition-colors"
            >
              <Plus className="h-4 w-4" />
              Create your first goal
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {goals.map((goal, i) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              index={i}
              onContribute={setContributeTarget}
              onEdit={setEditingGoal}
              onDelete={(id) => {
                useCashDashStore.getState().deleteGoal(id);
              }}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      <ContributeModal
        goal={contributeTarget}
        onClose={() => setContributeTarget(null)}
      />
      <GoalFormModal
        editingGoal={editingGoal}
        onClose={() => setEditingGoal(null)}
      />
    </div>
  );
}
