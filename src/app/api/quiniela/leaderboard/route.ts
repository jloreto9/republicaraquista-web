import { NextRequest, NextResponse } from "next/server";
import { getActiveSeason } from "@/lib/constants";
import { QUINIELA_COOKIE_NAME } from "@/lib/quiniela-session";
import {
  getProfileByToken,
  getQuinielaLeaderboard,
} from "@/lib/quiniela-service";
import { settlePendingQuinielaPicksIfNeeded } from "@/lib/quiniela-settlement";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const season = await getActiveSeason();
    await settlePendingQuinielaPicksIfNeeded(season).catch(() => null);

    const scopeParam = req.nextUrl.searchParams.get("scope");
    const scope: "season" | "weekly" =
      scopeParam === "weekly" ? "weekly" : "season";

    const token = req.cookies.get(QUINIELA_COOKIE_NAME)?.value ?? null;
    const profile = await getProfileByToken(token, season);
    const data = await getQuinielaLeaderboard(season, scope, profile?.id ?? null);

    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[GET /api/quiniela/leaderboard]", err);
    return NextResponse.json(
      { error: "No se pudo cargar la tabla de posiciones." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
