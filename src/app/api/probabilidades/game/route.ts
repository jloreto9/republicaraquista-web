import { NextRequest, NextResponse } from "next/server";
import { getActiveSeason } from "@/lib/constants";
import {
  getLivePostseasonGames,
  getResolvedLeagueGamesForDate,
} from "@/lib/lvbp-postseason-service";
import { loadDailyProjectionCard } from "@/lib/probabilidades-service";

export const dynamic = "force-dynamic";

const CARACAS_TEAM_ID = 695;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || "";
    const opponentId = Number(searchParams.get("opponentId") || 0);
    const isHome = searchParams.get("isHome") === "true";

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(opponentId) || opponentId <= 0) {
      return NextResponse.json(
        { error: "Parámetros inválidos (date, opponentId)." },
        { status: 400 }
      );
    }

    const season = await getActiveSeason();
    const postseason = await getLivePostseasonGames(season);
    const leagueGames = getResolvedLeagueGamesForDate(date, postseason.games);
    const { card } = await loadDailyProjectionCard(
      date,
      leagueGames,
      season,
      postseason.games
    );

    const homeId = isHome ? CARACAS_TEAM_ID : opponentId;
    const awayId = isHome ? opponentId : CARACAS_TEAM_ID;

    const proj = card.projections.find(
      (p) =>
        (p.homeTeamId === homeId && p.awayTeamId === awayId) ||
        (p.homeTeamId === awayId && p.awayTeamId === homeId)
    );

    if (!proj) {
      return NextResponse.json({ available: false, probability: null });
    }

    const caracasIsHome = proj.homeTeamId === CARACAS_TEAM_ID;
    const model = proj.model;

    return NextResponse.json(
      {
        available: true,
        probability: {
          caracasWinProb: caracasIsHome ? model.homeWinProb : model.awayWinProb,
          opponentWinProb: caracasIsHome ? model.awayWinProb : model.homeWinProb,
          caracasExpectedRuns: caracasIsHome
            ? model.homeExpectedRuns
            : model.awayExpectedRuns,
          opponentExpectedRuns: caracasIsHome
            ? model.awayExpectedRuns
            : model.homeExpectedRuns,
          totalExpectedRuns: model.totalExpectedRuns,
          recommendedTotal: model.recommendedTotal,
          overProb: model.overProb,
          underProb: model.underProb,
          runlineCaracasProb: caracasIsHome
            ? model.runlineHomeProb
            : model.runlineAwayProb,
          f5CaracasProb: caracasIsHome
            ? model.props.f5.homeWinProb
            : model.props.f5.awayWinProb,
          nrfiProb: model.props.firstInning.nrfiProb,
          caracasProbableStarter: caracasIsHome
            ? proj.homeProbableStarter
            : proj.awayProbableStarter,
          opponentProbableStarter: caracasIsHome
            ? proj.awayProbableStarter
            : proj.homeProbableStarter,
          phaseLabel: proj.phaseLabel,
        },
      },
      {
        headers: {
          "Cache-Control": "public, max-age=300, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    console.error("Error en /api/probabilidades/game:", error);
    return NextResponse.json(
      { available: false, probability: null },
      { status: 500 }
    );
  }
}
