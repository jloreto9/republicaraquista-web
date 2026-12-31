import { TickerGame, TickerResponse } from "@/types/ticker";
import { LVBP_TEAMS } from "./constants";

const LEONES_TEAM_ID = 695;

const SHORT_MONTHS_ES = [
  "ENE",
  "FEB",
  "MAR",
  "ABR",
  "MAY",
  "JUN",
  "JUL",
  "AGO",
  "SEP",
  "OCT",
  "NOV",
  "DIC",
];

export interface ScheduleDateEntry {
  date: string;
  games?: unknown[];
}

export interface TickerStatusParams {
  isLive: boolean;
  isFinal: boolean;
  gameDate: string;
  todayStr: string;
  yesterdayStr: string;
  isoGameDate?: string;
  linescore?: {
    currentInning?: number;
    isTopInning?: boolean;
    currentInningOrdinal?: string;
  };
}

/**
 * Formatea una fecha YYYY-MM-DD a etiqueta corta en español (ej. "27 DIC").
 * Parsea la cadena directamente para evitar desfases por zona horaria.
 */
export function formatShortGameDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthLabel = SHORT_MONTHS_ES[monthIdx];
  if (!monthLabel || day < 1 || day > 31) return dateStr;
  return `${day} ${monthLabel}`;
}

/**
 * Calcula la etiqueta de estado de un juego en la cinta superior.
 * - Live: "ALTA 6.ª" / "BAJA 6.ª"
 * - Final: "FINAL" (hoy), "AYER" (ayer) o fecha real corta ("27 DIC")
 * - Preview: hora VET (hoy) o fecha real corta + hora VET (otra fecha)
 */
export function formatTickerStatusLabel({
  isLive,
  isFinal,
  gameDate,
  todayStr,
  yesterdayStr,
  isoGameDate,
  linescore,
}: TickerStatusParams): string {
  if (isLive) {
    const inning = linescore?.currentInning || 1;
    const isTop = linescore?.isTopInning ?? true;
    const inningOrdinal = linescore?.currentInningOrdinal || `${inning}.ª`;
    return `${isTop ? "ALTA" : "BAJA"} ${inningOrdinal}`;
  }

  const isToday = gameDate === todayStr;
  const isYesterday = gameDate === yesterdayStr;

  if (isFinal) {
    if (isToday) return "FINAL";
    if (isYesterday) return "AYER";
    return formatShortGameDate(gameDate);
  }

  const shortDate = formatShortGameDate(gameDate);
  if (isoGameDate) {
    try {
      const dt = new Date(isoGameDate);
      if (!Number.isNaN(dt.getTime())) {
        const timeStr = dt.toLocaleTimeString("es-VE", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
          timeZone: "America/Caracas",
        });
        return isToday ? timeStr : `${shortDate} ${timeStr}`;
      }
    } catch {
      // fallback debajo
    }
  }

  return isToday ? "HOY" : shortDate;
}

/**
 * Selecciona las fechas de respaldo cuando no hay partidos entre ayer y hoy:
 * - Si hay próximos juegos (date > todayStr), prioriza la próxima jornada.
 * - Si no hay próximos juegos, toma las últimas 2 fechas ya jugadas (date <= todayStr).
 */
