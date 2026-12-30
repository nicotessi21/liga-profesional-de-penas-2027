import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dniHash, normalizeDni } from "@/lib/dni-identity";

export const runtime = "nodejs";

export async function GET() {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("seasons").select("id").limit(1);

    if (error) {
      return NextResponse.json(
        { ready: false, adminConnection: false, dniSecret: false, message: "La clave privada respondió, pero falló la consulta de prueba." },
        { status: 502 }
      );
    }

    const testDni = normalizeDni("12345678");
    if (!testDni) {
      throw new Error("No se pudo validar el formato interno de prueba.");
    }
    const hash = dniHash(testDni);
    if (!/^[a-f0-9]{64}$/.test(hash)) {
      throw new Error("La comprobación del secreto DNI no produjo un hash válido.");
    }

    return NextResponse.json({
      ready: true,
      adminConnection: true,
      dniSecret: true,
      message: "Las credenciales privadas están configuradas correctamente."
    });
  } catch {
    return NextResponse.json(
      { ready: false, adminConnection: false, dniSecret: false, message: "Falta configurar correctamente una o más variables privadas." },
      { status: 500 }
    );
  }
}
