import {
  BatterGameLine,
  HotStreakBatterRecord,
  HotStreakDataset,
  HotStreakGameEntry,
  HotStreakLeagueEnv,
  HotStreakPitcherRecord,
  PitcherGameLine,
} from "@/types/hot-streak";
import {
  ACTIVE_SEASON,
  LVBP_TEAM_IDS,
  getPlayerHeadshotUrl,
  getTeam,
} from "./constants";
import {
  computeLeagueBattingPlusEnv,
  computeLeaguePitchingPlusEnv,
  decimalInningsToOuts,
  getBattingStats,
  getCanonicalGameBoxscoreRows,
  getCanonicalPlayedGames,
  getPitchingStats,
  type SupabaseGameRow,
} from "./supabase";
import {
  getAvailablePhases,
  phaseToMlbGameType,
  resolveActivePhase,
} from "./phase-service";
import {
  getKnownPitcherHand,
  resolvePitchersHandedness,
} from "./pitcher-hand-service";
import {
  DEFAULT_LEAGUE_PITCHING_CONSTANTS,
  outsToIp,
  parseIpToOuts,
} from "./pitching-constants";
import { DEFAULT_LVBP_BATTING_ENV } from "./woba-constants";
import { getCanonicalRunParkFactorMap } from "./park-factors-service";
import {
  computeFallback5050ParkFactor,
  resolveCanonicalVenueId,
} from "./stadiums-service";

export interface GetHotStreakDatasetParams {
  teamId?: number;
  season?: number;
  phase?: string;
}

function getPlayerNameFromRow(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  row: any
): string {
  const pObj = Array.isArray(row?.players) ? row.players[0] : row?.players;
  return (
    pObj?.full_name ||
    row?.player_name ||
    row?.full_name ||
    `Jugador ${row?.player_id ?? ""}`.trim()
  );
}

function resolvePitcherOuts(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  row: any
): number {
  const fromStr = parseIpToOuts(row?.ip_string);
  if (fromStr > 0) return fromStr;
  return decimalInningsToOuts(Number(row?.ip_decimal || 0));
}

function hasBatterActivity(line: BatterGameLine): boolean {
  const pa =
    (line.ab || 0) +
    (line.bb || 0) +
    (line.hbp || 0) +
    (line.sf || 0) +
    (line.sh || 0);
  return pa > 0 || (line.r || 0) > 0 || (line.sb || 0) > 0;
}

function resolveParkFactorForGame(
  game: SupabaseGameRow,
  runPfMap: Record<string, number>,
  season: number
): number {
  const homeId = Number(game.home_team_id);
  const resolved = resolveCanonicalVenueId(game.venue, homeId);
  const venuePf = runPfMap[resolved.venueId];
  if (typeof venuePf === "number" && Number.isFinite(venuePf) && venuePf > 0) {
    return Number(venuePf.toFixed(3));
  }
  const fallback = computeFallback5050ParkFactor(homeId, runPfMap, season);
  return Number.isFinite(fallback) && fallback > 0
    ? Number(fallback.toFixed(3))
    : 1;
}

async function resolveLeagueEnv(
  season: number,
  activePhase: string
): Promise<HotStreakLeagueEnv> {
  const mlbPhase = phaseToMlbGameType(
    activePhase as Parameters<typeof phaseToMlbGameType>[0]
  );

  let lgWoba: number = DEFAULT_LVBP_BATTING_ENV.lgWoba;
  let lgRunsPerPa: number = DEFAULT_LVBP_BATTING_ENV.lgRunsPerPa;
  let lgEra: number = DEFAULT_LEAGUE_PITCHING_CONSTANTS.lvbp.lgEra;
  let cFip: number = DEFAULT_LEAGUE_PITCHING_CONSTANTS.lvbp.cFip;

  try {
    const [batLeague, pitLeague] = await Promise.all([
      getBattingStats(season, mlbPhase, "all", 500, 0).catch(() => []),
      getPitchingStats(season, mlbPhase, "all", 500, 0).catch(() => []),
    ]);

    if (batLeague.length > 0) {
      const env = computeLeagueBattingPlusEnv(batLeague);
      if (Number.isFinite(env.lgWoba) && env.lgWoba > 0) {
        lgWoba = Number(env.lgWoba.toFixed(4));
      }
      if (Number.isFinite(env.lgRunsPerPa) && env.lgRunsPerPa > 0) {
        lgRunsPerPa = Number(env.lgRunsPerPa.toFixed(4));
      }
    }

    if (pitLeague.length > 0) {
      const env = computeLeaguePitchingPlusEnv(pitLeague);
      if (Number.isFinite(env.lgEra) && env.lgEra > 0) {
        lgEra = Number(env.lgEra.toFixed(3));
      }
      if (Number.isFinite(env.cFip)) {
        cFip = Number(env.cFip.toFixed(3));
      }
    }
  } catch (err) {
    console.warn("Error calculando entorno de liga para Termómetro de Rachas:", err);
  }

  return { lgWoba, lgRunsPerPa, lgEra, cFip };
}

