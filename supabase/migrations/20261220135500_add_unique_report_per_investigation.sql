-- A single saved AI report per investigation avoids duplicate model calls and records.
create unique index if not exists reports_one_per_investigation_idx
  on public.reports (investigation_id);
