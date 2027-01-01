import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendLpdpEmail } from "@/lib/email";
import { googleCalendarUrl, calendarIcsUrl, type CalendarEvent } from "@/lib/calendar-links";

type EventNotice = CalendarEvent & { event_number?: number | null; status?: string };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] || char));
}

export async function notifyParticipantsAboutEvent(event: EventNotice, action: "created" | "updated" | "cancelled", origin: string) {
  const admin = createAdminClient();
  const { data: participants, error } = await admin.from("profiles")
    .select("recovery_email")
    .not("recovery_email", "is", null)
    .not("recovery_email_verified_at", "is", null)
    .is("blocked_at", null);
  if (error) throw error;
  const recipients = [...new Set((participants ?? []).map(item => item.recovery_email).filter((email): email is string => Boolean(email)))];
  if (!recipients.length) return;

  const titles = {
    created: "Nueva juntada confirmada",
    updated: "Actualización de una juntada",
    cancelled: "Juntada cancelada",
  };
  const intros = {
    created: "Hay una nueva fecha en el calendario oficial. Prepará la peña y reservá el lugar.",
    updated: "Se modificaron los datos de una juntada. Revisá la información actualizada.",
    cancelled: "La organización informó que esta juntada fue cancelada. No uses el evento anterior.",
  };
  const date = new Date(event.event_date + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });
  const time = event.event_time ? event.event_time.slice(0, 5) + " hs" : "Horario a confirmar";
  const safeName = escapeHtml(event.name);
  const safeLocation = escapeHtml(event.location || "Lugar a confirmar");
  const googleUrl = googleCalendarUrl(event);
  const icsUrl = calendarIcsUrl(event.id, origin);
  const calendarButtons = action === "cancelled" ? "" : `
    <div style="margin:26px 0 8px">
      <a href="${googleUrl}" style="display:inline-block;background:#ffffff;color:#17202a;border:1px solid #d8dee8;border-radius:8px;padding:10px 14px;text-decoration:none;font-weight:700;margin:4px"><img src="${origin}/google-calendar.svg" width="22" height="22" style="vertical-align:middle;margin-right:8px" alt="">Google Calendar</a>
      <a href="${icsUrl}" style="display:inline-block;background:#d9ad48;color:#17202a;border-radius:8px;padding:10px 14px;text-decoration:none;font-weight:700;margin:4px"><img src="${origin}/apple-calendar.svg" width="22" height="22" style="vertical-align:middle;margin-right:8px" alt="">Apple Calendar</a>
    </div>`;
  const html = `
    <div style="font-family:Arial,sans-serif;color:#17202a;max-width:560px;margin:0 auto">
      <div style="background:#14213d;color:#fff;padding:26px 28px;border-radius:12px 12px 0 0">
        <div style="font-size:11px;letter-spacing:2px;color:#d9ad48;font-weight:700">LIGA PROFESIONAL DE PEÑAS</div>
        <h1 style="font-size:25px;line-height:1.15;margin:12px 0 0;color:#fff">EL FUEGO NOS UNE.</h1>
        <div style="font-size:11px;letter-spacing:1px;color:#cbd5e1;margin-top:8px">COMUNICADO OFICIAL · TEMPORADA 2027</div>
      </div>
      <div style="padding:28px;background:#fff;border:1px solid #e5e7eb;border-top:0">
        <div style="font-size:11px;letter-spacing:1.5px;color:#9a752b;font-weight:700">${titles[action].toUpperCase()}</div>
        <h2 style="font-size:22px;margin:10px 0;color:#14213d">${safeName}</h2>
        <p style="font-size:15px;line-height:1.6;color:#475569">${intros[action]}</p>
        <div style="background:#f5f6f8;border-left:4px solid #d9ad48;padding:16px;margin:22px 0">
          <p style="margin:0 0 8px"><b>FECHA</b> · ${date}</p>
          <p style="margin:0 0 8px"><b>HORA</b> · ${time}</p>
          <p style="margin:0"><b>LUGAR</b> · ${safeLocation}</p>
          ${event.menu ? `<p style="margin:8px 0 0"><b>MENÚ</b> · ${escapeHtml(event.menu)}</p>` : ""}
          ${event.host ? `<p style="margin:8px 0 0"><b>ANFITRIÓN</b> · ${escapeHtml(event.host)}</p>` : ""}
        </div>
        ${event.description ? `<p style="font-size:14px;line-height:1.6;color:#475569">${escapeHtml(event.description)}</p>` : ""}
        ${calendarButtons}
        <p style="font-size:12px;color:#64748b;line-height:1.5;margin-top:24px">Este aviso se envía a los participantes con email verificado. Entrá a la aplicación para consultar el calendario y las novedades.</p>
        <a href="${origin}" style="display:inline-block;color:#14213d;font-weight:700;text-decoration:none;margin-top:8px">ABRIR LA LPDP ↗</a>
      </div>
      <div style="background:#14213d;color:#cbd5e1;text-align:center;padding:18px;font-size:10px;letter-spacing:1.5px;border-radius:0 0 12px 12px">© 2027 LIGA PROFESIONAL DE PEÑAS · EL FUEGO NOS UNE</div>
    </div>`;
  const subjectPrefix = action === "created" ? "Nueva juntada" : action === "updated" ? "Juntada actualizada" : "Juntada cancelada";
  const results = await Promise.allSettled(recipients.map(to => sendLpdpEmail(to, `${subjectPrefix}: ${event.name} - LPDP 2027`, html)));
  const failed = results.filter(result => result.status === "rejected").length;
  if (failed) console.error("LPDP event notification email failures:", failed, "of", recipients.length);
}
