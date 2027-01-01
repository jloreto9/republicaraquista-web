import { getTeam } from "./constants";
import { calculateSlashLine, calculatePitchingSplit, formatRate } from "./situational-engine";
import {
  transformCoordinates,
  classifyDirection,
  classifyHardness,
  computeSprayStats,
  EVENT_TRANSLATIONS,
} from "./spray-engine";
import { GameOption, SeasonWpaLeader, GameWpaData } from "@/types/wpa";
import {
  SituationalData,
  SituationalSplit,
  PitchingSituationalSplit,
  LobSummary,
  BatterLobRecord,
  BvpRecord,
} from "@/types/situational";
import { BattedBall, PitchEvent, StrikeZoneMetrics, SprayPlayerOption } from "@/types/spray";
import { getBullpenAndLineups } from "./bullpen";
import { BullpenAndLineupsData, GameLineup, StarterSlot, TodayLineupStatus } from "@/types/bullpen";
import { ActiveRosterBatter, TangoPlayer } from "@/types/tango-lineup";
import { BattingStats } from "@/types/sports";
import { getKnownPitcherHand } from "./pitcher-hand-service";
import { getBattingStats, getCanonicalPlayedGames, supabase } from "./supabase";
import { normalizePhaseParam, phaseToMlbGameType } from "./phase-service";
import { getVenezuelanDate, getVenezuelanToday } from "./utils";
import {
  ActiveRosterMlbBatter,
  fetchTeamActiveRosterBatters,
  getCaracasAvailableGames,
  fetchScheduleLineupsForGame,
} from "./game-center-service";
import {
  buildTangoPlayerFromBattingStats,
  buildTangoPlayerFromMlbSeasonStats,
  resolvePlayerStats,
  stabilizeTangoPlayer,
} from "./tango-lineup-engine";

const LEONES_TEAM_ID = 695;

// En-memoria cache de feeds para no re-descargar juegos completados
// (En serverless dura mientras el contenedor viva; para juegos Final es inmutable)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const feedCache = new Map<number, any>();

const MONTH_NAMES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

