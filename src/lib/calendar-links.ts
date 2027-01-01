export type CalendarEvent = { id: string; name: string; event_date: string; event_time?: string | null; location?: string | null; description?: string | null; menu?: string | null; host?: string | null };

function eventDateTime(event: CalendarEvent) {
  const time = (event.event_time || "20:00").slice(0, 5);
  return new Date(`${event.event_date}T${time}:00-03:00`);
}

export function googleCalendarUrl(event: CalendarEvent) {
  const start = eventDateTime(event);
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  const fmt = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\\.\\d{3}Z$/, "Z");
  const details = [event.description, event.menu ? `Menú: ${event.menu}` : "", event.host ? `Anfitrión: ${event.host}` : "", "Liga Profesional de Peñas 2027"].filter(Boolean).join("\n");
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", event.name);
  url.searchParams.set("dates", `${fmt(start)}/${fmt(end)}`);
  if (event.location) url.searchParams.set("location", event.location);
  url.searchParams.set("details", details);
  return url.toString();
}

export function calendarIcsUrl(eventId: string, origin = "") {
  return `${origin.replace(/\\/$/, "")}/api/events/calendar?id=${encodeURIComponent(eventId)}`;
}
