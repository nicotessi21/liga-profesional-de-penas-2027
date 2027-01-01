import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

import { sendLpdpEmail } from "@/lib/email";
import { consumeAuthRateLimit } from "@/lib/auth-rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { email?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ message: "Si los datos corresponden a una cuenta con correo verificado, recibirás un enlace." });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    return NextResponse.json({ message: "Si los datos corresponden a una cuenta con correo verificado, recibirás un enlace." });
  }

  try {
    const allowed = await consumeAuthRateLimit(request, "forgot-password", 3, 60 * 60, email);
    if (!allowed) {
      return NextResponse.json({ message: "Se alcanzó el límite de solicitudes. Esperá un rato y volvé a intentar." }, { status: 429 });
    }
    const admin = createAdminClient();
    const { data: profile, error: profileError } = await admin.from("profiles")
      .select("id,recovery_email,recovery_email_verified_at,blocked_at")
      .eq("recovery_email", email).maybeSingle();
    if (profileError) throw profileError;

    if (profile?.recovery_email && profile.recovery_email_verified_at && !profile.blocked_at) {
      const rawToken = randomBytes(32).toString("hex");
      const tokenHash = createHash("sha256").update(rawToken).digest("hex");
      const { data: token, error } = await admin.from("account_email_tokens").insert({
        profile_id: profile.id,
        token_hash: tokenHash,
        purpose: "password_reset",
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      }).select("id").single();
      if (error) throw error;

      const resetUrl = `${process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin}/restablecer?token=${rawToken}`;
      try {
        await sendLpdpEmail(
          profile.recovery_email,
          "Recuperá tu contraseña - LPDP",
          `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#17202a"><h2>Recuperación de contraseña</h2><p>Recibimos un pedido para cambiar la contraseña de tu cuenta LPDP asociada a este email.</p><p><a href="${resetUrl}" style="display:inline-block;padding:13px 20px;background:#d7ad45;color:#17202a;text-decoration:none;font-weight:bold">CREAR NUEVA CONTRASEÑA</a></p><p>El enlace vence en una hora. Si no hiciste este pedido, ignorá el mensaje.</p></div>`
        );
      } catch (sendError) {
        await admin.from("account_email_tokens").delete().eq("id", token.id);
        throw sendError;
      }
      const { error: invalidateError } = await admin.from("account_email_tokens").update({ consumed_at: new Date().toISOString() })
        .eq("profile_id", profile.id).eq("purpose", "password_reset").is("consumed_at", null).neq("id", token.id);
      if (invalidateError) {
        // El correo nuevo ya fue enviado: conservar su token utilizable.
        // Los enlaces anteriores también siguen válidos si la rotación falla.
        throw invalidateError;
      }
    }
  } catch {
    // Respuesta genérica para no revelar si un email está registrado.
  }

  return NextResponse.json({ message: "Si los datos corresponden a una cuenta con correo verificado, recibirás un enlace." });
}
