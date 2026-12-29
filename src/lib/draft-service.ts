import type {
  DraftBootstrapPayload,
  DraftPositionGroup,
  DraftRoleCategory,
  RawDraftPlayerInput,
} from "@/types/draft";
import type { BattingStats, FieldingStats, GameSummary, PitchingStats } from "@/types/sports";
import type { FullCalendarGame } from "@/types/calendar";
import { ACTIVE_SEASON, getPlayerHeadshotUrl, getTeam } from "@/lib/constants";
import {
  getBattingStats,
  getFieldingStats,
  getMagicNumbersContext,
  getPitchingStats,
} from "@/lib/supabase";
import { getLivePostseasonGames } from "@/lib/lvbp-postseason-service";
import {
  OFFICIAL_DRAFT_LIST_BY_TEAM,
  OFFICIAL_LIST_PUBLISHED,
  normalizeDraftPlayerName,
} from "@/data/lvbp-draft-official-list";
import { LEONES_WEEKLY_ROSTER } from "@/data/roster-data";
import { MAGALLANES_TEAM_ID, TIBURONES_TEAM_ID } from "@/lib/draft-engine";

const LEONES_ORIGIN_BY_ID = new Map<number, string>();
const LEONES_ORIGIN_BY_NAME = new Map<string, string>();
for (const rp of LEONES_WEEKLY_ROSTER) {
  if (rp.mlbId) LEONES_ORIGIN_BY_ID.set(rp.mlbId, rp.origin);
  LEONES_ORIGIN_BY_NAME.set(normalizeDraftPlayerName(rp.name), rp.origin);
}

function safeNum(val: number | undefined | null, fallback = 0): number {
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function inferPositionGroup(pos: string): DraftPositionGroup {
  const norm = pos.trim().toUpperCase();
  if (norm === "C") return "C";
  if (["1B", "2B", "3B", "SS", "IF"].includes(norm)) return "IF";
  if (["LF", "CF", "RF", "OF"].includes(norm)) return "OF";
  if (norm === "P" || norm === "SP") return "SP";
  if (norm === "RP") return "RP";
  return "DH";
}

function inferPrimaryPositionFromFielding(
  fieldingByPos: Record<string, number>,
  isPitcher: boolean
): { primaryPosition: string; positions: DraftPositionGroup[] } {
  if (isPitcher) {
    return { primaryPosition: "P", positions: ["SP", "RP"] };
  }

  const entries = Object.entries(fieldingByPos)
    .filter(([pos]) => pos.toUpperCase() !== "P" && pos.toUpperCase() !== "DH")
    .sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    return { primaryPosition: "DH", positions: ["DH"] };
  }

  const primaryPosition = entries[0][0].toUpperCase();
  const groupSet = new Set<DraftPositionGroup>();
  for (const [pos, g] of entries) {
    if (g >= 2 || pos.toUpperCase() === primaryPosition) {
      groupSet.add(inferPositionGroup(pos));
    }
  }
  const positions = Array.from(groupSet);
  return {
    primaryPosition,
    positions: positions.length > 0 ? positions : [inferPositionGroup(primaryPosition)],
  };
}

function inferBatterRole(primaryPosition: string): DraftRoleCategory {
  const group = inferPositionGroup(primaryPosition);
  if (group === "C" || group === "IF" || group === "OF" || group === "DH") {
    return group;
  }
  return "DH";
}

function inferPitcherRole(p: PitchingStats): DraftRoleCategory {
  const gs = safeNum(p.gamesStarted, 0);
  const games = safeNum(p.games, 0);
  if (gs >= 3 || (games >= 3 && gs / Math.max(1, games) >= 0.4)) {
    return "SP";
  }
  return "RP";
}

interface ActiveImportadoInfo {
  id: number;
  name: string;
  position: string;
  birthCountry: string;
}

const FALLBACK_LEONES_ACTIVE_IMPORTADOS_2026: ReadonlyArray<ActiveImportadoInfo> = [
  { id: 679752, name: "Angel Obando", position: "P", birthCountry: "Nicaragua" },
  { id: 681408, name: "Cole Ayers", position: "P", birthCountry: "USA" },
  { id: 689359, name: "Dale Stanavich", position: "P", birthCountry: "USA" },
  { id: 642545, name: "Jaime Barria", position: "P", birthCountry: "Panama" },
  { id: 680588, name: "Julio Rodriguez", position: "P", birthCountry: "Cuba" },
  { id: 703936, name: "Kevin Valdez", position: "P", birthCountry: "Dominican Republic" },
  { id: 701884, name: "Magnus Ellerts", position: "P", birthCountry: "USA" },
  { id: 702462, name: "Nic Swanson", position: "P", birthCountry: "USA" },
];

