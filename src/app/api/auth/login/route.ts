import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dniLoginEmail, normalizeDni } from "@/lib/dni-identity";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { dni?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const dni = normalizeDni(body.dni);
  const password = typeof body.password === "string" ? body.password : "";

  if (!dni || !password || password.length > 72) {
    return NextResponse.json(
      { error: "DNI o contraseña incorrectos." },
      { status: 401 }
    );
  }

  try {
    const supabase = await createServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: dniLoginEmail(dni),
      password,
    });

    if (error) {
      return NextResponse.json(
        { error: "DNI o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "DNI o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();
    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("blocked_at")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile || profile.blocked_at) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Esta cuenta no puede ingresar. Contactá a la administración." },
        { status: 403 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "No se pudo iniciar sesión. Intentá nuevamente." },
      { status: 500 }
    );
  }
}
