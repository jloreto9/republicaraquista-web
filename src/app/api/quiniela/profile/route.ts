import { NextRequest, NextResponse } from "next/server";
import { getActiveSeason } from "@/lib/constants";
import {
  QUINIELA_COOKIE_NAME,
  buildSessionCookieOptions,
  checkRateLimit,
  extractClientIp,
} from "@/lib/quiniela-session";
import {
  createProfileWithAlias,
  getProfileByToken,
} from "@/lib/quiniela-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const season = await getActiveSeason();
    const token = req.cookies.get(QUINIELA_COOKIE_NAME)?.value ?? null;
    const profile = await getProfileByToken(token, season);

    return NextResponse.json(
      { profile },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[GET /api/quiniela/profile]", err);
    return NextResponse.json(
      { error: "No se pudo consultar tu perfil." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = extractClientIp(req.headers);
    if (!checkRateLimit(`quiniela:profile:${ip}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Demasiados intentos de registro. Intenta más tarde." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = (await req.json().catch(() => null)) as { alias?: string } | null;
    if (!body || typeof body.alias !== "string") {
      return NextResponse.json(
        { error: "Debes indicar un alias válido." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const season = await getActiveSeason();
    const existingToken = req.cookies.get(QUINIELA_COOKIE_NAME)?.value ?? null;
    const existingProfile = await getProfileByToken(existingToken, season);
    if (existingProfile) {
      return NextResponse.json(
        { profile: existingProfile },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const created = await createProfileWithAlias(body.alias, season);
    if (!created.ok) {
      return NextResponse.json(
        { error: created.error },
        { status: created.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    const res = NextResponse.json(
      { profile: created.profile },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );

    const isProd = process.env.NODE_ENV === "production";
    res.cookies.set(buildSessionCookieOptions(created.token, isProd));
    return res;
  } catch (err) {
    console.error("[POST /api/quiniela/profile]", err);
    return NextResponse.json(
      { error: "No se pudo crear tu perfil de Quiniela." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
