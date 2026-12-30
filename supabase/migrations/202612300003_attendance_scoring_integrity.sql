-- LPDP 2027: integridad de asistencias y cálculo centralizado de puntos.
-- La consulta previa confirmó que no existen duplicados (event_id, team_id).

create unique index if not exists attendance_event_team_unique
  on public.attendance (event_id, team_id);

create or replace function public.lpdp_calculate_attendance_points()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  attendance_points integer;
  cooking_points integer;
begin
  if new.status not in ('complete', 'partial', 'absence') then
    raise exception 'Estado de asistencia inválido: use complete, partial o absence.';
  end if;

  select points into attendance_points
  from public.scoring_rules
  where name = case new.status
    when 'complete' then 'complete_attendance'
    when 'partial' then 'partial_attendance'
    else 'absence'
  end
  limit 1;

  if attendance_points is null then
    raise exception 'No se encontró la regla de puntuación para %.', new.status;
  end if;

  cooking_points := 0;
  if new.cooked and new.status <> 'absence' then
    select points into cooking_points
    from public.scoring_rules
    where name = 'cooking_bonus'
    limit 1;
    cooking_points := coalesce(cooking_points, 0);
  end if;

  new.points := attendance_points + cooking_points;
  if new.status = 'absence' then
    new.cooked := false;
  end if;

  return new;
end;
$$;

drop trigger if exists attendance_calculate_points on public.attendance;
create trigger attendance_calculate_points
before insert or update of status, cooked
on public.attendance
for each row
execute function public.lpdp_calculate_attendance_points();

-- Recalcula registros existentes respetando las reglas oficiales.
update public.attendance
set status = status;