export function selectFallbackDates<T extends ScheduleDateEntry>(
  allDates: T[],
  todayStr: string
): T[] {
  const validDates = allDates
    .filter((d) => Boolean(d?.date) && Array.isArray(d.games) && d.games.length > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  const futureDates = validDates.filter((d) => d.date > todayStr);
  if (futureDates.length > 0) {
    return futureDates.slice(0, 1);
  }

  const pastDates = validDates.filter((d) => d.date <= todayStr);
  return pastDates.slice(-2);
}

function getCaracasDate(offsetDays = 0): string {
  const d = new Date();
  // Compensar zona horaria de Venezuela (UTC -4)
  const utc = d.getTime() + d.getTimezoneOffset() * 60000;
  const caracasTime = new Date(utc - 4 * 3600000);
  if (offsetDays !== 0) {
    caracasTime.setDate(caracasTime.getDate() + offsetDays);
  }
  return caracasTime.toISOString().split("T")[0];
}

function getTeamAbbr(teamId: number, fallbackName = ""): string {
  if (LVBP_TEAMS[teamId]?.abbreviation) {
    return LVBP_TEAMS[teamId].abbreviation;
  }
  if (fallbackName.toLowerCase().includes("caracas")) return "CAR";
  if (fallbackName.toLowerCase().includes("magallanes")) return "MAG";
  if (fallbackName.toLowerCase().includes("guaira")) return "LAG";
  if (fallbackName.toLowerCase().includes("lara")) return "LAR";
  if (fallbackName.toLowerCase().includes("aragua")) return "ARA";
  if (fallbackName.toLowerCase().includes("zulia")) return "ZUL";
  if (fallbackName.toLowerCase().includes("anzo") || fallbackName.toLowerCase().includes("caribes")) return "ANZ";
  if (fallbackName.toLowerCase().includes("margarita") || fallbackName.toLowerCase().includes("bravos")) return "MAR";
  return fallbackName.slice(0, 3).toUpperCase();
}

/**
 * Consulta la jornada de la LVBP para el Ticker superior.
 * Incluye partidos en vivo de hoy, programados y resultados recientes de ayer.
 */
export async function getLeagueTickerGames(season = 2026): Promise<TickerResponse> {
  const todayStr = getCaracasDate(0);
  const yesterdayStr = getCaracasDate(-1);

  try {
    // 1. Consultar el schedule de la MLB Stats API para ayer y hoy
    const scheduleUrl = `https://statsapi.mlb.com/api/v1/schedule?sportId=17&leagueId=135&startDate=${yesterdayStr}&endDate=${todayStr}&hydrate=linescore,team`;
    
    const res = await fetch(scheduleUrl, {
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 30 },
    });

    const json = res.ok ? await res.json() : null;
    let datesList = json?.dates || [];

    // Si no hay juegos entre ayer y hoy (por ejemplo descanso o fuera de temporada),
    // consultar los últimos juegos de la temporada para no dejar el ticker vacío
    if (!datesList || datesList.length === 0 || datesList.every((d: ScheduleDateEntry) => !d.games || d.games.length === 0)) {
      const fallbackUrl = `https://statsapi.mlb.com/api/v1/schedule?sportId=17&leagueId=135&season=${season}&hydrate=linescore,team`;
      const fallbackRes = await fetch(fallbackUrl, {
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 300 },
      });
      if (fallbackRes.ok) {
        const fallbackJson = await fallbackRes.json();
        const allDates = fallbackJson.dates || [];
        datesList = selectFallbackDates(allDates, todayStr);
      }
    }

    const tickerGames: TickerGame[] = [];
    let hasLiveGames = false;

    for (const dateObj of datesList) {
      const gameDate = dateObj.date;

      for (const g of dateObj.games || []) {
        const gamePk = Number(g.gamePk);
        const detailedStatus = g.status?.detailedState || "";
        const abstractState = g.status?.abstractGameState || ""; // 'Live', 'Final', 'Preview'
        const codedState = g.status?.codedGameState || "";

        const isLive = abstractState === "Live" || codedState === "I";
        const isFinal = abstractState === "Final" || codedState === "F" || detailedStatus.toLowerCase().includes("final");
        
        if (isLive) hasLiveGames = true;

        const homeTeamObj = g.teams?.home;
        const awayTeamObj = g.teams?.away;

        const homeId = Number(homeTeamObj?.team?.id) || 0;
        const awayId = Number(awayTeamObj?.team?.id) || 0;

        const homeScore = Number(homeTeamObj?.score ?? 0);
        const awayScore = Number(awayTeamObj?.score ?? 0);

        const homeAbbr = getTeamAbbr(homeId, homeTeamObj?.team?.name || "");
        const awayAbbr = getTeamAbbr(awayId, awayTeamObj?.team?.name || "");

        const status: "Preview" | "Live" | "Final" = isLive
          ? "Live"
          : isFinal
          ? "Final"
          : "Preview";
        const statusLabel = formatTickerStatusLabel({
          isLive,
          isFinal,
          gameDate,
          todayStr,
          yesterdayStr,
          isoGameDate: g.gameDate,
          linescore: g.linescore,
        });

        tickerGames.push({
          id: gamePk,
          gamePk,
          gameDate,
          status,
          statusLabel,
          isLive,
          homeTeam: {
            id: homeId,
            name: homeTeamObj?.team?.name || homeAbbr,
            abbreviation: homeAbbr,
            score: homeScore,
            isLeones: homeId === LEONES_TEAM_ID,
            isWinner: isFinal && homeScore > awayScore,
          },
          awayTeam: {
            id: awayId,
            name: awayTeamObj?.team?.name || awayAbbr,
            abbreviation: awayAbbr,
            score: awayScore,
            isLeones: awayId === LEONES_TEAM_ID,
            isWinner: isFinal && awayScore > homeScore,
          },
          currentInning: g.linescore?.currentInning,
          isTopInning: g.linescore?.isTopInning,
          venue: g.venue?.name,
        });
      }
    }

    // Ordenar: primero juegos en vivo, luego juegos de Leones, luego por fecha/hora
    tickerGames.sort((a, b) => {
      if (a.isLive && !b.isLive) return -1;
      if (!a.isLive && b.isLive) return 1;
      const aHasLeones = a.homeTeam.isLeones || a.awayTeam.isLeones;
      const bHasLeones = b.homeTeam.isLeones || b.awayTeam.isLeones;
      if (aHasLeones && !bHasLeones) return -1;
      if (!aHasLeones && bHasLeones) return 1;
      return b.gamePk - a.gamePk;
    });

    return {
      success: true,
      dateLabel: hasLiveGames ? "Partidos en Vivo • LVBP" : "Jornada LVBP",
      games: tickerGames,
      lastUpdated: new Date().toISOString(),
    };
  } catch (err) {
    console.error("Error en getLeagueTickerGames:", err);
    return {
      success: false,
      dateLabel: "Jornada LVBP",
      games: [],
      lastUpdated: new Date().toISOString(),
    };
  }
}
