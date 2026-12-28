import { NextRequest, NextResponse } from "next/server";
import { getMagicNumbersContext, getStandings } from "@/lib/supabase";
import { computeMagicNumbersReport } from "@/lib/magic-numbers-engine";
import { getActiveSeason } from "@/lib/constants";
import {
  getHistoricalStandings,
  isHistoricalArchiveSeason,
  isHistoryApiConfigured,
} from "@/lib/lvbp-history-api";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const season = searchParams.get("season")
      ? parseInt(searchParams.get("season")!, 10)
      : await getActiveSeason();
    const phase = searchParams.get("phase") || "regular";

    if (isHistoricalArchiveSeason(season) && isHistoryApiConfigured()) {
      const standings = await getHistoricalStandings(season, phase);
      return NextResponse.json(
        {
          success: true,
          season,
          phase,
          count: standings.length,
          data: standings,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
          },
        }
      );
    }

    let standings;
    let magicNumbers;

    if (phase === "regular") {
      const ctx = await getMagicNumbersContext(season);
      standings = ctx.standings;
      magicNumbers = computeMagicNumbersReport({
        season: ctx.season,
        standings: ctx.standings,
        playedGames: ctx.playedGames,
        scheduledGames: ctx.scheduledGames,
        todayDate: ctx.todayDate,
      });
      if (magicNumbers.isSeasonCompleted && ctx.season >= 2026) {
        const byTeamId = magicNumbers.byTeamId;
        standings = [...standings].sort((a, b) => byTeamId[a.teamId].currentRank - byTeamId[b.teamId].currentRank);
      }
    } else {
      standings = await getStandings(season, phase);
    }

    return NextResponse.json(
      {
        success: true,
        season,
        phase,
        count: standings.length,
        data: standings,
        ...(magicNumbers ? { magicNumbers } : {}),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    console.error("Error en /api/standings:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error al obtener standings",
      },
      { status: 500 }
    );
  }
}
