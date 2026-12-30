import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const supabase = createAdminClient();
    const { data: events, error } = await supabase
      .from("events")
      .select("id,event_number,name,event_date,location,host,menu,description,status")
      .gte("event_date", today)
      .neq("status", "cancelled")
      .order("event_date", { ascending: true })
      .limit(12);

    if (error) throw error;

    return NextResponse.json(
      { events: events ?? [] },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (error) {
    console.error("Public league events:", error);
    return NextResponse.json(
      { error: "No se pudo cargar el calendario de juntadas." },
      { status: 500 },
    );
  }
}
