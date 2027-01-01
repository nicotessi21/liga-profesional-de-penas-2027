-- Persistencia de las opciones del diseñador de escudos de cada peña.
alter table public.teams
  add column if not exists shield_shape text not null default 'classic'
    check (shield_shape in ('classic','round','diamond','square','oval','hexagon','triangle','pennant')),
  add column if not exists shield_style text not null default 'vertical-stripes'
    check (shield_style in ('split','diagonal','solid','vertical-stripes','horizontal-band','horizontal-stripes','chevron','cross','quarters','center-band')),
  add column if not exists shield_symbol text not null default 'flame'
    check (shield_symbol in ('flame','star','grill','ball','crown','trophy','laurel','lightning','skull','fist','eagle','monogram'));