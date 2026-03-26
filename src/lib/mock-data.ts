import type {
  Transaction,
  Account,
  Budget,
  Subscription,
  SavingsGoal,
  DebtAccount,
} from "./types";

export const MOCK_ACCOUNTS: Account[] = [
  { id: "acc-1", name: "Chase Checking", type: "checking", balance: 4820.5, institution: "Chase", color: "#3B82F6", lastUpdated: "2026-03-26" },
  { id: "acc-2", name: "Marcus Savings", type: "savings", balance: 12450.0, institution: "Goldman Sachs", color: "#10B981", lastUpdated: "2026-03-26" },
  { id: "acc-3", name: "Amex Platinum", type: "credit", balance: -2340.8, institution: "American Express", color: "#7C3AED", lastUpdated: "2026-03-26" },
  { id: "acc-4", name: "Fidelity 401k", type: "investment", balance: 45680.0, institution: "Fidelity", color: "#22C55E", lastUpdated: "2026-03-26" },
  { id: "acc-5", name: "Robinhood", type: "investment", balance: 8920.0, institution: "Robinhood", color: "#F59E0B", lastUpdated: "2026-03-26" },
  { id: "acc-6", name: "Cash", type: "cash", balance: 340.0, institution: undefined, color: "#64748B", lastUpdated: "2026-03-26" },
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: "tx-1", date: "2026-03-26", description: "Direct Deposit - Payroll", amount: 4250, category: "income", type: "income", account: "acc-1" },
  { id: "tx-2", date: "2026-03-25", description: "Whole Foods Market", amount: -127.43, category: "food", type: "expense", account: "acc-3" },
  { id: "tx-3", date: "2026-03-25", description: "Shell Gas Station", amount: -48.9, category: "transportation", type: "expense", account: "acc-3" },
  { id: "tx-4", date: "2026-03-24", description: "Netflix", amount: -15.99, category: "subscriptions", type: "expense", account: "acc-3", isRecurring: true },
  { id: "tx-5", date: "2026-03-24", description: "Rent Payment", amount: -1850, category: "housing", type: "expense", account: "acc-1", isRecurring: true },
  { id: "tx-6", date: "2026-03-23", description: "Amazon Purchase", amount: -67.23, category: "shopping", type: "expense", account: "acc-3" },
  { id: "tx-7", date: "2026-03-23", description: "Uber Ride", amount: -24.5, category: "transportation", type: "expense", account: "acc-3" },
  { id: "tx-8", date: "2026-03-22", description: "Starbucks", amount: -6.75, category: "food", type: "expense", account: "acc-3" },
  { id: "tx-9", date: "2026-03-22", description: "Gym Membership", amount: -49.99, category: "personal", type: "expense", account: "acc-1", isRecurring: true },
  { id: "tx-10", date: "2026-03-21", description: "Electric Bill", amount: -142.3, category: "utilities", type: "expense", account: "acc-1", isRecurring: true },
  { id: "tx-11", date: "2026-03-21", description: "Freelance Payment", amount: 1200, category: "income", type: "income", account: "acc-1" },
  { id: "tx-12", date: "2026-03-20", description: "Target", amount: -89.45, category: "shopping", type: "expense", account: "acc-3" },
  { id: "tx-13", date: "2026-03-20", description: "Chipotle", amount: -14.2, category: "food", type: "expense", account: "acc-3" },
  { id: "tx-14", date: "2026-03-19", description: "Spotify Premium", amount: -10.99, category: "subscriptions", type: "expense", account: "acc-3", isRecurring: true },
  { id: "tx-15", date: "2026-03-19", description: "Car Insurance", amount: -145, category: "insurance", type: "expense", account: "acc-1", isRecurring: true },
  { id: "tx-16", date: "2026-03-18", description: "Costco Groceries", amount: -215.67, category: "food", type: "expense", account: "acc-1" },
  { id: "tx-17", date: "2026-03-18", description: "Water Bill", amount: -45.8, category: "utilities", type: "expense", account: "acc-1", isRecurring: true },
  { id: "tx-18", date: "2026-03-17", description: "Transfer to Savings", amount: -500, category: "savings", type: "transfer", account: "acc-1" },
  { id: "tx-19", date: "2026-03-17", description: "Movie Tickets", amount: -32.0, category: "entertainment", type: "expense", account: "acc-3" },
  { id: "tx-20", date: "2026-03-16", description: "Dentist Copay", amount: -35.0, category: "healthcare", type: "expense", account: "acc-1" },
  { id: "tx-21", date: "2026-03-15", description: "Student Loan Payment", amount: -350, category: "debt", type: "expense", account: "acc-1", isRecurring: true },
  { id: "tx-22", date: "2026-03-14", description: "DoorDash", amount: -42.15, category: "food", type: "expense", account: "acc-3" },
  { id: "tx-23", date: "2026-03-13", description: "Apple iCloud", amount: -2.99, category: "subscriptions", type: "expense", account: "acc-3", isRecurring: true },
  { id: "tx-24", date: "2026-03-12", description: "Direct Deposit - Payroll", amount: 4250, category: "income", type: "income", account: "acc-1" },
  { id: "tx-25", date: "2026-03-11", description: "Internet Bill", amount: -79.99, category: "utilities", type: "expense", account: "acc-1", isRecurring: true },
  { id: "tx-26", date: "2026-03-10", description: "Gas Station", amount: -52.3, category: "transportation", type: "expense", account: "acc-3" },
  { id: "tx-27", date: "2026-03-09", description: "Trader Joe's", amount: -98.45, category: "food", type: "expense", account: "acc-1" },
  { id: "tx-28", date: "2026-03-08", description: "PlayStation Store", amount: -69.99, category: "entertainment", type: "expense", account: "acc-3" },
  { id: "tx-29", date: "2026-03-07", description: "Phone Bill", amount: -85, category: "utilities", type: "expense", account: "acc-1", isRecurring: true },
  { id: "tx-30", date: "2026-03-06", description: "Dividend Income", amount: 47.82, category: "investment", type: "income", account: "acc-5" },
  // February transactions for trend data
  { id: "tx-31", date: "2026-02-28", description: "Direct Deposit", amount: 4250, category: "income", type: "income", account: "acc-1" },
  { id: "tx-32", date: "2026-02-25", description: "Rent Payment", amount: -1850, category: "housing", type: "expense", account: "acc-1", isRecurring: true },
  { id: "tx-33", date: "2026-02-20", description: "Groceries", amount: -310, category: "food", type: "expense", account: "acc-1" },
  { id: "tx-34", date: "2026-02-18", description: "Electric Bill", amount: -155, category: "utilities", type: "expense", account: "acc-1" },
  { id: "tx-35", date: "2026-02-15", description: "Student Loan", amount: -350, category: "debt", type: "expense", account: "acc-1" },
  { id: "tx-36", date: "2026-02-14", description: "Direct Deposit", amount: 4250, category: "income", type: "income", account: "acc-1" },
  { id: "tx-37", date: "2026-02-12", description: "Car Insurance", amount: -145, category: "insurance", type: "expense", account: "acc-1" },
  { id: "tx-38", date: "2026-02-10", description: "Freelance", amount: 900, category: "income", type: "income", account: "acc-1" },
  { id: "tx-39", date: "2026-02-08", description: "Shopping", amount: -230, category: "shopping", type: "expense", account: "acc-3" },
  { id: "tx-40", date: "2026-02-05", description: "Subscriptions", amount: -45, category: "subscriptions", type: "expense", account: "acc-3" },
  // January
  { id: "tx-41", date: "2026-01-30", description: "Direct Deposit", amount: 4250, category: "income", type: "income", account: "acc-1" },
  { id: "tx-42", date: "2026-01-28", description: "Rent", amount: -1850, category: "housing", type: "expense", account: "acc-1" },
  { id: "tx-43", date: "2026-01-20", description: "Groceries", amount: -280, category: "food", type: "expense", account: "acc-1" },
  { id: "tx-44", date: "2026-01-15", description: "Direct Deposit", amount: 4250, category: "income", type: "income", account: "acc-1" },
  { id: "tx-45", date: "2026-01-10", description: "Utilities", amount: -320, category: "utilities", type: "expense", account: "acc-1" },
];

