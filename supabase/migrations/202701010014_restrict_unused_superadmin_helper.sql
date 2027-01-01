-- is_super_admin() is not referenced by RLS policies or application routes.
-- Keep it available only to the trusted server role.
revoke all on function public.is_super_admin() from public, anon, authenticated;
grant execute on function public.is_super_admin() to service_role;