import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import type { Category, Transaction } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string, fmt = "MMM d, yyyy"): string {
  return format(parseISO(dateStr), fmt);
}

export function formatPercent(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function getMonthTransactions(
  transactions: Transaction[],
  date: Date = new Date()
): Transaction[] {
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  return transactions.filter((t) =>
    isWithinInterval(parseISO(t.date), { start, end })
  );
}

export function getCategoryTotal(
  transactions: Transaction[],
  category: Category
): number {
  return transactions
    .filter((t) => t.category === category && t.type === "expense")
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
}

export function getMonthlyIncome(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
}

export function getMonthlyExpenses(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
}

export function calculateHealthScore(
  budgetAdherence: number,
  savingsRate: number,
  debtToIncome: number,
  emergencyFund: number,
  spendingTrend: number
): number {
  return Math.round(
    budgetAdherence * 0.25 +
      savingsRate * 0.25 +
      (100 - debtToIncome) * 0.2 +
      emergencyFund * 0.15 +
      spendingTrend * 0.15
  );
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function abbreviateNumber(num: number): string {
  if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toFixed(0);
}
