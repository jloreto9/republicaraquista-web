import { NextRequest, NextResponse } from "next/server";
import { getActiveSeason } from "@/lib/constants";
import { QUINIELA_COOKIE_NAME } from "@/lib/quiniela-session";
import { getProfileByToken, getQuinielaSlate } from "@/lib/quiniela-service";
import { settlePendingQuinielaPicksIfNeeded } from "@/lib/quiniela-settlement";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const season = await getActiveSeason();
    await settlePendingQuinielaPicksIfNeeded(season).catch(() => null);

    const token = req.cookies.get(QUINIELA_COOKIE_NAME)?.value ?? null;
    const profile = await getProfileByToken(token, season);
    const dateParam = req.nextUrl.searchParams.get("date") ?? undefined;
    const safeDate =
      dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : undefined;

    const slate = await getQuinielaSlate(season, profile, safeDate);

    return NextResponse.json(slate, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[GET /api/quiniela/slate]", err);
    return NextResponse.json(
      { error: "No se pudo cargar la jornada de la Quiniela." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
