export type Category =
  | "housing"
  | "transportation"
  | "food"
  | "utilities"
  | "insurance"
  | "healthcare"
  | "savings"
  | "debt"
  | "personal"
  | "entertainment"
  | "education"
  | "gifts"
  | "income"
  | "investment"
  | "subscriptions"
  | "travel"
  | "shopping"
  | "other";

export type TransactionType = "income" | "expense" | "transfer";

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: Category;
  type: TransactionType;
  account: string;
  notes?: string;
  isRecurring?: boolean;
  tags?: string[];
}

export type AccountType =
  | "checking"
  | "savings"
  | "credit"
  | "investment"
  | "cash"
  | "loan";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  institution?: string;
  color: string;
  lastUpdated: string;
}

export interface Budget {
  id: string;
  category: Category;
  name: string;
  allocated: number;
  spent: number;
  period: "monthly" | "weekly" | "yearly";
  rollover: boolean;
  color: string;
}

export type SubscriptionFrequency =
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly";

export type SubscriptionStatus = "active" | "paused" | "cancelled";

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  frequency: SubscriptionFrequency;
  category: Category;
  nextBillDate: string;
  logo?: string;
  status: SubscriptionStatus;
  notes?: string;
  color: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  icon: string;
  color: string;
  contributions: GoalContribution[];
}

export interface GoalContribution {
  date: string;
  amount: number;
}

export type DebtType =
  | "credit_card"
  | "student_loan"
  | "mortgage"
  | "auto_loan"
  | "personal_loan"
  | "medical"
  | "other";

export interface DebtAccount {
  id: string;
  name: string;
  balance: number;
  originalBalance: number;
  interestRate: number;
  minimumPayment: number;
  type: DebtType;
  dueDate: number;
  color: string;
}

export interface HealthScore {
  overall: number;
  budgetAdherence: number;
  savingsRate: number;
  debtToIncome: number;
  emergencyFund: number;
  spendingTrend: number;
}

export interface MonthlySnapshot {
  month: string;
  income: number;
  expenses: number;
  savings: number;
  netWorth: number;
}

export interface CategorySpending {
  category: Category;
  amount: number;
  percentage: number;
  trend: number;
}

export interface UserSettings {
  currency: string;
  locale: string;
  monthlyIncome: number;
  firstName: string;
  darkMode: boolean;
  notifications: boolean;
}
