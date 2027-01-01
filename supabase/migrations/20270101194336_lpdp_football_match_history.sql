-- LPDP 2027: historial permanente de partidos de fútbol entre participantes.
-- Los IDs de perfil son la identidad histórica; los nombres quedan además congelados
-- como instantánea para conservar cómo figuraban al momento del encuentro.

create table if not exists public.lpdp_football_matches (
  id uuid primary key default gen_random_uuid(),
  played_at timestamptz not null,
  white_goals integer not null check (white_goals >= 0),
  color_goals integer not null check (color_goals >= 0),
  winner text not null check (winner in ('white', 'color', 'draw')),
  notes text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint lpdp_football_matches_winner_matches_score check (
    (white_goals > color_goals and winner = 'white')
    or (color_goals > white_goals and winner = 'color')
    or (white_goals = color_goals and winner = 'draw')
  )
);

create table if not exists public.lpdp_football_match_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.lpdp_football_matches(id) on delete cascade,
  profile_id uuid not null references public.profiles(id),
  team_id uuid references public.teams(id),
  jersey_color text not null check (jersey_color in ('white', 'color')),
  player_name_snapshot text not null,
  team_name_snapshot text,
  nickname_snapshot text,
  result text not null check (result in ('win', 'loss', 'draw')),
  points_awarded integer not null check (points_awarded in (1, 2)),
  created_at timestamptz not null default now(),
  unique (match_id, profile_id)
);

create index if not exists lpdp_football_matches_played_at_idx on public.lpdp_football_matches (played_at desc);
create index if not exists lpdp_football_match_players_profile_idx on public.lpdp_football_match_players (profile_id, match_id);
create index if not exists lpdp_football_match_players_match_color_idx on public.lpdp_football_match_players (match_id, jersey_color);

alter table public.lpdp_football_matches enable row level security;
alter table public.lpdp_football_match_players enable row level security;
revoke all on public.lpdp_football_matches from public, anon, authenticated;
revoke all on public.lpdp_football_match_players from public, anon, authenticated;
grant all on public.lpdp_football_matches to service_role;
grant all on public.lpdp_football_match_players to service_role;

comment on table public.lpdp_football_matches is 'Historial permanente de partidos de fútbol de la LPDP; marcador y ganador oficiales.';
comment on table public.lpdp_football_match_players is 'Participantes por partido, camiseta, resultado y puntos; profile_id permite estadísticas históricas.';
