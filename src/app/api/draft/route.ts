import { NextRequest, NextResponse } from "next/server";
import { ACTIVE_SEASON } from "@/lib/constants";
import { getDraftBootstrapData } from "@/lib/draft-service";

export const revalidate = 300;

export async function GET(req: NextRequest) {
  try {
    const seasonParam = req.nextUrl.searchParams.get("season");
    const parsedSeason = seasonParam ? Number(seasonParam) : ACTIVE_SEASON;
    const season =
      Number.isInteger(parsedSeason) && parsedSeason >= 2020 && parsedSeason <= 2035
        ? parsedSeason
        : ACTIVE_SEASON;

    const data = await getDraftBootstrapData(season);

    return NextResponse.json(
      { success: true, data },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (err) {
    console.error("Error in GET /api/draft:", err);
    return NextResponse.json(
      {
        success: false,
        error: "No se pudieron cargar los datos del Draft de Refuerzos.",
      },
      { status: 500 }
    );
  }
}
