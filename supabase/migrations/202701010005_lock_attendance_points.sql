-- Los administradores pueden cargar asistencia, pero nunca escribir puntos manualmente
-- ni borrar registros históricos. El trigger calcula points en cada INSERT o cambio
-- de status/cooked; los clientes autenticados reciben solo columnas editables seguras.
revoke all privileges on table public.attendance from anon, authenticated;
grant insert (event_id, team_id, status, cooked, notes)
  on table public.attendance to authenticated;
grant update (status, cooked, notes)
  on table public.attendance to authenticated;