const navigation = ["Overview", "Investigations", "Intelligence sources", "Reports"];

function Mark() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-300/30 bg-emerald-300/10 text-sm font-bold tracking-tight text-emerald-200">
      A.
    </div>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted)]">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
      <p className="mt-2 text-xs text-[var(--muted)]">{detail}</p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[#090e17]/80 px-5 py-6 md:flex md:flex-col">
          <div className="flex items-center gap-3 px-1">
            <Mark />
            <div>
              <p className="text-sm font-semibold tracking-[0.18em] text-white">A.E.G.I.S.</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">Threat intelligence</p>
            </div>
          </div>
          <div className="mt-12">
            <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">Workspace</p>
            <nav className="mt-3 space-y-1" aria-label="Main navigation">
              {navigation.map((item, index) => (
                <div key={item} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${index === 0 ? "border border-emerald-300/15 bg-emerald-300/10 text-emerald-100" : "text-slate-400"}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                  {item}
                </div>
              ))}
            </nav>
          </div>
          <div className="mt-auto rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300"><span className="h-2 w-2 rounded-full bg-amber-300" /> Foundation build</div>
            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">The workspace is being assembled. Investigation services are not connected yet.</p>
          </div>
        </aside>

        <section className="min-w-0 flex-1 px-5 py-6 sm:px-8 lg:px-10">
          <header className="flex items-center justify-between border-b border-[var(--border)] pb-5">
            <div className="flex items-center gap-3 md:hidden"><Mark /><span className="text-sm font-semibold tracking-[0.16em]">A.E.G.I.S.</span></div>
            <div className="hidden text-xs text-[var(--muted)] md:block">WORKSPACE <span className="mx-2 text-slate-700">/</span> OVERVIEW</div>
            <div className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> Setup in progress
            </div>
          </header>

          <div className="pt-10">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-300">Autonomous Enhanced Guidance & Intelligence System</p>
            <div className="mt-3 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Investigation overview</h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">A clear view of threat investigations, intelligence coverage and evidence-led assessments.</p>
              </div>
              <div className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-2.5 text-xs font-medium text-emerald-100">Core services not connected</div>
            </div>

            <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label="Investigations" value="—" detail="No investigations yet" />
              <Metric label="Indicators reviewed" value="—" detail="Awaiting provider integration" />
              <Metric label="Evidence records" value="—" detail="No evidence collected" />
              <Metric label="Active sources" value="0" detail="Provider connections pending" />
            </div>

            <div className="mt-6 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Recent investigations</h2>
                    <p className="mt-1 text-xs text-[var(--muted)]">Your latest indicator research will appear here.</p>
                  </div>
                  <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-slate-500">Empty</span>
                </div>
                <div className="mt-8 flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[#0a101a]/70 px-5 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] text-lg text-emerald-200">⌕</div>
                  <p className="mt-4 text-sm font-medium text-slate-200">No investigations created</p>
                  <p className="mt-2 max-w-sm text-xs leading-5 text-[var(--muted)]">The investigation workflow will be enabled after authentication, database policies and intelligence providers are implemented.</p>
                </div>
              </section>

              <section className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6">
                <h2 className="text-sm font-semibold text-white">System readiness</h2>
                <p className="mt-1 text-xs text-[var(--muted)]">Foundation components</p>
                <div className="mt-6 space-y-4">
                  {["Application shell", "Supabase connection", "Authentication", "Intelligence providers", "Risk assessment engine", "AI reporting"].map((item, index) => (
                    <div key={item} className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-slate-300">{item}</span>
                      <span className={`rounded-full px-2 py-1 text-[10px] ${index === 0 ? "bg-emerald-300/10 text-emerald-200" : "bg-slate-800 text-slate-500"}`}>{index === 0 ? "Scaffolded" : "Pending"}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <footer className="mt-10 flex flex-col gap-2 border-t border-[var(--border)] pt-5 text-[10px] uppercase tracking-[0.14em] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
              <span>A.E.G.I.S. · Defensive intelligence workspace</span>
              <span>Early development · Not for operational decisions</span>
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
