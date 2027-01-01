create index if not exists lpdp_football_matches_created_by_idx on public.lpdp_football_matches (created_by);
create index if not exists lpdp_football_match_players_team_idx on public.lpdp_football_match_players (team_id);
