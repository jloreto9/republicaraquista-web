import type { GameProjection } from "@/types/probabilidades";

interface ScheduleSide {
  team?: { id?: number };
  probablePitcher?: { fullName?: string };
}

interface ScheduleGame {
  officialDate?: string;
  teams?: { home?: ScheduleSide; away?: ScheduleSide };
}

interface ScheduleResponse {
  dates?: Array<{ games?: ScheduleGame[] }>;
}

export async function attachProbableStarters(
  date: string,
  projections: GameProjection[]
): Promise<GameProjection[]> {
  if (projections.length === 0) return projections;

  const params = new URLSearchParams({
    sportId: "17",
    leagueId: "135",
    date,
    hydrate: "probablePitcher",
  });

  try {
    const response = await fetch(`https://statsapi.mlb.com/api/v1/schedule?${params}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return projections;

    const schedule: ScheduleResponse = await response.json();
    const games = schedule.dates?.flatMap((day) => day.games ?? []) ?? [];

    return projections.map((projection) => {
      // La cartelera local usa identificadores propios. En una doble jornada
      // ambigua, dejar ambos nombres sin publicar antes que cruzar juegos.
      const matches = games.filter(
        (game) =>
          game.officialDate === projection.gameDate &&
          game.teams?.home?.team?.id === projection.homeTeamId &&
          game.teams?.away?.team?.id === projection.awayTeamId
      );
      if (matches.length !== 1) return projection;

      const { teams } = matches[0];
      return {
        ...projection,
        homeProbableStarter: teams?.home?.probablePitcher?.fullName?.trim() || undefined,
        awayProbableStarter: teams?.away?.probablePitcher?.fullName?.trim() || undefined,
      };
    });
  } catch {
    return projections;
  }
}
