import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

import { consumeAuthRateLimit } from "@/lib/auth-rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || !password || password.length > 72) {
    return NextResponse.json(
      { error: "Email o contraseña incorrectos." },
      { status: 401 }
    );
  }

  try {
    const allowed = await consumeAuthRateLimit(request, "login", 10, 15 * 60, email);
    if (!allowed) {
      return NextResponse.json({ error: "Demasiados intentos. Esperá 15 minutos y volvé a probar." }, { status: 429 });
    }
    const admin = createAdminClient();
    const { data: profile, error: lookupError } = await admin.from("profiles").select("id,recovery_email_verified_at,blocked_at").eq("recovery_email", email).maybeSingle();
    if (lookupError || !profile || profile.blocked_at || !profile.recovery_email_verified_at) return NextResponse.json({ error: "Email o contraseña incorrectos, o cuenta pendiente de verificación." }, { status: 401 });
    const { data: authRecord, error: authLookupError } = await admin.auth.admin.getUserById(profile.id);
    const authEmail = authRecord.user?.email;
    if (authLookupError || !authEmail) return NextResponse.json({ error: "Email o contraseña incorrectos." }, { status: 401 });
    const supabase = await createServerClient();
    const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password });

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

    const { data: checkedProfile, error: profileError } = await admin
      .from("profiles")
      .select("blocked_at,recovery_email_verified_at")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !checkedProfile || checkedProfile.blocked_at || !checkedProfile.recovery_email_verified_at) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Verificá tu correo de recuperación antes de ingresar. Revisá tu bandeja de entrada." },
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
