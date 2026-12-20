"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const STORAGE_KEY = "aegis_judge_pin_v1";

type StoredPin = { salt: string; hash: string };

async function hashPin(pin: string, salt: string) {
  const input = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function readStoredPin(): StoredPin | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (!value) return null;
    const parsed = JSON.parse(value) as StoredPin;
    return typeof parsed.salt === "string" && typeof parsed.hash === "string" ? parsed : null;
  } catch {
    return null;
  }
}

export function JudgeAccessGate({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<"loading" | "setup" | "unlock">("loading");
  const [pin, setPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    setMode(readStoredPin() ? "unlock" : "setup");
  }, []);

  async function establishSession() {
    const supabase = createClient();
    const { data, error: sessionError } = await supabase.auth.getSession();

    if (!data.session) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) {
        setMessage(
          "Judge PIN is saved, but Supabase anonymous sign-ins are not enabled yet. Enable Anonymous Sign-Ins in Supabase Authentication settings, then try again.",
        );
        return;
      }
      window.location.reload();
      return;
    }

    if (sessionError) {
      setMessage(sessionError.message);
      return;
    }

    setUnlocked(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!/^\d{5}$/.test(pin)) {
      setMessage("Enter exactly 5 digits.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "setup") {
        if (pin !== confirmation) {
          setMessage("The PINs do not match. Try again.");
          setBusy(false);
          return;
        }

        const random = crypto.getRandomValues(new Uint8Array(16));
        const salt = Array.from(random, (byte) => byte.toString(16).padStart(2, "0")).join("");
        const hash = await hashPin(pin, salt);
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ salt, hash }));
      } else {
        const stored = readStoredPin();
        if (!stored || (await hashPin(pin, stored.salt)) !== stored.hash) {
          setMessage("Incorrect PIN. Try again.");
          setBusy(false);
          return;
        }
      }

      await establishSession();
    } catch {
      setMessage("Could not save or verify the PIN in this browser.");
    } finally {
      setBusy(false);
    }
  }

  function resetPin() {
    localStorage.removeItem(STORAGE_KEY);
    setPin("");
    setConfirmation("");
    setMessage("");
    setMode("setup");
    setUnlocked(false);
  }

  if (unlocked) return <>{children}</>;

  if (mode === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center px-5">
        <p className="text-sm text-[var(--muted)]">Loading judge access…</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--panel)] p-8 shadow-2xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-300/30 bg-emerald-300/10 font-semibold text-emerald-200">A.</div>
          <div>
            <p className="text-sm font-semibold tracking-[0.18em] text-white">A.E.G.I.S.</p>
            <p className="text-xs text-[var(--muted)]">Judge access</p>
          </div>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-white">
          {mode === "setup" ? "Create your access PIN" : "Enter your access PIN"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          {mode === "setup"
            ? "Create a 5-digit PIN for this browser. You will use it each time you return."
            : "Enter the 5-digit PIN saved in this browser to open the A.E.G.I.S. workspace."}
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <label className="block text-sm text-slate-300">
            {mode === "setup" ? "New 5-digit PIN" : "5-digit PIN"}
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]{5}"
              maxLength={5}
              autoComplete="off"
              required
              value={pin}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 5))}
              className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[#080f18] px-4 py-3 text-center text-2xl tracking-[0.5em] text-white outline-none transition focus:border-emerald-300"
              placeholder="•••••"
            />
          </label>

          {mode === "setup" && (
            <label className="block text-sm text-slate-300">
              Confirm 5-digit PIN
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]{5}"
                maxLength={5}
                autoComplete="off"
                required
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value.replace(/\D/g, "").slice(0, 5))}
                className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[#080f18] px-4 py-3 text-center text-2xl tracking-[0.5em] text-white outline-none transition focus:border-emerald-300"
                placeholder="•••••"
              />
            </label>
          )}

          {message && (
            <p role="alert" className="rounded-xl border border-amber-300/25 bg-amber-300/10 p-3 text-sm leading-5 text-amber-100">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-emerald-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-200 disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? "Please wait…" : mode === "setup" ? "Save PIN and continue" : "Unlock A.E.G.I.S."}
          </button>
        </form>

        {mode === "unlock" && (
          <button
            type="button"
            onClick={resetPin}
            className="mt-5 w-full text-sm text-slate-400 transition hover:text-emerald-200"
          >
            Reset saved PIN
          </button>
        )}

        <p className="mt-8 border-t border-[var(--border)] pt-5 text-xs leading-5 text-[var(--muted)]">
          This PIN is stored in this browser only. It is a demo convenience gate, not strong account security.
        </p>
      </section>
    </main>
  );
}