export async function getHotStreakDataset(
  params: GetHotStreakDatasetParams = {}
): Promise<HotStreakDataset> {
  const rawTeamId = Number(params.teamId ?? 695);
  const teamId = LVBP_TEAM_IDS.includes(rawTeamId) ? rawTeamId : 695;
  const season =
    typeof params.season === "number" && Number.isFinite(params.season)
      ? Math.round(params.season)
      : ACTIVE_SEASON;
  const team = getTeam(teamId);

  const availablePhases = await getAvailablePhases(season, teamId);
  const activePhase = resolveActivePhase(availablePhases, params.phase);

  const [playedGames, runPfMap, leagueEnv] = await Promise.all([
    getCanonicalPlayedGames(season, { phase: activePhase, teamId }),
    getCanonicalRunParkFactorMap("multi").catch(() => ({} as Record<string, number>)),
    resolveLeagueEnv(season, activePhase),
  ]);

  const orderedGames = [...playedGames].sort((a, b) => {
    const da = String(a.game_date || "").slice(0, 10);
    const db = String(b.game_date || "").slice(0, 10);
    if (da !== db) return da.localeCompare(db);
    return Number(a.id) - Number(b.id);
  });

  if (orderedGames.length === 0) {
    return {
      teamId,
      teamName: team.name,
      teamAbbr: team.abbreviation,
      teamLogo: team.logoUrl,
      season,
      phase: activePhase,
      availablePhases,
      games: [],
      batters: [],
      pitchers: [],
      leagueEnv,
      updatedAt: new Date().toISOString(),
    };
  }

  const gameIds = orderedGames.map((g) => Number(g.id)).filter((id) => id > 0);
  // Sin filtro teamId para incluir también a los lanzadores abridores rivales
  const { battingRows, pitchingRows } = await getCanonicalGameBoxscoreRows(
    season,
    gameIds
  );

  // Agrupar pitcheo por gameId para identificar abridores rivales
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pitchingByGame = new Map<number, any[]>();
  for (const row of pitchingRows) {
    const gid = Number(row.game_id);
    if (!Number.isFinite(gid) || gid <= 0) continue;
    const list = pitchingByGame.get(gid) ?? [];
    list.push(row);
    pitchingByGame.set(gid, list);
  }

  const rivalStarterByGame = new Map<
    number,
    { playerId: number; name: string; rivalId: number }
  >();
  const rivalStarterIds: number[] = [];

  for (const g of orderedGames) {
    const gid = Number(g.id);
    const isHome = Number(g.home_team_id) === teamId;
    const rivalId = isHome ? Number(g.away_team_id) : Number(g.home_team_id);
    const gamePitchers = (pitchingByGame.get(gid) ?? []).filter(
      (r) => Number(r.team_id) === rivalId
    );
    if (gamePitchers.length === 0) continue;

    // Abridor: primera fila por id ascendente si todas tienen id válido; fallback mayor outs
    const sorted = [...gamePitchers].sort((a, b) => {
      const aId = Number(a.id ?? 0);
      const bId = Number(b.id ?? 0);
      if (aId > 0 && bId > 0 && aId !== bId) return aId - bId;
      return resolvePitcherOuts(b) - resolvePitcherOuts(a);
    });
    const starter = sorted[0];
    const starterId = Number(starter?.player_id ?? 0);
    if (starterId > 0) {
      rivalStarterByGame.set(gid, {
        playerId: starterId,
        name: getPlayerNameFromRow(starter),
        rivalId,
      });
      rivalStarterIds.push(starterId);
    }
  }

  // Resolver lateralidad de abridores rivales en lote con timeout seguro
  const handMap =
    rivalStarterIds.length > 0
      ? await resolvePitchersHandedness(Array.from(new Set(rivalStarterIds)))
      : new Map<number, "R" | "L">();

  const games: HotStreakGameEntry[] = orderedGames.map((g) => {
    const gid = Number(g.id);
    const isHome = Number(g.home_team_id) === teamId;
    const rivalId = isHome ? Number(g.away_team_id) : Number(g.home_team_id);
    const rival = getTeam(rivalId);
    const teamScore = Number(isHome ? g.home_score ?? 0 : g.away_score ?? 0);
    const rivalScore = Number(isHome ? g.away_score ?? 0 : g.home_score ?? 0);
    const starterMeta = rivalStarterByGame.get(gid);
    const rawHand = starterMeta
      ? handMap.get(starterMeta.playerId) ?? getKnownPitcherHand(starterMeta.playerId)
      : undefined;

    return {
      gameId: gid,
      date: String(g.game_date || "").slice(0, 10),
      rivalId,
      rivalAbbr: rival.abbreviation,
      rivalName: rival.name,
      rivalLogo: rival.logoUrl,
      isHome,
      teamScore,
      rivalScore,
      won: teamScore > rivalScore,
      venue: String(g.venue || "Estadio LVBP"),
      parkFactor: resolveParkFactorForGame(g, runPfMap, season),
      opposingStarter: starterMeta
        ? {
            playerId: starterMeta.playerId,
            name: starterMeta.name,
            hand: rawHand === "L" ? "Z" : "D",
          }
        : undefined,
    };
  });

  // Agrupar bateadores del equipo objetivo
  const batterMap = new Map<number, HotStreakBatterRecord>();
  for (const row of battingRows) {
    if (Number(row.team_id) !== teamId) continue;
    const gid = Number(row.game_id);
    const pId = Number(row.player_id);
    if (!gid || !pId) continue;

    const line: BatterGameLine = {
      gameId: gid,
      ab: Number(row.ab || 0),
      r: Number(row.r || 0),
      h: Number(row.h || 0),
      doubles: Number(row.doubles || 0),
      triples: Number(row.triples || 0),
      hr: Number(row.hr || 0),
      rbi: Number(row.rbi || 0),
      bb: Number(row.bb || 0),
      so: Number(row.so || 0),
      hbp: Number(row.hbp || 0),
      sf: Number(row.sf || 0),
      sh: Number(row.sh || 0),
      sb: Number(row.sb || 0),
      cs: Number(row.cs || 0),
    };
    if (!hasBatterActivity(line)) continue;

    let record = batterMap.get(pId);
    if (!record) {
      record = {
        playerId: pId,
        playerName: getPlayerNameFromRow(row),
        playerPhoto: getPlayerHeadshotUrl(pId),
        gamesById: {},
      };
      batterMap.set(pId, record);
    }
    if (!record.gamesById[gid]) {
      record.gamesById[gid] = line;
    }
  }

  // Agrupar lanzadores del equipo objetivo (outs SIEMPRE enteros)
  const pitcherMap = new Map<number, HotStreakPitcherRecord>();
  const teamStarterByGame = new Map<number, number>();
  for (const g of orderedGames) {
    const gid = Number(g.id);
    const teamPitchers = (pitchingByGame.get(gid) ?? []).filter(
      (r) => Number(r.team_id) === teamId
    );
    if (teamPitchers.length > 0) {
      const sorted = [...teamPitchers].sort((a, b) => {
        const aId = Number(a.id ?? 0);
        const bId = Number(b.id ?? 0);
        if (aId > 0 && bId > 0 && aId !== bId) return aId - bId;
        return resolvePitcherOuts(b) - resolvePitcherOuts(a);
      });
      teamStarterByGame.set(gid, Number(sorted[0]?.player_id ?? 0));
    }
  }

  for (const row of pitchingRows) {
    if (Number(row.team_id) !== teamId) continue;
    const gid = Number(row.game_id);
    const pId = Number(row.player_id);
    if (!gid || !pId) continue;

    const outs = resolvePitcherOuts(row);
    const line: PitcherGameLine = {
      gameId: gid,
      outs,
      ipString: row.ip_string ? String(row.ip_string) : outsToIp(outs),
      h: Number(row.h || 0),
      r: Number(row.r || 0),
      er: Number(row.er || 0),
      bb: Number(row.bb || 0),
      so: Number(row.so || 0),
      hr: Number(row.hr || 0),
      hbp: Number(row.hbp || 0),
      isStarter: teamStarterByGame.get(gid) === pId,
    };

    if (line.outs <= 0 && line.h <= 0 && line.bb <= 0 && line.er <= 0 && line.r <= 0) {
      continue;
    }

    let record = pitcherMap.get(pId);
    if (!record) {
      record = {
        playerId: pId,
        playerName: getPlayerNameFromRow(row),
        playerPhoto: getPlayerHeadshotUrl(pId),
        gamesById: {},
      };
      pitcherMap.set(pId, record);
    }
    if (!record.gamesById[gid]) {
      record.gamesById[gid] = line;
    }
  }

  return {
    teamId,
    teamName: team.name,
    teamAbbr: team.abbreviation,
    teamLogo: team.logoUrl,
    season,
    phase: activePhase,
    availablePhases,
    games,
    batters: Array.from(batterMap.values()),
    pitchers: Array.from(pitcherMap.values()),
    leagueEnv,
    updatedAt: new Date().toISOString(),
  };
}
