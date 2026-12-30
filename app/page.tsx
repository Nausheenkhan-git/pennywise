import Link from 'next/link';

const SAMPLE = [
  { name: 'Rent', spent: 1800, budget: 1800 },
  { name: 'Food', spent: 640, budget: 800 },
  { name: 'Transport', spent: 210, budget: 300 },
  { name: 'Subscriptions', spent: 95, budget: 120 },
];

const money = (n: number) => new Intl.NumberFormat('en', { style: 'currency', currency: 'QAR', currencyDisplay: 'code', maximumFractionDigits: 0 }).format(n).replace(/\u00a0/g, ' ');

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-6">
      <header className="flex items-center justify-between py-6">
        <span className="font-display text-2xl font-semibold tracking-tight">PennyWise</span>
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/login" className="link">
            Sign in
          </Link>
          <Link href="/onboarding" className="btn btn-primary btn-sm">
            Create an account
          </Link>
        </nav>
      </header>

      <section className="grid gap-12 py-16 lg:grid-cols-2 lg:items-center lg:py-24">
        <div>
          <h1 className="page-title text-balance !text-4xl sm:!text-5xl">Know what&apos;s left before the month runs out.</h1>
          <p className="mt-6 max-w-md text-lg text-muted">
            Log what you spend, set a budget for the month, and see where the money went while there is still time to change it.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/onboarding" className="btn btn-primary">
              Start tracking
            </Link>
            <Link href="/login" className="btn btn-ghost">
              Sign in
            </Link>
          </div>
        </div>

        <figure className="panel p-6">
          <figcaption className="eyebrow">Sample month, not real data</figcaption>
          <p className="mt-3 font-display text-xl">
            You&apos;ve spent <span className="num">{money(2745)}</span> of <span className="num">{money(3500)}</span>. 12 days left.
          </p>
          <ul className="mt-5">
            {SAMPLE.map((row) => (
              <li key={row.name} className="row-rule py-3">
                <div className="flex justify-between text-sm">
                  <span>{row.name}</span>
                  <span className="num text-muted">
                    {money(row.spent)} / {money(row.budget)}
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-rule" aria-hidden="true">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(100, (row.spent / row.budget) * 100)}%`, background: row.spent >= row.budget ? 'var(--spend)' : 'var(--gain)' }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </figure>
      </section>

      <section className="grid gap-10 border-t border-rule py-14 sm:grid-cols-2">
        <div>
          <h2 className="section-title">Budgets that carry over</h2>
          <p className="mt-2 text-muted">Set a monthly limit overall or per category. You get a warning at the percentage you choose, and the budget is still there next month.</p>
        </div>
        <div>
          <h2 className="section-title">Rent and subscriptions on their own</h2>
          <p className="mt-2 text-muted">Add a recurring expense once and it appears in your list on the day it is due.</p>
        </div>
        <div>
          <h2 className="section-title">Bring your records with you</h2>
          <p className="mt-2 text-muted">Import a CSV from your bank or a spreadsheet, and export everything whenever you like.</p>
        </div>
        <div>
          <h2 className="section-title">Yours to delete</h2>
          <p className="mt-2 text-muted">No ads, no analytics trackers. Delete your account and every record goes with it.</p>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-rule py-8 text-sm text-muted">
        <span>PennyWise</span>
        <nav className="flex gap-5">
          <Link href="/privacy" className="link">
            Privacy
          </Link>
          <Link href="/terms" className="link">
            Terms
          </Link>
        </nav>
      </footer>
    </div>
  );
}
