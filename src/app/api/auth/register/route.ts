import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dniHash, dniLoginEmail, normalizeDni } from "@/lib/dni-identity";

export const runtime = "nodejs";

type RegistrationBody = {
  dni?: unknown;
  password?: unknown;
  firstName?: unknown;
  lastName?: unknown;
  teamName?: unknown;
  nickname?: unknown;
  primaryColor?: unknown;
  secondaryColor?: unknown;
  description?: unknown;
};

function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validColor(value: unknown, fallback: string) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value)
    ? value
    : fallback;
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
  const firstName = cleanText(body.firstName, 80);
  const lastName = cleanText(body.lastName, 80);
  const teamName = cleanText(body.teamName, 40);
  const nickname = cleanText(body.nickname, 50);
  const description = cleanText(body.description, 160);

  if (!dni || !firstName || !lastName || !teamName) {
    return NextResponse.json(
      { error: "Completá un DNI válido, nombre, apellido y nombre de equipo." },
      { status: 400 }
    );
  }
  if (password.length < 10 || password.length > 72) {
    return NextResponse.json(
      { error: "La contraseña debe tener entre 10 y 72 caracteres." },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();
    const hash = dniHash(dni);
    const { data: existing } = await admin
      .from("profiles")
      .select("id")
      .eq("dni_hash", hash)
      .maybeSingle();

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
      return NextResponse.json(
        { error: "No se pudo crear el perfil. Intentá nuevamente." },
        { status: 500 }
      );
    }

    const { error: teamError } = await admin.from("teams").insert({
      owner_id: userId,
      name: teamName,
      nickname: nickname || null,
      description: description || null,
      primary_color: validColor(body.primaryColor, "#E63946"),
      secondary_color: validColor(body.secondaryColor, "#14213D"),
      division: "Primera",
      status: "active",
    });

    if (teamError) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: "No se pudo crear el equipo. Intentá nuevamente." },
        { status: 500 }
      );
    }

    const supabase = await createServerClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: "La cuenta se creó, pero no se pudo iniciar la sesión. Ingresá con tus datos." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error inesperado.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
