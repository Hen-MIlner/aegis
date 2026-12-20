"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { SignOutButton } from "@/app/components/sign-out-button";
import { NewInvestigationForm } from "@/app/components/new-investigation-form";

type Investigation = {
  id: string;
  target: string;
  target_type: string;
  status: string;
  risk_level: string;
  risk_score: number | null;
  created_at: string;
};

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted)]">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
      <p className="mt-2 text-xs text-[var(--muted)]">{detail}</p>
    </div>
  );
}

export function DashboardContent() {
  const [investigationCount, setInvestigationCount] = useState(0);
  const [evidenceCount, setEvidenceCount] = useState(0);
  const [sourceCount, setSourceCount] = useState(0);
  const [recent, setRecent] = useState<Investigation[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasQueryError, setHasQueryError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      const supabase = createClient();
      const [investigations, evidence, sources, recentResult] = await Promise.all([
        supabase.from("investigations").select("id", { count: "exact", head: true }),
        supabase.from("evidence").select("id", { count: "exact", head: true }),
        supabase.from("threat_sources").select("id", { count: "exact", head: true }).eq("enabled", true),
        supabase
          .from("investigations")
          .select("id, target, target_type, status, risk_level, risk_score, created_at")
          .order("created_at", { ascending: false })
          .limit(6),
      ]);

      if (!active) return;

      setInvestigationCount(investigations.count ?? 0);
      setEvidenceCount(evidence.count ?? 0);
      setSourceCount(sources.count ?? 0);
      setRecent((recentResult.data ?? []) as Investigation[]);
      setHasQueryError(Boolean(
        investigations.error || evidence.error || sources.error || recentResult.error,
      ));
      setLoading(false);
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[#090f18]/80 px-5 py-7 md:block">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-300/30 bg-emerald-300/10 text-sm font-semibold text-emerald-200">A.</div>
            <div>
              <p className="text-sm font-semibold tracking-[0.16em] text-white">A.E.G.I.S.</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">Threat intelligence</p>
            </div>
          </div>
          <p className="mb-3 mt-12 px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">Workspace</p>
          <div className="space-y-1">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-300/15 bg-emerald-300/10 px-3 py-2.5 text-sm text-emerald-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Overview
            </div>
            <div className="rounded-xl px-3 py-2.5 text-sm text-slate-500">Investigations</div>
            <div className="rounded-xl px-3 py-2.5 text-sm text-slate-500">Intelligence sources</div>
            <div className="rounded-xl px-3 py-2.5 text-sm text-slate-500">Reports</div>
          </div>
          <div className="mt-auto pt-16">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">Access mode</p>
              <p className="mt-2 truncate text-xs text-slate-300">Judge demo session</p>
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1 px-5 py-6 sm:px-8 lg:px-10">
          <header className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300">Autonomous Enhanced Guidance & Intelligence System</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Investigation overview</h1>
              <p className="mt-2 text-sm text-[var(--muted)]">Evidence-led threat intelligence, in one workspace.</p>
            </div>
            <SignOutButton />
          </header>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-200">Workspace status</p>
              <p className="mt-1 text-xs text-[var(--muted)]">Live data from your Supabase project</p>
            </div>
            <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[11px] font-medium text-emerald-200">Database connected</span>
          </div>

          {hasQueryError && (
            <div role="alert" className="mt-5 rounded-xl border border-amber-300/25 bg-amber-300/10 p-4 text-sm text-amber-100">
              Some database queries could not be completed. Check the Supabase table permissions and project configuration.
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Investigations" value={String(investigationCount)} detail="Your saved investigations" />
            <Metric label="Evidence records" value={String(evidenceCount)} detail="Collected intelligence findings" />
            <Metric label="Active sources" value={String(sourceCount)} detail="Enabled provider configurations" />
            <Metric label="Judge access" value="Ready" detail="Local PIN + Supabase session" />
          </div>

          <div className="mt-6">
            <NewInvestigationForm />
          </div>

          <div className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">Recent investigations</h2>
                  <p className="mt-1 text-xs text-[var(--muted)]">Latest records saved to this judge session</p>
                </div>
                <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-slate-500">Live</span>
              </div>

              {loading ? (
                <div className="mt-6 flex min-h-48 items-center justify-center rounded-xl border border-dashed border-[var(--border)] text-sm text-[var(--muted)]">
                  Loading investigations…
                </div>
              ) : recent.length === 0 ? (
                <div className="mt-6 flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] px-5 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] text-emerald-200">⌕</div>
                  <p className="mt-4 text-sm font-medium text-slate-200">No investigations yet</p>
                  <p className="mt-1 max-w-sm text-xs leading-5 text-[var(--muted)]">Create an investigation above. Your saved indicators will appear here.</p>
                </div>
              ) : (
                <div className="mt-5 divide-y divide-[var(--border)]">
                  {recent.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-200">{item.target}</p>
                        <p className="mt-1 text-xs text-[var(--muted)]">{item.target_type.toUpperCase()} · {new Date(item.created_at).toLocaleString()}</p>
                      </div>
                      <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-slate-400">{item.risk_level} · {item.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-white">System readiness</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">Foundation services</p>
              <div className="mt-6 space-y-4">
                {[
                  ["Application shell", "Connected"],
                  ["Supabase database", "Connected"],
                  ["Judge access", "Active"],
                  ["Investigation intake", "Active"],
                  ["Intelligence providers", "Not configured"],
                  ["Risk assessment engine", "Pending"],
                  ["AI reporting", "Pending"],
                ].map(([label, status], index) => (
                  <div key={label} className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-300">{label}</span>
                    <span className={index < 4 ? "rounded-full bg-emerald-300/10 px-2 py-1 text-emerald-200" : "rounded-full bg-slate-800 px-2 py-1 text-slate-500"}>{status}</span>
                  </div>
                ))}
              </div>
              <p className="mt-7 border-t border-[var(--border)] pt-4 text-[11px] leading-5 text-[var(--muted)]">
                A.E.G.I.S. is a defensive intelligence workspace. Assessments are informational and require human review.
              </p>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}
