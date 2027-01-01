import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { consumeAuthRateLimit } from "@/lib/auth-rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { token?: unknown; password?: unknown; confirmPassword?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const token = typeof body.token === "string" ? body.token : "";
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!/^[a-f0-9]{64}$/.test(token) || password.length < 10 || password.length > 72 || password !== confirmPassword) {
    return NextResponse.json({ error: "Revisá el enlace y asegurate de que ambas contraseñas coincidan (10 a 72 caracteres)." }, { status: 400 });
  }

  try {
    const ipAllowed = await consumeAuthRateLimit(request, "reset-password-ip", 20, 60 * 60);
    if (!ipAllowed) return NextResponse.json({ error: "Demasiados intentos. Esperá una hora y volvé a intentar." }, { status: 429 });
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const tokenAllowed = await consumeAuthRateLimit(request, "reset-password-token", 5, 60 * 60, tokenHash);
    if (!tokenAllowed) return NextResponse.json({ error: "Se alcanzó el límite de intentos para este enlace. Solicitá uno nuevo." }, { status: 429 });
    const admin = createAdminClient();
    const { data: record, error } = await admin.from("account_email_tokens")
      .select("id,profile_id,expires_at,consumed_at")
      .eq("token_hash", tokenHash).eq("purpose", "password_reset").maybeSingle();

    if (error || !record || record.consumed_at || new Date(record.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "El enlace no es válido o venció. Solicitá uno nuevo." }, { status: 400 });
    }

    const { data: consumed, error: consumeError } = await admin.from("account_email_tokens")
      .update({ consumed_at: new Date().toISOString() }).eq("id", record.id).is("consumed_at", null).select("id").maybeSingle();
    if (consumeError) throw consumeError;
    if (!consumed) return NextResponse.json({ error: "El enlace ya fue utilizado o venció. Solicitá uno nuevo." }, { status: 400 });

    const { error: updateError } = await admin.auth.admin.updateUserById(record.profile_id, { password });
    if (updateError) {
      await admin.from("account_email_tokens").update({ consumed_at: null }).eq("id", record.id).not("consumed_at", "is", null);
      throw updateError;
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo cambiar la contraseña. Intentá nuevamente." }, { status: 500 });
  }
}
