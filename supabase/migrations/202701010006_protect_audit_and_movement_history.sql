-- Los registros de auditoría y movimientos históricos son append-only.
-- Las operaciones de la aplicación se realizan mediante el service role desde APIs verificadas.
revoke insert, update, delete on table public.audit_logs from anon, authenticated;
revoke insert, update, delete on table public.division_movements from anon, authenticated;