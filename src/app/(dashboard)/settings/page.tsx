"use client";

import { useState, useEffect, useRef } from "react";
import {
  Settings,
  User,
  Wallet,
  CreditCard,
  PiggyBank,
  TrendingUp,
  Banknote,
  Coins,
  Plus,
  Edit2,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Bell,
  Moon,
  Globe,
  DollarSign,
  Shield,
  Database,
  Palette,
} from "lucide-react";
import { useCashDashStore } from "@/lib/store";
import { cn, formatCurrency, generateId } from "@/lib/utils";
import { CATEGORY_CONFIG, APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import type { Account, AccountType, UserSettings } from "@/lib/types";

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

const CURRENCY_OPTIONS = [
  { value: "USD", label: "USD - US Dollar" },
  { value: "EUR", label: "EUR - Euro" },
  { value: "GBP", label: "GBP - British Pound" },
  { value: "CAD", label: "CAD - Canadian Dollar" },
  { value: "AUD", label: "AUD - Australian Dollar" },
];

const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: "checking", label: "Checking" },
  { value: "savings", label: "Savings" },
  { value: "credit", label: "Credit Card" },
  { value: "investment", label: "Investment" },
  { value: "cash", label: "Cash" },
  { value: "loan", label: "Loan" },
];

const ACCOUNT_TYPE_BADGE_VARIANT: Record<
  AccountType,
  "default" | "success" | "danger" | "warning" | "info" | "outline"
> = {
  checking: "info",
  savings: "success",
  credit: "danger",
  investment: "default",
  cash: "outline",
  loan: "warning",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAccountIcon(type: AccountType): React.ElementType {
  switch (type) {
    case "checking":
      return Wallet;
    case "savings":
      return PiggyBank;
    case "credit":
      return CreditCard;
    case "investment":
      return TrendingUp;
    case "cash":
      return Coins;
    case "loan":
      return Banknote;
  }
}

function emptyAccountForm(): Omit<Account, "id" | "lastUpdated"> {
  return {
    name: "",
    type: "checking",
    balance: 0,
    institution: "",
    color: "#7C3AED",
  };
}

function exportData() {
  const data = JSON.stringify(useCashDashStore.getState(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cashdash-backup-${new Date().toISOString().split("T")[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Shared input/label classes ───────────────────────────────────────────────

const inputClass =
  "h-10 w-full rounded-lg bg-surface border border-border px-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors text-sm";

const labelClass =
  "mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground";

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({
  icon: Icon,
  title,
  iconColor = "#7C3AED",
}: {
  icon: React.ElementType;
  title: string;
  iconColor?: string;
}) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: `${iconColor}1A` }}
      >
        <Icon className="h-4 w-4" style={{ color: iconColor }} />
      </div>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
    </div>
  );
}

// ─── Toggle switch ────────────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-surface/50 p-4">
      <div className="min-w-0 flex-1 pr-4">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 flex-shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background",
          checked ? "bg-primary" : "bg-border"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200",
            checked ? "translate-x-5" : "translate-x-0.5"
          )}
        />
      </button>
    </div>
  );
}

// ─── Account Modal ────────────────────────────────────────────────────────────

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  editingAccount: Account | null;
  onSave: (data: Omit<Account, "id" | "lastUpdated">, id?: string) => void;
  onDelete: (id: string) => void;
}