function formatSpanishDate(isoDate?: string): string {
  if (!isoDate || isoDate.length < 10) return "Fecha N/D";
  const parts = isoDate.slice(0, 10).split("-");
  const day = parseInt(parts[2], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const month = MONTH_NAMES[monthIdx] || "";
  const year = parts[0];
  return `${day} ${month} ${year}`;
}

/**
 * Obtiene todos los juegos jugados o en curso de un equipo en la temporada dada
 * combinando Supabase + MLB Stats API de forma canónica.
 */
export async function getTeamPlayedGames(
  season = 2026,
  teamId = LEONES_TEAM_ID,
  phase = "all"
): Promise<GameOption[]> {
  try {
    const rawGames = await getCanonicalPlayedGames(season, {
      phase,
      teamId,
      includeLive: true,
    });

    let effectiveGames = rawGames || [];
    if (effectiveGames.length === 0 && supabase) {
      const { data: sbGames, error } = await supabase
        .from("games")
        .select("id, game_date, season, game_type, status, home_team_id, away_team_id, home_score, away_score")
        .eq("season", season)
        .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
        .in("status", ["Final", "Completed", "Completed Early", "Game Over", "Live", "In Progress"])
        .order("game_date", { ascending: false });

      if (!error && sbGames) {
        effectiveGames = sbGames;
      }
    }

    if (effectiveGames.length === 0) {
      return [];
    }

    const sortedGames = [...effectiveGames].sort((a, b) => {
      const dateA =
        getVenezuelanDate(a.game_date, a.game_datetime) || (a.game_date || "").slice(0, 10);
      const dateB =
        getVenezuelanDate(b.game_date, b.game_datetime) || (b.game_date || "").slice(0, 10);
      if (dateA !== dateB) {
        return dateB.localeCompare(dateA);
      }
      const tsA = a.game_datetime ? new Date(a.game_datetime).getTime() : 0;
      const tsB = b.game_datetime ? new Date(b.game_datetime).getTime() : 0;
      if (tsA !== tsB) {
        return tsB - tsA;
      }
      return Number(b.id) - Number(a.id);
    });

    const games = sortedGames.map((g, idx, arr) => {
      const isHome = Number(g.home_team_id) === teamId;
      const oppId = isHome ? Number(g.away_team_id) : Number(g.home_team_id);
      const oppTeam = getTeam(oppId);
      const teamScore = isHome ? Number(g.home_score ?? 0) : Number(g.away_score ?? 0);
      const oppScore = isHome ? Number(g.away_score ?? 0) : Number(g.home_score ?? 0);
      const won = teamScore > oppScore;
      const effDate = getVenezuelanDate(g.game_date, g.game_datetime) || g.game_date;

      return {
        id: Number(g.id),
        date: formatSpanishDate(effDate),
        opponent: isHome ? `vs ${oppTeam.name}` : `@ ${oppTeam.name}`,
        score: `${teamScore}-${oppScore}`,
        result: (won ? "W" : "L") as "W" | "L",
        gameNumber: arr.length - idx,
      };
    });

    return games;
  } catch (err) {
    console.error(`Fallo obteniendo juegos jugados del equipo ${teamId}:`, err);
    return [];
  }
}

/**
 * Consulta en Supabase todos los juegos jugados o en curso de Leones en la temporada dada.
 */
export async function getLeonesPlayedGames(
  season = 2026,
  phase = "all"
): Promise<GameOption[]> {
  return getTeamPlayedGames(season, LEONES_TEAM_ID, phase);
}

/**
 * Descarga y cachea el feed en vivo oficial de la MLB Stats API para un juego.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchGameLiveFeed(gamePk: number): Promise<any | null> {
  if (feedCache.has(gamePk)) {
    return feedCache.get(gamePk);
  }

  try {
    const res = await fetch(`https://statsapi.mlb.com/api/v1.1/game/${gamePk}/feed/live`, {
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      console.warn(`MLB Stats API error (${res.status}) para juego ${gamePk}`);
      return null;
    }

    const json = await res.json();
    const status = json?.gameData?.status?.detailedState || "";
    // Solo cachear permanentemente si el juego ha finalizado
    if (["Final", "Completed", "Game Over", "Completed Early"].includes(status)) {
      feedCache.set(gamePk, json);
    }
    return json;
  } catch (err) {
    console.warn(`Error al descargar feed de MLB para juego ${gamePk}:`, err);
    return null;
  }
}

/**
 * Descarga en paralelo los feeds de todos los juegos disputados por un equipo en la temporada.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getSeasonLiveFeeds(
  season = 2026,
  teamId = LEONES_TEAM_ID,
  phase = "all"
): Promise<any[]> {
  const games = await getTeamPlayedGames(season, teamId, phase);
  if (!games.length) return [];

  const feeds = await Promise.all(
    games.map(async (g) => {
      const feed = await fetchGameLiveFeed(g.id);
      return feed;
    })
  );

  return feeds.filter(Boolean);
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. DYNAMIC BULLPEN & LINEUPS
// ─────────────────────────────────────────────────────────────────────────────

function buildStarterSlot(
  order: number,
  playerId: number,
  playerName: string,
  position: string
): StarterSlot {
  let badgeColor = "#3b82f6";
  if (order === 4) badgeColor = "#f59e0b";
  else if (order >= 5) badgeColor = "#8b5cf6";

  return {
    order,
    playerId,
    playerName,
    position: position || "DH",
    badgeColor,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapFeedGameStatus(feed: any): {
  status: "Live" | "Final" | "Preview";
  detailedState: string;
} {
  const detailedState = String(feed?.gameData?.status?.detailedState || "Scheduled");
  const abstractState = String(feed?.gameData?.status?.abstractGameState || "Preview");
  const codedState = String(feed?.gameData?.status?.codedGameState || "");

  const isLive =
    ["Live", "In Progress"].includes(abstractState) ||
    detailedState === "In Progress" ||
    codedState === "I";
  const isPreview =
    abstractState === "Preview" ||
    ["Scheduled", "Pre-Game", "Warmup"].includes(detailedState);

  const status: "Live" | "Final" | "Preview" = isLive
    ? "Live"
    : isPreview
    ? "Preview"
    : "Final";
  return { status, detailedState };
}

/**
 * Extrae los 9 titulares reales (orden 1..9) desde `boxTeam`, priorizando los códigos
 * `battingOrder` terminados en `00` (`100..900`) sobre `teamBox.battingOrder` (que MLB API
 * sobrescribe con los sustitutos del final del juego como PH/PR/defensa).
 */
export function extractStartingNineFromBoxTeam(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  teamBox: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  gamePlayersDict: Record<string, any> = {}
): StarterSlot[] {
  const playersDict = teamBox?.players || {};

  const resolveInitialPos = (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pData: any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    gpData: any
  ): string => {
    const allPos: string[] = Array.isArray(pData?.allPositions)
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        pData.allPositions.map((x: any) => String(x?.abbreviation || "")).filter(Boolean)
      : [];
    const firstValidAllPos = allPos.find(
      (abbr) => abbr !== "PH" && abbr !== "PR" && abbr !== "P"
    );
    return (
      firstValidAllPos ||
      pData?.position?.abbreviation ||
      gpData?.primaryPosition?.abbreviation ||
      "DH"
    );
  };

  const hasBoxLineupEntries =
    (Array.isArray(teamBox?.batters) && teamBox.batters.length > 0) ||
    (Array.isArray(teamBox?.battingOrder) && teamBox.battingOrder.length > 0);
  if (!hasBoxLineupEntries) {
    return [];
  }

  // 1. Primaria: jugadores con `battingOrder` exacto de abridor (`100, 200, ..., 900`)
  const slotMap = new Map<number, StarterSlot>();
  for (const [key, rawPlayer] of Object.entries(playersDict)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pData = rawPlayer as any;
    const rawBo = pData?.battingOrder;
    const bo = rawBo !== undefined && rawBo !== null ? parseInt(String(rawBo), 10) : NaN;
    if (!Number.isFinite(bo) || bo < 100 || bo > 900 || bo % 100 !== 0) continue;

    const slot = Math.floor(bo / 100);
    if (slot < 1 || slot > 9 || slotMap.has(slot)) continue;

    const pId = Number(pData?.person?.id || String(key).replace(/^ID/, "") || 0);
    if (!pId) continue;

    const gpData = gamePlayersDict[`ID${pId}`] || {};
    const name = pData?.person?.fullName || gpData?.fullName || "Bateador";
    const pos = resolveInitialPos(pData, gpData);
    slotMap.set(slot, buildStarterSlot(slot, pId, name, pos));
  }

  if (slotMap.size === 9) {
    return Array.from({ length: 9 }, (_, i) => slotMap.get(i + 1)!);
  }

  // 2. Respaldo 1: `boxTeam.battingOrder` (útil en Pre-Juego antes de poblar `players[].battingOrder`)
  const rawOrder: number[] = Array.isArray(teamBox?.battingOrder)
    ? teamBox.battingOrder
    : [];
  if (rawOrder.length >= 9) {
    return rawOrder.slice(0, 9).map((pId: number, idx: number) => {
      const pData = playersDict[`ID${pId}`] || {};
      const gpData = gamePlayersDict[`ID${pId}`] || {};
      const name = pData?.person?.fullName || gpData?.fullName || "Bateador";
      const pos = resolveInitialPos(pData, gpData);
      return buildStarterSlot(idx + 1, Number(pId), name, pos);
    });
  }

  // 3. Respaldo 2: `boxTeam.batters` filtrando lanzadores puros y sustitutos (`bo % 100 !== 0`)
  if (Array.isArray(teamBox?.batters) && teamBox.batters.length > 0) {
    const candidateIds: number[] = (teamBox.batters as number[]).filter((pId) => {
      const p = playersDict[`ID${pId}`];
      if (!p) return false;
      const pos = p.position?.abbreviation;
      const isPitcher =
        pos === "P" ||
        p.position?.type === "Pitcher" ||
        p.position?.code === "1";
      if (!isPitcher) return true;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const allPos = (p.allPositions || []).map((x: any) => x.abbreviation);
      return allPos.includes("DH") || allPos.includes("PH") || Boolean(p.battingOrder);
    });

    candidateIds.sort((a, b) => {
      const boA = playersDict[`ID${a}`]?.battingOrder
        ? parseInt(playersDict[`ID${a}`].battingOrder, 10)
        : 9999;
      const boB = playersDict[`ID${b}`]?.battingOrder
        ? parseInt(playersDict[`ID${b}`].battingOrder, 10)
        : 9999;
      return boA - boB;
    });

    const primaryStarters = candidateIds.filter((pId) => {
      const bo = playersDict[`ID${pId}`]?.battingOrder
        ? parseInt(playersDict[`ID${pId}`].battingOrder, 10)
        : null;
      return bo === null || bo % 100 === 0;
    });

    if (primaryStarters.length >= 9) {
      return primaryStarters.slice(0, 9).map((pId, idx) => {
        const pData = playersDict[`ID${pId}`] || {};
        const gpData = gamePlayersDict[`ID${pId}`] || {};
        const name = pData?.person?.fullName || gpData?.fullName || "Bateador";
        const pos = resolveInitialPos(pData, gpData);
        return buildStarterSlot(idx + 1, Number(pId), name, pos);
      });
    }
  }

  return [];
}

/**
 * Extrae una alineación titular 1-9 desde un `feed/live` (y respaldo de `schedule?hydrate=lineups`).
 */
export function extractTeamGameLineupFromFeed(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  feed: any,
  targetTeamId: number,
  todayVet: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fallbackSchedulePlayers?: any[]
): GameLineup | null {
  if (!feed?.gameData) return null;

  const homeId = Number(feed?.gameData?.teams?.home?.id || 0);
  const awayId = Number(feed?.gameData?.teams?.away?.id || 0);
  if (targetTeamId !== homeId && targetTeamId !== awayId) {
    return null;
  }

  const isHome = homeId === targetTeamId;
  const oppId = isHome ? awayId : homeId;
  const teamInfo = getTeam(targetTeamId);
  const oppInfo = getTeam(oppId);
  const oppTeamObj = isHome ? feed?.gameData?.teams?.away : feed?.gameData?.teams?.home;

  const teamBox = isHome
    ? feed?.liveData?.boxscore?.teams?.home
    : feed?.liveData?.boxscore?.teams?.away;
  const oppBox = isHome
    ? feed?.liveData?.boxscore?.teams?.away
    : feed?.liveData?.boxscore?.teams?.home;

  const playersDict = teamBox?.players || {};
  const gamePlayersDict = feed?.gameData?.players || {};

  let starters: StarterSlot[] = extractStartingNineFromBoxTeam(teamBox, gamePlayersDict);

  // 3. Respaldo 2: `schedule?hydrate=lineups`
  if (
    starters.length < 9 &&
    Array.isArray(fallbackSchedulePlayers) &&
    fallbackSchedulePlayers.length >= 9
  ) {
    const filtered =
      fallbackSchedulePlayers.length > 9
        ? fallbackSchedulePlayers.filter(
            (fp) =>
              fp?.primaryPosition?.abbreviation !== "P" &&
              fp?.primaryPosition?.code !== "1"
          )
        : fallbackSchedulePlayers;

    if (filtered.length >= 9) {
      starters = filtered.slice(0, 9).map((fp, idx) => {
        const pId = Number(fp?.id || 0);
        const pData = playersDict[`ID${pId}`] || {};
        const gpData = gamePlayersDict[`ID${pId}`] || {};
        const name =
          fp?.fullName || pData?.person?.fullName || gpData?.fullName || "Bateador";
        const pos =
          fp?.primaryPosition?.abbreviation ||
          pData?.position?.abbreviation ||
          gpData?.primaryPosition?.abbreviation ||
          "DH";
        return buildStarterSlot(idx + 1, pId, name, pos);
      });
    }
  }

  if (starters.length < 9) {
    return null;
  }

  const gamePk = Number(feed?.gamePk || feed?.gameData?.game?.pk || 0);
  const gameDate = String(
    feed?.gameData?.datetime?.officialDate ||
      feed?.gameData?.datetime?.originalDate ||
      ""
  );
  const { status, detailedState } = mapFeedGameStatus(feed);
  const gameNumber = Number(feed?.gameData?.game?.gameNumber ?? 1);
  const teamScore = Number(
    feed?.liveData?.linescore?.teams?.[isHome ? "home" : "away"]?.runs ??
      teamBox?.teamStats?.batting?.runs ??
      0
  );
  const oppScore = Number(
    feed?.liveData?.linescore?.teams?.[isHome ? "away" : "home"]?.runs ??
      oppBox?.teamStats?.batting?.runs ??
      0
  );

  return {
    gamePk,
    gameDate,
    opp: oppInfo.name || oppTeamObj?.name || "Rival",
    oppLogo: oppInfo.logoUrl,
    isHome,
    leonesScore: teamScore,
    oppScore,
    won: teamScore > oppScore,
    scoreStr: `${teamScore}-${oppScore}`,
    starters,
    status,
    isToday: gameDate === todayVet,
    gameNumber,
    detailedState,
    teamId: targetTeamId,
    teamName: teamInfo.name,
  };
}

interface MlbPlayerFeedMeta {
  batSide?: "R" | "L" | "S";
  seasonBatting?: Record<string, unknown>;
  fullName?: string;
  position?: string;
  playedPositions: Set<string>;
  plateAppearances?: number;
  atBats?: number;
  gamesPlayed?: number;
}

const NON_DEFENSIVE_OR_PITCHER_POS = new Set(["P", "1", "PH", "PR", "", "-", "UTIL", "UT"]);

function addObservedPosition(target: Set<string>, rawPos?: unknown) {
  if (!rawPos) return;
  const parts = String(rawPos).split(/[/,|]/);
  for (const part of parts) {
    const clean = part.trim().toUpperCase();
    if (clean && !NON_DEFENSIVE_OR_PITCHER_POS.has(clean)) {
      target.add(clean);
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function collectMlbPlayerMetaFromFeeds(feeds: Iterable<any>): Map<number, MlbPlayerFeedMeta> {
  const metaMap = new Map<number, MlbPlayerFeedMeta>();

  for (const feed of feeds) {
    if (!feed) continue;
    const gamePlayers = feed?.gameData?.players || {};
    for (const [key, gp] of Object.entries(gamePlayers)) {
      const pId = Number(String(key).replace(/^ID/, ""));
      if (!pId) continue;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const gPlayer = gp as any;
      const rawCode = gPlayer?.batSide?.code;
      const batSide: "R" | "L" | "S" | undefined =
        rawCode === "R" || rawCode === "L" || rawCode === "S" ? rawCode : undefined;
      const existing = metaMap.get(pId) || { playedPositions: new Set<string>() };
      const playedPositions = existing.playedPositions;
      addObservedPosition(playedPositions, gPlayer?.primaryPosition?.abbreviation);

      metaMap.set(pId, {
        ...existing,
        batSide: batSide || existing.batSide,
        fullName: gPlayer?.fullName || existing.fullName,
        position: gPlayer?.primaryPosition?.abbreviation || existing.position,
        playedPositions,
      });
    }

    const teamBoxes = [
      feed?.liveData?.boxscore?.teams?.home,
      feed?.liveData?.boxscore?.teams?.away,
    ];
    for (const box of teamBoxes) {
      const boxPlayers = box?.players || {};
      for (const [key, bp] of Object.entries(boxPlayers)) {
        const pId = Number(String(key).replace(/^ID/, ""));
        if (!pId) continue;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const bPlayer = bp as any;
        const seasonBatting = bPlayer?.seasonStats?.batting;
        const rawCode = bPlayer?.person?.batSide?.code;
        const batSide: "R" | "L" | "S" | undefined =
          rawCode === "R" || rawCode === "L" || rawCode === "S" ? rawCode : undefined;
        const existing = metaMap.get(pId) || { playedPositions: new Set<string>() };
        const playedPositions = existing.playedPositions;

        addObservedPosition(playedPositions, bPlayer?.position?.abbreviation);
        if (Array.isArray(bPlayer?.allPositions)) {
          for (const ap of bPlayer.allPositions) {
            addObservedPosition(playedPositions, ap?.abbreviation);
          }
        }

        const prevAtBats = Number(existing.seasonBatting?.atBats ?? 0);
        const nextAtBats = Number(seasonBatting?.atBats ?? 0);
        const shouldUpdateSeason = Boolean(
          seasonBatting && (!existing.seasonBatting || nextAtBats >= prevAtBats)
        );

        let plateAppearances = existing.plateAppearances;
        let atBats = existing.atBats;
        let gamesPlayed = existing.gamesPlayed;

        if (shouldUpdateSeason && seasonBatting) {
          const ab = Number(seasonBatting.atBats ?? 0);
          const bb = Number(seasonBatting.baseOnBalls ?? 0);
          const hbp = Number(seasonBatting.hitByPitch ?? 0);
          const sf = Number(seasonBatting.sacFlies ?? 0);
          const sh = Number(seasonBatting.sacBunts ?? 0);
          plateAppearances = Number(
            seasonBatting.plateAppearances ?? ab + bb + hbp + sf + sh
          );
          atBats = ab;
          gamesPlayed = Number(seasonBatting.gamesPlayed ?? 0);
        }

        metaMap.set(pId, {
          ...existing,
          batSide: existing.batSide || batSide,
          fullName: existing.fullName || bPlayer?.person?.fullName,
          position: existing.position || bPlayer?.position?.abbreviation,
          playedPositions,
          seasonBatting: shouldUpdateSeason ? seasonBatting : existing.seasonBatting,
          plateAppearances,
          atBats,
          gamesPlayed,
        });
      }
    }
  }

  return metaMap;
}

function buildPlayerStatsMapFromSources(
  supabaseStats: BattingStats[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  feeds: Iterable<any>,
  startersLists: (StarterSlot[] | undefined)[]
): Record<number, TangoPlayer> {
  const mlbMetaMap = collectMlbPlayerMetaFromFeeds(feeds);
  const playerStatsMap: Record<number, TangoPlayer> = {};

  // 1. Fuente primaria: estadísticas reales de temporada en Supabase (`batting_stats`)
  for (const stat of supabaseStats) {
    if (stat.atBats + stat.walks <= 0) continue;
    const meta = mlbMetaMap.get(stat.playerId);
    playerStatsMap[stat.playerId] = buildTangoPlayerFromBattingStats(
      stat,
      meta?.batSide,
      meta?.position
    );
  }

  // 2. Fuente secundaria: `seasonStats.batting` de MLB `feed/live` para refuerzos o recién debutados
  const starterMeta = new Map<number, StarterSlot>();
  for (const list of startersLists) {
    if (!list) continue;
    for (const s of list) {
      if (s.playerId && !starterMeta.has(s.playerId)) {
        starterMeta.set(s.playerId, s);
      }
    }
  }

  for (const [pId, meta] of mlbMetaMap.entries()) {
    if (playerStatsMap[pId] || !meta.seasonBatting) continue;
    const starter = starterMeta.get(pId);
    const tangoPlayer = buildTangoPlayerFromMlbSeasonStats({
      playerId: pId,
      playerName: starter?.playerName || meta.fullName || "Pelotero",
      position: starter?.position || meta.position,
      batSide: meta.batSide,
      seasonBatting: meta.seasonBatting,
    });
    if (tangoPlayer) {
      playerStatsMap[pId] = tangoPlayer;
    }
  }

  return playerStatsMap;
}

/**
 * Construye el pool de bateadores del roster activo cruzando el roster oficial de MLB Stats API
 * (o fallback controlado cuando viene vacío) contra estadísticas reales y elegibilidad multi-posición.
 */
export function buildActiveRosterPool(params: {
  activeRoster: ActiveRosterMlbBatter[];
  supabaseStats: BattingStats[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  feeds: Iterable<any>;
  teamId?: number;
  fallbackPool?: StarterSlot[][];
}): ActiveRosterBatter[] {
  const targetTeamId = params.teamId ?? LEONES_TEAM_ID;
  const feedArray = Array.isArray(params.feeds) ? params.feeds : Array.from(params.feeds);
  const mlbMetaMap = collectMlbPlayerMetaFromFeeds(feedArray);
  const playerStatsMap = buildPlayerStatsMapFromSources(
    params.supabaseStats,
    feedArray,
    params.fallbackPool || []
  );

  const supabaseById = new Map<number, BattingStats>();
  for (const stat of params.supabaseStats) {
    if (stat.playerId && !supabaseById.has(stat.playerId)) {
      supabaseById.set(stat.playerId, stat);
    }
  }

  const baseEntries: ActiveRosterMlbBatter[] = [];
  const seenIds = new Set<number>();

  if (params.activeRoster.length > 0) {
    for (const item of params.activeRoster) {
      if (!item.playerId || seenIds.has(item.playerId)) continue;
      seenIds.add(item.playerId);
      baseEntries.push(item);
    }
  } else {
    const teamMatchedStats =
      targetTeamId > 0
        ? params.supabaseStats.filter((s) => s.teamId === targetTeamId)
        : params.supabaseStats;
    const candidateStats =
      teamMatchedStats.length > 0
        ? teamMatchedStats
        : targetTeamId > 0
        ? params.supabaseStats.filter((s) => s.teamId === 0)
        : params.supabaseStats;

    for (const stat of candidateStats) {
      if (!stat.playerId || seenIds.has(stat.playerId)) continue;
      const meta = mlbMetaMap.get(stat.playerId);
      if (meta?.position === "P" && stat.atBats + stat.walks <= 0) continue;
      seenIds.add(stat.playerId);
      baseEntries.push({
        playerId: stat.playerId,
        fullName: stat.playerName,
        primaryPosition: meta?.position || "UTIL",
        batSide: meta?.batSide,
        rosterStatus: "Activo (Fallback)",
      });
    }

    if (params.fallbackPool) {
      for (const starters of params.fallbackPool) {
        if (!Array.isArray(starters)) continue;
        for (const slot of starters) {
          if (!slot.playerId || seenIds.has(slot.playerId)) continue;
          if (slot.position === "P") continue;
          const meta = mlbMetaMap.get(slot.playerId);
          seenIds.add(slot.playerId);
          baseEntries.push({
            playerId: slot.playerId,
            fullName: slot.playerName,
            primaryPosition: slot.position || meta?.position || "UTIL",
            batSide: meta?.batSide,
            rosterStatus: "Activo (Fallback)",
          });
        }
      }
    }
  }

  const pool: ActiveRosterBatter[] = [];

  for (const entry of baseEntries) {
    const sbStat = supabaseById.get(entry.playerId);
    const meta = mlbMetaMap.get(entry.playerId);
    const resolved = resolvePlayerStats(
      entry.fullName,
      entry.primaryPosition || meta?.position || "UTIL",
      entry.playerId,
      5,
      playerStatsMap
    );

    const sbPa = sbStat
      ? Number(
          sbStat.plateAppearances ??
            sbStat.pa ??
            sbStat.atBats + sbStat.walks + (sbStat.hbp ?? 0) + (sbStat.sf ?? 0) + (sbStat.sh ?? 0)
        )
      : undefined;
    const metaPa = meta?.plateAppearances;
    const plateAppearances =
      sbPa !== undefined && sbPa > 0
        ? sbPa
        : metaPa !== undefined
        ? metaPa
        : sbPa ?? 0;

    const atBats =
      sbStat && sbStat.atBats > 0 ? sbStat.atBats : meta?.atBats ?? sbStat?.atBats ?? 0;
    const gamesPlayed =
      sbStat && sbStat.games > 0 ? sbStat.games : meta?.gamesPlayed ?? sbStat?.games;

    const eligiblePositions: string[] = [];
    const pushPos = (rawPos?: string) => {
      if (!rawPos) return;
      for (const part of String(rawPos).split(/[/,|]/)) {
        const clean = part.trim().toUpperCase();
        if (clean && !NON_DEFENSIVE_OR_PITCHER_POS.has(clean) && !eligiblePositions.includes(clean)) {
          eligiblePositions.push(clean);
        }
      }
    };

    pushPos(entry.primaryPosition);
    if (meta) {
      for (const p of meta.playedPositions) {
        pushPos(p);
      }
      pushPos(meta.position);
    }
    pushPos(resolved.position);

    if (eligiblePositions.length === 0) {
      eligiblePositions.push("DH");
    }

    const displayPosition =
      !NON_DEFENSIVE_OR_PITCHER_POS.has(entry.primaryPosition.toUpperCase())
        ? entry.primaryPosition.toUpperCase()
        : eligiblePositions[0] || resolved.position;

    const adj = stabilizeTangoPlayer({
      ...resolved,
      plateAppearances,
    });

    pool.push({
      ...resolved,
      position: displayPosition,
      bats: entry.batSide || resolved.bats,
      plateAppearances,
      atBats,
      gamesPlayed,
      adjustedWoba: adj.woba,
      adjustedObp: adj.obp,
      adjustedSlg: adj.slg,
      adjustedIso: adj.iso,
      eligiblePositions,
      rosterStatus: entry.rosterStatus,
    });
  }

  pool.sort(
    (a, b) =>
      (b.adjustedWoba ?? b.woba) - (a.adjustedWoba ?? a.woba) ||
      b.woba - a.woba ||
      b.plateAppearances - a.plateAppearances ||
      a.playerId - b.playerId
  );

  return pool;
}

async function resolveFeedLineupForGame(
  gamePk: number,
  targetTeamId: number,
  todayVet: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  feedByGamePk: Map<number, any>,
  fallbackDate?: string
): Promise<GameLineup | null> {
  let feed = feedByGamePk.get(gamePk);
  if (!feed) {
    feed = await fetchGameLiveFeed(gamePk);
    if (feed) {
      feedByGamePk.set(gamePk, feed);
    }
  }

  if (!feed) return null;

  let lineup = extractTeamGameLineupFromFeed(feed, targetTeamId, todayVet);
  if (!lineup) {
    const homeId = Number(feed?.gameData?.teams?.home?.id || 0);
    const awayId = Number(feed?.gameData?.teams?.away?.id || 0);
    if (targetTeamId === homeId || targetTeamId === awayId) {
      const isHome = homeId === targetTeamId;
      const sched = await fetchScheduleLineupsForGame(
        gamePk,
        fallbackDate || feed?.gameData?.datetime?.officialDate || todayVet
      );
      const fallbackPlayers = isHome ? sched.homePlayers : sched.awayPlayers;
      if (fallbackPlayers.length >= 9) {
        lineup = extractTeamGameLineupFromFeed(
          feed,
          targetTeamId,
          todayVet,
          fallbackPlayers
        );
      }
    }
  }

  return lineup;
}

async function resolveTodayAndRequestedLineups(
  season: number,
  targetTeamId: number,
  targetGamePk?: number,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  existingFeeds: any[] = [],
  prefetchedAvailableGames?: Awaited<ReturnType<typeof getCaracasAvailableGames>>
): Promise<{
  todayLineup: GameLineup | null;
  todayLineupStatus: TodayLineupStatus;
  requestedLineup: GameLineup | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  allFeeds: any[];
}> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const feedByGamePk = new Map<number, any>();
  for (const f of existingFeeds) {
    const pk = Number(f?.gamePk || f?.gameData?.game?.pk || 0);
    if (pk) feedByGamePk.set(pk, f);
  }

  const todayVet = getVenezuelanToday().dateString;
  const availableGames =
    prefetchedAvailableGames ?? (await getCaracasAvailableGames(season));
  const todaysGames = availableGames.filter((g) => g.date === todayVet);

  let todayLineup: GameLineup | null = null;
  let todayLineupStatus: TodayLineupStatus;

  if (todaysGames.length === 0) {
    todayLineupStatus = {
      hasGameToday: false,
      isPublished: false,
      message: "Sin juego programado para hoy — mostrando alineación más frecuente",
    };
  } else {
    // `todaysGames` ya viene ordenado con `isLive` primero y luego `gameNumber DESC`
    for (const g of todaysGames) {
      const candidate = await resolveFeedLineupForGame(
        g.gamePk,
        LEONES_TEAM_ID,
        todayVet,
        feedByGamePk,
        g.date
      );
      if (candidate && candidate.starters.length >= 9) {
        todayLineup = {
          ...candidate,
          gameNumber: g.gameNumber ?? candidate.gameNumber,
        };
        break;
      }
    }

    if (todayLineup) {
      const statusText =
        todayLineup.status === "Live"
          ? "En Vivo"
          : todayLineup.status === "Final"
          ? "Final"
          : "Pre-Juego";
      const matchedAvail = todaysGames.find((g) => g.gamePk === todayLineup?.gamePk);
      todayLineupStatus = {
        hasGameToday: true,
        isPublished: true,
        gamePk: todayLineup.gamePk,
        gameDate: todayLineup.gameDate,
        opponent: matchedAvail?.opponent || todayLineup.opp,
        status: todayLineup.status,
        detailedState: todayLineup.detailedState,
        gameNumber: todayLineup.gameNumber,
        message: `Lineup oficial de hoy publicado (${statusText})`,
      };
    } else {
      const primary = todaysGames[0];
      const primaryStatus: "Live" | "Final" | "Preview" = primary.isLive
        ? "Live"
        : ["Final", "Completed", "Game Over", "Completed Early"].includes(
            primary.status
          )
        ? "Final"
        : "Preview";
      todayLineupStatus = {
        hasGameToday: true,
        isPublished: false,
        gamePk: primary.gamePk,
        gameDate: primary.date,
        opponent: primary.opponent,
        status: primaryStatus,
        detailedState: primary.status,
        gameNumber: primary.gameNumber,
        message: `Lineup de hoy aún no publicado (${primary.opponent}) — mostrando alineación más frecuente`,
      };
    }
  }

  let requestedLineup: GameLineup | null = null;
  if (targetGamePk) {
    if (
      todayLineup &&
      todayLineup.gamePk === targetGamePk &&
      targetTeamId === LEONES_TEAM_ID
    ) {
      requestedLineup = todayLineup;
    } else {
      requestedLineup = await resolveFeedLineupForGame(
        targetGamePk,
        targetTeamId,
        todayVet,
        feedByGamePk
      );
    }
  }

  return {
    todayLineup,
    todayLineupStatus,
    requestedLineup,
    allFeeds: Array.from(feedByGamePk.values()),
  };
}

/**
 * Resuelve únicamente el mapa de estadísticas de temporada desde Supabase para temporadas históricas.
 */
export async function getHistoricalPlayerStatsMap(
  season: number
): Promise<Record<number, TangoPlayer>> {
  const supabaseStats = await getBattingStats(season, "R", "all", 400, 0).catch(
    () => [] as BattingStats[]
  );
  return buildPlayerStatsMapFromSources(supabaseStats, [], []);
}

/**
 * Resuelve únicamente el lineup de un `gamePk` puntual y su `playerStatsMap`
 * (útil cuando `season < activeSeason` usa snapshots JSON históricos).
 */
export async function getRequestedGameLineupAndStats(
  gamePk: number,
  season: number,
  teamId = LEONES_TEAM_ID
): Promise<{
  requestedLineup: GameLineup | null;
  playerStatsMap: Record<number, TangoPlayer>;
}> {
  const todayVet = getVenezuelanToday().dateString;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const feedByGamePk = new Map<number, any>();

  const [requestedLineup, supabaseStats] = await Promise.all([
    resolveFeedLineupForGame(gamePk, teamId, todayVet, feedByGamePk),
    getBattingStats(season, "R", "all", 400, 0).catch(() => [] as BattingStats[]),
  ]);

  const playerStatsMap = buildPlayerStatsMapFromSources(
    supabaseStats,
    feedByGamePk.values(),
    [requestedLineup?.starters]
  );

  return { requestedLineup, playerStatsMap };
}

/**
 * Extrae el inning de entrada real de cada lanzador desde `liveData.plays.allPlays`
 * escaneando los medios innings defensivos del equipo objetivo.
 */
export function extractRelieverEntryInnings(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  feed: any,
  targetTeamId: number
): Map<number, number> {
  const entryInnings = new Map<number, number>();
  const homeId = Number(feed?.gameData?.teams?.home?.id || 0);
  const awayId = Number(feed?.gameData?.teams?.away?.id || 0);
  if (targetTeamId !== homeId && targetTeamId !== awayId) {
    return entryInnings;
  }

  const defensiveHalf = targetTeamId === homeId ? "top" : "bottom";
  const plays = feed?.liveData?.plays?.allPlays;
  if (!Array.isArray(plays)) return entryInnings;

  for (const play of plays) {
    if (play?.about?.halfInning !== defensiveHalf) continue;
    const pitcherId = Number(play?.matchup?.pitcher?.id || 0);
    const inning = Number(play?.about?.inning || 0);
    if (pitcherId > 0 && inning > 0 && !entryInnings.has(pitcherId)) {
      entryInnings.set(pitcherId, inning);
    }
  }

  return entryInnings;
}

export async function getDynamicBullpenAndLineups(
  season = 2026,
  options?: { targetGamePk?: number; teamId?: number; phase?: string }
): Promise<BullpenAndLineupsData> {
  const targetTeamId = options?.teamId || LEONES_TEAM_ID;
  const targetGamePk = options?.targetGamePk;
  const targetTeamInfo = getTeam(targetTeamId);
  const rawPhase = options?.phase || "all";
  const mlbGameType =
    rawPhase === "all"
      ? "all"
      : phaseToMlbGameType(normalizePhaseParam(rawPhase));

  const [feeds, availableGames, supabaseStats, activeRoster] = await Promise.all([
    getSeasonLiveFeeds(season, targetTeamId, rawPhase),
    getCaracasAvailableGames(season),
    getBattingStats(season, mlbGameType, "all", 400, 0).catch(() => [] as BattingStats[]),
    fetchTeamActiveRosterBatters(targetTeamId, season).catch(() => [] as ActiveRosterMlbBatter[]),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bpRecords: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const luRecords: any[] = [];

  for (const feed of feeds) {
    const gamePk = feed?.gamePk || feed?.gameData?.game?.pk;
    const gameDate = feed?.gameData?.datetime?.officialDate || feed?.gameData?.datetime?.originalDate || "";
    const homeId = Number(feed?.gameData?.teams?.home?.id || 0);
    const awayId = Number(feed?.gameData?.teams?.away?.id || 0);
    if (targetTeamId !== homeId && targetTeamId !== awayId) continue;

    const isHome = homeId === targetTeamId;
    const oppTeamObj = isHome ? feed?.gameData?.teams?.away : feed?.gameData?.teams?.home;
    const oppTeamId = Number(oppTeamObj?.id || 0);
    const oppInfo = getTeam(oppTeamId);
    const oppTeamName = oppTeamObj?.name || (oppTeamId > 0 ? oppInfo.name : "Rival");
    const oppTeamAbbr = oppTeamObj?.abbreviation || (oppTeamId > 0 ? oppInfo.abbreviation : "RIV");

    const box = feed?.liveData?.boxscore;
    const teamBox = isHome ? box?.teams?.home : box?.teams?.away;
    const oppBox = isHome ? box?.teams?.away : box?.teams?.home;

    const teamScore = Number(
      teamBox?.teamStats?.batting?.runs ??
        feed?.liveData?.linescore?.teams?.[isHome ? "home" : "away"]?.runs ??
        0
    );
    const oppScore = Number(
      oppBox?.teamStats?.batting?.runs ??
        feed?.liveData?.linescore?.teams?.[isHome ? "away" : "home"]?.runs ??
        0
    );
    const teamWon = teamScore > oppScore;

    // 1. Extraer Bullpen (Relevistas con IR / IRS)
    const pitchersList: number[] = Array.isArray(teamBox?.pitchers) ? teamBox.pitchers : [];
    const playersDict = teamBox?.players || {};
    const entryInnings = extractRelieverEntryInnings(feed, targetTeamId);

    pitchersList.forEach((pId: number) => {
      const pData = playersDict[`ID${pId}`];
      const stats = pData?.stats?.pitching;
      if (!stats) return;

      const isStarter = pitchersList[0] === pId || Number(stats.gamesStarted ?? 0) > 0;
      const ir = Math.max(0, Number(stats.inheritedRunners ?? 0) || 0);
      const irs = Math.max(0, Number(stats.inheritedRunnersScored ?? 0) || 0);

      // Registrar únicamente relevistas con corredores heredados (paridad con snapshots históricos)
      if (!isStarter && (ir > 0 || irs > 0)) {
        bpRecords.push({
          team_id: targetTeamId,
          game_pk: gamePk,
          game_id: gamePk,
          game_date: gameDate,
          opposing_team: oppTeamName,
          pitcher_id: pId,
          pitcher_name: pData?.person?.fullName || "Relevista",
          inning: entryInnings.get(pId) ?? 1,
          inherited_runners: ir,
          inherited_scored: irs,
        });
      }
    });

    // 2. Extraer Lineup Titular real (Orden 1-9, preservando abridores `bo % 100 === 0` frente a sustitutos)
    const startingSlots = extractStartingNineFromBoxTeam(
      teamBox,
      feed?.gameData?.players || {}
    );
    if (startingSlots.length >= 9) {
      const starters = startingSlots.map((slot) => ({
        order: slot.order,
        player_id: slot.playerId,
        player_name: slot.playerName,
        position: slot.position,
      }));

      luRecords.push({
        team_id: targetTeamId,
        game_pk: gamePk,
        game_id: gamePk,
        season,
        game_date: gameDate,
        opponent_id: oppTeamId,
        home_team: isHome ? targetTeamInfo.name : oppTeamName,
        away_team: isHome ? oppTeamName : targetTeamInfo.name,
        opposing_team: oppTeamName,
        is_home: isHome,
        leones_score: teamScore,
        opposing_score: oppScore,
        leones_won: teamWon,
        score_str: `${teamScore}-${oppScore}`,
        full_score_str: isHome
          ? `${targetTeamInfo.abbreviation} ${teamScore} - ${oppScore} ${oppTeamAbbr}`
          : `${oppTeamAbbr} ${oppScore} - ${teamScore} ${targetTeamInfo.abbreviation}`,
        starters,
      });
    }
  }

  const baseData =
    feeds.length > 0
      ? getBullpenAndLineups(season, targetTeamId, {
          bullpen_records: bpRecords,
          lineup_records: luRecords,
        })
      : season >= 2026
      ? getBullpenAndLineups(season, targetTeamId, {
          bullpen_records: [],
          lineup_records: [],
        })
      : getBullpenAndLineups(season, targetTeamId);

  const { todayLineup, todayLineupStatus, requestedLineup, allFeeds } =
    await resolveTodayAndRequestedLineups(
      season,
      targetTeamId,
      targetGamePk,
      feeds,
      availableGames
    );

  const starterLists = [
    todayLineup?.starters,
    requestedLineup?.starters,
    ...baseData.lineups.gameLineups.map((g) => g.starters),
    ...baseData.lineups.topFrequentLineups.map((t) => t.starters),
  ];

  const playerStatsMap = buildPlayerStatsMapFromSources(supabaseStats, allFeeds, starterLists);

  const activeRosterPool = buildActiveRosterPool({
    activeRoster,
    supabaseStats,
    feeds: allFeeds,
    teamId: targetTeamId,
    fallbackPool: starterLists.filter((s): s is StarterSlot[] => Array.isArray(s) && s.length > 0),
  });

  return {
    ...baseData,
    lineups: {
      ...baseData.lineups,
      todayLineup,
      todayLineupStatus,
      requestedLineup,
      playerStatsMap,
      activeRosterPool,
    },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. DYNAMIC SITUATIONAL SPLITS & LOB TRACKER
// ─────────────────────────────────────────────────────────────────────────────

interface SplitBucket {
  pa: number;
  ab: number;
  h: number;
  doubles: number;
  triples: number;
  hr: number;
  bb: number;
  so: number;
  rbi: number;
  hbp: number;
  sf: number;
  gidp: number;
}

function emptyBucket(): SplitBucket {
  return { pa: 0, ab: 0, h: 0, doubles: 0, triples: 0, hr: 0, bb: 0, so: 0, rbi: 0, hbp: 0, sf: 0, gidp: 0 };
}

const NON_PA_EVENT_RE =
  /^(caught_stealing|pickoff|stolen_base|wild_pitch|passed_ball|balk|other_out|runner_double_play|defensive_indiff|game_advisory)/;

const MID_PA_RUNNER_EVENT_RE =
  /^(stolen_base|wild_pitch|passed_ball|balk|defensive_indiff|caught_stealing|pickoff)/;

function recordPlayInBucket(bucket: SplitBucket, event: string, eventType: string, rbi: number) {
  bucket.pa += 1;
  const isBB = eventType === "walk" || eventType === "intent_walk" || event.includes("Walk");
  const isHBP = eventType === "hit_by_pitch" || event.includes("Hit By Pitch");
  const isSF = eventType === "sac_fly" || eventType === "sac_fly_double_play" || event.includes("Sac Fly");
  const isSH = eventType === "sac_bunt" || eventType === "sac_bunt_double_play" || event.includes("Sac Bunt");
  const isCI = eventType === "catcher_interf" || event.includes("Catcher Interference");
  const isHit =
    ["single", "double", "triple", "home_run"].includes(eventType) ||
    ["Single", "Double", "Triple", "Home Run"].includes(event);

  if (!isBB && !isHBP && !isSF && !isSH && !isCI) {
    bucket.ab += 1;
  }
  if (isHit) bucket.h += 1;
  if (eventType === "double" || event === "Double") bucket.doubles += 1;
  if (eventType === "triple" || event === "Triple") bucket.triples += 1;
  if (eventType === "home_run" || event === "Home Run") bucket.hr += 1;
  if (isBB) bucket.bb += 1;
  if (eventType.startsWith("strikeout") || event.includes("Strikeout")) bucket.so += 1;
  if (isHBP) bucket.hbp += 1;
  if (isSF) bucket.sf += 1;
  const isGidp =
    eventType === "grounded_into_double_play" ||
    event === "Grounded Into Double Play" ||
    event.toLowerCase().includes("into double play");
  if (isGidp) bucket.gidp += 1;
  bucket.rbi += rbi;
}

interface PitchingBucket {
  pa: number;
  ab: number;
  h: number;
  doubles: number;
  triples: number;
  hr: number;
  bb: number;
  so: number;
  er: number;
  outs: number;
  gidp: number;
}

function emptyPitchingBucket(): PitchingBucket {
  return { pa: 0, ab: 0, h: 0, doubles: 0, triples: 0, hr: 0, bb: 0, so: 0, er: 0, outs: 0, gidp: 0 };
}

function recordPitchingPlayInBucket(
  bucket: PitchingBucket,
  event: string,
  eventType: string,
  outsMade: number,
  rbi: number
) {
  bucket.pa += 1;
  const isBB = eventType === "walk" || eventType === "intent_walk" || event.includes("Walk");
  const isHBP = eventType === "hit_by_pitch" || event.includes("Hit By Pitch");
  const isSF = eventType === "sac_fly" || eventType === "sac_fly_double_play" || event.includes("Sac Fly");
  const isSH = eventType === "sac_bunt" || eventType === "sac_bunt_double_play" || event.includes("Sac Bunt");
  const isCI = eventType === "catcher_interf" || event.includes("Catcher Interference");
  const isHit =
    ["single", "double", "triple", "home_run"].includes(eventType) ||
    ["Single", "Double", "Triple", "Home Run"].includes(event);

  if (!isBB && !isHBP && !isSF && !isSH && !isCI) {
    bucket.ab += 1;
  }
  if (isHit) bucket.h += 1;
  if (eventType === "double" || event === "Double") bucket.doubles += 1;
  if (eventType === "triple" || event === "Triple") bucket.triples += 1;
  if (eventType === "home_run" || event === "Home Run") {
    bucket.hr += 1;
    bucket.er += Math.max(1, rbi);
  } else if (rbi > 0) {
    bucket.er += rbi;
  }
  if (isBB) bucket.bb += 1;
  if (eventType.startsWith("strikeout") || event.includes("Strikeout")) bucket.so += 1;
  const isGidp =
    eventType === "grounded_into_double_play" ||
    event === "Grounded Into Double Play" ||
    event.toLowerCase().includes("into double play");
  if (isGidp) bucket.gidp += 1;
  bucket.outs += outsMade;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolvePostRunnerId(postBaseObj: any, fallbackSentinel: number): number | null {
  if (!postBaseObj) return null;
  if (typeof postBaseObj === "object" && postBaseObj.id !== undefined && postBaseObj.id !== null) {
    return Number(postBaseObj.id);
  }
  return fallbackSentinel;
}

/**
 * Máquina de estados por media entrada que calcula Splits Situacionales (Bateo y Pitcheo),
 * LOB Tracker (3er Out LOB, RISP LOB Terminar, RISP LOB Dentro) y BvP desde feeds oficiales MLB.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function computeSituationalDataFromFeeds(feeds: any[]): SituationalData {
  const buckets: Record<string, SplitBucket> = {
    total: emptyBucket(),
    bases_limpias: emptyBucket(),
    hombres_base: emptyBucket(),
    risp: emptyBucket(),
    risp_2outs: emptyBucket(),
    bases_llenas: emptyBucket(),
    rhp: emptyBucket(),
    lhp: emptyBucket(),
    early: emptyBucket(),
    mid: emptyBucket(),
    late: emptyBucket(),
  };

  const pitchBuckets: Record<string, PitchingBucket> = {
    total: emptyPitchingBucket(),
    bases_limpias: emptyPitchingBucket(),
    hombres_base: emptyPitchingBucket(),
    risp: emptyPitchingBucket(),
    risp_2outs: emptyPitchingBucket(),
    bases_llenas: emptyPitchingBucket(),
    vs_rhb: emptyPitchingBucket(),
    vs_lhb: emptyPitchingBucket(),
    early: emptyPitchingBucket(),
    mid: emptyPitchingBucket(),
    late: emptyPitchingBucket(),
  };

  let totalLobEnding = 0;
  let totalRispLobEnding = 0;
  let totalRispLobMid = 0;

  const batterLobMap: Record<
    number,
    {
      name: string;
      pa: number;
      paRisp: number;
      hRisp: number;
      abRisp: number;
      rbi: number;
      gidp: number;
      lobEnding: number;
      rispLobEnding: number;
      rispLobMid: number;
    }
  > = {};

  const bvpMap: Record<
    number,
    {
      name: string;
      oppTeam: string;
      bucket: SplitBucket;
    }
  > = {};

  for (const feed of feeds) {
    const isHome = feed?.gameData?.teams?.home?.id === LEONES_TEAM_ID;
    const oppTeamName = isHome
      ? feed?.gameData?.teams?.away?.name || "Rival"
      : feed?.gameData?.teams?.home?.name || "Rival";
    const plays = feed?.liveData?.plays?.allPlays || [];

    let currentHalfKey = "";
    let outsBefore = 0;
    let runnerOn1b: number | null = null;
    let runnerOn2b: number | null = null;
    let runnerOn3b: number | null = null;
    let halfPlayIdx = 0;

    for (const play of plays) {
      const inn = Number(play.about?.inning || 1);
      const halfInning = String(play.about?.halfInning || "top");
      const isBottom = halfInning === "bottom";
      const leonesBatting = isHome ? isBottom : !isBottom;
      const halfKey = `${inn}-${halfInning}`;

      if (halfKey !== currentHalfKey) {
        currentHalfKey = halfKey;
        outsBefore = 0;
        runnerOn1b = null;
        runnerOn2b = null;
        runnerOn3b = null;
        halfPlayIdx = 0;
      }

      // Sembrar corredor automático de extrainning (o juego reanudado) al iniciar media entrada
      if (halfPlayIdx === 0 && outsBefore === 0 && Array.isArray(play.runners)) {
        for (const r of play.runners) {
          const rid = Number(r?.details?.runner?.id || 0);
          const orig = r?.movement?.originBase;
          if (orig === "1B" && runnerOn1b === null) runnerOn1b = rid || -1;
          else if (orig === "2B" && runnerOn2b === null) runnerOn2b = rid || -2;
          else if (orig === "3B" && runnerOn3b === null) runnerOn3b = rid || -3;
        }
      }
      halfPlayIdx += 1;

      const event = String(play.result?.event || "Out");
      const eventType = String(play.result?.eventType || "");
      const isNonPaPlay = NON_PA_EVENT_RE.test(eventType);

      // Fase 1: Aplicar movimientos intermedios previos a la decisión del turno (SB, WP, PB, Balk, CS, PO)
      if (!isNonPaPlay && Array.isArray(play.runners)) {
        for (const r of play.runners) {
          const rEvType = String(r?.details?.eventType || "");
          if (!MID_PA_RUNNER_EVENT_RE.test(rEvType)) continue;
          const rid = Number(r?.details?.runner?.id || 0);
          const orig = r?.movement?.originBase;

          if (runnerOn1b === rid || (runnerOn1b === -1 && orig === "1B")) runnerOn1b = null;
          if (runnerOn2b === rid || (runnerOn2b === -2 && orig === "2B")) runnerOn2b = null;
          if (runnerOn3b === rid || (runnerOn3b === -3 && orig === "3B")) runnerOn3b = null;

          if (r?.movement?.isOut) {
            outsBefore = Math.min(3, outsBefore + 1);
          } else if (r?.movement?.end === "1B") {
            runnerOn1b = rid || -1;
          } else if (r?.movement?.end === "2B") {
            runnerOn2b = rid || -2;
          } else if (r?.movement?.end === "3B") {
            runnerOn3b = rid || -3;
          }
        }
      }

      const outsAtDecision = outsBefore;
      const on1b = runnerOn1b !== null;
      const on2b = runnerOn2b !== null;
      const on3b = runnerOn3b !== null;
      const isRisp = on2b || on3b;
      const isLoaded = on1b && on2b && on3b;
      const isBasesEmpty = !on1b && !on2b && !on3b;

      const outsAfter =
        typeof play.count?.outs === "number"
          ? Math.min(3, Math.max(0, Number(play.count.outs)))
          : outsAtDecision;
      const outsMadeOnPlay = Math.max(0, outsAfter - outsAtDecision);

      const matchup = play.matchup || {};

      // Fase 2: Rastrear destino final de corredores activos durante el desenlace de la jugada
      const activeBases = new Map<number, "1B" | "2B" | "3B">();
      if (runnerOn1b !== null) activeBases.set(runnerOn1b, "1B");
      if (runnerOn2b !== null) activeBases.set(runnerOn2b, "2B");
      if (runnerOn3b !== null) activeBases.set(runnerOn3b, "3B");

      if (Array.isArray(play.runners) && play.runners.length > 0) {
        for (const r of play.runners) {
          const rEvType = String(r?.details?.eventType || "");
          if (!isNonPaPlay && MID_PA_RUNNER_EVENT_RE.test(rEvType)) continue;
          const rid = Number(r?.details?.runner?.id || 0);
          const orig = r?.movement?.originBase;

          if (!activeBases.has(rid)) {
            if (orig === "1B" && activeBases.has(-1)) activeBases.delete(-1);
            if (orig === "2B" && activeBases.has(-2)) activeBases.delete(-2);
            if (orig === "3B" && activeBases.has(-3)) activeBases.delete(-3);
          }

          if (r?.movement?.isOut) {
            activeBases.delete(rid);
          } else if (r?.movement?.end === "score") {
            activeBases.delete(rid);
          } else if (
            r?.movement?.end === "1B" ||
            r?.movement?.end === "2B" ||
            r?.movement?.end === "3B"
          ) {
            const endBase = r.movement.end as "1B" | "2B" | "3B";
            const key = rid || (endBase === "1B" ? -1 : endBase === "2B" ? -2 : -3);
            activeBases.set(key, endBase);
          }
        }
      } else if (
        outsAfter < 3 &&
        ("postOnFirst" in matchup || "postOnSecond" in matchup || "postOnThird" in matchup)
      ) {
        activeBases.clear();
        const p1 = resolvePostRunnerId(matchup.postOnFirst, -1);
        const p2 = resolvePostRunnerId(matchup.postOnSecond, -2);
        const p3 = resolvePostRunnerId(matchup.postOnThird, -3);
        if (p1 !== null) activeBases.set(p1, "1B");
        if (p2 !== null) activeBases.set(p2, "2B");
        if (p3 !== null) activeBases.set(p3, "3B");
      }

      if (leonesBatting) {
        const batterId = Number(matchup.batter?.id || 0);
        const batterName = matchup.batter?.fullName || "Bateador";
        const pitcherId = Number(matchup.pitcher?.id || 0);
        const pitcherName = matchup.pitcher?.fullName || "Lanzador";
        const handCode = matchup.pitchHand?.code || matchup.pitcherHand?.code;
        const isLeftHanded =
          handCode === "L" || (!handCode && getKnownPitcherHand(pitcherId) === "L");
        const throwsRhp = !isLeftHanded;

        let endRunners = 0;
        let endRispRunners = 0;
        if (outsAfter === 3) {
          for (const [, base] of activeBases.entries()) {
            endRunners += 1;
            if (base === "2B" || base === "3B") endRispRunners += 1;
          }
        }

        if (isNonPaPlay) {
          if (outsAfter === 3) {
            totalLobEnding += endRunners;
            totalRispLobEnding += endRispRunners;
          }
        } else {
          const rbi = Number(play.result?.rbi || 0);
          const isBB = eventType === "walk" || eventType === "intent_walk" || event.includes("Walk");
          const isHBP = eventType === "hit_by_pitch" || event.includes("Hit By Pitch");
          const isSac =
            eventType.startsWith("sac_") || event.includes("Sac Fly") || event.includes("Sac Bunt");
          const isCI = eventType === "catcher_interf" || event.includes("Catcher Interference");
          const isAb = !isBB && !isHBP && !isSac && !isCI;
          const isHit =
            ["single", "double", "triple", "home_run"].includes(eventType) ||
            ["Single", "Double", "Triple", "Home Run"].includes(event);

          // Categorizar en buckets ofensivos usando el estado REAL previo a la decisión del turno
          recordPlayInBucket(buckets.total, event, eventType, rbi);
          if (isBasesEmpty) recordPlayInBucket(buckets.bases_limpias, event, eventType, rbi);
          else recordPlayInBucket(buckets.hombres_base, event, eventType, rbi);

          if (isRisp) {
            recordPlayInBucket(buckets.risp, event, eventType, rbi);
            if (outsAtDecision === 2) recordPlayInBucket(buckets.risp_2outs, event, eventType, rbi);
          }
          if (isLoaded) recordPlayInBucket(buckets.bases_llenas, event, eventType, rbi);

          if (throwsRhp) recordPlayInBucket(buckets.rhp, event, eventType, rbi);
          else recordPlayInBucket(buckets.lhp, event, eventType, rbi);

          if (inn <= 3) recordPlayInBucket(buckets.early, event, eventType, rbi);
          else if (inn <= 6) recordPlayInBucket(buckets.mid, event, eventType, rbi);
          else recordPlayInBucket(buckets.late, event, eventType, rbi);

          // BVP (Batter vs Pitcher rival)
          if (pitcherId) {
            if (!bvpMap[pitcherId]) {
              bvpMap[pitcherId] = { name: pitcherName, oppTeam: oppTeamName, bucket: emptyBucket() };
            }
            recordPlayInBucket(bvpMap[pitcherId].bucket, event, eventType, rbi);
          }

          // LOB Tracker por bateador
          if (batterId) {
            if (!batterLobMap[batterId]) {
              batterLobMap[batterId] = {
                name: batterName,
                pa: 0,
                paRisp: 0,
                hRisp: 0,
                abRisp: 0,
                rbi: 0,
                gidp: 0,
                lobEnding: 0,
                rispLobEnding: 0,
                rispLobMid: 0,
              };
            }
            const bRec = batterLobMap[batterId];
            bRec.pa += 1;
            bRec.rbi += rbi;
            const isGidpPlay =
              eventType === "grounded_into_double_play" ||
              event === "Grounded Into Double Play" ||
              event.toLowerCase().includes("into double play");
            if (isGidpPlay) {
              bRec.gidp += 1;
            }
            if (isRisp) {
              bRec.paRisp += 1;
              if (isAb) bRec.abRisp += 1;
              if (isHit) bRec.hRisp += 1;
            }

            if (outsAfter === 3) {
              bRec.lobEnding += endRunners;
              bRec.rispLobEnding += endRispRunners;
              totalLobEnding += endRunners;
              totalRispLobEnding += endRispRunners;
            } else if (outsMadeOnPlay > 0) {
              const isPureSacrifice =
                eventType === "sac_fly" ||
                eventType === "sac_bunt" ||
                event === "Sac Fly" ||
                event === "Sac Bunt";
              if (!isPureSacrifice) {
                let midRispRunners = 0;
                for (const [rid, base] of activeBases.entries()) {
                  if (rid !== batterId && (base === "2B" || base === "3B")) {
                    midRispRunners += 1;
                  }
                }
                bRec.rispLobMid += midRispRunners;
                totalRispLobMid += midRispRunners;
              }
            }
          }
        }
      } else {
        // Pitcheo de Leones del Caracas
        const rivalBatterHand = matchup.batSide?.code || "R";
        const isVsLhb = rivalBatterHand === "L";
        const rbi = Number(play.result?.rbi || 0);

        if (isNonPaPlay) {
          if (outsMadeOnPlay > 0) {
            pitchBuckets.total.outs += outsMadeOnPlay;
            if (isBasesEmpty) pitchBuckets.bases_limpias.outs += outsMadeOnPlay;
            else pitchBuckets.hombres_base.outs += outsMadeOnPlay;
            if (isRisp) {
              pitchBuckets.risp.outs += outsMadeOnPlay;
              if (outsAtDecision === 2) pitchBuckets.risp_2outs.outs += outsMadeOnPlay;
            }
            if (isLoaded) pitchBuckets.bases_llenas.outs += outsMadeOnPlay;
            if (isVsLhb) pitchBuckets.vs_lhb.outs += outsMadeOnPlay;
            else pitchBuckets.vs_rhb.outs += outsMadeOnPlay;
            if (inn <= 3) pitchBuckets.early.outs += outsMadeOnPlay;
            else if (inn <= 6) pitchBuckets.mid.outs += outsMadeOnPlay;
            else pitchBuckets.late.outs += outsMadeOnPlay;
          }
        } else {
          recordPitchingPlayInBucket(pitchBuckets.total, event, eventType, outsMadeOnPlay, rbi);
          if (isBasesEmpty) {
            recordPitchingPlayInBucket(
              pitchBuckets.bases_limpias,
              event,
              eventType,
              outsMadeOnPlay,
              rbi
            );
          } else {
            recordPitchingPlayInBucket(
              pitchBuckets.hombres_base,
              event,
              eventType,
              outsMadeOnPlay,
              rbi
            );
          }

          if (isRisp) {
            recordPitchingPlayInBucket(pitchBuckets.risp, event, eventType, outsMadeOnPlay, rbi);
            if (outsAtDecision === 2) {
              recordPitchingPlayInBucket(
                pitchBuckets.risp_2outs,
                event,
                eventType,
                outsMadeOnPlay,
                rbi
              );
            }
          }
          if (isLoaded) {
            recordPitchingPlayInBucket(
              pitchBuckets.bases_llenas,
              event,
              eventType,
              outsMadeOnPlay,
              rbi
            );
          }

          if (isVsLhb) {
            recordPitchingPlayInBucket(pitchBuckets.vs_lhb, event, eventType, outsMadeOnPlay, rbi);
          } else {
            recordPitchingPlayInBucket(pitchBuckets.vs_rhb, event, eventType, outsMadeOnPlay, rbi);
          }

          if (inn <= 3) {
            recordPitchingPlayInBucket(pitchBuckets.early, event, eventType, outsMadeOnPlay, rbi);
          } else if (inn <= 6) {
            recordPitchingPlayInBucket(pitchBuckets.mid, event, eventType, outsMadeOnPlay, rbi);
          } else {
            recordPitchingPlayInBucket(pitchBuckets.late, event, eventType, outsMadeOnPlay, rbi);
          }
        }
      }

      // Avanzar estado hacia la siguiente jugada de la misma media entrada
      if (outsAfter < 3) {
        const hasAuthoritativePost =
          "splits" in matchup ||
          Boolean(matchup.postOnFirst || matchup.postOnSecond || matchup.postOnThird) ||
          activeBases.size === 0;

        if (hasAuthoritativePost) {
          runnerOn1b = resolvePostRunnerId(matchup.postOnFirst, -1);
          runnerOn2b = resolvePostRunnerId(matchup.postOnSecond, -2);
          runnerOn3b = resolvePostRunnerId(matchup.postOnThird, -3);
        } else {
          runnerOn1b = null;
          runnerOn2b = null;
          runnerOn3b = null;
          for (const [rid, base] of activeBases.entries()) {
            if (base === "1B") runnerOn1b = rid;
            else if (base === "2B") runnerOn2b = rid;
            else if (base === "3B") runnerOn3b = rid;
          }
        }
      } else {
        runnerOn1b = null;
        runnerOn2b = null;
        runnerOn3b = null;
      }
      outsBefore = outsAfter;
    }
  }

  // Armar splits array
  const createSplit = (name: string, badge: string, b: SplitBucket): SituationalSplit => {
    return {
      situacion: name,
      badge,
      ...calculateSlashLine(b.pa, b.ab, b.h, b.doubles, b.triples, b.hr, b.bb, b.so, b.rbi, b.hbp, b.sf, b.gidp),
    };
  };

  const splits: SituationalSplit[] = [
    createSplit("Total General", "Baseline", buckets.total),
    createSplit("Bases Limpias", "Bases Vacías", buckets.bases_limpias),
    createSplit("Hombres en Base", "Tráfico", buckets.hombres_base),
    createSplit("Posición Anotadora (RISP)", "Oportunidad", buckets.risp),
    createSplit("RISP con 2 Outs (Clutch)", "Alta Presión", buckets.risp_2outs),
    createSplit("Bases Llenas", "Grand Slam Threat", buckets.bases_llenas),
    createSplit("vs Lanzadores Derechos (RHP)", "Platoon RHP", buckets.rhp),
    createSplit("vs Lanzadores Zurdos (LHP)", "Platoon LHP", buckets.lhp),
    createSplit("Entradas Tempranas (1-3)", "Apertura", buckets.early),
    createSplit("Entradas Medias (4-6)", "Desarrollo", buckets.mid),
    createSplit("Entradas Tardías / Clutch (7-9+)", "Definición", buckets.late),
  ];

  const createPitchSplit = (name: string, badge: string, b: PitchingBucket): PitchingSituationalSplit => {
    return calculatePitchingSplit(
      name,
      badge,
      b.pa,
      b.ab,
      b.h,
      b.doubles,
      b.triples,
      b.hr,
      b.bb,
      b.so,
      b.er,
      b.outs,
      b.gidp
    );
  };

  const pitchingSplits: PitchingSituationalSplit[] = [
    createPitchSplit("Total General", "Baseline", pitchBuckets.total),
    createPitchSplit("Bases Limpias", "Bases Vacías", pitchBuckets.bases_limpias),
    createPitchSplit("Hombres en Base", "Tráfico", pitchBuckets.hombres_base),
    createPitchSplit("Posición Anotadora (RISP)", "Oportunidad", pitchBuckets.risp),
    createPitchSplit("RISP con 2 Outs (Clutch)", "Alta Presión", pitchBuckets.risp_2outs),
    createPitchSplit("Bases Llenas", "Grand Slam Threat", pitchBuckets.bases_llenas),
    createPitchSplit("vs Bateadores Derechos (RHB)", "Platoon RHB", pitchBuckets.vs_rhb),
    createPitchSplit("vs Bateadores Zurdos (LHB)", "Platoon LHB", pitchBuckets.vs_lhb),
    createPitchSplit("Entradas Tempranas (1-3)", "Apertura", pitchBuckets.early),
    createPitchSplit("Entradas Medias (4-6)", "Desarrollo", pitchBuckets.mid),
    createPitchSplit("Entradas Tardías / Clutch (7-9+)", "Definición", pitchBuckets.late),
  ];

  const lobSummary: LobSummary = {
    totalPa: buckets.total.pa,
    totalLobEnding,
    totalRispLobEnding,
    totalRispLobMid,
    totalRispLob: totalRispLobEnding + totalRispLobMid,
  };

  const lobBatterRanking: BatterLobRecord[] = Object.entries(batterLobMap)
    .map(([pIdStr, d]) => {
      const avgRispNum = d.abRisp > 0 ? d.hRisp / d.abRisp : 0;
      return {
        batterId: Number(pIdStr),
        batterName: d.name,
        pa: d.pa,
        paRisp: d.paRisp,
        rbi: d.rbi,
        avgRisp: formatRate(avgRispNum),
        gidp: d.gidp,
        lobEnding: d.lobEnding,
        rispLobEnding: d.rispLobEnding,
        rispLobMid: d.rispLobMid,
        totalRispLob: d.rispLobEnding + d.rispLobMid,
      };
    })
    .sort((a, b) => b.totalRispLob - a.totalRispLob || b.lobEnding - a.lobEnding || b.paRisp - a.paRisp);

  const bvpRecords: BvpRecord[] = Object.entries(bvpMap)
    .map(([pIdStr, d]) => {
      return {
        pitcherId: Number(pIdStr),
        pitcherName: d.name,
        opposingTeam: d.oppTeam,
        ...calculateSlashLine(
          d.bucket.pa,
          d.bucket.ab,
          d.bucket.h,
          d.bucket.doubles,
          d.bucket.triples,
          d.bucket.hr,
          d.bucket.bb,
          d.bucket.so,
          d.bucket.rbi,
          d.bucket.hbp,
          d.bucket.sf
        ),
      };
    })
    .sort((a, b) => b.pa - a.pa);

  return {
    splits,
    pitchingSplits,
    lobSummary,
    lobBatterRanking,
    bvpRecords,
  };
}

export async function getDynamicSituationalData(
  season = 2026,
  phase = "all"
): Promise<SituationalData> {
  const feeds = await getSeasonLiveFeeds(season, LEONES_TEAM_ID, phase);
  if (!feeds.length) {
    const { getLeonesSituationalData } = await import("./situational-engine");
    return getLeonesSituationalData(season);
  }

  return computeSituationalDataFromFeeds(feeds);
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. DYNAMIC SPRAY CHARTS & STRIKE ZONE
// ─────────────────────────────────────────────────────────────────────────────

export async function getDynamicSprayData(
  season = 2026,
  selectedPlayerId = 0,
  phase = "all"
): Promise<{
  battedBalls: BattedBall[];
  sprayStats: ReturnType<typeof computeSprayStats>;
  pitches: PitchEvent[];
  strikeZoneMetrics: StrikeZoneMetrics;
  players: SprayPlayerOption[];
}> {
  const feeds = await getSeasonLiveFeeds(season, LEONES_TEAM_ID, phase);
  if (!feeds.length) {
    const { getPlayerBattedBalls, computeSprayStats, getPlayerStrikeZoneData, getLeonesSprayPlayers } =
      await import("./spray-engine");
    const balls = getPlayerBattedBalls(selectedPlayerId, season);
    const stats = computeSprayStats(balls);
    const { pitches, metrics } = getPlayerStrikeZoneData(selectedPlayerId, season);
    const players = getLeonesSprayPlayers(season);
    return { battedBalls: balls, sprayStats: stats, pitches, strikeZoneMetrics: metrics, players };
  }

  const allBattedBalls: BattedBall[] = [];
  const pitchesByBatter: Record<string, PitchEvent[]> = {};
  const playerStatsMap: Record<number, { name: string; ballsCount: number; hitsCount: number }> = {};

  for (const feed of feeds) {
    const gamePk = feed?.gamePk || feed?.gameData?.game?.pk;
    const gameDate = feed?.gameData?.datetime?.officialDate || feed?.gameData?.datetime?.originalDate || "";
    const isHome = feed?.gameData?.teams?.home?.id === LEONES_TEAM_ID;
    const plays = feed?.liveData?.plays?.allPlays || [];

    for (const play of plays) {
      const isBottom = play.about?.halfInning === "bottom";
      const leonesBatting = isHome ? isBottom : !isBottom;
      if (!leonesBatting) continue;

      const matchup = play.matchup || {};
      const batterId = matchup.batter?.id || 0;
      const batterName = matchup.batter?.fullName || "Bateador";
      const pitcherId = matchup.pitcher?.id || 0;
      const pitcherName = matchup.pitcher?.fullName || "Lanzador";
      const batSide = matchup.batSide?.code || "R";
      const event = play.result?.event || "Out";
      const rbi = play.result?.rbi || 0;
      const desc = play.result?.description || "";
      const isHit = ["Single", "Double", "Triple", "Home Run"].includes(event);
      const eventGroup = ["Single", "Double", "Triple", "Home Run", "Field Error"].includes(event)
        ? event
        : "Out";

      if (batterId) {
        if (!playerStatsMap[batterId]) {
          playerStatsMap[batterId] = { name: batterName, ballsCount: 0, hitsCount: 0 };
        }
      }

      for (const ev of play.playEvents || []) {
        // Extraer Batazo
        if (ev.hitData?.coordinates?.coordX != null && ev.hitData?.coordinates?.coordY != null) {
          const cx = ev.hitData.coordinates.coordX;
          const cy = ev.hitData.coordinates.coordY;
          if (cx !== 0 || cy !== 0) {
            const coords = transformCoordinates(cx, cy);
            const traj = ev.hitData.trajectory || "unknown";
            const rawHard = ev.hitData.hardness || "medium";
            const hardness = classifyHardness(event, traj, coords.distFt, rawHard);
            const dir = classifyDirection(coords.angleDeg, batSide);

            if (batterId) {
              playerStatsMap[batterId].ballsCount++;
              if (isHit) playerStatsMap[batterId].hitsCount++;
            }

            allBattedBalls.push({
              gamePk,
              gameDate,
              batterId,
              batterName,
              pitcherId,
              pitcherName,
              event,
              eventGroup,
              eventEs: EVENT_TRANSLATIONS[event] || event,
              isHit,
              description: desc,
              rbi,
              coordX: cx,
              coordY: cy,
              xFt: coords.xFt,
              yFt: coords.yFt,
              distanceFt: coords.distFt,
              sprayAngle: coords.angleDeg,
              direction: dir,
              trajectory: traj,
              trajectoryEs: traj,
              hardness,
              hardnessEs: hardness,
            });
          }
        }

        // Extraer Pitcheo
        if (ev.pitchData?.coordinates?.x != null && ev.pitchData?.coordinates?.y != null) {
          const xRaw = ev.pitchData.coordinates.x;
          const yRaw = ev.pitchData.coordinates.y;
          const szTop = ev.pitchData.strikeZoneTop || 3.4;
          const szBot = ev.pitchData.strikeZoneBottom || 1.5;
          const xFt = Math.round((xRaw - 110.0) * (1.417 / 35.0) * 100) / 100;
          const zFt = Math.round((szBot + (szTop - szBot) * ((176.0 - yRaw) / 40.0)) * 100) / 100;

          let zone = 0;
          const inHoriz = xFt >= -0.71 && xFt <= 0.71;
          const inVert = zFt >= szBot && zFt <= szTop;
          if (inHoriz && inVert) {
            const col = xFt < -0.24 ? 0 : xFt < 0.24 ? 1 : 2;
            const rowHeight = (szTop - szBot) / 3;
            const row = zFt > szTop - rowHeight ? 0 : zFt > szTop - 2 * rowHeight ? 1 : 2;
            zone = row * 3 + col + 1;
          }

          const call = ev.details?.call?.code || "";
          const descCall = ev.details?.description || "";
          const isSwing = ["S", "X", "F", "D", "E"].includes(call) || descCall.includes("Swinging");
          const isWhiff = call === "S" || descCall.includes("Swinging Strike");
          const isContact = ["X", "F", "D", "E"].includes(call) || descCall.includes("Foul") || descCall.includes("In play");
          const isCalledStrike = call === "C" || descCall.includes("Called Strike");

          let callGroup: "Whiff" | "Called Strike" | "Foul" | "In Play" | "Ball" | "Other" = "Other";
          if (isWhiff) callGroup = "Whiff";
          else if (isCalledStrike) callGroup = "Called Strike";
          else if (descCall.includes("Foul")) callGroup = "Foul";
          else if (descCall.includes("In play")) callGroup = "In Play";
          else if (call === "B" || descCall.includes("Ball")) callGroup = "Ball";

          const pEvent: PitchEvent = {
            pitchNumber: ev.index || 0,
            pitcherId,
            pitcherName,
            pitchType: ev.details?.type?.code || "FA",
            speedMph: ev.pitchData?.startSpeed || 0,
            xFt,
            zFt,
            zone,
            inZone: inHoriz && inVert,
            isSwing,
            isWhiff,
            isContact,
            isCalledStrike,
            callDesc: descCall,
            callGroup,
          };

          const bKey = String(batterId);
          if (!pitchesByBatter[bKey]) pitchesByBatter[bKey] = [];
          pitchesByBatter[bKey].push(pEvent);
        }
      }
    }
  }

  // Filtrar batazos para el jugador seleccionado
  let filteredBalls = allBattedBalls;
  if (selectedPlayerId && selectedPlayerId !== 0) {
    const subset = allBattedBalls.filter((b) => b.batterId === selectedPlayerId);
    if (subset.length > 0) filteredBalls = subset;
  }
  const sprayStats = computeSprayStats(filteredBalls);

  // Filtrar pitcheos para el jugador seleccionado
  let playerPitches: PitchEvent[] = [];
  if (!selectedPlayerId || selectedPlayerId === 0) {
    playerPitches = Object.values(pitchesByBatter).flat().slice(0, 300);
  } else {
    playerPitches = pitchesByBatter[String(selectedPlayerId)] || [];
  }

  // Calcular métricas de disciplina en home
  const total = playerPitches.length;
  let inZoneCount = 0;
  let oSwing = 0;
  let oTotal = 0;
  let zSwing = 0;
  let zTotal = 0;
  let zContact = 0;
  let oContact = 0;
  let whiffs = 0;
  let calledStrikes = 0;
  let swings = 0;
  const zoneCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };

  for (const p of playerPitches) {
    if (p.zone >= 1 && p.zone <= 9) zoneCounts[p.zone] = (zoneCounts[p.zone] || 0) + 1;
    if (p.inZone) {
      inZoneCount++;
      zTotal++;
      if (p.isSwing) {
        swings++;
        zSwing++;
        if (p.isContact) zContact++;
      } else if (p.isCalledStrike) {
        calledStrikes++;
      }
    } else {
      oTotal++;
      if (p.isSwing) {
        swings++;
        oSwing++;
        if (p.isContact) oContact++;
      }
    }
    if (p.isWhiff) whiffs++;
  }

  const strikeZoneMetrics: StrikeZoneMetrics = {
    totalPitches: total,
    zonePct: `${((inZoneCount / Math.max(1, total)) * 100).toFixed(1)}%`,
    oSwingPct: `${((oSwing / Math.max(1, oTotal)) * 100).toFixed(1)}%`,
    zSwingPct: `${((zSwing / Math.max(1, zTotal)) * 100).toFixed(1)}%`,
    zContactPct: `${((zContact / Math.max(1, zSwing)) * 100).toFixed(1)}%`,
    oContactPct: `${((oContact / Math.max(1, oSwing)) * 100).toFixed(1)}%`,
    whiffPct: `${((whiffs / Math.max(1, swings)) * 100).toFixed(1)}%`,
    cswPct: `${(((calledStrikes + whiffs) / Math.max(1, total)) * 100).toFixed(1)}%`,
    swStrPct: `${((whiffs / Math.max(1, total)) * 100).toFixed(1)}%`,
    zoneCounts,
  };

  // Construir opciones de jugadores para el dropdown
  const players: SprayPlayerOption[] = [
    {
      id: 0,
      name: "Toda la Ofensiva de Leones",
      battedBallsCount: allBattedBalls.length,
      hitsCount: allBattedBalls.filter((b) => b.isHit).length,
    },
    ...Object.entries(playerStatsMap)
      .map(([pIdStr, d]) => ({
        id: Number(pIdStr),
        name: d.name,
        battedBallsCount: d.ballsCount,
        hitsCount: d.hitsCount,
      }))
      .filter((p) => p.battedBallsCount > 0)
      .sort((a, b) => b.battedBallsCount - a.battedBallsCount),
  ];

  return {
    battedBalls: filteredBalls,
    sprayStats,
    pitches: playerPitches.slice(0, 250),
    strikeZoneMetrics,
    players,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. DYNAMIC WPA LEADERS & LAST GAME MVP
// ─────────────────────────────────────────────────────────────────────────────

export async function getDynamicSeasonWpaLeaders(
  season = 2026,
  phase = "all"
): Promise<SeasonWpaLeader[]> {
  const games = await getLeonesPlayedGames(season, phase);
  if (!games.length) {
    const { getSeasonWpaLeaders } = await import("./wpa-engine");
    return getSeasonWpaLeaders(season);
  }

  const { processGameWpa } = await import("./wpa-engine");

  const playerAgg: Record<
    number,
    {
      name: string;
      type: "batter" | "pitcher";
      gamesSet: Set<number>;
      paOrBf: number;
      wpaTotal: number;
      wpaLiTotal: number;
      liWeightedSum: number;
      clutchTotal: number;
    }
  > = {};

  for (const g of games) {
    const gameWpa: GameWpaData | null = await processGameWpa(g.id);
    if (!gameWpa?.plays) continue;

    for (const p of gameWpa.plays) {
      const isBatter = p.leonesBatting;
      const pId = isBatter ? p.batterId : p.pitcherId;
      const pName = isBatter ? p.batter : p.pitcher;
      if (!pId) continue;

      if (!playerAgg[pId]) {
        playerAgg[pId] = {
          name: pName,
          type: isBatter ? "batter" : "pitcher",
          gamesSet: new Set(),
          paOrBf: 0,
          wpaTotal: 0,
          wpaLiTotal: 0,
          liWeightedSum: 0,
          clutchTotal: 0,
        };
      }

      const rec = playerAgg[pId];
      rec.gamesSet.add(g.id);
      rec.paOrBf += 1;
      rec.wpaTotal += p.wpa;
      rec.wpaLiTotal += p.wpaLi;
      rec.liWeightedSum += p.li;
      rec.clutchTotal += p.wpa - p.wpaLi;
    }
  }

  const leaders: SeasonWpaLeader[] = Object.entries(playerAgg)
    .map(([pIdStr, d]) => {
      const liAvg = d.paOrBf > 0 ? Number((d.liWeightedSum / d.paOrBf).toFixed(2)) : 1.0;
      return {
        playerId: Number(pIdStr),
        player: d.name,
        games: d.gamesSet.size,
        paOrBf: d.paOrBf,
        wpa: Number(d.wpaTotal.toFixed(2)),
        wpaLi: Number(d.wpaLiTotal.toFixed(2)),
        liAvg,
        clutch: Number(d.clutchTotal.toFixed(2)),
        type: d.type,
      };
    })
    .sort((a, b) => b.wpa - a.wpa);

  return leaders;
}
