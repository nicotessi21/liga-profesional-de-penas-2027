import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { dniHash, normalizeDni } from "@/lib/dni-identity";
import { sendLpdpEmail } from "@/lib/email";
import { consumeAuthRateLimit } from "@/lib/auth-rate-limit";

export const runtime = "nodejs";

const genericMessage = "Si la cuenta necesita verificar su correo, enviaremos un nuevo enlace a la dirección registrada.";

export async function POST(request: Request) {
  let body: { dni?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: genericMessage });
  }

  const dni = normalizeDni(body.dni);
  if (!dni) return NextResponse.json({ message: genericMessage });

  try {
    const allowed = await consumeAuthRateLimit(request, "resend-verification", 3, 60 * 60, dniHash(dni));
    if (!allowed) {
      return NextResponse.json({ message: "Se alcanzó el límite de solicitudes. Esperá una hora y volvé a intentar." }, { status: 429 });
    }

    const admin = createAdminClient();
    const { data: profile, error } = await admin.from("profiles")
      .select("id,recovery_email,recovery_email_verified_at,blocked_at")
      .eq("dni_hash", dniHash(dni)).maybeSingle();
    if (error) throw error;

    if (profile?.recovery_email && !profile.recovery_email_verified_at && !profile.blocked_at) {
      const rawToken = randomBytes(32).toString("hex");
      const tokenHash = createHash("sha256").update(rawToken).digest("hex");
      const now = new Date().toISOString();

      const { data: token, error: tokenError } = await admin.from("account_email_tokens").insert({
        profile_id: profile.id,
        token_hash: tokenHash,
        purpose: "verify_email",
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      }).select("id").single();
      if (tokenError) throw tokenError;

      const verifyUrl = `${process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin}/verificar-correo?token=${rawToken}`;
      try {
        await sendLpdpEmail(
          profile.recovery_email,
          "Verificá tu correo de recuperación - LPDP",
          `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#17202a"><h2>Verificá tu correo</h2><p>Solicitaste un nuevo enlace para activar tu correo de recuperación en la LPDP.</p><p><a href="${verifyUrl}" style="display:inline-block;padding:13px 20px;background:#d7ad45;color:#17202a;text-decoration:none;font-weight:bold">VERIFICAR MI CORREO</a></p><p>Este enlace vence en 24 horas. Si no solicitaste este mensaje, ignoralo.</p></div>`
        );
      } catch (sendError) {
        await admin.from("account_email_tokens").delete().eq("id", token.id);
        throw sendError;
      }

      const { error: invalidateError } = await admin.from("account_email_tokens").update({ consumed_at: now })
        .eq("profile_id", profile.id).eq("purpose", "verify_email").is("consumed_at", null).neq("id", token.id);
      if (invalidateError) {
        // El correo nuevo ya fue enviado: conservar su token utilizable.
        // Los enlaces anteriores también siguen válidos si la rotación falla.
        throw invalidateError;
      }
    }

    return NextResponse.json({ message: genericMessage });
  } catch {
    return NextResponse.json({ error: "No se pudo procesar la solicitud. Intentá nuevamente más tarde." }, { status: 503 });
  }
}