export const MOCK_BUDGETS: Budget[] = [
  { id: "bud-1", category: "housing", name: "Housing", allocated: 1900, spent: 1850, period: "monthly", rollover: false, color: "#7C3AED" },
  { id: "bud-2", category: "food", name: "Food & Dining", allocated: 600, spent: 504.65, period: "monthly", rollover: false, color: "#F59E0B" },
  { id: "bud-3", category: "transportation", name: "Transportation", allocated: 200, spent: 125.7, period: "monthly", rollover: false, color: "#3B82F6" },
  { id: "bud-4", category: "utilities", name: "Utilities", allocated: 350, spent: 353.09, period: "monthly", rollover: false, color: "#EAB308" },
  { id: "bud-5", category: "entertainment", name: "Entertainment", allocated: 150, spent: 101.99, period: "monthly", rollover: false, color: "#F97316" },
  { id: "bud-6", category: "shopping", name: "Shopping", allocated: 200, spent: 156.68, period: "monthly", rollover: false, color: "#E11D48" },
  { id: "bud-7", category: "personal", name: "Personal Care", allocated: 100, spent: 49.99, period: "monthly", rollover: false, color: "#8B5CF6" },
  { id: "bud-8", category: "subscriptions", name: "Subscriptions", allocated: 80, spent: 29.97, period: "monthly", rollover: false, color: "#A855F7" },
  { id: "bud-9", category: "healthcare", name: "Healthcare", allocated: 100, spent: 35, period: "monthly", rollover: true, color: "#EC4899" },
  { id: "bud-10", category: "insurance", name: "Insurance", allocated: 150, spent: 145, period: "monthly", rollover: false, color: "#06B6D4" },
];

