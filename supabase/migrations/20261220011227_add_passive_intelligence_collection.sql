begin;

insert into public.threat_sources (name, provider_type, description, website_url, enabled)
values
  ('URLhaus', 'abuse_ch', 'Passive lookup for URLs reported as malware distribution locations.', 'https://urlhaus.abuse.ch/', true),
  ('ThreatFox', 'abuse_ch', 'Passive IOC lookup for domains, IP addresses, URLs and supported file hashes.', 'https://threatfox.abuse.ch/', true)
on conflict (name) do update
set provider_type = excluded.provider_type,
    description = excluded.description,
    website_url = excluded.website_url,
    enabled = true;

grant insert (user_id, investigation_id, source_id, finding_type, finding_data, confidence, source_reference, collected_at)
  on public.evidence to authenticated;

create policy "evidence_insert_own_investigation"
  on public.evidence
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.investigations i
      where i.id = evidence.investigation_id
        and i.user_id = (select auth.uid())
    )
  );

grant update (status, updated_at, completed_at)
  on public.investigations to authenticated;

create policy "investigations_update_own_status"
  on public.investigations
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
