"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type TargetType = "url" | "domain" | "ip" | "hash";
type InvestigationReport = {
  summary: string;
  risk_explanation: string;
  recommendations: string[];
  uncertainties: string[];
};

export function NewInvestigationForm() {
  const router = useRouter();
  const [target, setTarget] = useState("");
  const [targetType, setTargetType] = useState<TargetType>("domain");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [report, setReport] = useState<InvestigationReport | null>(null);
  const [reportError, setReportError] = useState("");
  const [investigationId, setInvestigationId] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setReport(null);
    setReportError("");
    setInvestigationId("");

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

      const id = result.investigation?.id as string | undefined;
      setTarget("");

      if (!id) {
        setMessage("Investigation saved, but its ID was not returned.");
        router.refresh();
        return;
      }

      setInvestigationId(id);
      setMessage("Investigation saved. Running passive intelligence checks…");
      const collectionResponse = await fetch(\`/api/investigations/\${id}/collect\`, {
        method: "POST",
      });
      const collection = await collectionResponse.json();

      if (!collectionResponse.ok) {
        setMessage(collection.error ?? "Investigation saved, but collection could not complete.");
      } else {
        const summary = (collection.providers ?? [])
          .map((provider: { provider: string; status: string }) => \`\${provider.provider}: \${provider.status.replace("_", " ")}\`)
          .join(" · ");
        const assessment = collection.assessment as
          | { level: string; score: number | null; summary: string }
          | undefined;
        const risk = assessment
          ? \`Risk: \${assessment.level.toUpperCase()}\${assessment.score === null ? "" : \` (\${assessment.score}/100)\`} — \${assessment.summary}\`
          : "Risk assessment was not returned.";
        setMessage(\`Collection finished — \${summary}. \${risk}\`);
      }
      router.refresh();
    } catch {
      setMessage("Network error. The investigation may have been saved; refresh to check.");
    } finally {
      setBusy(false);
    }
  }

  async function generateReport() {
    if (!investigationId) return;
    setReportBusy(true);
    setReportError("");
    setReport(null);

    try {
      const response = await fetch(\`/api/investigations/\${investigationId}/report\`, {
        method: "POST",
      });
      const result = await response.json();
      if (!response.ok) {
        setReportError(result.error ?? "Could not generate the AI report.");
        return;
      }
      setReport(result.report as InvestigationReport);
    } catch {
      setReportError("Network error while generating the report.");
    } finally {
      setReportBusy(false);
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

      {investigationId && !busy && (
        <div className="mt-4 border-t border-[var(--border)] pt-4">
          <button
            type="button"
            onClick={generateReport}
            disabled={reportBusy}
            className="rounded-xl border border-emerald-300/30 bg-emerald-300/10 px-4 py-2.5 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-300/15 disabled:opacity-50"
          >
            {reportBusy ? "Generating report…" : report ? "Report generated" : "Generate AI report"}
          </button>
          <p className="mt-2 text-[11px] text-[var(--muted)]">
            DeepSeek explains the collected evidence. It cannot change the deterministic risk score.
          </p>
          {reportError && <p role="alert" className="mt-3 text-xs text-amber-200">{reportError}</p>}
          {report && (
            <div className="mt-4 space-y-4 rounded-xl border border-[var(--border)] bg-[#080f18] p-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-200">Investigation report</h3>
                <p className="mt-2 text-sm leading-6 text-slate-200">{report.summary}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-300">Risk explanation</h4>
                <p className="mt-1 text-xs leading-5 text-slate-400">{report.risk_explanation}</p>
              </div>
              {report.recommendations.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-300">Defensive recommendations</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-5 text-slate-400">
                    {report.recommendations.map((item, index) => <li key={index}>{item}</li>)}
                  </ul>
                </div>
              )}
              {report.uncertainties.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-300">Limitations and uncertainties</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-5 text-slate-400">
                    {report.uncertainties.map((item, index) => <li key={index}>{item}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
