import { NextRequest, NextResponse } from "next/server";
import { ACTIVE_SEASON, LVBP_TEAM_IDS } from "@/lib/constants";
import { getHotStreakDataset } from "@/lib/hot-streak-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const teamIdParam = searchParams.get("teamId");
    const teamId = teamIdParam ? Number(teamIdParam) : 695;
    if (!Number.isInteger(teamId) || !LVBP_TEAM_IDS.includes(teamId)) {
      return NextResponse.json(
        { error: "Equipo inválido. Selecciona una franquicia válida de la LVBP." },
        { status: 400 }
      );
    }

    const seasonParam = searchParams.get("season");
    const season = seasonParam ? Number(seasonParam) : ACTIVE_SEASON;
    if (!Number.isInteger(season) || season < 2000 || season > ACTIVE_SEASON + 1) {
      return NextResponse.json(
        { error: "Temporada inválida. Verifica el año solicitado." },
        { status: 400 }
      );
    }

    const phaseParam = searchParams.get("phase") || undefined;

    const data = await getHotStreakDataset({
      teamId,
      season,
      phase: phaseParam,
    });

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    console.error("Error en GET /api/hot-streak:", err);
    return NextResponse.json(
      { error: "No fue posible cargar el Termómetro de Rachas en este momento." },
      { status: 500 }
    );
  }
}
