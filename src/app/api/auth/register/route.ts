import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { randomUUID } from "node:crypto";
import { createHash, randomBytes } from "node:crypto";
import { sendLpdpEmail } from "@/lib/email";
import { consumeAuthRateLimit } from "@/lib/auth-rate-limit";
import { isShieldShape, isShieldStyle, isShieldSymbol, makeShieldDataUrl, type ShieldShape, type ShieldStyle, type ShieldSymbol } from "@/lib/shield";

export const runtime = "nodejs";

type RegistrationBody = {
  email?: unknown;
  password?: unknown;
  confirmPassword?: unknown;
  firstName?: unknown;
  lastName?: unknown;
  teamName?: unknown;
  nickname?: unknown;
  motto?: unknown;
  primaryColor?: unknown;
  secondaryColor?: unknown;
  shieldShape?: unknown;
  shieldStyle?: unknown;
  shieldSymbol?: unknown;
};

function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validColor(value: unknown, fallback: string) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value)
    ? value
    : fallback;
}

async function rollbackRegistration(admin: ReturnType<typeof createAdminClient>, userId: string) {
  // El equipo referencia al perfil con NO ACTION: hay que quitarlo antes
  // de borrar el usuario de Auth (que elimina el perfil en cascada).
  await admin.from("account_email_tokens").delete().eq("profile_id", userId);
  await admin.from("teams").delete().eq("owner_id", userId);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) console.error("Registration rollback:", error);
}


export async function POST(request: Request) {
  if (process.env.LPDP_REGISTRATION_ENABLED !== "true") {
    return NextResponse.json(
      { error: "Las inscripciones todavía no están habilitadas." },
      { status: 403 }
    );
  }

  let body: RegistrationBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const email = cleanText(body.email, 254).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";
  const firstName = cleanText(body.firstName, 80);
  const lastName = cleanText(body.lastName, 80);
  const teamName = cleanText(body.teamName, 40);
  const nickname = cleanText(body.nickname, 50);
  const motto = cleanText(body.motto, 160);
  const primaryColor = validColor(body.primaryColor, "#E63946");
  const secondaryColor = validColor(body.secondaryColor, "#14213D");
  const shieldShape: ShieldShape = isShieldShape(body.shieldShape) ? body.shieldShape : "classic";
  const shieldStyle: ShieldStyle = isShieldStyle(body.shieldStyle) ? body.shieldStyle : "vertical-stripes";
  const shieldSymbol: ShieldSymbol = isShieldSymbol(body.shieldSymbol) ? body.shieldSymbol : "flame";

  if (!dni || !firstName || !lastName || !teamName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail)) {
    return NextResponse.json(
      { error: "Completá un email válido, nombre, apellido y nombre de peña." },
      { status: 400 }
    );
  }
  if (password.length < 10 || password.length > 72 || password !== confirmPassword) {
    return NextResponse.json(
      { error: "Verificá que las contraseñas coincidan y tengan entre 10 y 72 caracteres." },
      { status: 400 }
    );
  }

  try {
    const allowed = await consumeAuthRateLimit(request, "register", 5, 60 * 60);
    if (!allowed) {
      return NextResponse.json({ error: "Se alcanzó el límite de intentos de registro. Probá nuevamente más tarde." }, { status: 429 });
    }
    const admin = createAdminClient();
    const { data: existingRecoveryEmail, error: recoveryEmailLookupError } = await admin
      .from("profiles").select("id").eq("recovery_email", email).maybeSingle();
    if (recoveryEmailLookupError) {
      return NextResponse.json({ error: "No se pudo validar el correo de recuperación." }, { status: 500 });
    }
    if (existingRecoveryEmail) {
      return NextResponse.json({ error: "Ese email ya está asociado a otra cuenta. Iniciá sesión o usá otra dirección." }, { status: 409 });
    }
    const internalEmail = `${randomUUID()}@login.lpdp.invalid`;
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: internalEmail,
      password,
      email_confirm: true,
      user_metadata: { login_method: "email" },
    });

    if (createError || !created.user) {
      return NextResponse.json(
        { error: "No se pudo completar el registro. Revisá los datos o iniciá sesión." },
        { status: 409 }
      );
    }

    const userId = created.user.id;
    const { error: profileError } = await admin.from("profiles").insert({
      id: userId,
      dni_hash: null,
      first_name: firstName,
      last_name: lastName,
      display_name: `${firstName} ${lastName}`,
      recovery_email: email,
      recovery_email_verified_at: null,
    });

    if (profileError) {
      await rollbackRegistration(admin, userId);
      return NextResponse.json({ error: "No se pudo crear el perfil. Intentá nuevamente." }, { status: 500 });
    }

    const initials = teamName.split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
    const shieldUrl = makeShieldDataUrl(shieldShape, shieldStyle, shieldSymbol, primaryColor, secondaryColor, initials);
    const { error: teamError } = await admin.from("teams").insert({
      owner_id: userId,
      name: teamName,
      nickname: nickname || null,
      description: motto || null,
      shield_url: shieldUrl,
      shield_shape: shieldShape,
      shield_style: shieldStyle,
      shield_symbol: shieldSymbol,
      primary_color: primaryColor,
      secondary_color: secondaryColor,
      division: "Primera",
      status: "active",
    });

    if (teamError) {
      await rollbackRegistration(admin, userId);
      return NextResponse.json({ error: "No se pudo crear el equipo. Intentá nuevamente." }, { status: 500 });
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const { error: tokenError } = await admin.from("account_email_tokens").insert({
      profile_id: userId,
      token_hash: tokenHash,
      purpose: "verify_email",
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });

    if (tokenError) {
      await rollbackRegistration(admin, userId);
      return NextResponse.json({ error: "No se pudo preparar la verificación del correo." }, { status: 500 });
    }

    const verifyUrl = `${process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin}/verificar-correo?token=${rawToken}`;
    try {
      await sendLpdpEmail(
        email,
        "Confirmá tu email de acceso - LPDP",
        `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#17202a"><h2>¡Bienvenido a la Liga!</h2><p>Tu peña está a un paso de sumarse a la LPDP 2027. Confirmá este email para activar tu cuenta.</p><p><a href="${verifyUrl}" style="display:inline-block;padding:13px 20px;background:#d7ad45;color:#17202a;text-decoration:none;font-weight:bold">VERIFICAR MI EMAIL</a></p><p>Este enlace vence en 24 horas. Después vas a ingresar con este email y tu contraseña.</p><p>Si no solicitaste esta cuenta, ignorá este mensaje.</p></div>`
      );
    } catch {
      await rollbackRegistration(admin, userId);
      return NextResponse.json({ error: "No se pudo enviar el correo de verificación. Intentá más tarde." }, { status: 503 });
    }

    return NextResponse.json({ ok: true, verificationRequired: true });
  } catch {
    return NextResponse.json({ error: "Ocurrió un error al procesar el registro. Intentá nuevamente." }, { status: 500 });
  }
}
