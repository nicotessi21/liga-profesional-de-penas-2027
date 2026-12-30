import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { sendLpdpEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const configuredSecret = process.env.EMAIL_TEST_SECRET;
  const suppliedSecret = request.headers.get("x-email-test-secret") || "";

  if (!configuredSecret || !suppliedSecret) {
    return NextResponse.json({ message: "Prueba no autorizada." }, { status: 401 });
  }

  const expected = Buffer.from(configuredSecret);
  const supplied = Buffer.from(suppliedSecret);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return NextResponse.json({ message: "Prueba no autorizada." }, { status: 401 });
  }

  const recipient = process.env.GMAIL_USER;
  if (!recipient) {
    return NextResponse.json({ message: "Falta configurar GMAIL_USER." }, { status: 503 });
  }

  try {
    await sendLpdpEmail(
      recipient,
      "Prueba de correo - Liga Profesional de Peñas 2027",
      `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#17202a"><h2>¡El correo de la LPDP funciona!</h2><p>Este es un mensaje de prueba enviado correctamente desde la aplicación Liga Profesional de Peñas 2027.</p><p>La conexión SMTP y el envío real de correos están funcionando.</p><p style="color:#667085;font-size:12px">Prueba técnica automática. No hace falta responder este mensaje.</p></div>`
    );
    return NextResponse.json({ sent: true, message: "Correo de prueba enviado a la dirección configurada en GMAIL_USER." });
  } catch {
    return NextResponse.json({ sent: false, message: "No se pudo enviar el correo de prueba. Revisá la configuración de Gmail." }, { status: 502 });
  }
}
