-- Rate limiting for public authentication endpoints.
create table if not exists public.auth_rate_limits (
  bucket_key text primary key,
  window_started_at timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  updated_at timestamptz not null default now()
);

alter table public.auth_rate_limits enable row level security;
revoke all on public.auth_rate_limits from public, anon, authenticated;
grant all on public.auth_rate_limits to service_role;

create or replace function public.consume_auth_rate_limit(
  p_bucket_key text,
  p_window_seconds integer,
  p_max_attempts integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempts integer;
begin
  if p_bucket_key is null or length(p_bucket_key) < 32
     or p_window_seconds < 1 or p_max_attempts < 1 then
    return false;
  end if;

  insert into public.auth_rate_limits as limits (
    bucket_key, window_started_at, attempts, updated_at
  )
  values (p_bucket_key, now(), 1, now())
  on conflict (bucket_key) do update
    set window_started_at = case
          when now() >= limits.window_started_at + make_interval(secs => p_window_seconds)
          then now()
          else limits.window_started_at
        end,
        attempts = case
          when now() >= limits.window_started_at + make_interval(secs => p_window_seconds)
          then 1
          else limits.attempts + 1
        end,
        updated_at = now()
  returning attempts into v_attempts;

  return v_attempts <= p_max_attempts;
end;
$$;

revoke all on function public.consume_auth_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_auth_rate_limit(text, integer, integer) to service_role;
