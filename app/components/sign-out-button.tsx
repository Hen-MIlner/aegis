"use client";

import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.assign("/login");
  }

  return (
    <button
      onClick={signOut}
      className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs text-slate-300 transition hover:border-slate-500 hover:text-white"
    >
      Sign out
    </button>
  );
}
