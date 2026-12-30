import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("seasons").select("*").limit(1);

    if (error) {
      return NextResponse.json(
        { connected: false, message: "Supabase respondió, pero la consulta de prueba falló.", detail: error.message },
        { status: 502 }
      );
    }

    return NextResponse.json({
      connected: true,
      message: "La aplicación se comunicó correctamente con Supabase.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        connected: false,
        message: error instanceof Error ? error.message : "Error inesperado al conectar con Supabase.",
      },
      { status: 500 }
    );
  }
}
