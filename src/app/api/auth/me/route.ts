import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const admin = createAdminClient();
    const [{ data: profile, error: profileError }, { data: team, error: teamError }, { data: adminRole, error: roleError }] = await Promise.all([
      admin.from("profiles").select("first_name,last_name,blocked_at").eq("id", user.id).maybeSingle(),
      admin.from("teams").select("id,name,nickname,shield_url,division,primary_color,secondary_color").eq("owner_id", user.id).maybeSingle(),
      admin.from("admin_users").select("role").eq("profile_id", user.id).maybeSingle(),
    ]);

    if (profileError || teamError || roleError || !profile || profile.blocked_at) {
      await supabase.auth.signOut();
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      profile: {
        firstName: profile.first_name,
        lastName: profile.last_name,
      },
      team: team ? {
        id: team.id,
        name: team.name,
        nickname: team.nickname,
        shieldUrl: team.shield_url,
        division: team.division,
        primaryColor: team.primary_color,
        secondaryColor: team.secondary_color,
      } : null,
      role: adminRole?.role ?? "participant",
    });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}
