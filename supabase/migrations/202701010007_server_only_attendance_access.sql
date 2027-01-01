-- Toda lectura y escritura de asistencias pasa por los endpoints del servidor,
-- que validan el rol, recalculan puntos y generan auditoría.
revoke all privileges on table public.attendance from anon, authenticated;