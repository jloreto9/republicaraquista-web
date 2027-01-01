import { getTeam } from "@/lib/constants";
import { getAllFullCalendarGames, getFullCalendarGamesForDate, SEASON_START_DATE } from "@/lib/calendar-service";
import { formatVenezuelanTimeDisplay } from "@/lib/calendar-parser";
import type { CalendarGameEvent, FullCalendarGame } from "@/types/calendar";

export type PostseasonSource = "mlb_api" | "fallback";

export interface LivePostseasonResult {
  games: FullCalendarGame[];
  source: PostseasonSource;
  lastCheckedAt: string;
}

interface MlbTeamSide {
  team?: { id?: number; name?: string };
}

interface MlbScheduleGame {
  gamePk?: number;
  gameType?: string;
  gameDate?: string;
  officialDate?: string;
  seriesDescription?: string;
  seriesGameNumber?: number;
  ifNecessary?: string;
  status?: { startTimeTBD?: boolean };
  teams?: { away?: MlbTeamSide; home?: MlbTeamSide };
  venue?: { name?: string };
}

interface MlbScheduleDate {
  date?: string;
  games?: MlbScheduleGame[];
}

export interface MlbSchedulePayload {
  dates?: MlbScheduleDate[];
}

const CITY_BY_STADIUM_HINT: Array<[string, string]> = [
  ["universitario", "Caracas"],
  ["monumental", "Caracas"],
  ["rinconada", "Caracas"],
  ["bernardo perez", "Valencia"],
  ["herrera gutierrez", "Barquisimeto"],
  ["perez colmenares", "Maracay"],
  ["aparicio", "Maracaibo"],
  ["carrasquel", "Puerto La Cruz"],
  ["garcia carneiro", "La Guaira"],
  ["forum", "La Guaira"],
  ["nueva esparta", "Porlamar"],
  ["guatamare", "Porlamar"],
];

function inferCityFromStadium(stadiumName: string): string {
  const norm = stadiumName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  for (const [hint, city] of CITY_BY_STADIUM_HINT) {
    if (norm.includes(hint)) return city;
  }
  return "Venezuela";
}

function mapGameTypeToPhase(gameType?: string): FullCalendarGame["phase"] | null {
  switch ((gameType || "").toUpperCase()) {
    case "D":
      return "wildcard_playin";
    case "L":
      return "round_robin";
    case "F":
    case "W":
      return "final";
    default:
      return null;
  }
}

function buildSeriesLabel(
  phase: NonNullable<FullCalendarGame["phase"]>,
  seriesGameNumber: number | undefined,
  isIfNecessary: boolean
): string {
  const gameSuffix =
    typeof seriesGameNumber === "number" && seriesGameNumber > 0
      ? ` • Juego ${seriesGameNumber}`
      : "";
  const condSuffix = isIfNecessary ? " (si es necesario)" : "";

  if (phase === "wildcard_playin") {
    return `Comodín${gameSuffix}${condSuffix}`;
  }
  if (phase === "round_robin") {
    return `Round Robin${condSuffix}`;
  }
  if (phase === "final") {
    return `Serie Final${gameSuffix}${condSuffix}`;
  }
  return "Juego Oficial LVBP";
}

function buildSeriesNote(
  phase: NonNullable<FullCalendarGame["phase"]>,
  awayTeamId: number,
  homeTeamId: number,
  isIfNecessary: boolean
): string | undefined {
  if (phase === "wildcard_playin") {
    const pair = new Set([awayTeamId, homeTeamId]);
    if (pair.has(696) && pair.has(698)) {
      return isIfNecessary
        ? "Solo se juega si Magallanes gana el Juego 1. Tiburones necesita 1 victoria y Magallanes 2 para clasificar al Round Robin."
        : "Tiburones necesita 1 victoria y Magallanes 2 para clasificar al Round Robin.";
    }
    return isIfNecessary ? "Juego de eliminación (si es necesario)." : undefined;
  }
  return undefined;
}

/**
 * Convierte la respuesta de la MLB Stats API (gameTypes=D,L,F,W) al formato FullCalendarGame.
 */
export function mapMlbPostseasonSchedule(payload: MlbSchedulePayload): FullCalendarGame[] {
  const games: FullCalendarGame[] = [];

  for (const dateEntry of payload.dates || []) {
    const fallbackDate = dateEntry.date || "";
    for (const g of dateEntry.games || []) {
      const phase = mapGameTypeToPhase(g.gameType);
      if (!phase) continue;

      const gameDate = (g.officialDate || fallbackDate).slice(0, 10);
      if (!gameDate) continue;

      const awayTeamId = Number(g.teams?.away?.team?.id || 0);
      const homeTeamId = Number(g.teams?.home?.team?.id || 0);
      if (!awayTeamId || !homeTeamId) continue;

      const awayMeta = getTeam(awayTeamId);
      const homeMeta = getTeam(homeTeamId);
      const stadium = g.venue?.name?.trim() || "Estadio por confirmar";
      const isIfNecessary = g.ifNecessary === "Y";
      const time =
        formatVenezuelanTimeDisplay(g.gameDate, Boolean(g.status?.startTimeTBD)) ||
        "Hora por confirmar";

      games.push({
        gameId: g.gamePk ? `mlb-${g.gamePk}` : `lvbp-${gameDate}-${awayTeamId}-${homeTeamId}-${phase}`,
        date: gameDate,
        time,
        awayTeamId,
        awayTeamName: g.teams?.away?.team?.name?.trim() || awayMeta.name,
        awayTeamAbbr: awayMeta.abbreviation,
        homeTeamId,
        homeTeamName: g.teams?.home?.team?.name?.trim() || homeMeta.name,
        homeTeamAbbr: homeMeta.abbreviation,
        stadium,
        city: inferCityFromStadium(stadium),
        isCaracasGame: awayTeamId === 695 || homeTeamId === 695,
        isExhibition: false,
        phase,
        isIfNecessary,
        seriesLabel: buildSeriesLabel(phase, g.seriesGameNumber, isIfNecessary),
        seriesNote: buildSeriesNote(phase, awayTeamId, homeTeamId, isIfNecessary),
      });
    }
  }

  games.sort((a, b) => a.date.localeCompare(b.date) || a.gameId.localeCompare(b.gameId));
  return games;
}

