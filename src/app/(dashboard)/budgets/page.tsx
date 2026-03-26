"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  PieChart,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  DollarSign,
} from "lucide-react";
import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useCashDashStore } from "@/lib/store";
import { cn, formatCurrency, generateId } from "@/lib/utils";
import { CATEGORY_CONFIG } from "@/lib/constants";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import type { Budget, Category } from "@/lib/types";

// ─── Preset color palette for the color picker ───────────────────────────────
const PRESET_COLORS = [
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

const PERIOD_OPTIONS: Budget["period"][] = ["monthly", "weekly", "yearly"];

// ─── Empty form shape ─────────────────────────────────────────────────────────
function emptyForm(): Omit<Budget, "id"> {
  return {
    category: "food",
    name: "",
    allocated: 0,
    spent: 0,
    period: "monthly",
    rollover: false,
    color: "#7C3AED",
  };
}

// ─── Budget status helpers ────────────────────────────────────────────────────
type BudgetStatus = "on-track" | "warning" | "over";

function getBudgetStatus(spent: number, allocated: number): BudgetStatus {
  if (allocated === 0) return "on-track";
  const pct = (spent / allocated) * 100;
  if (pct > 100) return "over";
  if (pct >= 80) return "warning";
  return "on-track";
}

// ─── Donut chart custom tooltip ───────────────────────────────────────────────
interface TooltipPayload {
  name: string;
  value: number;
  payload: { color: string };
}

function DonutTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="glass-card rounded-lg border border-border px-3 py-2 text-sm shadow-xl">
      <p className="font-medium text-foreground">{item.name}</p>
      <p className="text-muted-foreground">{formatCurrency(item.value)}</p>
    </div>
  );
}