function AccountModal({
  open,
  onClose,
  editingAccount,
  onSave,
  onDelete,
}: AccountModalProps) {
  const isEdit = editingAccount !== null;
  const [form, setForm] = useState<Omit<Account, "id" | "lastUpdated">>(
    editingAccount
      ? {
          name: editingAccount.name,
          type: editingAccount.type,
          balance: editingAccount.balance,
          institution: editingAccount.institution ?? "",
          color: editingAccount.color,
        }
      : emptyAccountForm()
  );

  // Sync form when modal opens or editing target changes
  useEffect(() => {
    setForm(
      editingAccount
        ? {
            name: editingAccount.name,
            type: editingAccount.type,
            balance: editingAccount.balance,
            institution: editingAccount.institution ?? "",
            color: editingAccount.color,
          }
        : emptyAccountForm()
    );
  }, [editingAccount, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form, editingAccount?.id);
  };

  const modalInputClass = cn(inputClass, "h-10");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Account" : "Add Account"}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <label className={labelClass}>Account Name</label>
          <input
            type="text"
            className={modalInputClass}
            placeholder="e.g. Chase Checking"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
        </div>

        {/* Type */}
        <div>
          <label className={labelClass}>Account Type</label>
          <select
            className={modalInputClass}
            value={form.type}
            onChange={(e) =>
              setForm((f) => ({ ...f, type: e.target.value as AccountType }))
            }
          >
            {ACCOUNT_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Balance */}
        <div>
          <label className={labelClass}>Current Balance</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              $
            </span>
            <input
              type="number"
              step="0.01"
              className={cn(modalInputClass, "pl-7")}
              placeholder="0.00"
              value={form.balance === 0 ? "" : form.balance}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  balance: parseFloat(e.target.value) || 0,
                }))
              }
              required
            />
          </div>
        </div>

        {/* Institution */}
        <div>
          <label className={labelClass}>Institution (optional)</label>
          <input
            type="text"
            className={modalInputClass}
            placeholder="e.g. Chase Bank"
            value={form.institution ?? ""}
            onChange={(e) =>
              setForm((f) => ({ ...f, institution: e.target.value }))
            }
          />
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
                if (editingAccount) onDelete(editingAccount.id);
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
              {isEdit ? "Save Changes" : "Add Account"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

// ─── Reset confirmation modal ─────────────────────────────────────────────────

function ResetModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Reset to Demo Data" size="sm">
      <div className="space-y-4">
        <div className="rounded-lg border border-accent-red/30 bg-accent-red/5 p-4">
          <p className="text-sm font-medium text-accent-red">
            This action cannot be undone
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            All your transactions, accounts, budgets, goals, subscriptions, and
            debts will be permanently replaced with the demo dataset.
          </p>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex items-center gap-2 rounded-lg bg-accent-red/15 px-4 py-2 text-sm font-medium text-accent-red transition-colors hover:bg-accent-red/25"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Data
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const {
    accounts,
    settings,
    updateSettings,
    addAccount,
    updateAccount,
    deleteAccount,
    resetData,
  } = useCashDashStore();

  // ── Profile form local state ───────────────────────────────────────────────
  const [profileForm, setProfileForm] = useState<
    Pick<UserSettings, "firstName" | "monthlyIncome" | "currency">
  >({
    firstName: settings.firstName,
    monthlyIncome: settings.monthlyIncome,
    currency: settings.currency,
  });
  const [profileSaved, setProfileSaved] = useState(false);

  // Sync profile form if settings change externally
  useEffect(() => {
    setProfileForm({
      firstName: settings.firstName,
      monthlyIncome: settings.monthlyIncome,
      currency: settings.currency,
    });
  }, [settings.firstName, settings.monthlyIncome, settings.currency]);

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(profileForm);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  // ── Accounts modal state ───────────────────────────────────────────────────
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  const openAddAccount = () => {
    setEditingAccount(null);
    setAccountModalOpen(true);
  };

  const openEditAccount = (account: Account) => {
    setEditingAccount(account);
    setAccountModalOpen(true);
  };

  const handleAccountModalClose = () => {
    setAccountModalOpen(false);
    setEditingAccount(null);
  };

  const handleAccountSave = (
    data: Omit<Account, "id" | "lastUpdated">,
    id?: string
  ) => {
    const lastUpdated = new Date().toISOString().split("T")[0];
    if (id) {
      updateAccount(id, { ...data, lastUpdated });
    } else {
      addAccount({ ...data, id: generateId(), lastUpdated });
    }
    handleAccountModalClose();
  };

  const handleAccountDelete = (id: string) => {
    deleteAccount(id);
    handleAccountModalClose();
  };

  // ── Reset modal state ──────────────────────────────────────────────────────
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const handleReset = () => {
    resetData();
    setResetModalOpen(false);
  };

  // ── Import handler ─────────────────────────────────────────────────────────
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        // Apply top-level slices that are present in the backup
        const slices = [
          "transactions",
          "accounts",
          "budgets",
          "subscriptions",
          "goals",
          "debts",
          "settings",
        ] as const;
        const patch: Record<string, unknown> = {};
        for (const key of slices) {
          if (key in parsed) patch[key] = parsed[key];
        }
        useCashDashStore.setState(patch);
      } catch {
        alert("Invalid backup file. Please select a valid CashDash JSON backup.");
      }
    };
    reader.readAsText(file);
    // Reset input so the same file can be re-imported if needed
    e.target.value = "";
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15">
          <Settings className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage your profile, accounts, and preferences
          </p>
        </div>
      </div>

      {/* ── Profile Section ─────────────────────────────────────────────── */}
      <div
        className="glass-card rounded-xl p-6 animate-fade-in"
        style={{ animationDelay: "60ms" }}
      >
        <SectionHeader icon={User} title="Profile" iconColor="#7C3AED" />
        <form onSubmit={handleProfileSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* First Name */}
            <div>
              <label htmlFor="firstName" className={labelClass}>
                First Name
              </label>
              <input
                id="firstName"
                type="text"
                className={inputClass}
                placeholder="Your name"
                value={profileForm.firstName}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, firstName: e.target.value }))
                }
              />
            </div>

            {/* Monthly Income */}
            <div>
              <label htmlFor="monthlyIncome" className={labelClass}>
                Monthly Income
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  $
                </span>
                <input
                  id="monthlyIncome"
                  type="number"
                  min={0}
                  step="0.01"
                  className={cn(inputClass, "pl-7")}
                  placeholder="0.00"
                  value={profileForm.monthlyIncome === 0 ? "" : profileForm.monthlyIncome}
                  onChange={(e) =>
                    setProfileForm((f) => ({
                      ...f,
                      monthlyIncome: parseFloat(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Currency */}
          <div>
            <label htmlFor="currency" className={labelClass}>
              Currency
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <select
                id="currency"
                className={cn(inputClass, "pl-9")}
                value={profileForm.currency}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, currency: e.target.value }))
                }
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Save button */}
          <div className="flex items-center justify-end gap-3 pt-1">
            {profileSaved && (
              <span className="text-sm font-medium text-accent-green">
                Changes saved
              </span>
            )}
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white shadow-lg shadow-primary/20 transition-all duration-200 hover:bg-primary-hover hover:shadow-primary/30 active:scale-95"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>

      {/* ── Accounts Management ─────────────────────────────────────────── */}
      <div
        className="glass-card rounded-xl p-6 animate-fade-in"
        style={{ animationDelay: "120ms" }}
      >
        <div className="mb-5 flex items-center justify-between">
          <SectionHeader icon={Wallet} title="Accounts" iconColor="#3B82F6" />
          <button
            onClick={openAddAccount}
            className="flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-hover active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Add Account
          </button>
        </div>

        {accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface">
              <Wallet className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No accounts yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add your first account to start tracking balances
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {accounts.map((account, i) => {
              const Icon = getAccountIcon(account.type);
              const badgeVariant = ACCOUNT_TYPE_BADGE_VARIANT[account.type];
              return (
                <div
                  key={account.id}
                  className="group flex items-center gap-4 rounded-lg border border-border/50 bg-surface/50 px-4 py-3 transition-all duration-150 hover:border-border hover:bg-surface animate-fade-in"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  {/* Colored dot + icon */}
                  <div
                    className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: `${account.color}1A` }}
                  >
                    <Icon
                      className="h-4 w-4"
                      style={{ color: account.color }}
                    />
                  </div>

                  {/* Name + institution */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {account.name}
                      </p>
                      <Badge variant={badgeVariant}>
                        {ACCOUNT_TYPE_OPTIONS.find(
                          (o) => o.value === account.type
                        )?.label ?? account.type}
                      </Badge>
                    </div>
                    <div className="mt-0.5 flex items-center gap-3">
                      {account.institution && (
                        <span className="text-xs text-muted-foreground">
                          {account.institution}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        Updated {account.lastUpdated}
                      </span>
                    </div>
                  </div>

                  {/* Balance */}
                  <div className="flex-shrink-0 text-right">
                    <p
                      className={cn(
                        "text-sm font-bold",
                        account.balance < 0
                          ? "text-accent-red"
                          : "text-foreground"
                      )}
                    >
                      {formatCurrency(account.balance, settings.currency)}
                    </p>
                  </div>

                  {/* Edit / delete actions */}
                  <div className="flex flex-shrink-0 gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                    <button
                      onClick={() => openEditAccount(account)}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
                      aria-label={`Edit ${account.name}`}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => deleteAccount(account.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent-red/10 hover:text-accent-red"
                      aria-label={`Delete ${account.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Preferences ─────────────────────────────────────────────────── */}
      <div
        className="glass-card rounded-xl p-6 animate-fade-in"
        style={{ animationDelay: "180ms" }}
      >
        <SectionHeader icon={Palette} title="Preferences" iconColor="#10B981" />
        <div className="space-y-3">
          <Toggle
            checked={settings.darkMode}
            onChange={(val) => updateSettings({ darkMode: val })}
            label="Dark Mode"
            description="Dark theme is active. Light mode coming soon."
          />
          <Toggle
            checked={settings.notifications}
            onChange={(val) => updateSettings({ notifications: val })}
            label="Notifications"
            description="Budget alerts, bill reminders, and goal milestones."
          />
        </div>
      </div>

      {/* ── Data Management ─────────────────────────────────────────────── */}
      <div
        className="glass-card rounded-xl p-6 animate-fade-in"
        style={{ animationDelay: "240ms" }}
      >
        <SectionHeader icon={Database} title="Data Management" iconColor="#F59E0B" />

        <div className="space-y-3">
          {/* Export */}
          <div className="flex items-center justify-between rounded-lg border border-border/50 bg-surface/50 p-4">
            <div>
              <p className="text-sm font-medium text-foreground">Export Data</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Download a full JSON backup of all your data
              </p>
            </div>
            <button
              onClick={exportData}
              className="flex items-center gap-2 rounded-lg bg-surface border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover active:scale-95"
            >
              <Download className="h-4 w-4" />
              Export
            </button>
          </div>

          {/* Import */}
          <div className="flex items-center justify-between rounded-lg border border-border/50 bg-surface/50 p-4">
            <div>
              <p className="text-sm font-medium text-foreground">Import Data</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Restore from a CashDash JSON backup file
              </p>
            </div>
            <button
              onClick={() => importInputRef.current?.click()}
              className="flex items-center gap-2 rounded-lg bg-surface border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover active:scale-95"
            >
              <Upload className="h-4 w-4" />
              Import
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>

          {/* Reset */}
          <div className="flex items-center justify-between rounded-lg border border-accent-red/20 bg-accent-red/5 p-4">
            <div>
              <p className="text-sm font-medium text-accent-red">
                Reset to Demo Data
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Irreversible. Replaces everything with the built-in demo dataset.
              </p>
            </div>
            <button
              onClick={() => setResetModalOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-accent-red/15 px-4 py-2 text-sm font-medium text-accent-red transition-colors hover:bg-accent-red/25 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* ── App Info ────────────────────────────────────────────────────── */}
      <div
        className="glass-card rounded-xl p-6 animate-fade-in"
        style={{ animationDelay: "300ms" }}
      >
        <SectionHeader icon={Shield} title="About" iconColor="#A855F7" />
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <h3 className="gradient-text text-xl font-bold">{APP_NAME}</h3>
              <span className="rounded-full bg-surface border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                v1.0.0
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{APP_TAGLINE}</p>
            <p className="text-xs text-muted-foreground">
              All data stored locally in your browser. Nothing leaves your device.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-accent-green/30 bg-accent-green/10 px-3 py-2">
              <Shield className="h-3.5 w-3.5 text-accent-green" />
              <span className="text-xs font-medium text-accent-green">
                Zero tracking, zero ads, zero BS
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-surface/50 px-3 py-2">
              <Database className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                Powered by Zustand + localStorage
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Modals ──────────────────────────────────────────────────────── */}
      <AccountModal
        open={accountModalOpen}
        onClose={handleAccountModalClose}
        editingAccount={editingAccount}
        onSave={handleAccountSave}
        onDelete={handleAccountDelete}
      />

      <ResetModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={handleReset}
      />
    </div>
  );
}
