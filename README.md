# PennyWise

A personal budgeting app. Log expenses, set monthly budgets, add recurring expenses, import and export CSV, and see what is left before the month runs out.

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Prisma 6 on PostgreSQL, Tailwind CSS 4, Recharts, zod, jose.

## What it does

- Email and password accounts. Sessions are signed, httpOnly cookies. Every API route checks the session and scopes queries to the signed-in user.
- Expenses with search, category, date range, amount range, sorting and pagination.
- Overall and per-category monthly budgets with a warning at a percentage you choose.
- Recurring expenses (rent, subscriptions) added automatically on their due day.
- Custom categories, CSV import and export, account deletion.
- Money is stored as exact decimals. Dates are calendar dates with no timezone.
- Light and dark theme.

Currency is a label for the account. Amounts are never converted between currencies.

## Setup

Requires Node 20 or newer and a PostgreSQL database (Neon works well; use its pooled connection string).

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env        # then fill in the values below
npx prisma migrate deploy   # apply the schema
npm run dev                 # http://localhost:3000
```

Environment variables:

| Name | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `SESSION_SECRET` | yes | At least 32 random characters. `openssl rand -base64 48` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | no | Shown on the privacy page |

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests (Vitest). CI runs them with `TZ=Asia/Qatar` |
| `npm run db:migrate` | `prisma migrate deploy` |

## Deploying to Vercel

Set the environment variables above in the project settings, then run `npx prisma migrate deploy` against the production database before the first deploy of a new schema version. Back up first: the `20261214000000_auth_money_budgets` migration drops the old `Achievement` and `BudgetAlert` tables.

## Project layout

```
app/
  api/            Route handlers (auth, me, expenses, budgets, recurring, categories, stats)
  components/     Sidebar, DashboardLayout (loads the user), ExpenseForm, form fields, toasts, chart
  context/        Theme store
  lib/            auth, api helpers, validation (zod), dates, currency, csv, budget and recurring logic
  (pages)         dashboard, expenses, budgets, recurring, profile, login, onboarding, privacy, terms
prisma/           schema and migrations
proxy.ts          Redirects visitors without a valid session cookie to /login
tests/            Vitest unit tests
```

## Security notes

- Passwords are hashed with scrypt and a per-user salt.
- Sessions are 30-day signed tokens. Changing your password signs out every other device.
- Login, signup and password changes are rate limited through the database.
- State-changing requests from another origin are rejected.
- Request bodies are never written to logs.
- There is no email verification or password reset yet, because that needs an email provider.
