-- Index foreign-key columns used for joins and parent-row maintenance.
create index if not exists announcements_created_by_idx on public.announcements(created_by);
create index if not exists attendance_recorded_by_idx on public.attendance(recorded_by);
create index if not exists attendance_team_id_idx on public.attendance(team_id);
create index if not exists audit_logs_actor_id_idx on public.audit_logs(actor_id);
create index if not exists division_movements_confirmed_by_idx on public.division_movements(confirmed_by);
create index if not exists division_movements_team_id_idx on public.division_movements(team_id);
create index if not exists division_movements_tournament_id_idx on public.division_movements(tournament_id);
create index if not exists event_photos_event_id_idx on public.event_photos(event_id);
create index if not exists event_photos_uploaded_by_idx on public.event_photos(uploaded_by);
create index if not exists events_created_by_idx on public.events(created_by);
create index if not exists events_tournament_id_idx on public.events(tournament_id);
create index if not exists lpdp_division_movements_team_id_idx on public.lpdp_division_movements(team_id);
create index if not exists lpdp_tournament_closures_closed_by_idx on public.lpdp_tournament_closures(closed_by);
