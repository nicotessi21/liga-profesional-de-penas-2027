-- Evita que dos cuentas compartan el mismo correo de recuperación.
-- El índice es parcial para permitir perfiles históricos sin correo cargado.
create unique index if not exists profiles_recovery_email_unique
  on public.profiles (lower(recovery_email))
  where recovery_email is not null and btrim(recovery_email) <> '';