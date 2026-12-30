import { NextResponse } from "next/server";
import { verifyLpdpEmailConnection } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await verifyLpdpEmailConnection();
    return NextResponse.json({
      ready: true,
      emailConnection: true,
      message: "La conexión SMTP de Gmail está funcionando correctamente.",
    });
  } catch {
    return NextResponse.json(
      {
        ready: false,
        emailConnection: false,
        message: "No se pudo verificar la conexión SMTP de Gmail. Revisá las variables GMAIL_USER y GMAIL_APP_PASSWORD.",
      },
      { status: 503 },
    );
  }
}
