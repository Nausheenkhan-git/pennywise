import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Privacy' };

export default function PrivacyPage() {
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" className="font-display text-xl font-semibold tracking-tight">
        PennyWise
      </Link>
      <h1 className="page-title mt-10">Privacy policy</h1>
      <div className="mt-8 space-y-8 leading-relaxed">
        <section>
          <h2 className="section-title">What we store</h2>
          <p className="mt-2 text-muted">
            Your email address, a salted hash of your password (never the password itself), your monthly income, savings goal and currency, and everything you enter: expenses, budgets, recurring expenses and custom categories.
          </p>
        </section>
        <section>
          <h2 className="section-title">How it is used</h2>
          <p className="mt-2 text-muted">Only to run the app for you. We do not sell data, show ads, or share it with third parties for marketing. There are no analytics or advertising trackers.</p>
        </section>
        <section>
          <h2 className="section-title">Cookies</h2>
          <p className="mt-2 text-muted">One cookie keeps you signed in. A theme preference is kept in your browser&apos;s local storage. Neither is used for tracking.</p>
        </section>
        <section>
          <h2 className="section-title">Where it lives</h2>
          <p className="mt-2 text-muted">In a PostgreSQL database with our hosting provider. Server logs record errors and request paths, not the contents of your requests.</p>
        </section>
        <section>
          <h2 className="section-title">Your control</h2>
          <p className="mt-2 text-muted">
            You can export every expense as a CSV and permanently delete your account and all of its data from the Profile page. Deletion is immediate and cannot be undone.
          </p>
        </section>
        {contact && (
          <section>
            <h2 className="section-title">Contact</h2>
            <p className="mt-2 text-muted">
              Questions about your data: <a className="link" href={`mailto:${contact}`}>{contact}</a>
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
