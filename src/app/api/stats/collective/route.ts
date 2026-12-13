import { NextRequest, NextResponse } from "next/server";
import { getCollectiveStats } from "@/lib/collective";
import { getActiveSeason } from "@/lib/season-service";
import { PitchingRoleFilter } from "@/types/collective";
import {
  getHistoricalCollectiveStats,
  isHistoricalArchiveSeason,
  isHistoryApiConfigured,
} from "@/lib/lvbp-history-api";

export const revalidate = 300;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const activeSeason = await getActiveSeason();
  const season = searchParams.get("season")
    ? parseInt(searchParams.get("season")!, 10)
    : activeSeason;
  const phase = searchParams.get("phase") || "R";
  const startDate = searchParams.get("startDate") || undefined;
  const endDate = searchParams.get("endDate") || undefined;
  const rawRole = searchParams.get("pitchingRole");
  const pitchingRole: PitchingRoleFilter =
    rawRole === "sp" || rawRole === "rp" ? rawRole : "all";

  try {
    if (isHistoricalArchiveSeason(season) && isHistoryApiConfigured()) {
      const stats = await getHistoricalCollectiveStats(season, phase);
      return NextResponse.json(
        {
          success: true,
          season,
          phase,
          startDate,
          endDate,
          pitchingRole,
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

    const stats = await getCollectiveStats(
      season,
      phase,
      startDate,
      endDate,
      pitchingRole
    );
    return NextResponse.json({
      success: true,
      season,
      phase,
      startDate,
      endDate,
      pitchingRole,
      data: stats,
    });
  } catch (error) {
    console.error("API error in /api/stats/collective:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Error fetching collective stats",
      },
      { status: 500 }
    );
  }
}
