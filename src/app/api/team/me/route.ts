import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isShieldShape, isShieldStyle, isShieldSymbol, makeShieldDataUrl } from "@/lib/shield";

export const runtime = "nodejs";

async function getOwnedTeam() {
  const session = await createClient();
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return { response: NextResponse.json({ error: "Necesitás iniciar sesión." }, { status: 401 }), admin: null, userId: null, team: null };
  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin.from("profiles").select("blocked_at").eq("id", user.id).maybeSingle();
  if (profileError || !profile) return { response: NextResponse.json({ error: "No se pudo validar tu cuenta." }, { status: 500 }), admin: null, userId: null, team: null };
  if (profile.blocked_at) return { response: NextResponse.json({ error: "La cuenta está bloqueada." }, { status: 403 }), admin: null, userId: null, team: null };
  const { data: team, error: teamError } = await admin
    .from("teams")
    .select("id,name,nickname,description,shield_url,division,primary_color,secondary_color,shield_shape,shield_style,shield_symbol")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (teamError) return { response: NextResponse.json({ error: "No se pudo cargar tu peña." }, { status: 500 }), admin: null, userId: null, team: null };
  if (!team) return { response: NextResponse.json({ error: "Tu cuenta todavía no tiene una peña asociada." }, { status: 404 }), admin: null, userId: null, team: null };
  return { response: null, admin, userId: user.id, team };
}

export async function GET() {
  try {
    const access = await getOwnedTeam();
    if (access.response) return access.response;
    return NextResponse.json({ team: access.team }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("My team GET:", error);
    return NextResponse.json({ error: "No se pudo cargar tu peña." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const access = await getOwnedTeam();
    if (access.response) return access.response;
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const nickname = typeof body?.nickname === "string" ? body.nickname.trim() : "";
    const description = typeof body?.description === "string" ? body.description.trim() : "";
    if (!name || name.length > 40 || nickname.length > 50 || description.length > 160) {
      return NextResponse.json({ error: "Revisá el nombre, apodo y lema. Hay campos vacíos o demasiado largos." }, { status: 400 });
    }
    const primaryColor = typeof body?.primaryColor === "string" && /^#[0-9a-fA-F]{6}$/.test(body.primaryColor)
      ? body.primaryColor
      : access.team!.primary_color || "#E63946";
    const secondaryColor = typeof body?.secondaryColor === "string" && /^#[0-9a-fA-F]{6}$/.test(body.secondaryColor)
      ? body.secondaryColor
      : access.team!.secondary_color || "#14213D";
    const shieldShape = isShieldShape(body?.shieldShape) ? body.shieldShape : access.team!.shield_shape;
    const shieldStyle = isShieldStyle(body?.shieldStyle) ? body.shieldStyle : access.team!.shield_style;
    const shieldSymbol = isShieldSymbol(body?.shieldSymbol) ? body.shieldSymbol : access.team!.shield_symbol;
    const initials = name.split(/\s+/).slice(0, 2).map((part: string) => part[0] || "").join("").toUpperCase();
    const shieldUrl = makeShieldDataUrl(shieldShape, shieldStyle, shieldSymbol, primaryColor, secondaryColor, initials);
    const { data: team, error } = await access.admin!
      .from("teams")
      .update({
        name,
        nickname: nickname || null,
        description: description || null,
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        shield_shape: shieldShape,
        shield_style: shieldStyle,
        shield_symbol: shieldSymbol,
        shield_url: shieldUrl,
      })
      .eq("id", access.team!.id)
      .eq("owner_id", access.userId!)
      .select("id,name,nickname,description,shield_url,division,primary_color,secondary_color,shield_shape,shield_style,shield_symbol")
      .single();
    if (error) throw error;
    return NextResponse.json({ team });
  } catch (error) {
    console.error("My team PATCH:", error);
    return NextResponse.json({ error: "No se pudieron guardar los cambios de tu peña." }, { status: 500 });
  }
}
