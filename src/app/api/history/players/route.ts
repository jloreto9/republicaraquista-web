import { NextRequest, NextResponse } from "next/server";
import { isHistoryApiConfigured, searchHistoricalPlayers } from "@/lib/lvbp-history-api";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isHistoryApiConfigured()) {
    return NextResponse.json(
      { success: false, error: "Archivo histórico no configurado" },
      { status: 503 }
    );
  }
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";
    const season = searchParams.get("season") || "";
    const limit = parseInt(searchParams.get("limit") || "30", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    const data = await searchHistoricalPlayers({
      q,
      season,
      limit: Number.isFinite(limit) ? limit : 30,
      offset: Number.isFinite(offset) ? offset : 0,
    });

    return NextResponse.json(
      { success: true, ...data },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error buscando jugadores históricos",
      },
      { status: 502 }
    );
  }
}
