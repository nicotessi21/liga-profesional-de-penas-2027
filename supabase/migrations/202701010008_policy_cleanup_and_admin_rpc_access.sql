-- Remove duplicate permissive policies left by earlier schema iterations.
drop policy if exists "Admins manage announcements" on public.announcements;
drop policy if exists "Public read announcements" on public.announcements;
drop policy if exists announcements_admin_all on public.announcements;
drop policy if exists announcements_public_read on public.announcements;

drop policy if exists "Admins manage attendance" on public.attendance;
drop policy if exists attendance_admin_all on public.attendance;

drop policy if exists "Admins manage audit logs" on public.audit_logs;
drop policy if exists audit_admin_all on public.audit_logs;

drop policy if exists "Admins manage division movements" on public.division_movements;
drop policy if exists movements_admin_all on public.division_movements;
drop policy if exists "Public read division movements" on public.division_movements;
drop policy if exists movements_public_read on public.division_movements;

drop policy if exists "Admins manage event photos" on public.event_photos;
drop policy if exists event_photos_admin_all on public.event_photos;
drop policy if exists "Public read event photos" on public.event_photos;
drop policy if exists event_photos_public_read on public.event_photos;

drop policy if exists "Admins manage events" on public.events;
drop policy if exists events_admin_all on public.events;
drop policy if exists "Public read events" on public.events;
drop policy if exists events_public_read on public.events;

drop policy if exists "Admins manage scoring rules" on public.scoring_rules;
drop policy if exists scoring_admin_all on public.scoring_rules;
drop policy if exists "Public read scoring rules" on public.scoring_rules;
drop policy if exists scoring_public_read on public.scoring_rules;

drop policy if exists "Admins manage seasons" on public.seasons;
drop policy if exists seasons_admin_all on public.seasons;
drop policy if exists "Public read seasons" on public.seasons;
drop policy if exists seasons_public_read on public.seasons;

drop policy if exists "Admins manage tournaments" on public.tournaments;
drop policy if exists tournaments_admin_all on public.tournaments;
drop policy if exists "Public read tournaments" on public.tournaments;
drop policy if exists tournaments_public_read on public.tournaments;

-- Split public and authenticated read policies so anonymous users never need
-- EXECUTE on the SECURITY DEFINER admin helper.
drop policy if exists announcements_public_read_anon on public.announcements;
drop policy if exists announcements_public_read_authenticated on public.announcements;
create policy announcements_public_read_anon
  on public.announcements for select to anon
  using (published = true);
create policy announcements_public_read_authenticated
  on public.announcements for select to authenticated
  using (published = true or public.is_admin());

drop policy if exists teams_read_active on public.teams;
create policy teams_read_active_anon
  on public.teams for select to anon
  using (status = 'active');
create policy teams_read_active_authenticated
  on public.teams for select to authenticated
  using (status = 'active' or public.is_admin());

-- Admin helpers only need to be callable by signed-in users (for RLS)
-- and the trusted server role, never by anonymous visitors.
revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_super_admin() to authenticated, service_role;

-- The primary-key/unique constraint already enforces this pair. Remove the
-- redundant second unique index created by the earlier scoring migration.
drop index if exists public.attendance_event_team_unique;
