"use client";

import { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Edit2,
  Trash2,
  X,
  ArrowLeftRight,
  Calendar,
  Tag,
  ChevronDown,
} from "lucide-react";
import { useCashDashStore } from "@/lib/store";
import { cn, formatCurrency, formatDate, generateId } from "@/lib/utils";
import { CATEGORY_CONFIG } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import type { Transaction, Category, TransactionType } from "@/lib/types";

// ---------------------------------------------------------------------------
// Icon renderer for CATEGORY_CONFIG icon names
// ---------------------------------------------------------------------------

import * as LucideIcons from "lucide-react";

type LucideIconComponent = React.ComponentType<{ size?: number; color?: string; className?: string }>;

function CategoryIcon({
  iconName,
  color,
  size = 14,
}: {
  iconName: string;
  color: string;
  size?: number;
}) {
  const Icon = (LucideIcons as unknown as Record<string, LucideIconComponent>)[iconName];
  if (!Icon) return null;
  return <Icon size={size} color={color} />;
}

// ---------------------------------------------------------------------------
// Date range helpers
// ---------------------------------------------------------------------------

type DateRange = "week" | "month" | "all";

function getDateRangeBounds(range: DateRange): { start: Date | null; end: Date | null } {
  const now = new Date();
  if (range === "all") return { start: null, end: null };
  if (range === "month") {
    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1),
      end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59),
    };
  }
  // week
  const dayOfWeek = now.getDay();
  const start = new Date(now);
  start.setDate(now.getDate() - dayOfWeek);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function isInRange(dateStr: string, range: DateRange): boolean {
  const { start, end } = getDateRangeBounds(range);
  if (!start || !end) return true;
  const d = new Date(dateStr);
  return d >= start && d <= end;
}

// ---------------------------------------------------------------------------
// Form state type
// ---------------------------------------------------------------------------

interface FormState {
  description: string;
  amount: string;
  date: string;
  category: Category;
  type: TransactionType;
  account: string;
  notes: string;
  isRecurring: boolean;
  tags: string;
}

const BLANK_FORM: FormState = {
  description: "",
  amount: "",
  date: new Date().toISOString().split("T")[0],
  category: "other",
  type: "expense",
  account: "",
  notes: "",
  isRecurring: false,
  tags: "",
};

function transactionToForm(t: Transaction): FormState {
  return {
    description: t.description,
    amount: String(Math.abs(t.amount)),
    date: t.date,
    category: t.category,
    type: t.type,
    account: t.account,
    notes: t.notes ?? "",
    isRecurring: t.isRecurring ?? false,
    tags: (t.tags ?? []).join(", "),
  };
}

// ---------------------------------------------------------------------------
// Transaction form modal
// ---------------------------------------------------------------------------

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  editTarget: Transaction | null;
}

