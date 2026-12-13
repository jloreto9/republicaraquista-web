import { NextRequest, NextResponse } from "next/server";

const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;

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
