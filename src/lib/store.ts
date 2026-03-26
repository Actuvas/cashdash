"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Transaction,
  Account,
  Budget,
  Subscription,
  SavingsGoal,
  DebtAccount,
  UserSettings,
} from "./types";
import { MOCK_TRANSACTIONS, MOCK_ACCOUNTS, MOCK_BUDGETS, MOCK_SUBSCRIPTIONS, MOCK_GOALS, MOCK_DEBTS } from "./mock-data";

interface CashDashStore {
  transactions: Transaction[];
  accounts: Account[];
  budgets: Budget[];
  subscriptions: Subscription[];
  goals: SavingsGoal[];
  debts: DebtAccount[];
  settings: UserSettings;

  addTransaction: (t: Transaction) => void;
  updateTransaction: (id: string, t: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;

  addAccount: (a: Account) => void;
  updateAccount: (id: string, a: Partial<Account>) => void;
  deleteAccount: (id: string) => void;

  addBudget: (b: Budget) => void;
  updateBudget: (id: string, b: Partial<Budget>) => void;
  deleteBudget: (id: string) => void;

  addSubscription: (s: Subscription) => void;
  updateSubscription: (id: string, s: Partial<Subscription>) => void;
  deleteSubscription: (id: string) => void;

  addGoal: (g: SavingsGoal) => void;
  updateGoal: (id: string, g: Partial<SavingsGoal>) => void;
  deleteGoal: (id: string) => void;
  contributeToGoal: (id: string, amount: number) => void;

  addDebt: (d: DebtAccount) => void;
  updateDebt: (id: string, d: Partial<DebtAccount>) => void;
  deleteDebt: (id: string) => void;

  updateSettings: (s: Partial<UserSettings>) => void;
  resetData: () => void;
}

const DEFAULT_SETTINGS: UserSettings = {
  currency: "USD",
  locale: "en-US",
  monthlyIncome: 8500,
  firstName: "David",
  darkMode: true,
  notifications: true,
};

export const useCashDashStore = create<CashDashStore>()(
  persist(
    (set) => ({
      transactions: MOCK_TRANSACTIONS,
      accounts: MOCK_ACCOUNTS,
      budgets: MOCK_BUDGETS,
      subscriptions: MOCK_SUBSCRIPTIONS,
      goals: MOCK_GOALS,
      debts: MOCK_DEBTS,
      settings: DEFAULT_SETTINGS,

      addTransaction: (t) =>
        set((s) => ({ transactions: [t, ...s.transactions] })),
      updateTransaction: (id, data) =>
        set((s) => ({
          transactions: s.transactions.map((t) =>
            t.id === id ? { ...t, ...data } : t
          ),
        })),
      deleteTransaction: (id) =>
        set((s) => ({
          transactions: s.transactions.filter((t) => t.id !== id),
        })),

      addAccount: (a) =>
        set((s) => ({ accounts: [...s.accounts, a] })),
      updateAccount: (id, data) =>
        set((s) => ({
          accounts: s.accounts.map((a) =>
            a.id === id ? { ...a, ...data } : a
          ),
        })),
      deleteAccount: (id) =>
        set((s) => ({ accounts: s.accounts.filter((a) => a.id !== id) })),

      addBudget: (b) =>
        set((s) => ({ budgets: [...s.budgets, b] })),
      updateBudget: (id, data) =>
        set((s) => ({
          budgets: s.budgets.map((b) =>
            b.id === id ? { ...b, ...data } : b
          ),
        })),
      deleteBudget: (id) =>
        set((s) => ({ budgets: s.budgets.filter((b) => b.id !== id) })),

      addSubscription: (sub) =>
        set((s) => ({ subscriptions: [...s.subscriptions, sub] })),
      updateSubscription: (id, data) =>
        set((s) => ({
          subscriptions: s.subscriptions.map((sub) =>
            sub.id === id ? { ...sub, ...data } : sub
          ),
        })),
      deleteSubscription: (id) =>
        set((s) => ({
          subscriptions: s.subscriptions.filter((sub) => sub.id !== id),
        })),

      addGoal: (g) =>
        set((s) => ({ goals: [...s.goals, g] })),
      updateGoal: (id, data) =>
        set((s) => ({
          goals: s.goals.map((g) => (g.id === id ? { ...g, ...data } : g)),
        })),
      deleteGoal: (id) =>
        set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
      contributeToGoal: (id, amount) =>
        set((s) => ({
          goals: s.goals.map((g) =>
            g.id === id
              ? {
                  ...g,
                  currentAmount: g.currentAmount + amount,
                  contributions: [
                    ...g.contributions,
                    { date: new Date().toISOString().split("T")[0], amount },
                  ],
                }
              : g
          ),
        })),

      addDebt: (d) =>
        set((s) => ({ debts: [...s.debts, d] })),
      updateDebt: (id, data) =>
        set((s) => ({
          debts: s.debts.map((d) => (d.id === id ? { ...d, ...data } : d)),
        })),
      deleteDebt: (id) =>
        set((s) => ({ debts: s.debts.filter((d) => d.id !== id) })),

      updateSettings: (data) =>
        set((s) => ({ settings: { ...s.settings, ...data } })),
      resetData: () =>
        set({
          transactions: MOCK_TRANSACTIONS,
          accounts: MOCK_ACCOUNTS,
          budgets: MOCK_BUDGETS,
          subscriptions: MOCK_SUBSCRIPTIONS,
          goals: MOCK_GOALS,
          debts: MOCK_DEBTS,
          settings: DEFAULT_SETTINGS,
        }),
    }),
    { name: "cashdash-storage" }
  )
);