async function fetchLeonesActiveImportados(
  season: number
): Promise<Map<number, ActiveImportadoInfo>> {
  const result = new Map<number, ActiveImportadoInfo>();
  try {
    const url = `https://statsapi.mlb.com/api/v1/teams/695/roster?season=${season}&rosterType=active&hydrate=person`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 300 },
      headers: {
        "User-Agent": "RepublicaCaraquista/1.0",
      },
    });
    if (res.ok) {
      const json = (await res.json()) as {
        roster?: Array<{
          person?: { id?: number; fullName?: string; birthCountry?: string };
          position?: { abbreviation?: string };
        }>;
      };
      for (const item of json.roster ?? []) {
        const person = item.person;
        const id = Number(person?.id ?? 0);
        const bc = (person?.birthCountry ?? "").trim().toLowerCase();
        if (!id || !bc || bc === "venezuela" || bc === "ven") continue;
        result.set(id, {
          id,
          name: (person?.fullName ?? "").trim() || `Jugador ${id}`,
          position: (item.position?.abbreviation ?? "P").trim().toUpperCase(),
          birthCountry: (person?.birthCountry ?? "").trim(),
        });
      }
      if (result.size > 0) {
        return result;
      }
    }
  } catch (err) {
    console.warn("Fallo al consultar importados activos de Leones en MLB Stats API:", err);
  }

  if (season === 2026) {
    for (const imp of FALLBACK_LEONES_ACTIVE_IMPORTADOS_2026) {
      result.set(imp.id, imp);
    }
  }
  return result;
}

function resolveEnrichedOrigin(
  teamId: number,
  playerId: number,
  name: string,
  activeImportados: Map<number, ActiveImportadoInfo>
): { origin?: string; isActiveImportado?: boolean } {
  if (teamId !== 695) return {};
  if (activeImportados.has(playerId)) {
    return { origin: "importado", isActiveImportado: true };
  }
  const weeklyOrigin =
    LEONES_ORIGIN_BY_ID.get(playerId) ??
    LEONES_ORIGIN_BY_NAME.get(normalizeDraftPlayerName(name));
  if (weeklyOrigin === "importado") {
    return { origin: "importado", isActiveImportado: false };
  }
  return { origin: "criollo", isActiveImportado: false };
}

/**
 * Detecta el ganador de la Serie del Comodín (Play-In) cuando los resultados
 * finales están disponibles en el payload de postemporada.
 * Tiburones (698) necesita 1 victoria; Magallanes (696) necesita 2 victorias.
 */
function detectPlayInWinner(postseasonGames: FullCalendarGame[]): {
  winnerId: number | null;
  note: string;
} {
  const playInGames = postseasonGames.filter((g) => g.phase === "wildcard_playin");
  if (playInGames.length === 0) {
    return {
      winnerId: null,
      note: "Sin juegos de Comodín registrados. Puedes alternar manualmente el escenario.",
    };
  }

  let tiburonesWins = 0;
  let magallanesWins = 0;

  for (const g of playInGames) {
    const maybeGame = g as FullCalendarGame & {
      status?: string;
      homeScore?: number;
      awayScore?: number;
    };
    const status = (maybeGame.status ?? "").toLowerCase();
    const isFinal =
      status.includes("final") ||
      status.includes("completed") ||
      status.includes("game over");
    if (!isFinal) continue;
    if (
      typeof maybeGame.homeScore !== "number" ||
      typeof maybeGame.awayScore !== "number" ||
      maybeGame.homeScore === maybeGame.awayScore
    ) {
      continue;
    }
    const winnerId =
      maybeGame.homeScore > maybeGame.awayScore ? g.homeTeamId : g.awayTeamId;
    if (winnerId === TIBURONES_TEAM_ID) tiburonesWins++;
    if (winnerId === MAGALLANES_TEAM_ID) magallanesWins++;
  }

  if (tiburonesWins >= 1) {
    return {
      winnerId: TIBURONES_TEAM_ID,
      note: "Tiburones de La Guaira ganó el Comodín y avanza como 5.° clasificado.",
    };
  }
  if (magallanesWins >= 2) {
    return {
      winnerId: MAGALLANES_TEAM_ID,
      note: "Navegantes del Magallanes ganó el Comodín y avanza como 5.° clasificado.",
    };
  }

  return {
    winnerId: null,
    note: "Comodín pendiente de definición (Tiburones necesita 1 victoria; Magallanes necesita 2).",
  };
}

