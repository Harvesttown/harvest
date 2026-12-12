"use client";

// Shown when a page fails to load (for example, the database is down).
export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-2xl border border-danger/40 bg-danger-bg p-6">
      <h2 className="font-semibold text-danger">This page couldn’t load</h2>
      <p className="mt-1 text-sm text-muted">{error.message}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-full border border-line px-4 py-2 text-sm hover:bg-surface-2"
      >
        Try again
      </button>
    </div>
  );
}
