import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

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
    const admin = createAdminClient();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const { data: record, error } = await admin.from("account_email_tokens")
      .select("id,profile_id,expires_at,consumed_at")
      .eq("token_hash", tokenHash).eq("purpose", "verify_email").maybeSingle();

    if (error || !record || record.consumed_at || new Date(record.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "El enlace no es válido o venció. Solicitá uno nuevo." }, { status: 400 });
    }

    const now = new Date().toISOString();
    const { error: profileError } = await admin.from("profiles")
      .update({ recovery_email_verified_at: now }).eq("id", record.profile_id);
    if (profileError) throw profileError;

    await admin.from("account_email_tokens").update({ consumed_at: now }).eq("id", record.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo verificar el correo. Intentá nuevamente." }, { status: 500 });
  }
}
