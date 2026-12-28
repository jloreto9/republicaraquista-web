import type { TeamStanding } from "@/types/sports";
import type { PlayedRegularGame } from "@/types/magic-numbers";

export interface FinalRankRange {
  best: number;
  worst: number;
  extraGame: boolean;
}

// LVBP 2026-27, §1.04.1: primero, cantidad de juegos necesarios para lograr
// las victorias del empate. La fecha, sin hora, no ordena una doble cartelera.
// Un intervalo evita inventar ese orden cuando el último triunfo es ambiguo.
function completeHistory(team: TeamStanding, games: PlayedRegularGame[]) {
  const own = games.filter(g => g.homeTeamId === team.teamId || g.awayTeamId === team.teamId);
  if (own.length !== team.wins + team.losses || own.some(g =>
    !/^\d{4}-\d{2}-\d{2}$/.test(g.date) || g.homeTeamId === g.awayTeamId ||
    !Number.isInteger(g.homeScore) || !Number.isInteger(g.awayScore) ||
    g.homeScore < 0 || g.awayScore < 0 || g.homeScore === g.awayScore)) return null;
  const won = (g: PlayedRegularGame) => g.homeTeamId === team.teamId
    ? g.homeScore > g.awayScore : g.awayScore > g.homeScore;
  const wins = own.filter(won);
  if (wins.length !== team.wins || wins.length === 0) return null;
  const lastWinDate = wins.map(g => g.date).sort().at(-1)!;
  const before = own.filter(g => g.date < lastWinDate).length;
  return {
    earliest: before + wins.filter(g => g.date === lastWinDate).length,
    latest: before + own.filter(g => g.date === lastWinDate).length,
  };
}

// Solo se resuelven criterios comprobables. Si falta historial o el sorteo
// indicado por §1.04.1(g), un empate queda pendiente, nunca se usa el ID.
function comparePair(a: TeamStanding, b: TeamStanding, games: PlayedRegularGame[]): number {
  const ha = completeHistory(a, games);
  const hb = completeHistory(b, games);
  if (!ha || !hb) return 0;
  if (ha.latest < hb.earliest) return -1;
  if (hb.latest < ha.earliest) return 1;
  if (ha.earliest !== ha.latest || hb.earliest !== hb.latest) return 0;
  // Igual cantidad de juegos: serie particular, diferencial y anotadas directas.
  const direct = games.filter(g =>
    (g.homeTeamId === a.teamId && g.awayTeamId === b.teamId) ||
    (g.homeTeamId === b.teamId && g.awayTeamId === a.teamId));
  if (direct.length !== 8) return 0;
  let aWins = 0, aRuns = 0, bRuns = 0;
  for (const g of direct) {
    const [ra, rb] = g.homeTeamId === a.teamId
      ? [g.homeScore, g.awayScore] : [g.awayScore, g.homeScore];
    aWins += Number(ra > rb);
    aRuns += ra;
    bRuns += rb;
  }
  return (direct.length - 2 * aWins) || (bRuns - aRuns) ||
    (b.runDifferential - a.runDifferential) || (b.runsScored - a.runsScored);
}

/**
 * Orden de cierre de fase regular (no resultados de la Serie del Comodín).
 * Fuente: https://lvbp.com/condiciones/ §§1.04.1–1.04.3.
 * Los empates de varios equipos no verificables se dejan pendientes de la LVBP.
 * Los cruces del sexto puesto nunca se resuelven por diferencial de carreras.
 */
export function resolveFinalLvbpStandings(standings: TeamStanding[], games: PlayedRegularGame[], season: number) {
  const sorted = [...standings].sort((a, b) => b.wins - a.wins || a.teamId - b.teamId);
  const rankRanges = new Map<number, FinalRankRange>();
  for (let start = 0; start < sorted.length;) {
    let end = start + 1;
    while (end < sorted.length && sorted[end].wins === sorted[start].wins) end++;
    const group = sorted.slice(start, end);
    const first = start + 1;
    const last = end;
    const pairOrder = season >= 2026 && group.length === 2
      ? comparePair(group[0], group[1], games) : 0;
    if (pairOrder > 0) group.reverse();
    const resolved = group.length === 1 || pairOrder !== 0;
    const crossesSixth = first <= 6 && last > 6;
    // §1.04.2–3: si se disputa el último cupo, las posiciones de los
    // participantes en el juego extra no son una clasificación definitiva.
    // En empate múltiple por 5.º, la LVBP debe confirmar la localía y los cruces.
    for (let i = 0; i < group.length; i++) {
      const rank = first + i;
      const extraGame = crossesSixth && (!resolved || rank >= 6);
      rankRanges.set(group[i].teamId, {
        best: extraGame ? Math.max(first, resolved ? 6 : first) : resolved ? rank : first,
        worst: extraGame || !resolved ? last : rank,
        extraGame,
      });
    }
    sorted.splice(start, group.length, ...group);
    start = end;
  }
  return { standings: sorted, rankRanges };
}
