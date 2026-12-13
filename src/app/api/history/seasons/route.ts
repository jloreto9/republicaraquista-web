import { NextResponse } from "next/server";
import { getHistoricalSeasonsList, isHistoryApiConfigured } from "@/lib/lvbp-history-api";

export const revalidate = 86400;

export async function GET() {
  if (!isHistoryApiConfigured()) {
    return NextResponse.json(
      { success: false, error: "Archivo histórico no configurado" },
      { status: 503 }
    );
  }
  try {
    const items = await getHistoricalSeasonsList();
    return NextResponse.json(
      { success: true, count: items.length, items },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error consultando temporadas",
      },
      { status: 502 }
    );
  }
}
