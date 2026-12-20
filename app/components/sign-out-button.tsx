"use client";

export function SignOutButton() {
  return (
    <button
      onClick={() => window.location.reload()}
      className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs text-slate-300 transition hover:border-slate-500 hover:text-white"
    >
      Lock workspace
    </button>
  );
}
