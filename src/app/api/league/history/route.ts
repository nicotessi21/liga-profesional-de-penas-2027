import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Movement = {
  id: string;
  closure_id: string;
  team_id: string;
  team_name: string;
  from_division: string;
  to_division: string;
  final_points: number;
  final_position: number;
};

export async function GET() {
  try {
    const admin = createAdminClient();
    const { data: closures, error: closureError } = await admin
      .from("lpdp_tournament_closures")
      .select("id,tournament_year,tournament_name,start_date,end_date,closed_at")
      .order("tournament_year", { ascending: false })
      .order("start_date", { ascending: false });

    if (closureError) throw closureError;
    const ids = (closures ?? []).map(item => item.id);
    const { data: movements, error: movementsError } = ids.length
      ? await admin.from("lpdp_division_movements")
          .select("id,closure_id,team_id,team_name,from_division,to_division,final_points,final_position")
          .in("closure_id", ids)
          .order("final_position", { ascending: true })
      : { data: [], error: null };

    if (movementsError) throw movementsError;

    return NextResponse.json({
      closures: (closures ?? []).map(closure => {
        const related = (movements ?? []) as Movement[];
        return {
          ...closure,
          promotions: related.filter(item => item.closure_id === closure.id && item.to_division === "Primera"),
          relegations: related.filter(item => item.closure_id === closure.id && item.to_division === "Segunda"),
        };
      }),
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("League history:", error);
    return NextResponse.json({ error: "No se pudo cargar el historial de torneos." }, { status: 500 });
  }
}