// ─── Summary stat card (inline, not StatCard component) ──────────────────────
function SummaryCard({
  label,
  value,
  icon: Icon,
  iconColor,
  valueColor,
  delay,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  iconColor: string;
  valueColor?: string;
  delay: number;
}) {
  return (
    <div
      className="glass-card rounded-xl p-5 stat-shimmer animate-fade-in"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className={cn("text-2xl font-bold", valueColor ?? "text-foreground")}>
            {value}
          </p>
        </div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${iconColor}1A` }}
        >
          <Icon className="h-5 w-5" style={{ color: iconColor }} />
        </div>
      </div>
    </div>
  );
}

// ─── Individual budget card ───────────────────────────────────────────────────
function BudgetCard({
  budget,
  index,
  onEdit,
  onDelete,
}: {
  budget: Budget;
  index: number;
  onEdit: (b: Budget) => void;
  onDelete: (id: string) => void;
}) {
  const pct =
    budget.allocated > 0
      ? Math.round((budget.spent / budget.allocated) * 100)
      : 0;
  const status = getBudgetStatus(budget.spent, budget.allocated);
  const catConfig = CATEGORY_CONFIG[budget.category];

  const statusBadge =
    status === "over"
      ? { label: "Over Budget", variant: "danger" as const, Icon: AlertTriangle }
      : status === "warning"
        ? { label: "Warning", variant: "warning" as const, Icon: AlertTriangle }
        : { label: "On Track", variant: "success" as const, Icon: CheckCircle2 };

  return (
    <div
      className={cn(
        "group glass-card relative rounded-xl p-5 transition-all duration-200 hover:border-primary/30 animate-fade-in",
        status === "over" && "border border-accent-red/30"
      )}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Action buttons: show on group hover */}
      <div className="absolute right-3 top-3 flex gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
        <button
          onClick={() => onEdit(budget)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
          aria-label="Edit budget"
        >
          <Edit2 className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onDelete(budget.id)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent-red/10 hover:text-accent-red"
          aria-label="Delete budget"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Header row: icon + name */}
      <div className="mb-3.5 flex items-center gap-3">
        <div
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
          style={{ backgroundColor: budget.color }}
        >
          {catConfig.label.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">{budget.name}</p>
          <p className="text-xs capitalize text-muted-foreground">
            {budget.period}
            {budget.rollover && (
              <span className="ml-1.5 inline-flex items-center gap-0.5 text-accent-blue">
                <TrendingUp className="h-3 w-3" />
                rollover
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <ProgressBar
        value={budget.spent}
        max={budget.allocated}
        color={budget.color}
        size="md"
        className="mb-2.5"
      />

      {/* Amount row */}
      <div className="mb-2.5 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          <span className="font-semibold text-foreground">
            {formatCurrency(budget.spent)}
          </span>{" "}
          / {formatCurrency(budget.allocated)}
        </span>
        <span
          className={cn(
            "text-xs font-semibold",
            status === "over"
              ? "text-accent-red"
              : status === "warning"
                ? "text-accent-amber"
                : "text-accent-green"
          )}
        >
          {pct}%
        </span>
      </div>

      {/* Badge */}
      <div className="flex items-center gap-1.5">
        <Badge variant={statusBadge.variant}>
          <statusBadge.Icon className="mr-1 h-3 w-3" />
          {statusBadge.label}
        </Badge>
      </div>
    </div>
  );
}

// ─── Add / Edit modal ─────────────────────────────────────────────────────────
function BudgetModal({
  open,
  onClose,
  editingBudget,
  onSave,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  editingBudget: Budget | null;
  onSave: (data: Omit<Budget, "id">, id?: string) => void;
  onDelete: (id: string) => void;
}) {
  const isEdit = editingBudget !== null;
  const [form, setForm] = useState<Omit<Budget, "id">>(
    editingBudget ? { ...editingBudget } : emptyForm()
  );

  // Sync form when editingBudget changes (switching between edits)
  useMemo(() => {
    setForm(editingBudget ? { ...editingBudget } : emptyForm());
  }, [editingBudget, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form, editingBudget?.id);
  };

  const inputClass =
    "w-full rounded-lg bg-surface border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none transition-colors";

  const labelClass = "mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Budget" : "Add Budget"}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Category */}
        <div>
          <label className={labelClass}>Category</label>
          <select
            className={inputClass}
            value={form.category}
            onChange={(e) => {
              const cat = e.target.value as Category;
              const config = CATEGORY_CONFIG[cat];
              setForm((f) => ({
                ...f,
                category: cat,
                name: f.name || config.label,
                color: config.color,
              }));
            }}
          >
            {(Object.keys(CATEGORY_CONFIG) as Category[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_CONFIG[cat].label}
              </option>
            ))}
          </select>
        </div>

        {/* Name */}
        <div>
          <label className={labelClass}>Budget Name</label>
          <input
            type="text"
            className={inputClass}
            placeholder="e.g. Groceries"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
        </div>

        {/* Allocated amount */}
        <div>
          <label className={labelClass}>Allocated Amount</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              $
            </span>
            <input
              type="number"
              min={0}
              step="0.01"
              className={cn(inputClass, "pl-7")}
              placeholder="0.00"
              value={form.allocated === 0 ? "" : form.allocated}
              onChange={(e) =>
                setForm((f) => ({ ...f, allocated: parseFloat(e.target.value) || 0 }))
              }
              required
            />
          </div>
        </div>

        {/* Period */}
        <div>
          <label className={labelClass}>Period</label>
          <div className="flex gap-2">
            {PERIOD_OPTIONS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setForm((f) => ({ ...f, period: p }))}
                className={cn(
                  "flex-1 rounded-lg border px-3 py-2 text-sm font-medium capitalize transition-colors",
                  form.period === p
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Rollover toggle */}
        <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-3">
          <div>
            <p className="text-sm font-medium text-foreground">Rollover</p>
            <p className="text-xs text-muted-foreground">
              Unused amount carries to next period
            </p>
          </div>
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, rollover: !f.rollover }))}
            className={cn(
              "relative h-6 w-11 rounded-full transition-colors duration-200",
              form.rollover ? "bg-primary" : "bg-border"
            )}
            role="switch"
            aria-checked={form.rollover}
          >
            <span
              className={cn(
                "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200",
                form.rollover ? "translate-x-5" : "translate-x-0.5"
              )}
            />
          </button>
        </div>

        {/* Color picker */}
        <div>
          <label className={labelClass}>Color</label>
          <div className="flex flex-wrap gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm((f) => ({ ...f, color: c }))}
                className={cn(
                  "h-7 w-7 rounded-full border-2 transition-transform duration-150 hover:scale-110",
                  form.color === c ? "border-white" : "border-transparent"
                )}
                style={{ backgroundColor: c }}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div
          className={cn(
            "flex gap-2 pt-2",
            isEdit ? "justify-between" : "justify-end"
          )}
        >
          {isEdit && (
            <button
              type="button"
              onClick={() => {
                if (editingBudget) onDelete(editingBudget.id);
              }}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-accent-red transition-colors hover:bg-accent-red/10"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
            >
              {isEdit ? "Save Changes" : "Add Budget"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function BudgetsPage() {
  const { budgets, addBudget, updateBudget, deleteBudget } = useCashDashStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  // Derived summary numbers
  const totalAllocated = useMemo(
    () => budgets.reduce((sum, b) => sum + b.allocated, 0),
    [budgets]
  );
  const totalSpent = useMemo(
    () => budgets.reduce((sum, b) => sum + b.spent, 0),
    [budgets]
  );
  const totalRemaining = totalAllocated - totalSpent;

  // Pie chart data: only budgets with nonzero allocation
  const chartData = useMemo(
    () =>
      budgets
        .filter((b) => b.allocated > 0)
        .map((b) => ({
          name: b.name,
          value: b.allocated,
          color: b.color,
        })),
    [budgets]
  );

  // Handlers
  const openAdd = () => {
    setEditingBudget(null);
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditingBudget(b);
    setModalOpen(true);
  };

  const handleClose = () => {
    setModalOpen(false);
    setEditingBudget(null);
  };

  const handleSave = (data: Omit<Budget, "id">, id?: string) => {
    if (id) {
      updateBudget(id, data);
    } else {
      addBudget({ ...data, id: generateId() });
    }
    handleClose();
  };

  const handleDelete = (id: string) => {
    deleteBudget(id);
    handleClose();
  };

  const handleCardDelete = (id: string) => {
    deleteBudget(id);
  };

  const overCount = budgets.filter(
    (b) => getBudgetStatus(b.spent, b.allocated) === "over"
  ).length;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Budgets</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {budgets.length} budgets active
            {overCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-accent-red">
                <AlertTriangle className="h-3 w-3" />
                {overCount} over limit
              </span>
            )}
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-primary/20 transition-all duration-200 hover:bg-primary-hover hover:shadow-primary/30 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add Budget
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Total Budget"
          value={formatCurrency(totalAllocated)}
          icon={DollarSign}
          iconColor="#7C3AED"
          delay={0}
        />
        <SummaryCard
          label="Total Spent"
          value={formatCurrency(totalSpent)}
          icon={TrendingUp}
          iconColor="#F59E0B"
          delay={60}
        />
        <SummaryCard
          label="Remaining"
          value={formatCurrency(Math.abs(totalRemaining))}
          icon={PieChart}
          iconColor={totalRemaining >= 0 ? "#10B981" : "#F43F5E"}
          valueColor={
            totalRemaining >= 0 ? "text-accent-green" : "text-accent-red"
          }
          delay={120}
        />
      </div>

      {/* Donut chart + legend */}
      {chartData.length > 0 && (
        <div
          className="glass-card rounded-xl p-5 animate-fade-in"
          style={{ animationDelay: "180ms" }}
        >
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Budget Allocation
          </h2>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            {/* Donut */}
            <div className="h-52 w-full sm:w-52 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPie>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius="60%"
                    outerRadius="80%"
                    paddingAngle={2}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {chartData.map((entry, i) => (
                      <Cell key={`cell-${i}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutTooltip />} />
                </RechartsPie>
              </ResponsiveContainer>
            </div>

            {/* Legend */}
            <div className="grid flex-1 grid-cols-1 gap-2 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3">
              {chartData.map((item) => {
                const pct =
                  totalAllocated > 0
                    ? ((item.value / totalAllocated) * 100).toFixed(1)
                    : "0";
                return (
                  <div key={item.name} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="min-w-0 truncate text-xs text-muted-foreground">
                      {item.name}
                    </span>
                    <span className="ml-auto text-xs font-semibold text-foreground">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Budget cards grid */}
      {budgets.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {budgets.map((budget, i) => (
            <BudgetCard
              key={budget.id}
              budget={budget}
              index={i}
              onEdit={openEdit}
              onDelete={handleCardDelete}
            />
          ))}
        </div>
      ) : (
        <div className="glass-card flex flex-col items-center justify-center rounded-xl py-20 text-center animate-fade-in">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <PieChart className="h-8 w-8 text-primary" />
          </div>
          <p className="text-lg font-semibold text-foreground">No budgets yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first budget to start tracking spending
          </p>
          <button
            onClick={openAdd}
            className="mt-6 flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" />
            Add Budget
          </button>
        </div>
      )}

      {/* Add / Edit modal */}
      <BudgetModal
        open={modalOpen}
        onClose={handleClose}
        editingBudget={editingBudget}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  );
}
