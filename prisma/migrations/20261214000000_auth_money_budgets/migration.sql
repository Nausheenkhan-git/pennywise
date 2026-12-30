-- Auth, exact money, date-only expenses, recurring budgets, recurring expenses, custom categories.
-- Destructive parts: drops "Achievement" (never populated by the app) and "BudgetAlert" (replaced by "Budget").

-- User: password hash (null for legacy accounts) and exact money
ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT;
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ALTER COLUMN "monthlyIncome" TYPE DECIMAL(12,2) USING ROUND("monthlyIncome"::numeric, 2);
ALTER TABLE "User" ALTER COLUMN "savingsGoal" TYPE DECIMAL(12,2) USING ROUND("savingsGoal"::numeric, 2);

-- Expense: exact money, calendar date, composite index
ALTER TABLE "Expense" ALTER COLUMN "amount" TYPE DECIMAL(12,2) USING ROUND("amount"::numeric, 2);
ALTER TABLE "Expense" ALTER COLUMN "date" DROP DEFAULT;
ALTER TABLE "Expense" ALTER COLUMN "date" TYPE DATE USING "date"::date;
DROP INDEX "Expense_userId_idx";
DROP INDEX "Expense_date_idx";
CREATE INDEX "Expense_userId_date_idx" ON "Expense"("userId", "date");

-- Retire the unused achievements and per-month alerts
DROP TABLE "Achievement";
DROP TABLE "BudgetAlert";

-- Budget
CREATE TABLE "Budget" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "alertThreshold" INTEGER NOT NULL DEFAULT 80,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Budget_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Budget_userId_category_key" ON "Budget"("userId", "category");
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Recurring
CREATE TABLE "Recurring" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "category" TEXT NOT NULL,
    "dayOfMonth" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "startMonth" TEXT NOT NULL,
    "lastAppliedMonth" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Recurring_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Recurring_userId_idx" ON "Recurring"("userId");
ALTER TABLE "Recurring" ADD CONSTRAINT "Recurring_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Category
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Category_userId_name_key" ON "Category"("userId", "name");
ALTER TABLE "Category" ADD CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RateLimit
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);
