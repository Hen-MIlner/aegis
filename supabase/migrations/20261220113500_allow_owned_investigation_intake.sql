-- Allow authenticated users to create only their own investigation records.
-- User-controlled columns are limited to the owner and the submitted indicator.
-- Status and risk fields retain database defaults and remain server-controlled.

begin;

create policy "investigations_insert_own"
  on public.investigations
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

grant insert (user_id, target, target_type)
  on public.investigations
  to authenticated;

commit;