function buildFieldingMap(
  fieldingStats: FieldingStats[]
): Map<number, Record<string, number>> {
  const map = new Map<number, Record<string, number>>();
  for (const f of fieldingStats) {
    const pos = (f.position || "").trim().toUpperCase();
    if (!pos) continue;
    const current = map.get(f.playerId) ?? {};
    current[pos] = (current[pos] ?? 0) + Math.max(0, safeNum(f.games, 0));
    map.set(f.playerId, current);
  }
  return map;
}

function pickPreferredTeamId<T extends { playerId: number; teamId: number }>(
  decRows: T[]
): Map<number, number> {
  const map = new Map<number, number>();
  for (const row of decRows) {
    map.set(row.playerId, row.teamId);
  }
  return map;
}

function deduplicateBatting(
  rows: BattingStats[],
  decTeamMap: Map<number, number>
): BattingStats[] {
  const byId = new Map<number, BattingStats>();
  for (const row of rows) {
    const existing = byId.get(row.playerId);
    if (!existing) {
      byId.set(row.playerId, row);
      continue;
    }
    const decTeam = decTeamMap.get(row.playerId);
    const currIsDecTeam = decTeam !== undefined && row.teamId === decTeam;
    const prevIsDecTeam = decTeam !== undefined && existing.teamId === decTeam;

    if (currIsDecTeam && !prevIsDecTeam) {
      byId.set(row.playerId, row);
    } else if (currIsDecTeam === prevIsDecTeam) {
      const currPa = safeNum(row.plateAppearances ?? row.pa, row.atBats + row.walks);
      const prevPa = safeNum(
        existing.plateAppearances ?? existing.pa,
        existing.atBats + existing.walks
      );
      if (currPa > prevPa) {
        byId.set(row.playerId, row);
      }
    }
  }
  return Array.from(byId.values());
}

function deduplicatePitching(
  rows: PitchingStats[],
  decTeamMap: Map<number, number>
): PitchingStats[] {
  const byId = new Map<number, PitchingStats>();
  for (const row of rows) {
    const existing = byId.get(row.playerId);
    if (!existing) {
      byId.set(row.playerId, row);
      continue;
    }
    const decTeam = decTeamMap.get(row.playerId);
    const currIsDecTeam = decTeam !== undefined && row.teamId === decTeam;
    const prevIsDecTeam = decTeam !== undefined && existing.teamId === decTeam;

    if (currIsDecTeam && !prevIsDecTeam) {
      byId.set(row.playerId, row);
    } else if (currIsDecTeam === prevIsDecTeam) {
      if (safeNum(row.inningsPitched, 0) > safeNum(existing.inningsPitched, 0)) {
        byId.set(row.playerId, row);
      }
    }
  }
  return Array.from(byId.values());
}

/**
 * Obtiene y unifica en paralelo todos los datos necesarios para el módulo
 * de Draft de Refuerzos LVBP (standings, juegos, estadísticas, actividad
 * reciente de diciembre y últimos 14 días, y estado del Comodín).
 */
