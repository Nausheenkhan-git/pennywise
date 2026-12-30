# Change log

IDs (S1, B3, P2, T1, …) refer to the limitations in the original review. "Feature" and "Design" refer to its later sections.

## Decisions made without asking

- **Auth is email + password** with signed cookie sessions, because it needs no outside service. Email verification and password reset need a mail provider and are not built.
- **Accounts created before this version cannot sign in.** They have no password, and letting anyone claim them by email would recreate the original hole (S1). Their rows stay in the database.
- **Currency is a label, not a conversion** (B1). Switching it no longer changes numbers; the UI says so wherever it can be changed.
- **Achievements were removed** (B6). Nothing ever created them. "Months goal met" is now computed from real spending.
- **Per-month alerts became recurring budgets** (B8). Old alert settings are dropped by the migration.
- **Recurring income was not built.** Income is still one monthly figure, now editable.

## Removed or moved

| Was | Now |
|---|---|
| `/settings`, `/settings/alerts` | Merged into `/profile` and `/budgets` |
| `/api/user`, `/api/user/[userId]`, `/api/user/currency` | `/api/me`, `/api/auth/*` |
| `/api/achievements`, `/api/budget-alerts` | Removed; `/api/budgets` |
| `app/components/BudgetAlert.tsx` | Budgets section on the dashboard |
| `app/global.css`, `tailwind.config.js`, 5 default SVGs, `@headlessui/react`, `@heroicons/react` | Deleted (T3, T4) |
| "View Demo" button | Removed; it only redirected to sign-up |

## Backend

| File | Change | Fixes |
|---|---|---|
| `prisma/schema.prisma` | Decimal money, `@db.Date`, password hash, session version, `Budget`, `Recurring`, `Category`, `RateLimit`; composite index; dropped `Achievement`, `BudgetAlert` | B11, B12, P2, features |
| `prisma/migrations/20261214000000_auth_money_budgets/` | Hand-written upgrade. Tested on Postgres 16 with legacy data | |
| `app/lib/prisma.ts` | Single shared client | P1 |
| `app/lib/auth.ts`, `password.ts` | Signed cookie sessions, scrypt hashing, revocation on password change | S1 |
| `app/lib/api.ts` | Route wrapper: same-origin check, uniform errors, no body logging | S3, S4, E1 |
| `app/lib/validation.ts` | zod schemas for every input | S3 |
| `app/lib/rate-limit.ts` | Postgres-backed limiter | S5 |
| `app/lib/dates.ts` | Timezone-safe date helpers | B4 |
| `app/lib/currency.ts` | Removed fake exchange rates; `Intl` formatting | B1 |
| `app/lib/recurring.ts`, `budget.ts`, `csv.ts` | Pure logic, unit tested | features |
| `app/api/auth/{register,login,logout}` | New | S1, S5 |
| `app/api/me`, `me/password` | Profile, password change, account deletion | features |
| `app/api/expenses` (+ `[id]`, `import`, `export`) | Ownership-scoped, validated, filtered, paginated | S2, S3, B10, P2 |
| `app/api/stats` | SQL aggregation, zero-spend months, 7-day series | B5, B9, P2 |
| `app/api/budgets`, `recurring` (+ `[id]`, `apply`), `categories` (+ `[id]`) | New | features, B8 |
| `proxy.ts` | Redirects unauthenticated page visits | S1 |
| `next.config.ts` | Security headers | S-hardening |

## Frontend

| File | Change | Fixes |
|---|---|---|
| `app/globals.css` | Design tokens, component classes, v4 dark variant | B2, T3, Design |
| `app/layout.tsx` | Plex Sans + Newsreader, no-flash theme script | B2, Design |
| `app/context/ThemeContext.tsx` | External store; always available | B2, E4 |
| `app/components/DashboardLayout.tsx` | Loads user once, shows skeleton instead of blank | E4, P3 |
| `app/components/Sidebar.tsx` | Text wordmark, real sign-out, accessible mobile menu | S1, Design |
| `app/components/{ExpenseForm,fields,Toast,SpendChart,AuthShell,useCategories}` | New shared pieces | T3, E1 |
| `app/lib/client.ts` | `apiFetch`, `useApi`; 401 goes to login, other errors don't | E1, E2 |
| `app/page.tsx` | New landing page | Design |
| `app/login`, `app/onboarding` | Real sign-in and sign-up | S1 |
| `app/dashboard/page.tsx` | Headline sentence, ruled figures, category breakdown, budgets, quick add | B5, B7, Design |
| `app/expenses/page.tsx` | Filters, pagination, CSV import/export, inline delete confirm | B10, features |
| `app/expenses/add`, `edit/[id]` | Shared form; `params` read with `use()` | B3 |
| `app/budgets`, `app/recurring` | New | features |
| `app/profile/page.tsx` | Income/goal/currency, theme, categories, export, password, delete | features |
| `app/privacy`, `app/terms`, `error.tsx`, `not-found.tsx`, `loading.tsx` | New | E3, features |

## Tooling

| File | Change | Fixes |
|---|---|---|
| `package.json` | zod, jose, vitest; scripts; removed two unused libraries | T1, T4 |
| `tests/*` (8 files, 43 tests) | Dates, CSV, recurring, budgets, passwords, validation, API wrapper, proxy | T1 |
| `vitest.config.ts`, `.github/workflows/ci.yml` | Lint, typecheck, tests under `TZ=Asia/Qatar` | T1 |
| `.env.example`, `.gitignore`, `README.md` | Accurate setup and env docs | T1, T5 |

## Unchanged

`app/favicon.ico`, `eslint.config.mjs`, `postcss.config.mjs`, `tsconfig.json`, `AGENTS.md`, `CLAUDE.md`, `prisma/migrations/2026061*` and `20260620*`, `20260621*`.
