import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { consumeAuthRateLimit } from "@/lib/auth-rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { token?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const token = typeof body.token === "string" ? body.token : "";
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return NextResponse.json({ error: "El enlace no es válido o venció." }, { status: 400 });
  }

  try {
    const allowed = await consumeAuthRateLimit(request, "verify-email", 10, 60 * 60);
    if (!allowed) return NextResponse.json({ error: "Demasiados intentos. Solicitá un nuevo enlace más tarde." }, { status: 429 });
    const admin = createAdminClient();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const { data: record, error } = await admin.from("account_email_tokens")
      .select("id,profile_id,expires_at,consumed_at")
      .eq("token_hash", tokenHash).eq("purpose", "verify_email").maybeSingle();

    if (error || !record || record.consumed_at || new Date(record.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "El enlace no es válido o venció. Solicitá uno nuevo." }, { status: 400 });
    }

    const now = new Date().toISOString();
    const { data: consumed, error: consumeError } = await admin.from("account_email_tokens")
      .update({ consumed_at: now }).eq("id", record.id).is("consumed_at", null).select("id").maybeSingle();
    if (consumeError) throw consumeError;
    if (!consumed) return NextResponse.json({ error: "El enlace ya fue utilizado o venció." }, { status: 400 });

    const { error: profileError } = await admin.from("profiles")
      .update({ recovery_email_verified_at: now }).eq("id", record.profile_id);
    if (profileError) {
      await admin.from("account_email_tokens").update({ consumed_at: null }).eq("id", record.id).eq("consumed_at", now);
      throw profileError;
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo verificar el correo. Intentá nuevamente." }, { status: 500 });
  }
}
