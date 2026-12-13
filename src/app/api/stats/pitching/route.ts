import { NextRequest, NextResponse } from "next/server";
import {
  getPitchingStats,
  getStatsCacheControlHeader,
  getTeamGamesMap,
  parseStatsDateRange,
} from "@/lib/supabase";
import { getActiveSeason } from "@/lib/constants";
import {
  getHistoricalPitchingStats,
  isHistoricalArchiveSeason,
  isHistoryApiConfigured,
} from "@/lib/lvbp-history-api";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateRange = parseStatsDateRange(searchParams);
    if (!dateRange.ok) {
      return NextResponse.json(
        {
          success: false,
          error: dateRange.error,
        },
        { status: 400 }
      );
    }

    const { startDate, endDate } = dateRange;
    const season = searchParams.get("season")
      ? parseInt(searchParams.get("season")!, 10)
      : await getActiveSeason();
    const phase = searchParams.get("phase") || "R";
    const teamId = searchParams.get("team_id") || "all";
    const limit = searchParams.get("limit")
      ? parseInt(searchParams.get("limit")!, 10)
      : 500;
    const minIp = searchParams.get("min_ip")
      ? parseFloat(searchParams.get("min_ip")!)
      : 0.0;

    if (isHistoricalArchiveSeason(season) && isHistoryApiConfigured()) {
      const { stats, teamGamesMap, teamWinPctMap, maxGames } =
        await getHistoricalPitchingStats(season, phase, teamId, limit, minIp);
      return NextResponse.json(
        {
          success: true,
          season,
          phase,
          team_id: teamId,
          startDate,
          endDate,
          count: stats.length,
          maxGames,
          teamGamesMap,
          teamWinPctMap,
          data: stats,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
          },
        }
      );
    }

    const [stats, { teamGamesMap, teamWinPctMap, maxGames }] = await Promise.all([
      getPitchingStats(season, phase, teamId, limit, minIp, startDate, endDate),
      getTeamGamesMap(season, phase, startDate, endDate),
    ]);

    return NextResponse.json(
      {
        success: true,
        season,
        phase,
        team_id: teamId,
        startDate,
        endDate,
        count: stats.length,
        maxGames,
        teamGamesMap,
        teamWinPctMap,
        data: stats,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": getStatsCacheControlHeader(endDate),
        },
      }
    );
  } catch (error) {
    console.error("Error en /api/stats/pitching:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error al obtener estadísticas de pitcheo",
      },
      { status: 500 }
    );
  }
}
