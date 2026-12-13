import { NextRequest, NextResponse } from "next/server";
import { getHistoricalPlayerDetail, isHistoryApiConfigured } from "@/lib/lvbp-history-api";

export const revalidate = 86400;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isHistoryApiConfigured()) {
    return NextResponse.json(
      { success: false, error: "Archivo histórico no configurado" },
      { status: 503 }
    );
  }
  try {
    const { id } = await context.params;
    const cleanId = (id || "").trim();
    if (!cleanId) {
      return NextResponse.json({ success: false, error: "ID requerido" }, { status: 400 });
    }
    const detail = await getHistoricalPlayerDetail(cleanId);
    return NextResponse.json(
      { success: true, ...detail },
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
        error: error instanceof Error ? error.message : "Jugador histórico no encontrado",
      },
      { status: 502 }
    );
  }
}
