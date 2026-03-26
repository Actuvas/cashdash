"use client";

import { useCashDashStore } from "@/lib/store";
import { cn, formatCurrency, formatDate, generateId } from "@/lib/utils";
import { CATEGORY_CONFIG } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import type {
  Subscription,
  SubscriptionFrequency,
  SubscriptionStatus,
  Category,
} from "@/lib/types";
import { useState, useMemo } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  Pause,
  Play,
  Calendar,
  DollarSign,
  AlertCircle,
  CreditCard,
  Clock,
} from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────

const PRESET_COLORS = [
  "#7C3AED",
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#06B6D4",
  "#F97316",
  "#A855F7",
  "#E50914",
  "#1DB954",
  "#10A37F",
  "#FF9900",
  "#1CE783",
  "#107C10",
  "#A2AAAD",
];

const FREQUENCY_LABELS: Record<SubscriptionFrequency, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

const FREQUENCY_MONTHLY_MULTIPLIER: Record<SubscriptionFrequency, number> = {
  weekly: 4.33,
  monthly: 1,
  quarterly: 1 / 3,
  yearly: 1 / 12,
};

const STATUS_CONFIG: Record<
  SubscriptionStatus,
  { label: string; badgeVariant: "success" | "warning" | "danger" }
> = {
  active: { label: "Active", badgeVariant: "success" },
  paused: { label: "Paused", badgeVariant: "warning" },
  cancelled: { label: "Cancelled", badgeVariant: "danger" },
};

const CATEGORY_KEYS = Object.keys(CATEGORY_CONFIG) as Category[];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toMonthlyAmount(amount: number, frequency: SubscriptionFrequency): number {
  return amount * FREQUENCY_MONTHLY_MULTIPLIER[frequency];
}

function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function getTimelineRange(): { date: Date; label: string; key: string }[] {
  const days: { date: Date; label: string; key: string }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const key = d.toISOString().split("T")[0];
    const label =
      i === 0
        ? "Today"
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    days.push({ date: d, label, key });
  }
  return days;
}

// ─── Empty form state ─────────────────────────────────────────────────────────

