-- LPDP: correo privado verificado y tokens de verificación/recuperación.
alter table public.profiles
  add column if not exists recovery_email text,
  add column if not exists recovery_email_verified_at timestamptz;

create table if not exists public.account_email_tokens (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  purpose text not null check (purpose in ('verify_email', 'password_reset')),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists account_email_tokens_profile_purpose_idx
  on public.account_email_tokens(profile_id, purpose, created_at desc);

alter table public.account_email_tokens enable row level security;
revoke all on public.account_email_tokens from anon, authenticated, public;
grant all on public.account_email_tokens to service_role;

-- El correo es dato privado: no se concede acceso directo a participantes.
revoke all on public.profiles from anon, public;
