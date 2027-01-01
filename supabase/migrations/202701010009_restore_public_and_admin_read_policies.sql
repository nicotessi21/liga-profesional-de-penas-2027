-- Restore the single intended public/admin policies after deduplicating legacy copies.
-- Public-facing data remains readable; writes remain restricted to admins.
create policy announcements_admin_manage
  on public.announcements for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy events_public_read
  on public.events for select to anon, authenticated
  using (true);
create policy events_admin_manage
  on public.events for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy event_photos_public_read
  on public.event_photos for select to anon, authenticated
  using (true);
create policy event_photos_admin_manage
  on public.event_photos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy scoring_rules_public_read
  on public.scoring_rules for select to anon, authenticated
  using (true);
create policy scoring_rules_admin_manage
  on public.scoring_rules for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy seasons_public_read
  on public.seasons for select to anon, authenticated
  using (true);
create policy seasons_admin_manage
  on public.seasons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy tournaments_public_read
  on public.tournaments for select to anon, authenticated
  using (true);
create policy tournaments_admin_manage
  on public.tournaments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy division_movements_public_read
  on public.division_movements for select to anon, authenticated
  using (true);
create policy division_movements_admin_manage
  on public.division_movements for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Audit data is readable only by admins. Mutations remain server-only.
create policy audit_logs_admin_read
  on public.audit_logs for select to authenticated
  using (public.is_admin());
