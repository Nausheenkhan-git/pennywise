// Shapes the API returns. Money is always a plain number, dates are YYYY-MM-DD.

export type UserDTO = {
  id: string;
  email: string;
  monthlyIncome: number;
  savingsGoal: number;
  currency: string;
  createdAt: string;
};

export type ExpenseDTO = {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: string;
};

export type ExpensePage = {
  items: ExpenseDTO[];
  total: number;
  page: number;
  pageSize: number;
  sum: number;
};

export type BudgetStatus = 'ok' | 'warning' | 'over';

export type BudgetDTO = {
  id: string;
  category: string; // "ALL" is the overall monthly budget
  amount: number;
  alertThreshold: number;
  spent: number;
  percent: number;
  status: BudgetStatus;
};

export type RecurringDTO = {
  id: string;
  description: string;
  amount: number;
  category: string;
  dayOfMonth: number;
  isActive: boolean;
  startMonth: string;
};

export type CategoryDTO = { id: string; name: string };

export type StatsDTO = {
  months: { month: string; spent: number; saved: number; goalMet: boolean }[];
  categories: { category: string; total: number }[];
  daily: { date: string; total: number }[];
  monthsGoalMet: number;
};
