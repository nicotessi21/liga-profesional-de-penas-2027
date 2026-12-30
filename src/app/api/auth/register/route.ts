import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dniHash, dniLoginEmail, normalizeDni } from "@/lib/dni-identity";
import { createHash, randomBytes } from "node:crypto";
import { sendLpdpEmail } from "@/lib/email";
import { consumeAuthRateLimit } from "@/lib/auth-rate-limit";

export const runtime = "nodejs";

type RegistrationBody = {
  dni?: unknown;
  recoveryEmail?: unknown;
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

type ShieldShape = "classic" | "round" | "diamond" | "square" | "oval" | "hexagon" | "triangle" | "pennant";
type ShieldStyle = "split" | "diagonal" | "solid" | "vertical-stripes" | "horizontal-band" | "horizontal-stripes" | "chevron" | "cross" | "quarters" | "center-band";
type ShieldSymbol = "flame" | "star" | "grill" | "ball" | "crown" | "trophy" | "laurel" | "lightning" | "skull" | "fist" | "eagle" | "monogram";

function makeShieldDataUrl(
  shape: ShieldShape,
  style: ShieldStyle,
  symbol: ShieldSymbol,
  primary: string,
  secondary: string,
  initials: string
) {
  const shapePaths: Record<ShieldShape, string> = {
    classic: '<path d="M28 16 H228 V166 L128 244 L28 166 Z"/>',
    round: '<circle cx="128" cy="128" r="116"/>',
    diamond: '<polygon points="128,8 248,128 128,248 8,128"/>',
    square: '<rect x="12" y="12" width="232" height="232" rx="10"/>',
    oval: '<ellipse cx="128" cy="128" rx="116" ry="116"/>',
    hexagon: '<polygon points="64,8 192,8 248,128 192,248 64,248 8,128"/>',
    triangle: '<polygon points="128,8 248,244 8,244"/>',
    pennant: '<path d="M20 12 H236 V166 L128 244 L20 166 Z"/>',
  };
  const background: Record<ShieldStyle, string> = {
    solid: `<rect width="256" height="256" fill="${primary}"/>`,
    split: `<rect width="128" height="256" fill="${primary}"/><rect x="128" width="128" height="256" fill="${secondary}"/>`,
    diagonal: `<path d="M0 0 H256 V256 H0 Z" fill="${primary}"/><path d="M256 0 V256 H0 Z" fill="${secondary}"/>`,
    "vertical-stripes": `<rect width="256" height="256" fill="${primary}"/><path d="M64 0 V256 M128 0 V256 M192 0 V256" stroke="${secondary}" stroke-width="32"/>`,
    "horizontal-band": `<rect width="256" height="256" fill="${primary}"/><rect y="91" width="256" height="74" fill="${secondary}"/>`,
    "horizontal-stripes": `<rect width="256" height="256" fill="${primary}"/><path d="M0 64 H256 M0 128 H256 M0 192 H256" stroke="${secondary}" stroke-width="32"/>`,
    "center-band": `<rect width="256" height="256" fill="${primary}"/><rect x="91" width="74" height="256" fill="${secondary}"/>`,
    chevron: `<rect width="256" height="256" fill="${primary}"/><path d="M0 45 L128 160 L256 45 V125 L128 240 L0 125 Z" fill="${secondary}"/>`,
    cross: `<rect width="256" height="256" fill="${primary}"/><rect x="94" width="68" height="256" fill="${secondary}"/><rect y="94" width="256" height="68" fill="${secondary}"/>`,
    quarters: `<rect width="128" height="128" fill="${primary}"/><rect x="128" width="128" height="128" fill="${secondary}"/><rect y="128" width="128" height="128" fill="${secondary}"/><rect x="128" y="128" width="128" height="128" fill="${primary}"/>`,
  };
  const glyphs: Record<Exclude<ShieldSymbol, "monogram">, string> = {
    flame: "♨", star: "★", grill: "♨", ball: "⚽", crown: "♛",
    trophy: "🏆", laurel: "❧", lightning: "⚡", skull: "☠",
    fist: "✊", eagle: "♜",
  };
  const safeInitials = initials.replace(/[^A-Z0-9]/g, "").slice(0, 3) || "LP";
  const emblem = symbol === "monogram"
    ? `<text x="128" y="150" text-anchor="middle" font-size="70" font-family="Arial,sans-serif" font-weight="900" letter-spacing="2" fill="#FFFFFF" stroke="#111827" stroke-width="2" paint-order="stroke">${safeInitials}</text>`
    : `<text x="128" y="145" text-anchor="middle" font-size="82" font-family="Arial,sans-serif" font-weight="700" fill="#FFFFFF" stroke="#111827" stroke-width="2" paint-order="stroke">${glyphs[symbol]}</text><text x="128" y="198" text-anchor="middle" font-size="26" font-family="Arial,sans-serif" font-weight="900" letter-spacing="2" fill="#FFFFFF" stroke="#111827" stroke-width="1.5" paint-order="stroke">${safeInitials}</text>`;
  const path = shapePaths[shape];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><clipPath id="crest">${path}</clipPath></defs><g clip-path="url(#crest)">${background[style]}</g><g>${path.replace(/\/>/g, ' fill="none" stroke="#FFFFFF" stroke-width="9" stroke-linejoin="round"/>')}${emblem}</g></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export async function POST(request: Request) {
  if (process.env.LPDP_REGISTRATION_ENABLED !== "true" || !process.env.LPDP_REGISTRATION_TEST_EMAIL) {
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

  const dni = normalizeDni(body.dni);
  const password = typeof body.password === "string" ? body.password : "";
  const recoveryEmail = cleanText(body.recoveryEmail, 254).toLowerCase();
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";
  const firstName = cleanText(body.firstName, 80);
  const lastName = cleanText(body.lastName, 80);
  const teamName = cleanText(body.teamName, 40);
  const nickname = cleanText(body.nickname, 50);
  const motto = cleanText(body.motto, 160);
  const primaryColor = validColor(body.primaryColor, "#E63946");
  const secondaryColor = validColor(body.secondaryColor, "#14213D");
  const allowedShapes: ShieldShape[] = ["classic", "round", "diamond", "square", "oval", "hexagon", "triangle", "pennant"];
  const allowedStyles: ShieldStyle[] = ["split", "diagonal", "solid", "vertical-stripes", "horizontal-band", "horizontal-stripes", "chevron", "cross", "quarters", "center-band"];
  const allowedSymbols: ShieldSymbol[] = ["flame", "star", "grill", "ball", "crown", "trophy", "laurel", "lightning", "skull", "fist", "eagle", "monogram"];
  const shieldShape = allowedShapes.includes(body.shieldShape as ShieldShape) ? body.shieldShape as ShieldShape : "classic";
  const shieldStyle = allowedStyles.includes(body.shieldStyle as ShieldStyle) ? body.shieldStyle as ShieldStyle : "vertical-stripes";
  const shieldSymbol = allowedSymbols.includes(body.shieldSymbol as ShieldSymbol) ? body.shieldSymbol as ShieldSymbol : "flame";

  if (!dni || !firstName || !lastName || !teamName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail)) {
    return NextResponse.json(
      { error: "Completá un DNI válido, nombre, apellido, nombre de equipo y un correo válido." },
      { status: 400 }
    );
  }
  if (recoveryEmail !== process.env.LPDP_REGISTRATION_TEST_EMAIL?.trim().toLowerCase()) {\n    return NextResponse.json({ error: "Por ahora el registro está limitado a la cuenta de prueba autorizada." }, { status: 403 });\n  }\n\n  if (password.length < 10 || password.length > 72 || password !== confirmPassword) {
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
    const { data: existingTestAccount, error: testEmailLookupError } = await admin
      .from("profiles").select("id").eq("recovery_email", recoveryEmail).maybeSingle();
    if (testEmailLookupError) {
      return NextResponse.json({ error: "No se pudo validar la cuenta de prueba." }, { status: 500 });
    }
    if (existingTestAccount) {
      return NextResponse.json({ error: "La cuenta de prueba autorizada ya fue creada." }, { status: 409 });
    }
    const hash = dniHash(dni);
    const { data: existing, error: lookupError } = await admin
      .from("profiles")
      .select("id")
      .eq("dni_hash", hash)
      .maybeSingle();

    if (lookupError) {
      return NextResponse.json({ error: "No se pudo validar el registro. Intentá nuevamente." }, { status: 500 });
    }
    if (existing) {
      return NextResponse.json(
        { error: "No se pudo completar el registro. Revisá los datos o iniciá sesión." },
        { status: 409 }
      );
    }

    const email = dniLoginEmail(dni);
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { login_method: "dni" },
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
      dni_hash: hash,
      first_name: firstName,
      last_name: lastName,
      display_name: `${firstName} ${lastName}`,
      recovery_email: recoveryEmail,
      recovery_email_verified_at: null,
    });

    if (profileError) {
      await admin.auth.admin.deleteUser(userId);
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
      primary_color: primaryColor,
      secondary_color: secondaryColor,
      division: "Primera",
      status: "active",
    });

    if (teamError) {
      await admin.auth.admin.deleteUser(userId);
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
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json({ error: "No se pudo preparar la verificación del correo." }, { status: 500 });
    }

    const verifyUrl = `${process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin}/verificar-correo?token=${rawToken}`;
    try {
      await sendLpdpEmail(
        recoveryEmail,
        "Verificá tu correo de recuperación - LPDP",
        `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#17202a"><h2>¡Bienvenido a la LPDP!</h2><p>Para activar tu correo de recuperación, confirmá que tenés acceso a esta dirección.</p><p><a href="${verifyUrl}" style="display:inline-block;padding:13px 20px;background:#d7ad45;color:#17202a;text-decoration:none;font-weight:bold">VERIFICAR MI CORREO</a></p><p>Este enlace vence en 24 horas. Si no solicitaste esta cuenta, ignorá este mensaje.</p></div>`
      );
    } catch {
      await admin.from("account_email_tokens").delete().eq("profile_id", userId);
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json({ error: "No se pudo enviar el correo de verificación. Intentá más tarde." }, { status: 503 });
    }

    return NextResponse.json({ ok: true, verificationRequired: true });
  } catch {
    return NextResponse.json({ error: "Ocurrió un error al procesar el registro. Intentá nuevamente." }, { status: 500 });
  }
}
