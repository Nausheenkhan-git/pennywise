import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="page-title">That page doesn&apos;t exist.</h1>
      <p className="mt-3 text-muted">The link may be old or mistyped.</p>
      <Link href="/dashboard" className="btn btn-primary mt-6 self-start">
        Go to your overview
      </Link>
    </div>
  );
}
