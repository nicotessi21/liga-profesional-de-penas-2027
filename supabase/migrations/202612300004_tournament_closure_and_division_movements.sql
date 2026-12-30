-- Cierre seguro de torneos y movimientos automáticos entre divisiones.
-- Se usan tablas propias LPDP para no asumir columnas de tablas históricas existentes.

create table if not exists public.lpdp_tournament_closures (
  id uuid primary key default gen_random_uuid(),
  tournament_year integer not null check (tournament_year between 2027 and 2100),
  tournament_name text not null check (tournament_name in ('APERTURA', 'CLAUSURA')),
  start_date date not null,
  end_date date not null,
  closed_by uuid not null references public.profiles(id),
  closed_at timestamptz not null default now(),
  unique (tournament_year, tournament_name)
);

create table if not exists public.lpdp_division_movements (
  id uuid primary key default gen_random_uuid(),
  closure_id uuid not null references public.lpdp_tournament_closures(id) on delete cascade,
  team_id uuid not null references public.teams(id),
  team_name text not null,
  from_division text not null check (from_division in ('Primera', 'Segunda')),
  to_division text not null check (to_division in ('Primera', 'Segunda')),
  final_points integer not null default 0,
  final_position integer not null check (final_position between 1 and 3),
  created_at timestamptz not null default now(),
  unique (closure_id, team_id)
);

alter table public.lpdp_tournament_closures enable row level security;
alter table public.lpdp_division_movements enable row level security;
revoke all on public.lpdp_tournament_closures from public, anon, authenticated;
revoke all on public.lpdp_division_movements from public, anon, authenticated;
grant all on public.lpdp_tournament_closures to service_role;
grant all on public.lpdp_division_movements to service_role;

create or replace function public.lpdp_close_tournament(
  p_tournament_year integer,
  p_tournament_name text,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := upper(trim(p_tournament_name));
  v_start date;
  v_end date;
  v_closure_id uuid;
  v_actor_role text;
  v_primera_count integer;
  v_segunda_count integer;
  v_movement_count integer;
  v_promoted jsonb;
  v_relegated jsonb;
begin
  if p_tournament_year < 2027 or p_tournament_year > 2100 then
    raise exception 'Año de torneo inválido.';
  end if;
  if v_name is null or v_name not in ('APERTURA', 'CLAUSURA') then
    raise exception 'Torneo inválido.';
  end if;

  select role into v_actor_role
  from public.admin_users
  where profile_id = p_actor_id
  limit 1;

  if v_actor_role is distinct from 'super_admin' then
    raise exception 'Solo el superadministrador puede cerrar un torneo.';
  end if;

  if v_name = 'APERTURA' then
    v_start := make_date(p_tournament_year, 1, 1);
    v_end := make_date(p_tournament_year, 6, 30);
  else
    v_start := make_date(p_tournament_year, 7, 1);
    v_end := make_date(p_tournament_year, 12, 31);
  end if;

  if (now() at time zone 'America/Argentina/Buenos_Aires')::date <= v_end then
    raise exception 'El torneo todavía no terminó.';
  end if;

  select count(*) into v_primera_count
  from public.teams where status = 'active' and division = 'Primera';
  select count(*) into v_segunda_count
  from public.teams where status = 'active' and division = 'Segunda';

  if v_primera_count < 3 or v_segunda_count < 3 then
    raise exception 'Se necesitan al menos tres peñas activas en cada división para cerrar el torneo.';
  end if;

  insert into public.lpdp_tournament_closures
    (tournament_year, tournament_name, start_date, end_date, closed_by)
  values
    (p_tournament_year, v_name, v_start, v_end, p_actor_id)
  returning id into v_closure_id;

  with team_scores as (
    select
      t.id,
      t.name,
      t.division,
      coalesce(sum(a.points), 0)::integer as points
    from public.teams t
    left join public.events e
      on e.event_date between v_start and v_end
     and e.status <> 'cancelled'
    left join public.attendance a
      on a.event_id = e.id
     and a.team_id = t.id
    where t.status = 'active'
      and t.division in ('Primera', 'Segunda')
    group by t.id, t.name, t.division
  ),
  promoted as (
    select id, name, division, points,
      row_number() over (order by points desc, name asc)::integer as position
    from team_scores
    where division = 'Segunda'
    order by points desc, name asc
    limit 3
  ),
  relegated as (
    select id, name, division, points,
      row_number() over (order by points asc, name asc)::integer as position
    from team_scores
    where division = 'Primera'
    order by points asc, name asc
    limit 3
  )
  insert into public.lpdp_division_movements
    (closure_id, team_id, team_name, from_division, to_division, final_points, final_position)
  select v_closure_id, id, name, 'Segunda', 'Primera', points, position from promoted
  union all
  select v_closure_id, id, name, 'Primera', 'Segunda', points, position from relegated;

  get diagnostics v_movement_count = row_count;

  update public.teams t
  set division = m.to_division
  from public.lpdp_division_movements m
  where m.closure_id = v_closure_id
    and m.team_id = t.id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'teamName', team_name, 'position', final_position, 'points', final_points
  ) order by final_position), '[]'::jsonb)
  into v_promoted
  from public.lpdp_division_movements
  where closure_id = v_closure_id and to_division = 'Primera';

  select coalesce(jsonb_agg(jsonb_build_object(
    'teamName', team_name, 'position', final_position, 'points', final_points
  ) order by final_position), '[]'::jsonb)
  into v_relegated
  from public.lpdp_division_movements
  where closure_id = v_closure_id and to_division = 'Segunda';

  return jsonb_build_object(
    'closureId', v_closure_id,
    'tournamentYear', p_tournament_year,
    'tournamentName', v_name,
    'promotions', 3,
    'relegations', 3,
    'movements', v_movement_count,
    'promotedTeams', v_promoted,
    'relegatedTeams', v_relegated
  );
end;
$$;

revoke all on function public.lpdp_close_tournament(integer, text, uuid) from public, anon, authenticated;
grant execute on function public.lpdp_close_tournament(integer, text, uuid) to service_role;
