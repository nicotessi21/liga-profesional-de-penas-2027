create table if not exists public.suggestion_settings (
  id boolean primary key default true check (id = true),
  champion_enabled boolean not null default true,
  relegation_enabled boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.suggestion_settings (id, champion_enabled, relegation_enabled) values (true, true, true) on conflict (id) do nothing;
create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('champion_prize','relegation_penalty')),
  message text not null check (char_length(message) between 3 and 500),
  created_at timestamptz not null default now()
);
create index if not exists suggestions_created_at_idx on public.suggestions (created_at desc);
create index if not exists suggestions_profile_id_idx on public.suggestions (profile_id);
alter table public.suggestion_settings enable row level security;
alter table public.suggestions enable row level security;
revoke all on public.suggestion_settings from anon, authenticated;
revoke all on public.suggestions from anon, authenticated;
grant all on public.suggestion_settings to service_role;
grant all on public.suggestions to service_role;
