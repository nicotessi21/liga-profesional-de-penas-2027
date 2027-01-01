import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

async function requireSuperAdmin() {
  const session = await createClient();
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return { error: NextResponse.json({ error: "Necesitás iniciar sesión." }, { status: 401 }) };
  const admin = createAdminClient();
  const [{ data: role, error: roleError }, { data: profile, error: profileError }] = await Promise.all([
    admin.from("admin_users").select("role").eq("profile_id", user.id).maybeSingle(),
    admin.from("profiles").select("blocked_at").eq("id", user.id).maybeSingle(),
  ]);
  if (roleError || profileError || !profile) return { error: NextResponse.json({ error: "No se pudo comprobar tu permiso." }, { status: 500 }) };
  if (profile.blocked_at) return { error: NextResponse.json({ error: "La cuenta está bloqueada." }, { status: 403 }) };
  if (role?.role !== "super_admin") return { error: NextResponse.json({ error: "Esta función es exclusiva del superadministrador." }, { status: 403 }) };
  return { admin, userId: user.id };
}

export async function GET() {
  try {
    const access = await requireSuperAdmin();
    if (access.error) return access.error;
    const { admin } = access;
    const [{ data: profiles, error: profilesError }, { data: roles, error: rolesError }, { data: teams, error: teamsError }] = await Promise.all([
      admin.from("profiles").select("id,first_name,last_name,blocked_at").order("created_at", { ascending: true }),
      admin.from("admin_users").select("profile_id,role"),
      admin.from("teams").select("owner_id,name,nickname"),
    ]);
    if (profilesError || rolesError || teamsError) throw profilesError || rolesError || teamsError;
    const roleById = new Map((roles ?? []).map((item) => [item.profile_id, item.role]));
    const teamByOwner = new Map((teams ?? []).map((team) => [team.owner_id, team]));
    return NextResponse.json({
      participants: (profiles ?? []).map((profile) => {
        const team = teamByOwner.get(profile.id);
        return {
          id: profile.id,
          firstName: profile.first_name,
          lastName: profile.last_name,
          teamName: team?.name ?? "Sin peña",
          nickname: team?.nickname ?? null,
          role: roleById.get(profile.id) ?? "participant",
          blocked: Boolean(profile.blocked_at),
        };
      }),
    });
  } catch (error) {
    console.error("Admin roles GET error:", error);
    return NextResponse.json({ error: "No se pudo cargar la gestión de autoridades." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await requireSuperAdmin();
    if (access.error) return access.error;
    const body = await request.json().catch(() => null);
    const profileId = typeof body?.profileId === "string" ? body.profileId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(profileId)) {
      return NextResponse.json({ error: "Participante inválido." }, { status: 400 });
    }
    const { data: targetProfile, error: profileError } = await access.admin.from("profiles").select("id,blocked_at").eq("id", profileId).maybeSingle();
    if (profileError) throw profileError;
    if (!targetProfile) return NextResponse.json({ error: "No se encontró al participante." }, { status: 404 });
    if (targetProfile.blocked_at) return NextResponse.json({ error: "No se puede designar como administrador a una cuenta bloqueada." }, { status: 409 });
    const { data: existing, error: existingError } = await access.admin.from("admin_users").select("role").eq("profile_id", profileId).maybeSingle();
    if (existingError) throw existingError;
    if (existing?.role === "super_admin") return NextResponse.json({ error: "No se puede modificar el rol de un superadministrador desde esta función." }, { status: 409 });
    const { error } = await access.admin.from("admin_users").upsert({ profile_id: profileId, role: "admin" }, { onConflict: "profile_id" });
    if (error) throw error;
    const { error: auditError } = await access.admin.from("audit_logs").insert({
      actor_id: access.userId,
      action: existing ? "update_admin_role" : "assign_admin_role",
      entity_type: "admin_role",
      entity_id: profileId,
      old_data: existing ? { role: existing.role } : null,
      new_data: { role: "admin" },
    });
    if (auditError) throw auditError;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin roles POST error:", error);
    return NextResponse.json({ error: "No se pudo designar al administrador." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const access = await requireSuperAdmin();
    if (access.error) return access.error;
    const body = await request.json().catch(() => null);
    const profileId = typeof body?.profileId === "string" ? body.profileId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(profileId)) {
      return NextResponse.json({ error: "Participante inválido." }, { status: 400 });
    }
    if (profileId === access.userId) return NextResponse.json({ error: "No podés quitarte tu propio rol de superadministrador." }, { status: 409 });
    const { data: existing, error: lookupError } = await access.admin.from("admin_users").select("role").eq("profile_id", profileId).maybeSingle();
    if (lookupError) throw lookupError;
    if (existing?.role === "super_admin") return NextResponse.json({ error: "No se puede revocar el rol de un superadministrador desde esta función." }, { status: 409 });
    const { error } = await access.admin.from("admin_users").delete().eq("profile_id", profileId).eq("role", "admin");
    if (error) throw error;
    if (existing?.role === "admin") {
      const { error: auditError } = await access.admin.from("audit_logs").insert({
        actor_id: access.userId,
        action: "revoke_admin_role",
        entity_type: "admin_role",
        entity_id: profileId,
        old_data: { role: "admin" },
        new_data: null,
      });
      if (auditError) throw auditError;
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin roles DELETE error:", error);
    return NextResponse.json({ error: "No se pudo quitar el rol de administrador." }, { status: 500 });
  }
}
