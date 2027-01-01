-- La tabla de asistencias contiene notas y metadatos administrativos.
-- La clasificación pública se sirve mediante endpoints que exponen solo los campos necesarios.
drop policy if exists "Public read attendance" on public.attendance;
drop policy if exists attendance_public_read on public.attendance;
revoke select on table public.attendance from public, anon, authenticated;