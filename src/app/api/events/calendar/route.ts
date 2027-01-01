import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CalendarEvent } from "@/lib/calendar-links";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function escapeIcs(value: string) {
  return value.split("\\").join("\\\\").split("\r").join("").split("\n").join("\\n").split(",").join("\\,").split(";").join("\\;");
}
function utcStamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Juntada inválida." }, { status: 400 });
  const admin = createAdminClient();
  const { data: event, error } = await admin.from("events")
    .select("id,name,event_date,event_time,location,description,menu,host,status")
    .eq("id", id).maybeSingle();
  if (error || !event || event.status === "cancelled") return NextResponse.json({ error: "No se encontró una juntada disponible." }, { status: 404 });
  const calendarEvent = event as CalendarEvent;
  const time = (calendarEvent.event_time || "20:00").slice(0, 5);
  const start = new Date(`${calendarEvent.event_date}T${time}:00-03:00`);
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  const description = [calendarEvent.description, calendarEvent.menu ? `Menú: ${calendarEvent.menu}` : "", calendarEvent.host ? `Anfitrión: ${calendarEvent.host}` : "", "Liga Profesional de Peñas 2027"].filter(Boolean).join("\n");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LPDP//Liga Profesional de Peñas 2027//ES",
    "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${calendarEvent.id}@lpdp27.vercel.app`, `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${utcStamp(start)}`, `DTEND:${utcStamp(end)}`,
    `SUMMARY:${escapeIcs(calendarEvent.name)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    ...(calendarEvent.location ? [`LOCATION:${escapeIcs(calendarEvent.location)}`] : []),
    "END:VEVENT", "END:VCALENDAR",
  ];
  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="lpdp-juntada-${calendarEvent.event_date}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
