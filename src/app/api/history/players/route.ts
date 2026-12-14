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
    const cleanItems = (data.items || []).filter(
      (item) => !/^\d+$/.test((item.full_name || item.player_id || "").trim())
    );

    return NextResponse.json(
      { success: true, ...data, items: cleanItems, count: cleanItems.length },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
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
