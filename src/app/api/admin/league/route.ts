import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyParticipantsAboutEvent } from "@/lib/event-email";

export const runtime = "nodejs";

async function authorize() {
  const session = await createClient();
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return { response: NextResponse.json({ error: "Necesitás iniciar sesión." }, { status: 401 }), admin: null, userId: null as string | null };
  const admin = createAdminClient();
  const [{ data: role, error: roleError }, { data: profile, error: profileError }] = await Promise.all([
    admin.from("admin_users").select("role").eq("profile_id", user.id).maybeSingle(),
    admin.from("profiles").select("blocked_at").eq("id", user.id).maybeSingle(),
  ]);
  if (roleError || profileError || !profile) return { response: NextResponse.json({ error: "No se pudo comprobar el permiso." }, { status: 500 }), admin: null, userId: null as string | null };
  if (profile.blocked_at) return { response: NextResponse.json({ error: "La cuenta está bloqueada." }, { status: 403 }), admin: null, userId: null as string | null };
  if (!role || !["admin", "super_admin"].includes(role.role)) return { response: NextResponse.json({ error: "No tenés permisos administrativos." }, { status: 403 }), admin: null, userId: null as string | null };
  return { response: null, admin, userId: user.id };
}

export async function GET() {
  try {
    const access = await authorize();
    if (access.response) return access.response;
    const admin = access.admin!;
    const [{ data: events, error: eventsError }, { data: teams, error: teamsError }, { data: attendance, error: attendanceError }] = await Promise.all([
      admin.from("events").select("id,event_number,event_type,name,event_date,event_time,location,host,menu,description,status,created_at").eq("event_type", "gathering").order("event_date", { ascending: false }),
      admin.from("teams").select("id,name,nickname,division").eq("status", "active").order("name"),
      admin.from("attendance").select("id,event_id,team_id,status,cooked,points,notes,recorded_at"),
    ]);
    if (eventsError || teamsError || attendanceError) throw eventsError || teamsError || attendanceError;
    return NextResponse.json({ events: events ?? [], teams: teams ?? [], attendance: attendance ?? [] });
  } catch (error) {
    console.error("Admin league GET:", error);
    return NextResponse.json({ error: "No se pudo cargar la gestión de juntadas." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await authorize();
    if (access.response) return access.response;
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const eventDate = typeof body?.eventDate === "string" ? body.eventDate : "";
    const eventTime = typeof body?.eventTime === "string" ? body.eventTime : "";
    if (!name || name.length > 120 || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(eventTime)) return NextResponse.json({ error: "Completá un nombre, fecha y hora válidos." }, { status: 400 });
    const admin = access.admin!;
    const userId = access.userId!;
    const { data: lastEvent, error: numberError } = await admin.from("events").select("event_number").not("event_number", "is", null).order("event_number", { ascending: false }).limit(1).maybeSingle();
    if (numberError) throw numberError;
    const record = {
      event_number: (lastEvent?.event_number ?? 0) + 1,
      name,
      event_date: eventDate,
      event_time: eventTime,
      location: typeof body.location === "string" ? body.location.trim().slice(0, 160) || null : null,
      host: typeof body.host === "string" ? body.host.trim().slice(0, 120) || null : null,
      menu: typeof body.menu === "string" ? body.menu.trim().slice(0, 300) || null : null,
      description: typeof body.description === "string" ? body.description.trim().slice(0, 1000) || null : null,
      status: "upcoming",
      created_by: userId,
    };
    const { data: event, error } = await admin.from("events").insert(record).select().single();
    if (error) throw error;
    await admin.from("audit_logs").insert({ actor_id: userId, action: "create", entity_type: "event", entity_id: event.id, new_data: event });
    try { await notifyParticipantsAboutEvent(event, "created", process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin); } catch (emailError) { console.error("Event announcement email:", emailError); }
    return NextResponse.json({ event });
  } catch (error) {
    console.error("Admin league POST:", error);
    return NextResponse.json({ error: "No se pudo crear la juntada." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const access = await authorize();
    if (access.response) return access.response;
    const body = await request.json().catch(() => null);
    const admin = access.admin!;
    const userId = access.userId!;
    if (body?.action === "close_tournament") {
      const tournamentYear = Number(body.tournamentYear);
      const tournamentName = typeof body.tournamentName === "string" ? body.tournamentName.toUpperCase() : "";
      if (!Number.isInteger(tournamentYear) || !["APERTURA", "CLAUSURA"].includes(tournamentName)) {
        return NextResponse.json({ error: "Torneo inválido." }, { status: 400 });
      }
      const { data: closure, error: closureError } = await admin.rpc("lpdp_close_tournament", {
        p_tournament_year: tournamentYear,
        p_tournament_name: tournamentName,
        p_actor_id: userId,
      });
      if (closureError) {
        console.error("Tournament closure:", closureError);
        return NextResponse.json({ error: closureError.message || "No se pudo cerrar el torneo." }, { status: 409 });
      }
      return NextResponse.json({ closure });
    }

    if (body?.action === "update_event" || body?.action === "cancel_event") {
      const eventId = typeof body.eventId === "string" ? body.eventId : "";
      if (!/^[0-9a-f-]{36}$/i.test(eventId)) return NextResponse.json({ error: "Juntada inválida." }, { status: 400 });
      const { data: oldEvent, error: oldEventError } = await admin.from("events").select("*").eq("id", eventId).maybeSingle();
      if (oldEventError) throw oldEventError;
      if (!oldEvent) return NextResponse.json({ error: "No se encontró la juntada." }, { status: 404 });
      if (body.action === "cancel_event") {
        const { data: event, error } = await admin.from("events").update({ status: "cancelled" }).eq("id", eventId).select().single();
        if (error) throw error;
        const { error: auditError } = await admin.from("audit_logs").insert({ actor_id: userId, action: "cancel", entity_type: "event", entity_id: eventId, old_data: oldEvent, new_data: event });
        if (auditError) throw auditError;
        try { await notifyParticipantsAboutEvent(event, "cancelled", process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin); } catch (emailError) { console.error("Event cancellation email:", emailError); }
        return NextResponse.json({ event });
      }
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const eventDate = typeof body.eventDate === "string" ? body.eventDate : "";
      const eventTime = typeof body.eventTime === "string" ? body.eventTime : "";
      if (!name || name.length > 120 || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(eventTime)) return NextResponse.json({ error: "Completá un nombre, fecha y hora válidos." }, { status: 400 });
      const update = {
        name,
        event_date: eventDate,
        event_time: eventTime,
        location: typeof body.location === "string" ? body.location.trim().slice(0, 160) || null : null,
        host: typeof body.host === "string" ? body.host.trim().slice(0, 120) || null : null,
        menu: typeof body.menu === "string" ? body.menu.trim().slice(0, 300) || null : null,
        description: typeof body.description === "string" ? body.description.trim().slice(0, 1000) || null : null,
      };
      const { data: event, error } = await admin.from("events").update(update).eq("id", eventId).select().single();
      if (error) throw error;
      const { error: auditError } = await admin.from("audit_logs").insert({ actor_id: userId, action: "update", entity_type: "event", entity_id: eventId, old_data: oldEvent, new_data: event });
      if (auditError) throw auditError;
      try { await notifyParticipantsAboutEvent(event, "updated", process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin); } catch (emailError) { console.error("Event update email:", emailError); }
      return NextResponse.json({ event });
    }
    const eventId = typeof body?.eventId === "string" ? body.eventId : "";
    const teamId = typeof body?.teamId === "string" ? body.teamId : "";
    const status = body?.status;
    const cooked = body?.cooked === true;
    if (!/^[0-9a-f-]{36}$/i.test(eventId) || !/^[0-9a-f-]{36}$/i.test(teamId) || !["complete", "partial", "absent"].includes(status)) {
      return NextResponse.json({ error: "Datos de asistencia inválidos." }, { status: 400 });
    }
    const { data: targetEvent, error: targetEventError } = await admin.from("events").select("id,status").eq("id", eventId).maybeSingle();
    if (targetEventError) throw targetEventError;
    if (!targetEvent) return NextResponse.json({ error: "No se encontró la juntada seleccionada." }, { status: 404 });
    if (targetEvent.status === "cancelled") return NextResponse.json({ error: "No se pueden cargar asistencias en una juntada cancelada." }, { status: 409 });
    const { data: targetTeam, error: targetTeamError } = await admin.from("teams").select("id").eq("id", teamId).maybeSingle();
    if (targetTeamError) throw targetTeamError;
    if (!targetTeam) return NextResponse.json({ error: "No se encontró la peña seleccionada." }, { status: 404 });
    const { data: oldRecord, error: oldError } = await admin.from("attendance").select("*").eq("event_id", eventId).eq("team_id", teamId).maybeSingle();
    if (oldError) throw oldError;
    const { data: saved, error } = await admin.from("attendance").upsert({
      event_id: eventId,
      team_id: teamId,
      status,
      cooked: status === "absent" ? false : cooked,
      recorded_by: userId,
      recorded_at: new Date().toISOString(),
    }, { onConflict: "event_id,team_id" }).select().single();
    if (error) throw error;
    const { error: auditError } = await admin.from("audit_logs").insert({
      actor_id: userId,
      action: oldRecord ? "update" : "create",
      entity_type: "attendance",
      entity_id: saved.id,
      old_data: oldRecord,
      new_data: saved,
    });
    if (auditError) throw auditError;
    return NextResponse.json({ attendance: saved });
  } catch (error) {
    console.error("Admin league PATCH:", error);
    return NextResponse.json({ error: "No se pudo guardar la asistencia. Revisá que la migración de puntos esté aplicada." }, { status: 500 });
  }
}
