import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dateParts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const part = (type: string) => dateParts.find(item => item.type === type)?.value ?? "";
    const today = `${part("year")}-${part("month")}-${part("day")}`;
    const supabase = createAdminClient();
    const { data: events, error } = await supabase
      .from("events")
      .select("id,event_number,event_type,name,event_date,event_time,location,host,menu,description,status")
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
