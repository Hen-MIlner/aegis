"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type TargetType = "url" | "domain" | "ip" | "hash";

export function NewInvestigationForm() {
  const router = useRouter();
  const [target, setTarget] = useState("");
  const [targetType, setTargetType] = useState<TargetType>("domain");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/investigations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, target_type: targetType }),
      });
      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error ?? "Could not create the investigation.");
        return;
      }

      const investigationId = result.investigation?.id as string | undefined;
      setTarget("");

      if (!investigationId) {
        setMessage("Investigation saved, but its ID was not returned.");
        router.refresh();
        return;
      }

      setMessage("Investigation saved. Running passive intelligence checks…");
      const collectionResponse = await fetch(`/api/investigations/${investigationId}/collect`, {
        method: "POST",
      });
      const collection = await collectionResponse.json();

      if (!collectionResponse.ok) {
        setMessage(collection.error ?? "Investigation saved, but collection could not complete.");
      } else {
        const summary = (collection.providers ?? [])
          .map((provider: { provider: string; status: string }) => `${provider.provider}: ${provider.status.replace("_", " ")}`)
          .join(" · ");
        const assessment = collection.assessment as
          | { level: string; score: number | null; summary: string }
          | undefined;
        const risk = assessment
          ? `Risk: ${assessment.level.toUpperCase()}${assessment.score === null ? "" : ` (${assessment.score}/100)`} — ${assessment.summary}`
          : "Risk assessment was not returned.";
        setMessage(`Collection finished — ${summary}. ${risk}`);
      }
      router.refresh();
    } catch {
      setMessage("Network error. The investigation may have been saved; refresh to check.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 sm:p-6">
      <div>
        <h2 className="text-sm font-semibold text-white">New investigation</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Submit an indicator for a passive intelligence review. A.E.G.I.S. will not open or execute the submitted target.
        </p>
      </div>

      <form onSubmit={submit} className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_150px_auto]">
        <label className="block text-xs text-slate-400">
          Indicator
          <input
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            maxLength={2048}
            required
            placeholder="example.com"
            className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[#080f18] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-300"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Type
          <select
            value={targetType}
            onChange={(event) => setTargetType(event.target.value as TargetType)}
            className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[#080f18] px-3 py-3 text-sm text-white outline-none focus:border-emerald-300"
          >
            <option value="domain">Domain</option>
            <option value="url">URL</option>
            <option value="ip">IP address</option>
            <option value="hash">File hash</option>
          </select>
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={busy || !target.trim()}
            className="w-full rounded-xl bg-emerald-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Collecting…" : "Investigate"}
          </button>
        </div>
      </form>
      {message && <p role="status" className="mt-3 text-xs text-slate-300">{message}</p>}
    </section>
  );
}
