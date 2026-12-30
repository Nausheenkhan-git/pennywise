import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Terms' };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" className="font-display text-xl font-semibold tracking-tight">
        PennyWise
      </Link>
      <h1 className="page-title mt-10">Terms of use</h1>
      <div className="mt-8 space-y-8 leading-relaxed">
        <section>
          <h2 className="section-title">What this is</h2>
          <p className="mt-2 text-muted">PennyWise is a personal budgeting tool. It records what you tell it and does arithmetic on it. It is not financial, tax or legal advice.</p>
        </section>
        <section>
          <h2 className="section-title">Your account</h2>
          <p className="mt-2 text-muted">Keep your password private. You are responsible for activity under your account. Use a password you do not use elsewhere.</p>
        </section>
        <section>
          <h2 className="section-title">Availability</h2>
          <p className="mt-2 text-muted">The service is provided as is, without a guarantee that it will always be available or error-free. Export your data from the Profile page if you want your own copy.</p>
        </section>
        <section>
          <h2 className="section-title">Ending things</h2>
          <p className="mt-2 text-muted">You can delete your account at any time. We may suspend accounts that abuse the service. See the <Link href="/privacy" className="link">privacy policy</Link> for how your data is handled.</p>
        </section>
      </div>
    </div>
  );
}