const EMPTY_FORM: Omit<Subscription, "id"> = {
  name: "",
  amount: 0,
  frequency: "monthly",
  category: "subscriptions",
  nextBillDate: new Date().toISOString().split("T")[0],
  color: "#7C3AED",
  status: "active",
  notes: "",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function SummaryCard({
  icon,
  iconColor,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  iconColor: string;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
}) {
  return (
    <div className="glass-card rounded-xl p-5 stat-shimmer hover:border-primary/30 transition-all duration-200">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
        </div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-lg shrink-0"
          style={{ backgroundColor: `${iconColor}1A`, color: iconColor }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {PRESET_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={cn(
            "h-7 w-7 rounded-full transition-all duration-150 hover:scale-110",
            value === c && "ring-2 ring-white ring-offset-2 ring-offset-surface scale-110"
          )}
          style={{ backgroundColor: c }}
          aria-label={`Select color ${c}`}
        />
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SubscriptionsPage() {
  const { subscriptions, addSubscription, updateSubscription, deleteSubscription } =
    useCashDashStore();

  const [filterStatus, setFilterStatus] = useState<SubscriptionStatus | "all">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Subscription, "id">>(EMPTY_FORM);

  // ── Derived stats ────────────────────────────────────────────────────────────

  const activeSubscriptions = useMemo(
    () => subscriptions.filter((s) => s.status === "active"),
    [subscriptions]
  );

  const monthlyCost = useMemo(
    () =>
      activeSubscriptions.reduce(
        (sum, s) => sum + toMonthlyAmount(s.amount, s.frequency),
        0
      ),
    [activeSubscriptions]
  );

  const yearlyCost = monthlyCost * 12;

  const nextBill = useMemo(() => {
    return activeSubscriptions
      .slice()
      .sort(
        (a, b) =>
          new Date(a.nextBillDate).getTime() - new Date(b.nextBillDate).getTime()
      )[0] ?? null;
  }, [activeSubscriptions]);

  // ── Filtered + sorted list ────────────────────────────────────────────────────

  const filteredSubscriptions = useMemo(() => {
    const base =
      filterStatus === "all"
        ? subscriptions
        : subscriptions.filter((s) => s.status === filterStatus);
    return base
      .slice()
      .sort(
        (a, b) =>
          new Date(a.nextBillDate).getTime() - new Date(b.nextBillDate).getTime()
      );
  }, [subscriptions, filterStatus]);

  // ── Category breakdown (active only) ─────────────────────────────────────────

  const categoryBreakdown = useMemo(() => {
    const totals: Partial<Record<Category, number>> = {};
    for (const s of activeSubscriptions) {
      const monthly = toMonthlyAmount(s.amount, s.frequency);
      totals[s.category] = (totals[s.category] ?? 0) + monthly;
    }
    return Object.entries(totals)
      .map(([cat, amount]) => ({
        category: cat as Category,
        amount: amount as number,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [activeSubscriptions]);

  const maxCategoryAmount = useMemo(
    () => Math.max(...categoryBreakdown.map((c) => c.amount), 1),
    [categoryBreakdown]
  );

  // ── Timeline data ─────────────────────────────────────────────────────────────

  const timelineDays = useMemo(() => getTimelineRange(), []);

  const timelineBillsByDate = useMemo(() => {
    const map: Record<string, Subscription[]> = {};
    for (const s of activeSubscriptions) {
      const key = s.nextBillDate;
      if (!map[key]) map[key] = [];
      map[key].push(s);
    }
    return map;
  }, [activeSubscriptions]);

  // ── Modal helpers ─────────────────────────────────────────────────────────────

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(sub: Subscription) {
    setEditingId(sub.id);
    setForm({
      name: sub.name,
      amount: sub.amount,
      frequency: sub.frequency,
      category: sub.category,
      nextBillDate: sub.nextBillDate,
      color: sub.color,
      status: sub.status,
      notes: sub.notes ?? "",
    });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  function handleSave() {
    if (!form.name.trim() || form.amount <= 0) return;
    if (editingId) {
      updateSubscription(editingId, form);
    } else {
      addSubscription({ ...form, id: generateId() });
    }
    closeModal();
  }

  function handleTogglePause(sub: Subscription) {
    const nextStatus: SubscriptionStatus =
      sub.status === "active" ? "paused" : "active";
    updateSubscription(sub.id, { status: nextStatus });
  }

  function handleDeleteConfirmed() {
    if (deleteConfirmId) {
      deleteSubscription(deleteConfirmId);
      setDeleteConfirmId(null);
    }
  }

  function patchForm(patch: Partial<Omit<Subscription, "id">>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  // ── Filter tabs config ─────────────────────────────────────────────────────────

  const filterTabs: { key: SubscriptionStatus | "all"; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "paused", label: "Paused" },
    { key: "cancelled", label: "Cancelled" },
  ];

  // ─────────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Subscriptions & Bills</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Track recurring charges and upcoming due dates
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-all duration-150 hover:bg-primary-hover active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add Subscription
        </button>
      </div>

      {/* ── Summary Cards ── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard
          icon={<DollarSign className="h-5 w-5" />}
          iconColor="#10B981"
          label="Monthly Cost"
          value={formatCurrency(monthlyCost)}
          sub="Active subscriptions"
        />
        <SummaryCard
          icon={<Calendar className="h-5 w-5" />}
          iconColor="#7C3AED"
          label="Yearly Cost"
          value={formatCurrency(yearlyCost)}
          sub={`${formatCurrency(monthlyCost)} / mo`}
        />
        <SummaryCard
          icon={<RefreshCw className="h-5 w-5" />}
          iconColor="#3B82F6"
          label="Active"
          value={activeSubscriptions.length}
          sub={`${subscriptions.length} total`}
        />
        <SummaryCard
          icon={<Clock className="h-5 w-5" />}
          iconColor="#F59E0B"
          label="Next Bill"
          value={nextBill ? nextBill.name : "—"}
          sub={
            nextBill
              ? (() => {
                  const days = getDaysUntil(nextBill.nextBillDate);
                  return days === 0
                    ? `${formatCurrency(nextBill.amount)} — Today`
                    : days === 1
                    ? `${formatCurrency(nextBill.amount)} — Tomorrow`
                    : `${formatCurrency(nextBill.amount)} — in ${days} days`;
                })()
              : undefined
          }
        />
      </div>

      {/* ── Upcoming Bills Timeline ── */}
      <div className="glass-card rounded-xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Upcoming Bills — Next 30 Days</h2>
        </div>
        <div
          className="flex gap-3 overflow-x-auto pb-3"
          style={{ scrollSnapType: "x mandatory" }}
        >
          {timelineDays.map(({ key, label }) => {
            const bills = timelineBillsByDate[key] ?? [];
            const isToday = label === "Today";
            return (
              <div
                key={key}
                className="shrink-0"
                style={{ scrollSnapAlign: "start" }}
              >
                <div
                  className={cn(
                    "flex w-24 flex-col items-center rounded-xl border p-2.5 transition-colors",
                    bills.length > 0
                      ? "border-primary/30 bg-primary/5"
                      : "border-border bg-surface/40",
                    isToday && "border-accent-amber/40 bg-accent-amber/5"
                  )}
                >
                  <span
                    className={cn(
                      "mb-2 text-xs font-semibold",
                      isToday ? "text-accent-amber" : "text-muted-foreground"
                    )}
                  >
                    {label}
                  </span>
                  {bills.length === 0 ? (
                    <div className="h-1 w-1 rounded-full bg-border" />
                  ) : (
                    <div className="flex w-full flex-col gap-1.5">
                      {bills.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center gap-1.5 rounded-md px-1.5 py-1"
                          style={{ backgroundColor: `${sub.color}18` }}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: sub.color }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-foreground leading-tight">
                              {sub.name}
                            </p>
                            <p className="text-xs text-muted-foreground leading-tight">
                              {formatCurrency(sub.amount)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Main content: List + Breakdown ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Subscription List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filter tabs */}
          <div className="flex items-center gap-1 rounded-lg bg-surface border border-border p-1 w-fit">
            {filterTabs.map((tab) => {
              const count =
                tab.key === "all"
                  ? subscriptions.length
                  : subscriptions.filter((s) => s.status === tab.key).length;
              return (
                <button
                  key={tab.key}
                  onClick={() => setFilterStatus(tab.key)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-all duration-150",
                    filterStatus === tab.key
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-surface-hover"
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-xs",
                      filterStatus === tab.key
                        ? "bg-white/20 text-white"
                        : "bg-surface-hover text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* List */}
          {filteredSubscriptions.length === 0 ? (
            <EmptyState
              icon={<RefreshCw className="h-6 w-6" />}
              title="No subscriptions found"
              description={
                filterStatus === "all"
                  ? "Add your first subscription to start tracking recurring bills."
                  : `No ${filterStatus} subscriptions right now.`
              }
              action={
                filterStatus === "all" ? (
                  <button
                    onClick={openAdd}
                    className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    Add Subscription
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-2">
              {filteredSubscriptions.map((sub, idx) => {
                const daysUntil = getDaysUntil(sub.nextBillDate);
                const isOverdue = daysUntil < 0;
                const isDueSoon = daysUntil >= 0 && daysUntil <= 3;
                const statusCfg = STATUS_CONFIG[sub.status];
                const catCfg = CATEGORY_CONFIG[sub.category];

                return (
                  <div
                    key={sub.id}
                    className={cn(
                      "glass-card flex items-center gap-4 rounded-xl p-4 transition-all duration-200 hover:border-primary/20",
                      sub.status === "cancelled" && "opacity-60"
                    )}
                    style={{ animationDelay: `${idx * 40}ms` }}
                  >
                    {/* Color dot / avatar */}
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: sub.color }}
                    >
                      {sub.name.charAt(0).toUpperCase()}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {sub.name}
                        </p>
                        <Badge variant={statusCfg.badgeVariant}>
                          {statusCfg.label}
                        </Badge>
                        {(isOverdue || isDueSoon) && sub.status === "active" && (
                          <Badge variant="warning">
                            <AlertCircle className="mr-1 h-3 w-3" />
                            {isOverdue ? "Overdue" : "Due soon"}
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                        <span
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5"
                          style={{
                            backgroundColor: `${catCfg.color}18`,
                            color: catCfg.color,
                          }}
                        >
                          {catCfg.label}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {isOverdue
                            ? `Overdue by ${Math.abs(daysUntil)}d`
                            : daysUntil === 0
                            ? "Due today"
                            : daysUntil === 1
                            ? "Due tomorrow"
                            : `Due in ${daysUntil}d — ${formatDate(sub.nextBillDate, "MMM d")}`}
                        </span>
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-foreground">
                        {formatCurrency(sub.amount)}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {FREQUENCY_LABELS[sub.frequency]}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      {sub.status !== "cancelled" && (
                        <button
                          onClick={() => handleTogglePause(sub)}
                          title={sub.status === "active" ? "Pause" : "Resume"}
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                            sub.status === "active"
                              ? "text-muted-foreground hover:bg-accent-amber/10 hover:text-accent-amber"
                              : "text-muted-foreground hover:bg-accent-green/10 hover:text-accent-green"
                          )}
                        >
                          {sub.status === "active" ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </button>
                      )}
                      <button
                        onClick={() => openEdit(sub)}
                        title="Edit"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(sub.id)}
                        title="Delete"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent-red/10 hover:text-accent-red"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="space-y-4">
          <div className="glass-card rounded-xl p-5">
            <div className="mb-4 flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Cost by Category</h2>
            </div>
            {categoryBreakdown.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-8">
                No active subscriptions
              </p>
            ) : (
              <div className="space-y-3">
                {categoryBreakdown.map(({ category, amount }) => {
                  const cfg = CATEGORY_CONFIG[category];
                  const pct = (amount / maxCategoryAmount) * 100;
                  const share = monthlyCost > 0 ? (amount / monthlyCost) * 100 : 0;
                  return (
                    <div key={category}>
                      <div className="mb-1.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: cfg.color }}
                          />
                          <span className="text-xs font-medium text-foreground">
                            {cfg.label}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-semibold text-foreground">
                            {formatCurrency(amount)}
                          </span>
                          <span className="ml-1 text-xs text-muted-foreground">
                            /mo
                          </span>
                        </div>
                      </div>
                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: cfg.color,
                          }}
                        />
                      </div>
                      <p className="mt-0.5 text-right text-xs text-muted-foreground">
                        {share.toFixed(1)}% of total
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Total row */}
            {categoryBreakdown.length > 0 && (
              <div className="mt-4 rounded-lg border border-border bg-surface-hover p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Total / month
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {formatCurrency(monthlyCost)}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground">Per year</span>
                  <span className="text-xs font-medium text-muted-foreground">
                    {formatCurrency(yearlyCost)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quick stats card */}
          <div className="glass-card rounded-xl p-5">
            <h2 className="mb-3 text-sm font-semibold text-foreground">Quick Stats</h2>
            <div className="space-y-2.5">
              {(
                [
                  {
                    label: "Active",
                    count: subscriptions.filter((s) => s.status === "active").length,
                    color: "#10B981",
                  },
                  {
                    label: "Paused",
                    count: subscriptions.filter((s) => s.status === "paused").length,
                    color: "#F59E0B",
                  },
                  {
                    label: "Cancelled",
                    count: subscriptions.filter((s) => s.status === "cancelled").length,
                    color: "#F43F5E",
                  },
                ] as const
              ).map(({ label, count, color }) => (
                <div key={label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-xs text-muted-foreground">{label}</span>
                  </div>
                  <span className="text-xs font-semibold text-foreground">{count}</span>
                </div>
              ))}
              <div className="mt-2 border-t border-border pt-2 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Due this week</span>
                <span className="text-xs font-semibold text-foreground">
                  {
                    activeSubscriptions.filter((s) => {
                      const d = getDaysUntil(s.nextBillDate);
                      return d >= 0 && d <= 7;
                    }).length
                  }
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Avg per active sub</span>
                <span className="text-xs font-semibold text-foreground">
                  {activeSubscriptions.length > 0
                    ? formatCurrency(monthlyCost / activeSubscriptions.length)
                    : "—"}
                  /mo
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Add / Edit Modal ── */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingId ? "Edit Subscription" : "Add Subscription"}
        size="md"
      >
        <div className="space-y-4">
          {/* Name */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => patchForm({ name: e.target.value })}
              placeholder="Netflix, Spotify, etc."
              className="w-full rounded-lg border border-border bg-surface-hover px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
            />
          </div>

          {/* Amount + Frequency row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  $
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={form.amount || ""}
                  onChange={(e) =>
                    patchForm({ amount: parseFloat(e.target.value) || 0 })
                  }
                  placeholder="0.00"
                  className="w-full rounded-lg border border-border bg-surface-hover py-2.5 pl-7 pr-3 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Frequency
              </label>
              <select
                value={form.frequency}
                onChange={(e) =>
                  patchForm({ frequency: e.target.value as SubscriptionFrequency })
                }
                className="w-full rounded-lg border border-border bg-surface-hover px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
              >
                {(
                  ["weekly", "monthly", "quarterly", "yearly"] as SubscriptionFrequency[]
                ).map((f) => (
                  <option key={f} value={f} className="bg-surface">
                    {FREQUENCY_LABELS[f]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category + Status row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => patchForm({ category: e.target.value as Category })}
                className="w-full rounded-lg border border-border bg-surface-hover px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
              >
                {CATEGORY_KEYS.filter(
                  (c) => c !== "income" && c !== "investment"
                ).map((c) => (
                  <option key={c} value={c} className="bg-surface">
                    {CATEGORY_CONFIG[c].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  patchForm({ status: e.target.value as SubscriptionStatus })
                }
                className="w-full rounded-lg border border-border bg-surface-hover px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
              >
                <option value="active" className="bg-surface">Active</option>
                <option value="paused" className="bg-surface">Paused</option>
                <option value="cancelled" className="bg-surface">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Next Bill Date */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Next Bill Date
            </label>
            <input
              type="date"
              value={form.nextBillDate}
              onChange={(e) => patchForm({ nextBillDate: e.target.value })}
              className="w-full rounded-lg border border-border bg-surface-hover px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
            />
          </div>

          {/* Color picker */}
          <div>
            <label className="mb-2 block text-xs font-medium text-muted-foreground">
              Color
            </label>
            <ColorPicker
              value={form.color}
              onChange={(c) => patchForm({ color: c })}
            />
          </div>

          {/* Notes */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Notes{" "}
              <span className="text-muted-foreground/60">(optional)</span>
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => patchForm({ notes: e.target.value })}
              placeholder="Any notes about this subscription..."
              rows={2}
              className="w-full resize-none rounded-lg border border-border bg-surface-hover px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
            />
          </div>

          {/* Preview */}
          {form.name && form.amount > 0 && (
            <div
              className="flex items-center gap-3 rounded-lg p-3"
              style={{ backgroundColor: `${form.color}12`, border: `1px solid ${form.color}30` }}
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: form.color }}
              >
                {form.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{form.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(form.amount)} / {FREQUENCY_LABELS[form.frequency].toLowerCase()}
                  {" — "}
                  {formatCurrency(toMonthlyAmount(form.amount, form.frequency))}/mo
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-1">
            {editingId && (
              <button
                onClick={() => {
                  setDeleteConfirmId(editingId);
                  closeModal();
                }}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-accent-red transition-colors hover:bg-accent-red/10"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            )}
            <div className={cn("flex gap-2", !editingId && "ml-auto")}>
              <button
                onClick={closeModal}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!form.name.trim() || form.amount <= 0}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 active:scale-95"
              >
                {editingId ? "Save Changes" : "Add Subscription"}
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="Delete Subscription"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">
              {subscriptions.find((s) => s.id === deleteConfirmId)?.name ?? "this subscription"}
            </span>
            ? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setDeleteConfirmId(null)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteConfirmed}
              className="rounded-lg bg-accent-red px-4 py-2 text-sm font-medium text-white transition-all duration-150 hover:opacity-90 active:scale-95"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