export function getFallbackPostseasonGames(): FullCalendarGame[] {
  return getAllFullCalendarGames()
    .filter((g) => g.phase && g.phase !== "regular")
    .sort((a, b) => a.date.localeCompare(b.date) || a.gameId.localeCompare(b.gameId));
}

/**
 * Obtiene en vivo la postemporada LVBP (Play-In D, Round Robin L, Final F/W) desde MLB Stats API
 * con caché de 5 minutos en Vercel. Si la API falla o no devuelve juegos, usa el respaldo JSON local.
 */
export async function getLivePostseasonGames(season = 2026): Promise<LivePostseasonResult> {
  const startDate = `${season}-12-26`;
  const endDate = `${season + 1}-02-15`;
  const params = new URLSearchParams({
    sportId: "17",
    leagueId: "135",
    season: String(season),
    startDate,
    endDate,
    gameTypes: "D,L,F,W",
  });
  const nowIso = new Date().toISOString();

  try {
    const res = await fetch(`https://statsapi.mlb.com/api/v1/schedule?${params}`, {
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 300 },
      headers: {
        "User-Agent": "RepublicaCaraquista/1.0",
      },
    });
    if (res.ok) {
      const json = (await res.json()) as MlbSchedulePayload;
      const mapped = mapMlbPostseasonSchedule(json);
      if (mapped.length > 0) {
        return {
          games: mapped,
          source: "mlb_api",
          lastCheckedAt: nowIso,
        };
      }
    }
  } catch (err) {
    console.warn("Fallo al consultar postemporada en MLB Stats API, usando respaldo local:", err);
  }

  return {
    games: getFallbackPostseasonGames(),
    source: "fallback",
    lastCheckedAt: nowIso,
  };
}

/**
 * Resuelve los juegos de una fecha combinando temporada regular (JSON estático)
 * y postemporada viva (MLB Stats API), evitando duplicar fechas cuando el feed cambia.
 */
export function getResolvedLeagueGamesForDate(
  dateStr: string,
  postseasonGames: FullCalendarGame[]
): FullCalendarGame[] {
  const liveForDate = postseasonGames.filter((g) => g.date === dateStr);
  if (liveForDate.length > 0) {
    return liveForDate;
  }
  return getFullCalendarGamesForDate(dateStr).filter((g) => !g.phase || g.phase === "regular");
}

/**
 * Encuentra la próxima fecha >= refDateStr con juegos de temporada regular o postemporada viva.
 */
export function getNextResolvedLeagueDate(
  referenceDateStr: string,
  postseasonGames: FullCalendarGame[]
): string {
  if (referenceDateStr < SEASON_START_DATE) {
    return SEASON_START_DATE;
  }
  const regularDates = getAllFullCalendarGames()
    .filter((g) => !g.phase || g.phase === "regular")
    .map((g) => g.date);
  const postDates = postseasonGames.map((g) => g.date);
  const allDates = Array.from(new Set([...regularDates, ...postDates])).sort();
  return allDates.find((d) => d >= referenceDateStr) || SEASON_START_DATE;
}

/**
 * Convierte únicamente los juegos de postemporada de Leones del Caracas (id 695)
 * al formato CalendarGameEvent para integrarlos en la cuadrícula mensual del calendario.
 */
export function convertPostseasonGamesToCaracasEvents(
  postseasonGames: FullCalendarGame[]
): CalendarGameEvent[] {
  return postseasonGames
    .filter((g) => g.isCaracasGame || g.homeTeamId === 695 || g.awayTeamId === 695)
    .map((g) => {
      const [yearStr, monthStr, dayStr] = g.date.split("-");
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10);
      const dayNumber = parseInt(dayStr, 10);
      const dateObj = new Date(Date.UTC(year, month - 1, dayNumber, 12, 0, 0));
      const dayOfWeek = dateObj.getUTCDay();
      const isHome = g.homeTeamId === 695;
      const opponentId = isHome ? g.awayTeamId : g.homeTeamId;
      const opponent = getTeam(opponentId);
      const isTimePending =
        !g.time || g.time.toLowerCase().includes("por confirmar");

      return {
        uid: g.gameId,
        date: g.date,
        dayOfWeek,
        dayNumber,
        month,
        year,
        summary: `Leones ${isHome ? "vs." : "@"} ${opponent.name}`,
        isHome,
        opponentId,
        opponentName: opponent.name,
        opponentAbbr: opponent.abbreviation,
        opponentLogo: opponent.logoUrl,
        stadiumName: g.stadium,
        city: g.city,
        timeDisplay: isTimePending ? "Hora por confirmar" : g.time,
        isTimePending,
        transmission: "Por confirmar",
        rawDescription: g.seriesLabel || "Postemporada LVBP",
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
