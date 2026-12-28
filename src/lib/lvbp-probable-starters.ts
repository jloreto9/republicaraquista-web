import type { ScheduleGameEnrichment } from "@/types/probabilidades";

interface ScheduleLineupPlayer {
  id?: number;
  fullName?: string;
  battingOrder?: string | number;
}

interface ScheduleSide {
  team?: { id?: number };
  probablePitcher?: { id?: number; fullName?: string };
}

interface ScheduleGame {
  officialDate?: string;
  teams?: { home?: ScheduleSide; away?: ScheduleSide };
  lineups?: {
    homePlayers?: ScheduleLineupPlayer[];
    awayPlayers?: ScheduleLineupPlayer[];
  };
}

interface ScheduleResponse {
  dates?: Array<{ games?: ScheduleGame[] }>;
}

function parseLineup(
  players?: ScheduleLineupPlayer[]
): Array<{ playerId: number; fullName: string; battingOrder: number }> {
  if (!Array.isArray(players) || players.length === 0) return [];
  const parsed: Array<{ playerId: number; fullName: string; battingOrder: number }> = [];
  players.forEach((p, idx) => {
    const id = Number(p?.id);
    const fullName = String(p?.fullName || "").trim();
    if (!Number.isFinite(id) || id <= 0 || !fullName) return;
    const rawOrder = Number(p?.battingOrder);
    const battingOrder =
      Number.isFinite(rawOrder) && rawOrder >= 100
        ? Math.floor(rawOrder / 100)
        : Number.isFinite(rawOrder) && rawOrder >= 1 && rawOrder <= 9
        ? Math.floor(rawOrder)
        : idx + 1;
    parsed.push({ playerId: id, fullName, battingOrder });
  });
  return parsed.sort((a, b) => a.battingOrder - b.battingOrder).slice(0, 9);
}

/**
 * Una sola consulta a MLB Stats API por fecha hidratando abridores probables y lineups.
 */
export async function fetchScheduleEnrichment(
  date: string
): Promise<ScheduleGameEnrichment[]> {
  const params = new URLSearchParams({
    sportId: "17",
    leagueId: "135",
    date,
    hydrate: "probablePitcher,lineups",
  });

  try {
    const response = await fetch(`https://statsapi.mlb.com/api/v1/schedule?${params}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return [];

    const schedule: ScheduleResponse = await response.json();
    const games = schedule.dates?.flatMap((day) => day.games ?? []) ?? [];

    return games
      .filter((g) => g.officialDate && g.teams?.home?.team?.id && g.teams?.away?.team?.id)
      .map((g) => {
        const homePitcher = g.teams?.home?.probablePitcher;
        const awayPitcher = g.teams?.away?.probablePitcher;
        return {
          officialDate: String(g.officialDate),
          homeTeamId: Number(g.teams?.home?.team?.id),
          awayTeamId: Number(g.teams?.away?.team?.id),
          homeProbableStarter: homePitcher?.fullName?.trim()
            ? {
                id: homePitcher.id ? Number(homePitcher.id) : undefined,
                fullName: homePitcher.fullName.trim(),
              }
            : undefined,
          awayProbableStarter: awayPitcher?.fullName?.trim()
            ? {
                id: awayPitcher.id ? Number(awayPitcher.id) : undefined,
                fullName: awayPitcher.fullName.trim(),
              }
            : undefined,
          homeLineup: parseLineup(g.lineups?.homePlayers),
          awayLineup: parseLineup(g.lineups?.awayPlayers),
        };
      });
  } catch {
    return [];
  }
}

/**
 * Empareja un partido local contra la cartelera MLB protegiendo contra dobles jornadas ambiguas.
 */
export function matchScheduleEnrichment(
  date: string,
  homeTeamId: number,
  awayTeamId: number,
  scheduleGames: ScheduleGameEnrichment[]
): ScheduleGameEnrichment | undefined {
  const matches = scheduleGames.filter(
    (g) => g.officialDate === date && g.homeTeamId === homeTeamId && g.awayTeamId === awayTeamId
  );
  return matches.length === 1 ? matches[0] : undefined;
}
