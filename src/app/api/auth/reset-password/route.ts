import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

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
    const admin = createAdminClient();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const { data: record, error } = await admin.from("account_email_tokens")
      .select("id,profile_id,expires_at,consumed_at")
      .eq("token_hash", tokenHash).eq("purpose", "password_reset").maybeSingle();

    if (error || !record || record.consumed_at || new Date(record.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "El enlace no es válido o venció. Solicitá uno nuevo." }, { status: 400 });
    }

    const { error: updateError } = await admin.auth.admin.updateUserById(record.profile_id, { password });
    if (updateError) throw updateError;

    const { error: consumeError } = await admin.from("account_email_tokens")
      .update({ consumed_at: new Date().toISOString() }).eq("id", record.id).is("consumed_at", null);
    if (consumeError) throw consumeError;

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo cambiar la contraseña. Intentá nuevamente." }, { status: 500 });
  }
}
