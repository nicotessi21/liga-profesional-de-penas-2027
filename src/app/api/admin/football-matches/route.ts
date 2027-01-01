import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
    const [{ data: profiles, error: profilesError }, { data: teams, error: teamsError }, { data: matches, error: matchesError }, { data: players, error: playersError }] = await Promise.all([
      admin.from("profiles").select("id,first_name,last_name,blocked_at").is("blocked_at", null).order("first_name"),
      admin.from("teams").select("id,owner_id,name,nickname,status").eq("status", "active"),
      admin.from("lpdp_football_matches").select("*").order("played_at", { ascending: false }).limit(200),
      admin.from("lpdp_football_match_players").select("*").order("created_at", { ascending: true }),
    ]);
    if (profilesError || teamsError || matchesError || playersError) throw profilesError || teamsError || matchesError || playersError;
    const teamByOwner = new Map((teams ?? []).map(team => [team.owner_id, team]));
    const participants = (profiles ?? []).map(profile => {
      const team = teamByOwner.get(profile.id);
      return {
        id: profile.id,
        name: [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Participante sin nombre",
        teamId: team?.id ?? null,
        teamName: team?.name ?? "Sin peña",
        nickname: team?.nickname ?? null,
      };
    }).filter(person => person.teamId);
    const matchPlayers = players ?? [];
    const history = (matches ?? []).map(match => ({
      ...match,
      players: matchPlayers.filter(player => player.match_id === match.id),
    }));
    return NextResponse.json({ participants, matches: history });
  } catch (error) {
    console.error("Football matches GET:", error);
    return NextResponse.json({ error: "No se pudo cargar el historial de partidos." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await authorize();
    if (access.response) return access.response;
    const body = await request.json().catch(() => null);
    const playedAt = typeof body?.playedAt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(body.playedAt) ? new Date(`${body.playedAt}:00-03:00`) : new Date(NaN);
    const whiteGoals = Number(body?.whiteGoals);
    const colorGoals = Number(body?.colorGoals);
    const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 500) || null : null;
    const submittedPlayers = Array.isArray(body?.players) ? body.players : [];
    if (Number.isNaN(playedAt.getTime()) || !Number.isInteger(whiteGoals) || whiteGoals < 0 || !Number.isInteger(colorGoals) || colorGoals < 0 || submittedPlayers.length < 2) {
      return NextResponse.json({ error: "Completá fecha, marcador y al menos dos jugadores." }, { status: 400 });
    }
    const ids = submittedPlayers.map((player: { profileId?: unknown }) => player.profileId as string);
    if (ids.some((id: unknown) => typeof id !== "string") || new Set(ids).size !== ids.length) {
      return NextResponse.json({ error: "Hay participantes repetidos o inválidos." }, { status: 400 });
    }
    const colors = submittedPlayers.map((player: { jerseyColor?: unknown }) => player.jerseyColor);
    if (colors.some((color: unknown) => color !== "white" && color !== "color") || !colors.includes("white") || !colors.includes("color")) {
      return NextResponse.json({ error: "Asigná al menos un jugador a cada camiseta." }, { status: 400 });
    }
    const admin = access.admin!;
    const { data: profiles, error: profilesError } = await admin.from("profiles").select("id,first_name,last_name").in("id", ids);
    if (profilesError) throw profilesError;
    if ((profiles ?? []).length !== ids.length) return NextResponse.json({ error: "Uno o más participantes ya no están disponibles." }, { status: 400 });
    const { data: teams, error: teamsError } = await admin.from("teams").select("id,owner_id,name,nickname").eq("status", "active").in("owner_id", ids);
    if (teamsError) throw teamsError;
    const teamByOwner = new Map((teams ?? []).map(team => [team.owner_id, team]));
    const profileById = new Map((profiles ?? []).map(profile => [profile.id, profile]));
    const winner = whiteGoals > colorGoals ? "white" : colorGoals > whiteGoals ? "color" : "draw";
    const matchInsert = {
      played_at: playedAt.toISOString(),
      white_goals: whiteGoals,
      color_goals: colorGoals,
      winner,
      notes,
      created_by: access.userId!,
    };
    const { data: match, error: matchError } = await admin.from("lpdp_football_matches").insert(matchInsert).select().single();
    if (matchError) throw matchError;
    const playerRows = submittedPlayers.map((player: { profileId: string; jerseyColor: "white" | "color" }) => {
      const profile = profileById.get(player.profileId)!;
      const team = teamByOwner.get(player.profileId);
      const result = winner === "draw" ? "draw" : player.jerseyColor === winner ? "win" : "loss";
      return {
        match_id: match.id,
        profile_id: player.profileId,
        team_id: team?.id ?? null,
        jersey_color: player.jerseyColor,
        player_name_snapshot: [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Participante",
        team_name_snapshot: team?.name ?? null,
        nickname_snapshot: team?.nickname ?? null,
        result,
        points_awarded: result === "win" ? 2 : 1,
      };
    });
    const { data: savedPlayers, error: playersError } = await admin.from("lpdp_football_match_players").insert(playerRows).select();
    if (playersError) {
      await admin.from("lpdp_football_matches").delete().eq("id", match.id);
      throw playersError;
    }
    return NextResponse.json({ match: { ...match, players: savedPlayers } }, { status: 201 });
  } catch (error) {
    console.error("Football matches POST:", error);
    return NextResponse.json({ error: "No se pudo guardar el partido. No se modificó la tabla de juntadas." }, { status: 500 });
  }
}
