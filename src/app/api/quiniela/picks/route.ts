import { NextRequest, NextResponse } from "next/server";
import { getActiveSeason } from "@/lib/constants";
import {
  QUINIELA_COOKIE_NAME,
  checkRateLimit,
  extractClientIp,
} from "@/lib/quiniela-session";
import { getProfileByToken, saveUserPicks } from "@/lib/quiniela-service";
import type { SavePickInput } from "@/types/quiniela";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const ip = extractClientIp(req.headers);
    if (!checkRateLimit(`quiniela:picks:${ip}`, 30, 60 * 1000)) {
      return NextResponse.json(
        { error: "Demasiados envíos seguidos. Espera unos segundos." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const season = await getActiveSeason();
    const token = req.cookies.get(QUINIELA_COOKIE_NAME)?.value ?? null;
    const profile = await getProfileByToken(token, season);
    if (!profile) {
      return NextResponse.json(
        { error: "Crea tu alias primero para guardar tus pronósticos." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = (await req.json().catch(() => null)) as {
      picks?: SavePickInput[];
    } | null;

    if (!body || !Array.isArray(body.picks) || body.picks.length === 0) {
      return NextResponse.json(
        { error: "Debes enviar al menos un pronóstico." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (body.picks.length > 20) {
      return NextResponse.json(
        { error: "Demasiados pronósticos en una sola solicitud." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const result = await saveUserPicks(profile.id, season, body.picks);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[POST /api/quiniela/picks]", err);
    return NextResponse.json(
      { error: "No se pudieron guardar tus pronósticos." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