export async function getDraftBootstrapData(
  season = ACTIVE_SEASON
): Promise<DraftBootstrapPayload> {
  const decCutoffDate = `${season}-12-01`;
  const recentCutoffDate = `${season}-12-14`;
  const endDate = `${season}-12-31`;

  const [
    magicCtx,
    postseasonRes,
    activeImportados,
    battingAll,
    pitchingAll,
    fieldingAll,
    decBatting,
    decPitching,
    recentBatting,
    recentPitching,
  ] = await Promise.all([
    getMagicNumbersContext(season),
    getLivePostseasonGames(season),
    fetchLeonesActiveImportados(season),
    getBattingStats(season, "R", "all", 400, 0),
    getPitchingStats(season, "R", "all", 400, 0),
    getFieldingStats(season, "R", "all", 1000, 0),
    getBattingStats(season, "R", "all", 400, 0, decCutoffDate, endDate),
    getPitchingStats(season, "R", "all", 400, 0, decCutoffDate, endDate),
    getBattingStats(season, "R", "all", 400, 0, recentCutoffDate, endDate),
    getPitchingStats(season, "R", "all", 400, 0, recentCutoffDate, endDate),
  ]);

  const decBatterIds = new Set(decBatting.map((b) => b.playerId));
  const decPitcherIds = new Set(decPitching.map((p) => p.playerId));
  const recentBatterIds = new Set(recentBatting.map((b) => b.playerId));
  const recentPitcherIds = new Set(recentPitching.map((p) => p.playerId));

  const decBatterTeamMap = pickPreferredTeamId(decBatting);
  const decPitcherTeamMap = pickPreferredTeamId(decPitching);
  const fieldingMap = buildFieldingMap(fieldingAll);

  const uniqueBatters = deduplicateBatting(battingAll, decBatterTeamMap);
  const uniquePitchers = deduplicatePitching(pitchingAll, decPitcherTeamMap);

  const batterIpMap = new Map<number, number>();
  for (const p of uniquePitchers) {
    batterIpMap.set(p.playerId, safeNum(p.inningsPitched, 0));
  }

  const allPlayers: RawDraftPlayerInput[] = [];

  for (const b of uniqueBatters) {
    // Skip pitchers who only had incidental plate appearances
    const ip = batterIpMap.get(b.playerId) ?? 0;
    const pa = safeNum(b.plateAppearances ?? b.pa, b.atBats + b.walks);
    if (ip >= 5 && pa < 10) continue;

    const teamMeta = getTeam(b.teamId);
    const fieldingGames = fieldingMap.get(b.playerId) ?? {};
    const { primaryPosition, positions } = inferPrimaryPositionFromFielding(
      fieldingGames,
      false
    );
    const role = inferBatterRole(primaryPosition);

    allPlayers.push({
      playerId: b.playerId,
      name: b.playerName,
      avatar: b.playerAvatar || getPlayerHeadshotUrl(b.playerId),
      teamId: b.teamId,
      teamName: b.teamName || teamMeta.name,
      teamAbbr: b.teamAbbr || teamMeta.abbreviation,
      teamLogo: b.teamLogo || teamMeta.logoUrl,
      role,
      primaryPosition,
      positions,
      ...resolveEnrichedOrigin(b.teamId, b.playerId, b.playerName, activeImportados),
      isPitcher: false,
      pa,
      ab: safeNum(b.atBats, 0),
      avg: safeNum(b.avg, 0),
      obp: safeNum(b.obp, 0),
      slg: safeNum(b.slg, 0),
      ops: safeNum(b.ops, 0),
      opsPlus: safeNum(b.opsPlus, 100),
      woba: safeNum(b.woba, 0.31),
      wrcPlus: safeNum(b.wrcPlus, 100),
      hr: safeNum(b.homeRuns, 0),
      rbi: safeNum(b.rbi, 0),
      sb: safeNum(b.stolenBases, 0),
      iso: safeNum(b.iso, 0),
      ip: 0,
      games: safeNum(b.games, 0),
      gamesStarted: 0,
      era: 0,
      eraPlus: 100,
      whip: 0,
      whipPlus: 100,
      fip: 0,
      fipPlus: 100,
      kPer9: 0,
      bbPer9: 0,
      kToBb: 0,
      saves: 0,
      hrAllowed: 0,
      decActive: decBatterIds.has(b.playerId),
      recent14dActive: recentBatterIds.has(b.playerId),
      fieldingGames,
    });
  }

  for (const p of uniquePitchers) {
    const teamMeta = getTeam(p.teamId);
    const role = inferPitcherRole(p);

    allPlayers.push({
      playerId: p.playerId,
      name: p.playerName,
      avatar: p.playerAvatar || getPlayerHeadshotUrl(p.playerId),
      teamId: p.teamId,
      teamName: p.teamName || teamMeta.name,
      teamAbbr: p.teamAbbr || teamMeta.abbreviation,
      teamLogo: p.teamLogo || teamMeta.logoUrl,
      role,
      primaryPosition: "P",
      positions: [role],
      ...resolveEnrichedOrigin(p.teamId, p.playerId, p.playerName, activeImportados),
      isPitcher: true,
      pa: 0,
      ab: 0,
      avg: 0,
      obp: 0,
      slg: 0,
      ops: 0,
      opsPlus: 100,
      woba: 0,
      wrcPlus: 100,
      hr: 0,
      rbi: 0,
      sb: 0,
      iso: 0,
      ip: safeNum(p.inningsPitched, 0),
      games: safeNum(p.games, 0),
      gamesStarted: safeNum(p.gamesStarted, 0),
      era: safeNum(p.era, 4.5),
      eraPlus: safeNum(p.eraPlus, 100),
      whip: safeNum(p.whip, 1.35),
      whipPlus: safeNum(p.whipPlus, 100),
      fip: safeNum(p.fip, 4.5),
      fipPlus: safeNum(p.fipPlus, 100),
      kPer9: safeNum(p.kPer9, 6.5),
      bbPer9: safeNum(p.bbPer9, 3.5),
      kToBb: safeNum(p.kToBb, 1.8),
      saves: safeNum(p.saves, 0),
      hrAllowed: safeNum(p.homeRuns, 0),
      decActive: decPitcherIds.has(p.playerId),
      recent14dActive: recentPitcherIds.has(p.playerId),
      fieldingGames: fieldingMap.get(p.playerId) ?? {},
    });
  }

  // Asegurar que todos los importados activos de Leones estén disponibles para sustitución (§6.01),
  // incluso si fueron recién activados y aún no acumulan registros en boxscores.
  const leonesPlayerIds = new Set(
    allPlayers.filter((p) => p.teamId === 695).map((p) => p.playerId)
  );
  const leonesMeta = getTeam(695);
  for (const imp of activeImportados.values()) {
    if (leonesPlayerIds.has(imp.id)) continue;
    const isPitcher = imp.position === "P" || imp.position === "SP" || imp.position === "RP";
    const role: DraftRoleCategory = isPitcher ? "RP" : inferBatterRole(imp.position);
    allPlayers.push({
      playerId: imp.id,
      name: imp.name,
      avatar: getPlayerHeadshotUrl(imp.id),
      teamId: 695,
      teamName: leonesMeta.name,
      teamAbbr: leonesMeta.abbreviation,
      teamLogo: leonesMeta.logoUrl,
      role,
      primaryPosition: imp.position,
      positions: [role],
      origin: "importado",
      isActiveImportado: true,
      isPitcher,
      pa: 0,
      ab: 0,
      avg: 0,
      obp: 0,
      slg: 0,
      ops: 0,
      opsPlus: 100,
      woba: isPitcher ? 0 : 0.31,
      wrcPlus: 100,
      hr: 0,
      rbi: 0,
      sb: 0,
      iso: 0,
      ip: 0,
      games: 0,
      gamesStarted: 0,
      era: isPitcher ? 4.5 : 0,
      eraPlus: 100,
      whip: isPitcher ? 1.35 : 0,
      whipPlus: 100,
      fip: isPitcher ? 4.5 : 0,
      fipPlus: 100,
      kPer9: isPitcher ? 6.5 : 0,
      bbPer9: isPitcher ? 3.5 : 0,
      kToBb: isPitcher ? 1.8 : 0,
      saves: 0,
      hrAllowed: 0,
      decActive: true,
      recent14dActive: true,
      fieldingGames: {},
    });
  }

  const playedGames: GameSummary[] = magicCtx.playedGames.map((g, idx) => {
    const home = getTeam(g.homeTeamId);
    const away = getTeam(g.awayTeamId);
    return {
      id: idx + 1,
      gamePk: idx + 1,
      gameDate: g.date,
      season,
      gameType: "R",
      status: "Final",
      homeTeamId: g.homeTeamId,
      homeTeamName: home.name,
      homeTeamAbbr: home.abbreviation,
      homeTeamLogo: home.logoUrl,
      homeScore: g.homeScore,
      awayTeamId: g.awayTeamId,
      awayTeamName: away.name,
      awayTeamAbbr: away.abbreviation,
      awayTeamLogo: away.logoUrl,
      awayScore: g.awayScore,
    };
  });

  const { winnerId: autoDetectedWinnerId, note: playInStatusNote } =
    detectPlayInWinner(postseasonRes.games);

  return {
    season,
    updatedAt: new Date().toISOString(),
    standings: magicCtx.standings,
    playedGames,
    autoDetectedWinnerId,
    playInStatusNote,
    allPlayers,
    officialListPublished: OFFICIAL_LIST_PUBLISHED,
    officialListByTeam: OFFICIAL_DRAFT_LIST_BY_TEAM,
    recentCutoffDate,
    decCutoffDate,
  };
}
