'use client';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="page-title">Something broke on our side.</h1>
      <p className="mt-3 text-muted">Your data is safe. Try again, and if it keeps happening, reload the page.</p>
      <button className="btn btn-primary mt-6 self-start" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
