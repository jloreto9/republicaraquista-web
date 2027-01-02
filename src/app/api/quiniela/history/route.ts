import { NextRequest, NextResponse } from "next/server";
import { getActiveSeason } from "@/lib/constants";
import { QUINIELA_COOKIE_NAME } from "@/lib/quiniela-session";
import { getProfileByToken, getQuinielaHistory } from "@/lib/quiniela-service";
import { settlePendingQuinielaPicksIfNeeded } from "@/lib/quiniela-settlement";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const season = await getActiveSeason();
    await settlePendingQuinielaPicksIfNeeded(season).catch(() => null);

    const token = req.cookies.get(QUINIELA_COOKIE_NAME)?.value ?? null;
    const profile = await getProfileByToken(token, season);
    if (!profile) {
      return NextResponse.json(
        { days: [] },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const days = await getQuinielaHistory(season, profile.id);
    return NextResponse.json(
      { days },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[GET /api/quiniela/history]", err);
    return NextResponse.json(
      { error: "No se pudo cargar tu historial de Quiniela." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
