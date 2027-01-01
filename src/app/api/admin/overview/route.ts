import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Necesitás iniciar sesión." }, { status: 401 });

    const admin = createAdminClient();
    const [{ data: role, error: roleError }, { data: profile, error: profileError }] = await Promise.all([
      admin.from("admin_users").select("role").eq("profile_id", user.id).maybeSingle(),
      admin.from("profiles").select("blocked_at").eq("id", user.id).maybeSingle(),
    ]);

    if (roleError || profileError || !profile) throw roleError || profileError || new Error("Perfil no encontrado");
    if (profile.blocked_at) return NextResponse.json({ error: "La cuenta está bloqueada." }, { status: 403 });
    if (!role || !["admin", "super_admin"].includes(role.role)) {
      return NextResponse.json({ error: "No tenés permisos para acceder a administración." }, { status: 403 });
    }

    const [
      profilesResult,
      teamsResult,
      adminsResult,
      eventsResult,
      teamsListResult,
      adminListResult,
    ] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin.from("teams").select("id", { count: "exact", head: true }),
      admin.from("admin_users").select("profile_id", { count: "exact", head: true }),
      admin.from("events").select("id", { count: "exact", head: true }),
      admin.from("teams").select("id,name,nickname,division,status,owner_id").order("created_at", { ascending: false }).limit(100),
      admin.from("admin_users").select("profile_id,role"),
    ]);

    if (profilesResult.error) throw profilesResult.error;
    if (teamsResult.error) throw teamsResult.error;
    if (adminsResult.error) throw adminsResult.error;
    if (eventsResult.error) {
      // La sección de encuentros puede no estar disponible hasta aplicar la migración correspondiente.
    }
    if (teamsListResult.error) throw teamsListResult.error;
    if (adminListResult.error) throw adminListResult.error;

    const ownerIds = [...new Set((teamsListResult.data ?? []).map(team => team.owner_id))];
    const adminIds = [...new Set((adminListResult.data ?? []).map(item => item.profile_id))];
    const profileIds = [...new Set([...ownerIds, ...adminIds])];
    const { data: profiles, error: peopleError } = profileIds.length
      ? await admin.from("profiles").select("id,first_name,last_name").in("id", profileIds)
      : { data: [], error: null };
    if (peopleError) throw peopleError;

    const peopleById = new Map((profiles ?? []).map(person => [person.id, person]));
    return NextResponse.json({
      counts: {
        participants: profilesResult.count ?? 0,
        teams: teamsResult.count ?? 0,
        admins: adminsResult.count ?? 0,
        events: eventsResult.error ? null : eventsResult.count ?? 0,
      },
      teams: (teamsListResult.data ?? []).map(team => {
        const owner = peopleById.get(team.owner_id);
        return { id: team.id, name: team.name, nickname: team.nickname, division: team.division, status: team.status, firstName: owner?.first_name ?? null, lastName: owner?.last_name ?? null };
      }),
      admins: (adminListResult.data ?? []).map(item => {
        const person = peopleById.get(item.profile_id);
        return { firstName: person?.first_name ?? null, lastName: person?.last_name ?? null, role: item.role };
      }),
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return NextResponse.json({ error: "No se pudo cargar la información administrativa." }, { status: 500 });
  }
}
