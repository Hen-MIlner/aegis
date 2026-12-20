-- A.E.G.I.S. initial application schema
-- PostgreSQL 17 / Supabase
-- Writes to investigations, evidence, reports and activity_logs are server-side only.
-- Browser access is restricted to owner-scoped reads and profile management.

begin;

-- Keep the existing ensure_rls event trigger, but prevent direct invocation by API roles.
-- The event trigger itself remains installed and continues to run on DDL events.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.threat_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 1 and 120),
  provider_type text not null check (char_length(trim(provider_type)) between 1 and 60),
  description text,
  website_url text,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.investigations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target text not null check (char_length(trim(target)) between 1 and 2048),
  target_type text not null check (target_type in ('url', 'domain', 'ip', 'hash')),
  status text not null default 'pending'
    check (status in ('pending', 'collecting', 'analysing', 'completed', 'failed')),
  risk_score integer check (risk_score between 0 and 100),
  risk_level text not null default 'unknown'
    check (risk_level in ('unknown', 'low', 'moderate', 'high', 'critical')),
  risk_rule_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint investigations_risk_consistency check (
    (risk_level = 'unknown' and risk_score is null)
    or (risk_level <> 'unknown' and risk_score is not null)
  ),
  constraint investigations_id_user_unique unique (id, user_id)
);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null,
  user_id uuid not null,
  source_id uuid references public.threat_sources(id) on delete set null,
  finding_type text not null check (char_length(trim(finding_type)) between 1 and 100),
  finding_data jsonb not null default '{}'::jsonb,
  confidence numeric(4,3) check (confidence between 0 and 1),
  source_reference text,
  collected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint evidence_investigation_owner_fk
    foreign key (investigation_id, user_id)
    references public.investigations(id, user_id) on delete cascade
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null,
  user_id uuid not null,
  summary text not null,
  risk_explanation text not null,
  recommendations jsonb not null default '[]'::jsonb
    check (jsonb_typeof(recommendations) = 'array'),
  uncertainties jsonb not null default '[]'::jsonb
    check (jsonb_typeof(uncertainties) = 'array'),
  model_used text,
  created_at timestamptz not null default now(),
  constraint reports_investigation_owner_fk
    foreign key (investigation_id, user_id)
    references public.investigations(id, user_id) on delete cascade
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  investigation_id uuid,
  event_type text not null check (char_length(trim(event_type)) between 1 and 100),
  event_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint activity_logs_investigation_owner_fk
    foreign key (investigation_id, user_id)
    references public.investigations(id, user_id) on delete cascade
);

create index investigations_user_created_idx
  on public.investigations (user_id, created_at desc);
create index investigations_status_idx
  on public.investigations (status);
create index evidence_investigation_idx
  on public.evidence (investigation_id);
create index evidence_source_idx
  on public.evidence (source_id);
create index reports_investigation_created_idx
  on public.reports (investigation_id, created_at desc);
create index activity_logs_user_created_idx
  on public.activity_logs (user_id, created_at desc);
create index activity_logs_investigation_idx
  on public.activity_logs (investigation_id);

alter table public.profiles enable row level security;
alter table public.threat_sources enable row level security;
alter table public.investigations enable row level security;
alter table public.evidence enable row level security;
alter table public.reports enable row level security;
alter table public.activity_logs enable row level security;

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "threat_sources_select_enabled"
  on public.threat_sources for select to authenticated
  using (enabled = true);

create policy "investigations_select_own"
  on public.investigations for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "evidence_select_own_investigation"
  on public.evidence for select to authenticated
  using (
    exists (
      select 1
      from public.investigations i
      where i.id = evidence.investigation_id
        and i.user_id = (select auth.uid())
    )
  );

create policy "reports_select_own_investigation"
  on public.reports for select to authenticated
  using (
    exists (
      select 1
      from public.investigations i
      where i.id = reports.investigation_id
        and i.user_id = (select auth.uid())
    )
  );

create policy "activity_logs_select_own"
  on public.activity_logs for select to authenticated
  using ((select auth.uid()) = user_id);

-- Remove default/public access and grant only the operations the app needs.
revoke all on table
  public.profiles,
  public.threat_sources,
  public.investigations,
  public.evidence,
  public.reports,
  public.activity_logs
from public, anon, authenticated;

grant select, insert on public.profiles to authenticated;
grant update (display_name, updated_at) on public.profiles to authenticated;
grant select on
  public.threat_sources,
  public.investigations,
  public.evidence,
  public.reports,
  public.activity_logs
to authenticated;

grant all on
  public.profiles,
  public.threat_sources,
  public.investigations,
  public.evidence,
  public.reports,
  public.activity_logs
to service_role;

commit;
