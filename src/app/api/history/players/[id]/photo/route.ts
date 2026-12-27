import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;
const PLACEHOLDER_MD5S = new Set([
  "e8d4e61171c4724c1f8fce158c4e379b", // MLB lockout home-plate (11,820B)
  "0b1ff24ce8e6b899e1ce22d1520154a5", // MLB generic silhouette (5,318B)
  "17e8674b46d1b7cdf4eb109cd58a3970", // LVBP History API placeholder (6,684B)
]);

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = (id || "").trim();
  if (!SAFE_ID_RE.test(cleanId)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const baseUrl = (process.env.LVBP_HISTORY_API_URL || "").trim().replace(/\/+$/, "");
  const apiKey = (process.env.LVBP_HISTORY_API_KEY || "").trim();
  if (!baseUrl || !apiKey) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const res = await fetch(
      `${baseUrl}/v1/players/${encodeURIComponent(cleanId)}/photo`,
      {
        headers: { "X-API-Key": apiKey },
        signal: AbortSignal.timeout(8_000),
        next: { revalidate: 604_800 },
      }
    );

    if (!res.ok) {
      return new NextResponse(null, {
        status: res.status === 404 ? 404 : 502,
        headers: { "Cache-Control": "public, s-maxage=300" },
      });
    }

    const buffer = await res.arrayBuffer();
    const md5 = createHash("md5").update(Buffer.from(buffer)).digest("hex");
    if (PLACEHOLDER_MD5S.has(md5)) {
      return new NextResponse(null, {
        status: 404,
        headers: { "Cache-Control": "public, s-maxage=3600" },
      });
    }

    const contentType = res.headers.get("content-type") || "image/jpeg";
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=2592000",
      },
    });
  } catch {
    return new NextResponse(null, {
      status: 502,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
