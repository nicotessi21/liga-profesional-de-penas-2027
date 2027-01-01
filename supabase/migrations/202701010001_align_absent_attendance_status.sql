-- LPDP 2027: unifica el estado de inasistencia con el CHECK existente en attendance.
-- El valor almacenado es 'absent'; la regla de puntos conserva el nombre 'absence'.

create or replace function public.lpdp_calculate_attendance_points()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  attendance_points integer;
  cooking_points integer;
begin
  if new.status not in ('complete', 'partial', 'absent') then
    raise exception 'Estado de asistencia inválido: use complete, partial o absent.';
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
  if new.cooked and new.status <> 'absent' then
    select points into cooking_points
    from public.scoring_rules
    where name = 'cooking_bonus'
    limit 1;
    cooking_points := coalesce(cooking_points, 0);
  end if;

  new.points := attendance_points + cooking_points;
  if new.status = 'absent' then
    new.cooked := false;
  end if;

  return new;
end;
$$;