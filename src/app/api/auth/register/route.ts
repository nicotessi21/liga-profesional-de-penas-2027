import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dniHash, dniLoginEmail, normalizeDni } from "@/lib/dni-identity";

export const runtime = "nodejs";

type RegistrationBody = {
  dni?: unknown;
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

function makeShieldDataUrl(
  shape: "classic" | "round" | "diamond",
  style: "split" | "diagonal" | "solid",
  symbol: "flame" | "star" | "grill" | "ball" | "crown",
  primary: string,
  secondary: string,
  initials: string
) {
  const clip = shape === "round"
    ? '<circle cx="128" cy="128" r="116"/>'
    : shape === "diamond"
      ? '<polygon points="128,8 248,128 128,248 8,128"/>'
      : '<path d="M28 16 H228 V166 L128 244 L28 166 Z"/>';
  const background = style === "solid"
    ? `<rect width="256" height="256" fill="${primary}"/>`
    : style === "diagonal"
      ? `<path d="M0 0 H256 V256 H0 Z" fill="${primary}"/><path d="M256 0 V256 H0 Z" fill="${secondary}"/>`
      : `<rect width="128" height="256" fill="${primary}"/><rect x="128" width="128" height="256" fill="${secondary}"/>`;
  const symbols = { flame: "🔥", star: "★", grill: "♨", ball: "⚽", crown: "♛" };
  const symbolText = symbols[symbol];
  const safeInitials = initials.replace(/[^A-Z0-9]/g, "").slice(0, 3) || "LP";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><clipPath id="shield">${clip}</clipPath></defs><g clip-path="url(#shield)">${background}</g><path d="${shape === "round" ? "M128 12 A116 116 0 1 1 127.9 12" : shape === "diamond" ? "M128 8 L248 128 L128 248 L8 128 Z" : "M28 16 H228 V166 L128 244 L28 166 Z"}" fill="none" stroke="#FFFFFF" stroke-width="9" stroke-linejoin="round"/><text x="128" y="133" text-anchor="middle" font-size="76" font-family="Arial,sans-serif" font-weight="700" fill="#FFFFFF" stroke="#111827" stroke-width="2" paint-order="stroke">${symbolText}</text><text x="128" y="190" text-anchor="middle" font-size="30" font-family="Arial,sans-serif" font-weight="900" letter-spacing="2" fill="#FFFFFF" stroke="#111827" stroke-width="1.5" paint-order="stroke">${safeInitials}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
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

  const dni = normalizeDni(body.dni);
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";
  const firstName = cleanText(body.firstName, 80);
  const lastName = cleanText(body.lastName, 80);
  const teamName = cleanText(body.teamName, 40);
  const nickname = cleanText(body.nickname, 50);
  const motto = cleanText(body.motto, 160);
  const primaryColor = validColor(body.primaryColor, "#E63946");
  const secondaryColor = validColor(body.secondaryColor, "#14213D");
  const shieldShape = body.shieldShape === "round" || body.shieldShape === "diamond" ? body.shieldShape : "classic";
  const shieldStyle = body.shieldStyle === "diagonal" || body.shieldStyle === "solid" ? body.shieldStyle : "split";
  const shieldSymbol = body.shieldSymbol === "star" || body.shieldSymbol === "grill" || body.shieldSymbol === "ball" || body.shieldSymbol === "crown" ? body.shieldSymbol : "flame";

  if (!dni || !firstName || !lastName || !teamName) {
    return NextResponse.json(
      { error: "Completá un DNI válido, nombre, apellido y nombre de equipo." },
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
    const admin = createAdminClient();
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

    const supabase = await createServerClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: "La cuenta no pudo iniciar sesión automáticamente. Ingresá con tus datos." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ocurrió un error al procesar el registro. Intentá nuevamente." }, { status: 500 });
  }
}