function TransactionModal({ open, onClose, editTarget }: TransactionModalProps) {
  const { addTransaction, updateTransaction, deleteTransaction } = useCashDashStore();

  const [form, setForm] = useState<FormState>(
    editTarget ? transactionToForm(editTarget) : BLANK_FORM
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Sync form when editTarget changes (modal re-opens for different tx)
  useMemo(() => {
    if (open) {
      setForm(editTarget ? transactionToForm(editTarget) : BLANK_FORM);
      setConfirmDelete(false);
    }
  }, [open, editTarget]);

  function field(key: keyof FormState, value: string | boolean) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function buildSignedAmount(): number {
    const raw = parseFloat(form.amount) || 0;
    return form.type === "income" ? Math.abs(raw) : -Math.abs(raw);
  }

  function handleSave() {
    if (!form.description.trim() || !form.amount) return;
    const parsedTags = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: Omit<Transaction, "id"> = {
      description: form.description.trim(),
      amount: buildSignedAmount(),
      date: form.date,
      category: form.category,
      type: form.type,
      account: form.account.trim(),
      notes: form.notes.trim() || undefined,
      isRecurring: form.isRecurring,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
    };

    if (editTarget) {
      updateTransaction(editTarget.id, payload);
    } else {
      addTransaction({ id: generateId(), ...payload });
    }
    onClose();
  }

  function handleDelete() {
    if (!editTarget) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    deleteTransaction(editTarget.id);
    onClose();
  }

  const inputClass =
    "w-full rounded-lg bg-surface border border-border text-foreground px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors";
  const labelClass = "block text-xs font-medium text-muted-foreground mb-1.5";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editTarget ? "Edit Transaction" : "Add Transaction"}
      size="lg"
    >
      <div className="space-y-4">
        {/* Type selector */}
        <div>
          <span className={labelClass}>Type</span>
          <div className="flex gap-2">
            {(["income", "expense", "transfer"] as TransactionType[]).map((t) => (
              <button
                key={t}
                onClick={() => field("type", t)}
                className={cn(
                  "flex-1 rounded-lg py-2 text-sm font-medium capitalize transition-colors border",
                  form.type === t
                    ? t === "income"
                      ? "bg-accent-green/20 border-accent-green text-accent-green"
                      : t === "expense"
                      ? "bg-accent-red/20 border-accent-red text-accent-red"
                      : "bg-primary/20 border-primary text-primary"
                    : "bg-surface border-border text-muted-foreground hover:text-foreground hover:border-border-light"
                )}
              >
                {t === "income" && <ArrowUpRight className="inline mr-1 h-3.5 w-3.5" />}
                {t === "expense" && <ArrowDownRight className="inline mr-1 h-3.5 w-3.5" />}
                {t === "transfer" && <ArrowLeftRight className="inline mr-1 h-3.5 w-3.5" />}
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Description + Amount */}
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 sm:col-span-1">
            <label className={labelClass}>Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => field("description", e.target.value)}
              placeholder="e.g. Whole Foods Market"
              className={inputClass}
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className={labelClass}>Amount</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(e) => field("amount", e.target.value)}
                placeholder="0.00"
                className={cn(inputClass, "pl-7")}
              />
            </div>
          </div>
        </div>

        {/* Date + Account */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Date</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="date"
                value={form.date}
                onChange={(e) => field("date", e.target.value)}
                className={cn(inputClass, "pl-9 [color-scheme:dark]")}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Account</label>
            <input
              type="text"
              value={form.account}
              onChange={(e) => field("account", e.target.value)}
              placeholder="e.g. acc-1"
              className={inputClass}
            />
          </div>
        </div>

        {/* Category */}
        <div>
          <label className={labelClass}>Category</label>
          <div className="relative">
            <select
              value={form.category}
              onChange={(e) => field("category", e.target.value as Category)}
              className={cn(inputClass, "appearance-none pr-8 cursor-pointer")}
            >
              {(Object.keys(CATEGORY_CONFIG) as Category[]).map((cat) => (
                <option key={cat} value={cat} className="bg-surface text-foreground">
                  {CATEGORY_CONFIG[cat].label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className={labelClass}>Tags (comma separated)</label>
          <div className="relative">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={form.tags}
              onChange={(e) => field("tags", e.target.value)}
              placeholder="e.g. groceries, weekly"
              className={cn(inputClass, "pl-9")}
            />
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className={labelClass}>Notes</label>
          <textarea
            value={form.notes}
            onChange={(e) => field("notes", e.target.value)}
            placeholder="Optional notes..."
            rows={2}
            className={cn(inputClass, "resize-none")}
          />
        </div>

        {/* Recurring toggle */}
        <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-3">
          <div>
            <p className="text-sm font-medium text-foreground">Recurring transaction</p>
            <p className="text-xs text-muted-foreground mt-0.5">Mark if this repeats regularly</p>
          </div>
          <button
            onClick={() => field("isRecurring", !form.isRecurring)}
            className={cn(
              "relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none",
              form.isRecurring ? "bg-primary" : "bg-border"
            )}
            aria-checked={form.isRecurring}
            role="switch"
          >
            <span
              className={cn(
                "inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform",
                form.isRecurring ? "translate-x-[18px]" : "translate-x-[2px]"
              )}
            />
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-3 pt-1">
          {editTarget && (
            <button
              onClick={handleDelete}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                confirmDelete
                  ? "bg-accent-red text-white"
                  : "bg-accent-red/10 text-accent-red hover:bg-accent-red/20"
              )}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmDelete ? "Confirm Delete" : "Delete"}
            </button>
          )}
          <div className="ml-auto flex gap-2">
            <button
              onClick={onClose}
              className="rounded-lg bg-surface border border-border text-foreground px-4 py-2 text-sm font-medium hover:bg-surface-hover transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!form.description.trim() || !form.amount}
              className="rounded-lg bg-primary text-white px-4 py-2 text-sm font-semibold hover:bg-primary-hover transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {editTarget ? "Save Changes" : "Add Transaction"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function TransactionsPage() {
  const { transactions } = useCashDashStore();

  // Filter state
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<Category | "all">("all");
  const [typeFilter, setTypeFilter] = useState<TransactionType | "all">("all");
  const [dateRange, setDateRange] = useState<DateRange>("month");

  // Dropdown open state
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Transaction | null>(null);

  function openAdd() {
    setEditTarget(null);
    setModalOpen(true);
  }

  function openEdit(tx: Transaction) {
    setEditTarget(tx);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditTarget(null);
  }

  // Filtered + sorted transactions
  const filtered = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (!isInRange(tx.date, dateRange)) return false;
        if (search && !tx.description.toLowerCase().includes(search.toLowerCase())) return false;
        if (categoryFilter !== "all" && tx.category !== categoryFilter) return false;
        if (typeFilter !== "all" && tx.type !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, search, categoryFilter, typeFilter, dateRange]);

  // Summary stats
  const summary = useMemo(() => {
    const income = filtered
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + t.amount, 0);
    const expenses = filtered
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + Math.abs(t.amount), 0);
    return { income, expenses, net: income - expenses, count: filtered.length };
  }, [filtered]);

  // Group by date
  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  const dateRangeLabels: Record<DateRange, string> = {
    week: "This Week",
    month: "This Month",
    all: "All Time",
  };

  const activeCategoryLabel =
    categoryFilter === "all" ? "All Categories" : CATEGORY_CONFIG[categoryFilter].label;
  const activeTypeLabel =
    typeFilter === "all"
      ? "All Types"
      : typeFilter.charAt(0).toUpperCase() + typeFilter.slice(1);

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {summary.count} {summary.count === 1 ? "transaction" : "transactions"} in period
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition-colors shadow-lg shadow-primary/20"
        >
          <Plus className="h-4 w-4" />
          Add Transaction
        </button>
      </div>

      {/* Search + Filters */}
      <div className="glass-card rounded-xl p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transactions..."
            className="w-full rounded-lg bg-surface border border-border text-foreground text-sm pl-9 pr-3 py-2 placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Category filter */}
        <div className="relative">
          <button
            onClick={() => { setCategoryOpen((v) => !v); setTypeOpen(false); }}
            className="flex items-center gap-2 rounded-lg bg-surface border border-border text-foreground text-sm px-3 py-2 hover:bg-surface-hover transition-colors min-w-[150px] justify-between"
          >
            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="truncate max-w-[100px]">{activeCategoryLabel}</span>
            </div>
            <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", categoryOpen && "rotate-180")} />
          </button>
          {categoryOpen && (
            <div className="absolute top-full mt-1 left-0 z-20 w-52 rounded-lg border border-border bg-surface shadow-xl overflow-hidden">
              <div className="max-h-64 overflow-y-auto py-1">
                <button
                  onClick={() => { setCategoryFilter("all"); setCategoryOpen(false); }}
                  className={cn("w-full flex items-center px-3 py-2 text-sm hover:bg-surface-hover transition-colors", categoryFilter === "all" && "text-primary")}
                >
                  All Categories
                </button>
                {(Object.keys(CATEGORY_CONFIG) as Category[]).map((cat) => {
                  const cfg = CATEGORY_CONFIG[cat];
                  return (
                    <button
                      key={cat}
                      onClick={() => { setCategoryFilter(cat); setCategoryOpen(false); }}
                      className={cn("w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-surface-hover transition-colors", categoryFilter === cat && "text-primary")}
                    >
                      <span
                        className="flex h-5 w-5 items-center justify-center rounded-full flex-shrink-0"
                        style={{ backgroundColor: cfg.color + "22" }}
                      >
                        <CategoryIcon iconName={cfg.icon} color={cfg.color} size={11} />
                      </span>
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Type filter */}
        <div className="relative">
          <button
            onClick={() => { setTypeOpen((v) => !v); setCategoryOpen(false); }}
            className="flex items-center gap-2 rounded-lg bg-surface border border-border text-foreground text-sm px-3 py-2 hover:bg-surface-hover transition-colors min-w-[130px] justify-between"
          >
            <span>{activeTypeLabel}</span>
            <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", typeOpen && "rotate-180")} />
          </button>
          {typeOpen && (
            <div className="absolute top-full mt-1 left-0 z-20 w-40 rounded-lg border border-border bg-surface shadow-xl overflow-hidden">
              <div className="py-1">
                {(["all", "income", "expense", "transfer"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => { setTypeFilter(t); setTypeOpen(false); }}
                    className={cn(
                      "w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-surface-hover transition-colors capitalize",
                      typeFilter === t && "text-primary"
                    )}
                  >
                    {t === "income" && <ArrowUpRight className="h-3.5 w-3.5 text-accent-green" />}
                    {t === "expense" && <ArrowDownRight className="h-3.5 w-3.5 text-accent-red" />}
                    {t === "transfer" && <ArrowLeftRight className="h-3.5 w-3.5 text-primary" />}
                    {t === "all" ? "All Types" : t}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Date range buttons */}
        <div className="flex gap-1 rounded-lg border border-border bg-surface p-1">
          {(["week", "month", "all"] as DateRange[]).map((r) => (
            <button
              key={r}
              onClick={() => setDateRange(r)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                dateRange === r
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-foreground hover:bg-surface-hover"
              )}
            >
              {dateRangeLabels[r]}
            </button>
          ))}
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="glass-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground mb-1">Total Income</p>
          <p className="text-lg font-bold text-accent-green">{formatCurrency(summary.income)}</p>
          <div className="flex items-center gap-1 mt-1">
            <ArrowUpRight className="h-3.5 w-3.5 text-accent-green" />
            <span className="text-xs text-muted-foreground">
              {filtered.filter((t) => t.type === "income").length} entries
            </span>
          </div>
        </div>
        <div className="glass-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground mb-1">Total Expenses</p>
          <p className="text-lg font-bold text-accent-red">{formatCurrency(summary.expenses)}</p>
          <div className="flex items-center gap-1 mt-1">
            <ArrowDownRight className="h-3.5 w-3.5 text-accent-red" />
            <span className="text-xs text-muted-foreground">
              {filtered.filter((t) => t.type === "expense").length} entries
            </span>
          </div>
        </div>
        <div className="glass-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground mb-1">Net</p>
          <p
            className={cn(
              "text-lg font-bold",
              summary.net >= 0 ? "text-accent-green" : "text-accent-red"
            )}
          >
            {summary.net >= 0 ? "+" : ""}
            {formatCurrency(summary.net)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Income minus expenses</p>
        </div>
        <div className="glass-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground mb-1">Transactions</p>
          <p className="text-lg font-bold text-foreground">{summary.count}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {filtered.filter((t) => t.type === "transfer").length} transfers
          </p>
        </div>
      </div>

      {/* Transaction list */}
      {grouped.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight className="h-7 w-7" />}
          title="No transactions found"
          description={
            search || categoryFilter !== "all" || typeFilter !== "all"
              ? "Try adjusting your filters to see more results."
              : "Add your first transaction to start tracking your money."
          }
          action={
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Transaction
            </button>
          }
        />
      ) : (
        <div className="glass-card rounded-xl overflow-hidden">
          {grouped.map(([date, txs], groupIdx) => (
            <div key={date}>
              {/* Date group header */}
              <div className="flex items-center gap-3 px-5 py-2.5 bg-surface-hover/40">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                <span className="text-xs font-semibold text-muted-foreground tracking-wider uppercase">
                  {formatDate(date, "EEEE, MMMM d, yyyy")}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {txs.length} {txs.length === 1 ? "transaction" : "transactions"}
                </span>
              </div>

              {/* Rows */}
              {txs.map((tx, txIdx) => {
                const cfg = CATEGORY_CONFIG[tx.category];
                const isLast = groupIdx === grouped.length - 1 && txIdx === txs.length - 1;
                const isIncome = tx.type === "income";
                const isTransfer = tx.type === "transfer";

                return (
                  <div
                    key={tx.id}
                    className={cn(
                      "group relative flex items-center gap-4 px-5 py-3.5 hover:bg-surface-hover transition-colors cursor-pointer",
                      !isLast && "border-b border-border-light"
                    )}
                    onClick={() => openEdit(tx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === "Enter" && openEdit(tx)}
                    aria-label={`Edit transaction: ${tx.description}`}
                  >
                    {/* Category icon circle */}
                    <div
                      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: cfg.color + "22" }}
                    >
                      <CategoryIcon iconName={cfg.icon} color={cfg.color} size={16} />
                    </div>

                    {/* Description + meta */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-foreground truncate">
                          {tx.description}
                        </span>
                        {tx.isRecurring && (
                          <Badge variant="info" className="text-[10px] py-0 px-1.5">
                            Recurring
                          </Badge>
                        )}
                        {tx.tags?.map((tag) => (
                          <Badge key={tag} variant="outline" className="text-[10px] py-0 px-1.5">
                            <Tag className="inline h-2.5 w-2.5 mr-0.5" />
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-muted-foreground">{cfg.label}</span>
                        {tx.account && (
                          <>
                            <span className="text-xs text-border">|</span>
                            <span className="text-xs text-muted-foreground">{tx.account}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Amount + type indicator */}
                    <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                      <span
                        className={cn(
                          "text-sm font-semibold tabular-nums",
                          isIncome
                            ? "text-accent-green"
                            : isTransfer
                            ? "text-primary"
                            : "text-accent-red"
                        )}
                      >
                        {isIncome ? "+" : isTransfer ? "" : "-"}
                        {formatCurrency(Math.abs(tx.amount))}
                      </span>
                      <div className="flex items-center gap-1">
                        {isIncome && <ArrowUpRight className="h-3 w-3 text-accent-green" />}
                        {tx.type === "expense" && <ArrowDownRight className="h-3 w-3 text-accent-red" />}
                        {isTransfer && <ArrowLeftRight className="h-3 w-3 text-primary" />}
                        <span className="text-[10px] text-muted-foreground capitalize">{tx.type}</span>
                      </div>
                    </div>

                    {/* Hover actions */}
                    <div className="hidden group-hover:flex items-center gap-1 ml-2 flex-shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEdit(tx);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-active transition-colors"
                        aria-label="Edit"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <DeleteButton txId={tx.id} />
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Active filter chips */}
      {(search || categoryFilter !== "all" || typeFilter !== "all" || dateRange !== "month") && (
        <div className="flex flex-wrap gap-2">
          {search && (
            <FilterChip label={`"${search}"`} onRemove={() => setSearch("")} />
          )}
          {categoryFilter !== "all" && (
            <FilterChip
              label={CATEGORY_CONFIG[categoryFilter].label}
              onRemove={() => setCategoryFilter("all")}
            />
          )}
          {typeFilter !== "all" && (
            <FilterChip
              label={typeFilter.charAt(0).toUpperCase() + typeFilter.slice(1)}
              onRemove={() => setTypeFilter("all")}
            />
          )}
          {dateRange !== "month" && (
            <FilterChip label={dateRangeLabels[dateRange]} onRemove={() => setDateRange("month")} />
          )}
          <button
            onClick={() => {
              setSearch("");
              setCategoryFilter("all");
              setTypeFilter("all");
              setDateRange("month");
            }}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Modal */}
      <TransactionModal open={modalOpen} onClose={closeModal} editTarget={editTarget} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small sub-components
// ---------------------------------------------------------------------------

function DeleteButton({ txId }: { txId: string }) {
  const { deleteTransaction } = useCashDashStore();
  const [confirm, setConfirm] = useState(false);

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        if (!confirm) {
          setConfirm(true);
          // auto-reset after 2s if not confirmed
          setTimeout(() => setConfirm(false), 2000);
          return;
        }
        deleteTransaction(txId);
      }}
      className={cn(
        "flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors",
        confirm
          ? "bg-accent-red text-white"
          : "text-muted-foreground hover:text-accent-red hover:bg-accent-red/10"
      )}
      aria-label={confirm ? "Confirm delete" : "Delete transaction"}
    >
      <Trash2 className="h-3.5 w-3.5" />
      {confirm && "Confirm"}
    </button>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground">
      {label}
      <button
        onClick={onRemove}
        className="text-muted-foreground hover:text-foreground transition-colors"
        aria-label={`Remove filter ${label}`}
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
