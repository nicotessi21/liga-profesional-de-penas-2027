import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyParticipantsAboutEvent } from "@/lib/event-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function currentUser() {
  const session = await createClient();
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return { response: NextResponse.json({ error: "Necesitás iniciar sesión." }, { status: 401 }), userId: null as string | null, admin: null };
  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin.from("profiles").select("id,blocked_at").eq("id", user.id).maybeSingle();
  if (profileError || !profile) return { response: NextResponse.json({ error: "No se pudo validar tu cuenta." }, { status: 500 }), userId: null, admin: null };
  if (profile.blocked_at) return { response: NextResponse.json({ error: "Tu cuenta está bloqueada." }, { status: 403 }), userId: null, admin: null };
  return { response: null, userId: user.id, admin };
}

async function superAdmin(userId: string, admin: ReturnType<typeof createAdminClient>) {
  const { data, error } = await admin.from("admin_users").select("role").eq("profile_id", userId).maybeSingle();
  return !error && data?.role === "super_admin";
}

export async function POST(request: NextRequest) {
  try {
    const access = await currentUser();
    if (access.response) return access.response;
    const body = await request.json().catch(() => null);
    const kind = body?.kind;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const eventDate = typeof body?.eventDate === "string" ? body.eventDate : "";
    const eventTime = typeof body?.eventTime === "string" ? body.eventTime : "";
    if (!["gathering", "football"].includes(kind) || name.length < 3 || name.length > 120 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(eventTime) ||
        !Number.isFinite(Date.parse(eventDate + "T12:00:00"))) {
      return NextResponse.json({ error: "Completá tipo, nombre, fecha y hora válidos." }, { status: 400 });
    }
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
    if (eventDate < today) return NextResponse.json({ error: "La fecha propuesta no puede ser anterior a hoy." }, { status: 400 });
    const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) || null : null;
    const { data: team } = await access.admin!.from("teams").select("name").eq("owner_id", access.userId!).eq("status", "active").maybeSingle();
    const { data: row, error } = await access.admin!.from("lpdp_activity_requests").insert({
      kind, name, event_date: eventDate, event_time: eventTime,
      location: clean(body?.location, 160), host: clean(body?.host, 120) || team?.name || null,
      menu: kind === "gathering" ? clean(body?.menu, 300) : null,
      description: clean(body?.description, 1000),
      created_by: access.userId!, status: "pending",
    }).select("id,kind,name,event_date,event_time,status,created_at").single();
    if (error) throw error;
    return NextResponse.json({ request: row, message: "Propuesta enviada. Quedó pendiente de aprobación." }, { status: 201 });
  } catch (error) {
    console.error("Activity request POST:", error);
    return NextResponse.json({ error: "No se pudo enviar la propuesta." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const access = await currentUser();
    if (access.response) return access.response;
    if (!await superAdmin(access.userId!, access.admin!)) return NextResponse.json({ error: "Solo el superadministrador puede revisar propuestas." }, { status: 403 });
    const { data: rows, error } = await access.admin!.from("lpdp_activity_requests").select("*").order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    const ids = [...new Set((rows ?? []).map(row => row.created_by))];
    const [{ data: profiles }, { data: teams }] = await Promise.all([
      ids.length ? access.admin!.from("profiles").select("id,first_name,last_name").in("id", ids) : Promise.resolve({ data: [] as { id: string; first_name: string | null; last_name: string | null }[] }),
      ids.length ? access.admin!.from("teams").select("owner_id,name").in("owner_id", ids) : Promise.resolve({ data: [] as { owner_id: string; name: string }[] }),
    ]);
    const profileMap = new Map((profiles ?? []).map(profile => [profile.id, profile]));
    const teamMap = new Map((teams ?? []).map(team => [team.owner_id, team.name]));
    return NextResponse.json({ requests: (rows ?? []).map(row => ({
      ...row,
      requester_name: [profileMap.get(row.created_by)?.first_name, profileMap.get(row.created_by)?.last_name].filter(Boolean).join(" ") || "Participante",
      team_name: teamMap.get(row.created_by) || "Sin peña",
    })) });
  } catch (error) {
    console.error("Activity request GET:", error);
    return NextResponse.json({ error: "No se pudieron cargar las propuestas." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const access = await currentUser();
    if (access.response) return access.response;
    if (!await superAdmin(access.userId!, access.admin!)) return NextResponse.json({ error: "Solo el superadministrador puede aprobar propuestas." }, { status: 403 });
    const body = await request.json().catch(() => null);
    const requestId = typeof body?.requestId === "string" ? body.requestId : "";
    const decision = body?.decision;
    if (!/^[0-9a-f-]{36}$/i.test(requestId) || !["approve", "reject"].includes(decision)) {
      return NextResponse.json({ error: "Solicitud o decisión inválida." }, { status: 400 });
    }
    const admin = access.admin!;
    const { data: proposal, error: readError } = await admin.from("lpdp_activity_requests").select("*").eq("id", requestId).maybeSingle();
    if (readError) throw readError;
    if (!proposal) return NextResponse.json({ error: "La propuesta no existe." }, { status: 404 });
    if (proposal.status !== "pending") return NextResponse.json({ error: "Esta propuesta ya fue revisada." }, { status: 409 });

    let publishedEvent = null;
    if (decision === "approve") {
      const { data: lastEvent, error: numberError } = proposal.kind === "gathering"
        ? await admin.from("events").select("event_number").eq("event_type", "gathering").not("event_number", "is", null).order("event_number", { ascending: false }).limit(1).maybeSingle()
        : { data: null, error: null };
      if (numberError) throw numberError;
      const { data: event, error: eventError } = await admin.from("events").insert({
        event_type: proposal.kind,
        event_number: proposal.kind === "gathering" ? (lastEvent?.event_number ?? 0) + 1 : null,
        name: proposal.name, event_date: proposal.event_date, event_time: proposal.event_time,
        location: proposal.location, host: proposal.host, menu: proposal.menu,
        description: proposal.description, status: "upcoming", created_by: proposal.created_by,
      }).select().single();
      if (eventError) throw eventError;
      publishedEvent = event;
      const { error: updateError } = await admin.from("lpdp_activity_requests").update({
        status: "approved", reviewed_by: access.userId, reviewed_at: new Date().toISOString(), published_event_id: event.id,
      }).eq("id", requestId).eq("status", "pending");
      if (updateError) {
        await admin.from("events").delete().eq("id", event.id);
        throw updateError;
      }
      await admin.from("audit_logs").insert({ actor_id: access.userId, action: "approve", entity_type: "activity_request", entity_id: requestId, new_data: { proposal, event_id: event.id } });
      if (proposal.kind === "gathering") {
        try { await notifyParticipantsAboutEvent(event, "created", process.env.NEXT_PUBLIC_SITE_URL || "https://lpdp27.vercel.app"); }
        catch (emailError) { console.error("Approved gathering notification:", emailError); }
      }
    } else {
      const { error: updateError } = await admin.from("lpdp_activity_requests").update({
        status: "rejected", reviewed_by: access.userId, reviewed_at: new Date().toISOString(),
      }).eq("id", requestId).eq("status", "pending");
      if (updateError) throw updateError;
      await admin.from("audit_logs").insert({ actor_id: access.userId, action: "reject", entity_type: "activity_request", entity_id: requestId, new_data: proposal });
    }
    return NextResponse.json({ success: true, status: decision === "approve" ? "approved" : "rejected", event: publishedEvent });
  } catch (error) {
    console.error("Activity request PATCH:", error);
    return NextResponse.json({ error: "No se pudo procesar la propuesta." }, { status: 500 });
  }
}
