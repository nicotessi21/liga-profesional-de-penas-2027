import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authClient = await createClient();
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Necesitás ingresar para ver la tabla." }, { status: 401 });
    }

    const dateParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Argentina/Buenos_Aires",
      year: "numeric",
      month: "2-digit",
    }).formatToParts(new Date());
    const yearPart = Number(dateParts.find(part => part.type === "year")?.value);
    const monthPart = Number(dateParts.find(part => part.type === "month")?.value) - 1;
    const isPreLaunch = yearPart === 2026 && monthPart === 11;
    const year = isPreLaunch ? 2027 : yearPart;
    const month = isPreLaunch ? 0 : monthPart;
    const startMonth = month < 6 ? 0 : 6;
    const start = new Date(Date.UTC(year, startMonth, 1)).toISOString().slice(0, 10);
    const end = new Date(Date.UTC(year, startMonth + 6, 0)).toISOString().slice(0, 10);
    const supabase = createAdminClient();

    const [{ data: teams, error: teamsError }, { data: events, error: eventsError }] = await Promise.all([
      supabase.from("teams")
        .select("id,name,nickname,division,shield_url,primary_color,secondary_color")
        .eq("status", "active")
        .order("name", { ascending: true }),
      supabase.from("events")
        .select("id")
        .gte("event_date", start)
        .lte("event_date", end)
        .neq("status", "cancelled"),
    ]);

    if (teamsError) throw teamsError;
    if (eventsError) throw eventsError;

    const eventIds = (events ?? []).map(event => event.id);
    const { data: attendance, error: attendanceError } = eventIds.length
      ? await supabase.from("attendance").select("team_id,event_id,points,status").in("event_id", eventIds)
      : { data: [], error: null };
    if (attendanceError) throw attendanceError;

    const totals = new Map<string, { points: number; played: number }>();
    for (const record of attendance ?? []) {
      const current = totals.get(record.team_id) ?? { points: 0, played: 0 };
      current.points += Number(record.points ?? 0);
      if (record.status !== "absent") current.played += 1;
      totals.set(record.team_id, current);
    }

    const standings = (teams ?? []).map(team => {
      const total = totals.get(team.id) ?? { points: 0, played: 0 };
      return {
        id: team.id,
        name: team.name,
        nickname: team.nickname,
        division: team.division,
        shieldUrl: team.shield_url,
        primaryColor: team.primary_color,
        secondaryColor: team.secondary_color,
        points: total.points,
        played: total.played,
      };
    }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, "es"));

    return NextResponse.json({
      year,
      tournament: startMonth === 0 ? "APERTURA" : "CLAUSURA",
      period: { start, end },
      teams: standings,
      divisions: {
        Primera: standings.filter(team => team.division === "Primera"),
        Segunda: standings.filter(team => team.division === "Segunda"),
      },
    }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Public league standings:", error);
    return NextResponse.json({ error: "No se pudo cargar la tabla oficial." }, { status: 500 });
  }
}