export const MOCK_SUBSCRIPTIONS: Subscription[] = [
  { id: "sub-1", name: "Netflix", amount: 15.99, frequency: "monthly", category: "entertainment", nextBillDate: "2026-04-24", status: "active", color: "#E50914" },
  { id: "sub-2", name: "Spotify Premium", amount: 10.99, frequency: "monthly", category: "entertainment", nextBillDate: "2026-04-19", status: "active", color: "#1DB954" },
  { id: "sub-3", name: "Apple iCloud", amount: 2.99, frequency: "monthly", category: "subscriptions", nextBillDate: "2026-04-13", status: "active", color: "#A2AAAD" },
  { id: "sub-4", name: "ChatGPT Plus", amount: 20, frequency: "monthly", category: "subscriptions", nextBillDate: "2026-04-05", status: "active", color: "#10A37F" },
  { id: "sub-5", name: "Gym Membership", amount: 49.99, frequency: "monthly", category: "personal", nextBillDate: "2026-04-22", status: "active", color: "#FF6B35" },
  { id: "sub-6", name: "Adobe Creative Cloud", amount: 54.99, frequency: "monthly", category: "subscriptions", nextBillDate: "2026-04-15", status: "active", color: "#FF0000" },
  { id: "sub-7", name: "YouTube Premium", amount: 13.99, frequency: "monthly", category: "entertainment", nextBillDate: "2026-04-10", status: "active", color: "#FF0000" },
  { id: "sub-8", name: "Amazon Prime", amount: 139, frequency: "yearly", category: "shopping", nextBillDate: "2026-07-15", status: "active", color: "#FF9900" },
  { id: "sub-9", name: "Hulu", amount: 17.99, frequency: "monthly", category: "entertainment", nextBillDate: "2026-04-08", status: "paused", color: "#1CE783" },
  { id: "sub-10", name: "Xbox Game Pass", amount: 16.99, frequency: "monthly", category: "entertainment", nextBillDate: "2026-04-01", status: "active", color: "#107C10" },
];

export const MOCK_GOALS: SavingsGoal[] = [
  {
    id: "goal-1", name: "Emergency Fund", targetAmount: 25000, currentAmount: 12450, deadline: "2026-12-31",
    icon: "Shield", color: "#10B981",
    contributions: [
      { date: "2026-01-15", amount: 500 }, { date: "2026-02-15", amount: 500 },
      { date: "2026-03-17", amount: 500 },
    ],
  },
  {
    id: "goal-2", name: "New Car", targetAmount: 35000, currentAmount: 8200, deadline: "2027-06-01",
    icon: "Car", color: "#3B82F6",
    contributions: [
      { date: "2026-01-01", amount: 1000 }, { date: "2026-02-01", amount: 800 },
      { date: "2026-03-01", amount: 700 },
    ],
  },
  {
    id: "goal-3", name: "Vacation Fund", targetAmount: 5000, currentAmount: 3200, deadline: "2026-08-01",
    icon: "Plane", color: "#F59E0B",
    contributions: [
      { date: "2026-01-10", amount: 400 }, { date: "2026-02-10", amount: 400 },
      { date: "2026-03-10", amount: 400 },
    ],
  },
  {
    id: "goal-4", name: "Home Down Payment", targetAmount: 60000, currentAmount: 15800, deadline: "2028-01-01",
    icon: "Home", color: "#7C3AED",
    contributions: [
      { date: "2026-01-01", amount: 1500 }, { date: "2026-02-01", amount: 1500 },
      { date: "2026-03-01", amount: 1500 },
    ],
  },
];

export const MOCK_DEBTS: DebtAccount[] = [
  { id: "debt-1", name: "Amex Platinum", balance: 2340.8, originalBalance: 5000, interestRate: 24.99, minimumPayment: 75, type: "credit_card", dueDate: 15, color: "#7C3AED" },
  { id: "debt-2", name: "Student Loan", balance: 18500, originalBalance: 32000, interestRate: 5.5, minimumPayment: 350, type: "student_loan", dueDate: 1, color: "#3B82F6" },
  { id: "debt-3", name: "Car Loan", balance: 12800, originalBalance: 22000, interestRate: 4.9, minimumPayment: 385, type: "auto_loan", dueDate: 10, color: "#F59E0B" },
];

export const MONTHLY_HISTORY = [
  { month: "Oct 2025", income: 8200, expenses: 5800, savings: 2400, netWorth: 62000 },
  { month: "Nov 2025", income: 8500, expenses: 6100, savings: 2400, netWorth: 64200 },
  { month: "Dec 2025", income: 9200, expenses: 7500, savings: 1700, netWorth: 65500 },
  { month: "Jan 2026", income: 8500, expenses: 5900, savings: 2600, netWorth: 67800 },
  { month: "Feb 2026", income: 9400, expenses: 6200, savings: 3200, netWorth: 69500 },
  { month: "Mar 2026", income: 9700, expenses: 5400, savings: 4300, netWorth: 69869.7 },
];
