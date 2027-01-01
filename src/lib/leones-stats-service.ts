import {
  LeonesAdvancedStats,
  LeonesStatsPhase,
  LEONES_STATS_PHASES,
  WeeklyRecord,
  LastGameDetail,
  TrendGameItem,
  BatterLeaderItem,
  PitcherLeaderItem,
  BroadcastChannelRecord,
  HeadToHeadRecord,
  DashboardTabsData,
  GameMVP,
} from "@/types/leones-stats";
import { ACTIVE_SEASON, getTeam, getPlayerHeadshotUrl } from "./constants";
import {
  getBattingStats,
  getPitchingStats,
  getCanonicalPlayedGames,
  getCanonicalGameBoxscoreRows,
} from "./supabase";
import { getSeasonWpaLeaders } from "./wpa-engine";
import { isDayGame, getVenezuelanDate } from "./utils";
import { fetchGameLiveFeed } from "./game-feed-service";
import { getStreaksData } from "./streaks-service";
import calendarData from "@/data/calendar_2026_27.json";

// ── LÍNEA BASE LIMPIA / INICIAL EN CERO PARA NUEVAS TEMPORADAS ────────────────
const CLEAN_ZERO_STATS: LeonesAdvancedStats = {
  totalGames: 0,
  record: "0-0",
  homeRecord: "0-0",
  awayRecord: "0-0",
  nightRecord: "0-0",
  dayRecord: "0-0",
  shutouts: 0,
  streak: "-",
  extraInning: "0-0",
  last10: "0-0",
  oneRun: "0-0",
  remontados: 0,
  up: "0-0",
  terreneadas: 0,
  pechofriadas: 0,
  starters: "0-0",
  relievers: "0-0",
  saves: 0,
  oct: "0G-0P",
  nov: "0G-0P",
  dec: "0G-0P",
  jan: "0G-0P",
  daysRecord: {
    lunes: "0G-0P",
    martes: "0G-0P",
    miercoles: "0G-0P",
    jueves: "0G-0P",
    viernes: "0G-0P",
    sabado: "0G-0P",
    domingo: "0G-0P",
  },
};

// ── SEMANAS CANÓNICAS OFICIALES LVBP TEMPORADA 2026-2027 (MARTES A LUNES) ────
const WEEKS_2026_CONFIG = [
  { weekNum: 1, semana: "Semana 1 (12/10 - 19/10)", startDate: "2026-10-12", endDate: "2026-10-19" },
  { weekNum: 2, semana: "Semana 2 (20/10 - 26/10)", startDate: "2026-10-20", endDate: "2026-10-26" },
  { weekNum: 3, semana: "Semana 3 (27/10 - 02/11)", startDate: "2026-10-27", endDate: "2026-11-02" },
  { weekNum: 4, semana: "Semana 4 (03/11 - 09/11)", startDate: "2026-11-03", endDate: "2026-11-09" },
  { weekNum: 5, semana: "Semana 5 (10/11 - 16/11)", startDate: "2026-11-10", endDate: "2026-11-16" },
  { weekNum: 6, semana: "Semana 6 (17/11 - 23/11)", startDate: "2026-11-17", endDate: "2026-11-23" },
  { weekNum: 7, semana: "Semana 7 (24/11 - 30/11)", startDate: "2026-11-24", endDate: "2026-11-30" },
  { weekNum: 8, semana: "Semana 8 (01/12 - 07/12)", startDate: "2026-12-01", endDate: "2026-12-07" },
  { weekNum: 9, semana: "Semana 9 (08/12 - 14/12)", startDate: "2026-12-08", endDate: "2026-12-14" },
  { weekNum: 10, semana: "Semana 10 (15/12 - 21/12)", startDate: "2026-12-15", endDate: "2026-12-21" },
  { weekNum: 11, semana: "Semana 11 (22/12 - 28/12)", startDate: "2026-12-22", endDate: "2026-12-28" },
];

// ── LÍNEA BASE AUDITADA TEMPORADA 2025 (LEONES DEL CARACAS) ─────────────────
const BASELINE_2025_STATS: LeonesAdvancedStats = {
  totalGames: 56,
  record: "24-32",
  homeRecord: "14-14",
  awayRecord: "10-18",
  nightRecord: "16-21",
  dayRecord: "8-11",
  shutouts: 1,
  streak: "2 L",
  extraInning: "1-2",
  last10: "3-7",
  oneRun: "6-11",
  remontados: 2,
  up: "21-5",
  terreneadas: 2,
  pechofriadas: 1,
  starters: "7-15",
  relievers: "17-17",
  saves: 12,
  oct: "6G-6P",
  nov: "10G-14P",
  dec: "8G-12P",
  jan: "0G-0P",
  daysRecord: {
    lunes: "1G-1P",
    martes: "5G-3P",
    miercoles: "2G-4P",
    jueves: "1G-8P",
    viernes: "8G-2P",
    sabado: "4G-7P",
    domingo: "3G-7P",
  },
};

const BASELINE_2025_WEEKS: WeeklyRecord[] = [
  { weekNum: 1, semana: "Semana 1 (14/10 - 20/10)", juegos: 4, w: 3, l: 1, pct: ".750", cf: 29, cp: 23, dif: "+6", record: "3G-1P" },
  { weekNum: 2, semana: "Semana 2 (21/10 - 27/10)", juegos: 4, w: 1, l: 3, pct: ".250", cf: 24, cp: 27, dif: "-3", record: "1G-3P" },
  { weekNum: 3, semana: "Semana 3 (28/10 - 03/11)", juegos: 6, w: 2, l: 4, pct: ".333", cf: 31, cp: 39, dif: "-8", record: "2G-4P" },
  { weekNum: 4, semana: "Semana 4 (04/11 - 10/11)", juegos: 6, w: 5, l: 1, pct: ".833", cf: 48, cp: 33, dif: "+15", record: "5G-1P" },
  { weekNum: 5, semana: "Semana 5 (11/11 - 17/11)", juegos: 3, w: 0, l: 3, pct: ".000", cf: 10, cp: 22, dif: "-12", record: "0G-3P" },
  { weekNum: 6, semana: "Semana 6 (18/11 - 24/11)", juegos: 7, w: 3, l: 4, pct: ".429", cf: 37, cp: 40, dif: "-3", record: "3G-4P" },
  { weekNum: 7, semana: "Semana 7 (25/11 - 01/12)", juegos: 6, w: 2, l: 4, pct: ".333", cf: 41, cp: 44, dif: "-3", record: "2G-4P" },
  { weekNum: 8, semana: "Semana 8 (02/12 - 08/12)", juegos: 6, w: 3, l: 3, pct: ".500", cf: 26, cp: 28, dif: "-2", record: "3G-3P" },
  { weekNum: 9, semana: "Semana 9 (09/12 - 15/12)", juegos: 6, w: 2, l: 4, pct: ".333", cf: 24, cp: 36, dif: "-12", record: "2G-4P" },
  { weekNum: 10, semana: "Semana 10 (16/12 - 22/12)", juegos: 6, w: 3, l: 3, pct: ".500", cf: 32, cp: 44, dif: "-12", record: "3G-3P" },
  { weekNum: 11, semana: "Semana 11 (23/12 - 29/12)", juegos: 2, w: 0, l: 2, pct: ".000", cf: 17, cp: 20, dif: "-3", record: "0G-2P" },
];

const BASELINE_2025_TRENDS: TrendGameItem[] = [
  { id: 829871, fecha: "27/12", rivalId: 698, rivalName: "Tiburones de La Guaira", rivalAbbr: "LAG", rivalLogo: getTeam(698).logoUrl, isHome: true, score: "4-5", won: false },
  { id: 829786, fecha: "26/12", rivalId: 693, rivalName: "Cardenales de Lara", rivalAbbr: "LAR", rivalLogo: getTeam(693).logoUrl, isHome: false, score: "13-15", won: false },
  { id: 829870, fecha: "22/12", rivalId: 697, rivalName: "Bravos de Margarita", rivalAbbr: "MAR", rivalLogo: getTeam(697).logoUrl, isHome: true, score: "8-2", won: true },
  { id: 829872, fecha: "21/12", rivalId: 696, rivalName: "Navegantes del Magallanes", rivalAbbr: "MAG", rivalLogo: getTeam(696).logoUrl, isHome: true, score: "7-3", won: true },
  { id: 829873, fecha: "20/12", rivalId: 693, rivalName: "Cardenales de Lara", rivalAbbr: "LAR", rivalLogo: getTeam(693).logoUrl, isHome: true, score: "3-12", won: false },
  { id: 829731, fecha: "19/12", rivalId: 692, rivalName: "Águilas del Zulia", rivalAbbr: "ZUL", rivalLogo: getTeam(692).logoUrl, isHome: false, score: "3-14", won: false },
  { id: 829733, fecha: "18/12", rivalId: 692, rivalName: "Águilas del Zulia", rivalAbbr: "ZUL", rivalLogo: getTeam(692).logoUrl, isHome: false, score: "3-6", won: false },
  { id: 829874, fecha: "16/12", rivalId: 694, rivalName: "Caribes de Anzoátegui", rivalAbbr: "ANZ", rivalLogo: getTeam(694).logoUrl, isHome: true, score: "8-7", won: true },
  { id: 829875, fecha: "15/12", rivalId: 697, rivalName: "Bravos de Margarita", rivalAbbr: "MAR", rivalLogo: getTeam(697).logoUrl, isHome: true, score: "2-3", won: false },
  { id: 829791, fecha: "14/12", rivalId: 693, rivalName: "Cardenales de Lara", rivalAbbr: "LAR", rivalLogo: getTeam(693).logoUrl, isHome: false, score: "5-14", won: false },
];

const BASELINE_2025_BATTERS: BatterLeaderItem[] = [
  { playerId: 660681, playerName: "Leandro Cedeño", avatarUrl: getPlayerHeadshotUrl(660681), avg: ".333", hr: 8, rbi: 28, ops: "1.042", ab: 126, h: 42 },
  { playerId: 682900, playerName: "Brainer Bonaci", avatarUrl: getPlayerHeadshotUrl(682900), avg: ".315", hr: 4, rbi: 22, ops: ".895", ab: 162, h: 51 },
  { playerId: 625506, playerName: "Aldrem Corredor", avatarUrl: getPlayerHeadshotUrl(625506), avg: ".298", hr: 7, rbi: 34, ops: ".882", ab: 188, h: 56 },
  { playerId: 605612, playerName: "Harold Castro", avatarUrl: getPlayerHeadshotUrl(605612), avg: ".305", hr: 5, rbi: 26, ops: ".820", ab: 164, h: 50 },
  { playerId: 682674, playerName: "Víctor Bericoto", avatarUrl: getPlayerHeadshotUrl(682674), avg: ".285", hr: 4, rbi: 18, ops: ".812", ab: 112, h: 32 },
];

const BASELINE_2025_PITCHERS: PitcherLeaderItem[] = [
  { playerId: 600965, playerName: "Ricardo Rodríguez", avatarUrl: getPlayerHeadshotUrl(600965), era: "1.52", whip: "0.93", ip: "23.2", so: 22, bb: 10 },
  { playerId: 660508, playerName: "Norwith Gudiño", avatarUrl: getPlayerHeadshotUrl(660508), era: "3.85", whip: "1.25", ip: "35.0", so: 37, bb: 20 },
  { playerId: 600526, playerName: "José Torres", avatarUrl: getPlayerHeadshotUrl(600526), era: "3.62", whip: "1.15", ip: "49.2", so: 45, bb: 11 },
  { playerId: 663778, playerName: "Sam Bordner", avatarUrl: getPlayerHeadshotUrl(663778), era: "3.45", whip: "1.25", ip: "21.0", so: 19, bb: 8 },
  { playerId: 468504, playerName: "Jhoulys Chacín", avatarUrl: getPlayerHeadshotUrl(468504), era: "4.15", whip: "1.38", ip: "43.1", so: 31, bb: 16 },
];

const BASELINE_2025_LAST_GAME: LastGameDetail = {
  id: 829871,
  gamePk: 829871,
  gameDate: "2025-12-27",
  gameDateFormatted: "27 de Diciembre, 2025",
  venue: "Estadio Monumental Simón Bolívar",
  homeTeamName: "Leones del Caracas",
  homeTeamAbbr: "CAR",
  homeTeamLogo: getTeam(695).logoUrl,
  homeScore: 4,
  awayTeamName: "Tiburones de La Guaira",
  awayTeamAbbr: "LAG",
  awayTeamLogo: getTeam(698).logoUrl,
  awayScore: 5,
  isHomeLeones: true,
  leonesWon: false,
  mvp: {
    playerId: 660681,
    playerName: "Leandro Cedeño",
    playerAvatar: getPlayerHeadshotUrl(660681),
    wpaTotal: 0.320,
    wpaBat: 0.320,
    wpaPit: 0.000,
    clutch: 0.180,
    headline: "Jonrón solitario y sencillo remolcador para empatar las acciones",
  },
};

/**
 * Determina si un encuentro finalizado se extendió a entradas extras
 * comparando las entradas reales jugadas en el `linescore` / `plays` oficial de MLB Stats API
 * contra las entradas reglamentarias pactadas (`scheduledInnings`, 9 estándar o 7 en doble tanda).
 */
export function isExtraInningGame(
  linescore?: {
    scheduledInnings?: number;
    currentInning?: number;
    innings?: unknown[];
  } | null,
  lastPlayInning?: number | null,
  fallbackCurrentInning?: number | null
): boolean {
  const scheduled = Number(linescore?.scheduledInnings || 9);
  const inningsArrayLen = Array.isArray(linescore?.innings) ? linescore.innings.length : 0;
  const played = Math.max(
    Number(linescore?.currentInning || 0),
    inningsArrayLen,
    Number(lastPlayInning || 0),
    Number(fallbackCurrentInning || 0)
  );
  return played > scheduled;
}

/**
 * Determina si ocurrió una "Pechofriada": Leones llegó a tener una ventaja de
 * 5 o más carreras (`ventaja >= 5`) en cualquier instante del partido (evaluando jugada a jugada
 * en `allPlays` y entrada por entrada en `linescore.innings`) y terminó perdiendo el juego.
 */
export function isPechofriadaGame(
  isHome: boolean,
  won: boolean,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  allPlays?: any[] | null,
  linescore?: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    innings?: any[];
  } | null
): boolean {
  if (won) return false;

  let maxLead = 0;

  if (Array.isArray(allPlays) && allPlays.length > 0) {
    for (const p of allPlays) {
      if (p?.result?.homeScore === undefined && p?.result?.awayScore === undefined) continue;
      const hR = Number(p.result?.homeScore ?? 0);
      const aR = Number(p.result?.awayScore ?? 0);
      const cR = isHome ? hR : aR;
      const oR = isHome ? aR : hR;
      const lead = cR - oR;
      if (lead > maxLead) maxLead = lead;
    }
  }

  if (Array.isArray(linescore?.innings)) {
    let cCum = 0;
    let oCum = 0;
    for (const inn of linescore.innings) {
      const aR = Number(inn?.away?.runs ?? 0);
      const hR = Number(inn?.home?.runs ?? 0);
      // Tras la parte alta del inning
      if (!isHome) cCum += aR;
      else oCum += aR;
      if (cCum - oCum > maxLead) maxLead = cCum - oCum;

      // Tras la parte baja del inning
      if (isHome) cCum += hR;
      else oCum += hR;
      if (cCum - oCum > maxLead) maxLead = cCum - oCum;
    }
  }

  return maxLead >= 5;
}

function sortGamesByDate<
  T extends { id?: number | string; game_date?: string | null; game_datetime?: string | null }
>(games: T[], direction: "asc" | "desc" = "asc"): T[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...games].sort((a, b) => {
    const dateA = getVenezuelanDate(a.game_date, a.game_datetime) || (a.game_date || "").slice(0, 10);
    const dateB = getVenezuelanDate(b.game_date, b.game_datetime) || (b.game_date || "").slice(0, 10);
    if (dateA !== dateB) {
      return dateA.localeCompare(dateB) * sign;
    }
    const tsA = a.game_datetime ? new Date(a.game_datetime).getTime() : 0;
    const tsB = b.game_datetime ? new Date(b.game_datetime).getTime() : 0;
    if (tsA !== tsB) {
      return (tsA - tsB) * sign;
    }
    return (Number(a.id || 0) - Number(b.id || 0)) * sign;
  });
}

const PHASE_PRIORITY_ORDER: ReadonlyArray<LeonesStatsPhase> = [
  "final",
  "round_robin",
  "wildcard_playin",
  "regular",
];

function phaseToMlbGameType(phase: LeonesStatsPhase): string {
  return (
    LEONES_STATS_PHASES.find((p) => p.id === phase)?.mlbGameType ?? "R"
  );
}

/**
 * Devuelve las fases donde Leones del Caracas (teamId = 695) tiene al menos
 * 1 juego finalizado. Si ninguna fase tiene juegos aún, devuelve `["regular"]`.
 */
export async function getAvailableLeonesPhases(
  season = ACTIVE_SEASON
): Promise<LeonesStatsPhase[]> {
  try {
    const checks = await Promise.all(
      LEONES_STATS_PHASES.map(async (p) => {
        const games = await getCanonicalPlayedGames(season, {
          phase: p.id,
          teamId: 695,
        });
        return { id: p.id, count: games?.length ?? 0 };
      })
    );
    const active = checks.filter((c) => c.count > 0).map((c) => c.id);
    return active.length > 0 ? active : ["regular"];
  } catch (err) {
    console.warn("Fallo verificando fases disponibles de Leones:", err);
    return ["regular"];
  }
}

/**
 * Resuelve la fase activa: si `requestedPhase` está disponible la respeta;
 * de lo contrario selecciona automáticamente la fase más avanzada con actividad.
 */
export function resolveActiveLeonesPhase(
  availablePhases: LeonesStatsPhase[],
  requestedPhase?: string | null
): LeonesStatsPhase {
  if (
    requestedPhase &&
    availablePhases.includes(requestedPhase as LeonesStatsPhase)
  ) {
    return requestedPhase as LeonesStatsPhase;
  }
  for (const candidate of PHASE_PRIORITY_ORDER) {
    if (availablePhases.includes(candidate)) {
      return candidate;
    }
  }
  return "regular";
}

/**
 * Obtiene las estadísticas de situación de Leones del Caracas para una fase específica.
 */
export async function getLeonesAdvancedStats(
  season = ACTIVE_SEASON,
  phase: LeonesStatsPhase = "regular"
): Promise<LeonesAdvancedStats> {
  // Para temporada 2025 regular usamos los datos auditados canónicos garantizados
  if (season === 2025 && phase === "regular") {
    return BASELINE_2025_STATS;
  }

  try {
    const rawGames = await getCanonicalPlayedGames(season, { phase, teamId: 695 });

    if (!rawGames || rawGames.length === 0) {
      return CLEAN_ZERO_STATS;
    }

    // Ordenar cronológicamente para racha y últimos 10 juegos
    const sortedGames = sortGamesByDate(rawGames, "asc");

    let wins = 0;
    let losses = 0;
    let homeWins = 0;
    let homeLosses = 0;
    let awayWins = 0;
    let awayLosses = 0;
    let nightWins = 0;
    let nightLosses = 0;
    let dayWins = 0;
    let dayLosses = 0;
    let shutouts = 0;
    let oneRunWins = 0;
    let oneRunLosses = 0;
    let extraWins = 0;
    let extraLosses = 0;

    const daysCount = { 0: { w: 0, l: 0 }, 1: { w: 0, l: 0 }, 2: { w: 0, l: 0 }, 3: { w: 0, l: 0 }, 4: { w: 0, l: 0 }, 5: { w: 0, l: 0 }, 6: { w: 0, l: 0 } };
    let octW = 0, octL = 0, novW = 0, novL = 0, decW = 0, decL = 0, janW = 0, janL = 0;

    const gameOutcomes: boolean[] = [];

    sortedGames.forEach((g) => {
      const isHome = Number(g.home_team_id) === 695;
      const cScore = isHome ? Number(g.home_score ?? 0) : Number(g.away_score ?? 0);
      const oScore = isHome ? Number(g.away_score ?? 0) : Number(g.home_score ?? 0);
      const won = cScore > oScore;
      gameOutcomes.push(won);

      if (won) wins++; else losses++;
      if (isHome) { if (won) homeWins++; else homeLosses++; }
      else { if (won) awayWins++; else awayLosses++; }

      const isDay = isDayGame(g.game_datetime, g.is_day_game);
      if (isDay) { if (won) dayWins++; else dayLosses++; }
      else { if (won) nightWins++; else nightLosses++; }

      if (won && oScore === 0) shutouts++;
      if (Math.abs(cScore - oScore) === 1) { if (won) oneRunWins++; else oneRunLosses++; }

      const effDate = getVenezuelanDate(g.game_date, g.game_datetime);
      if (effDate) {
        const d = new Date(`${effDate}T12:00:00Z`);
        const wd = (d.getUTCDay() + 6) % 7; // Lunes=0, Domingo=6
        if (won) (daysCount as Record<number, { w: number; l: number }>)[wd].w++;
        else (daysCount as Record<number, { w: number; l: number }>)[wd].l++;

        const m = d.getUTCMonth() + 1;
        if (m === 10) { if (won) octW++; else octL++; }
        else if (m === 11) { if (won) novW++; else novL++; }
        else if (m === 12) { if (won) decW++; else decL++; }
        else if (m === 1) { if (won) janW++; else janL++; }
      }
    });

    // Racha actual precisa
    let streak = "-";
    if (gameOutcomes.length > 0) {
      const lastWon = gameOutcomes[gameOutcomes.length - 1];
      let sCount = 0;
      for (let i = gameOutcomes.length - 1; i >= 0; i--) {
        if (gameOutcomes[i] === lastWon) {
          sCount++;
        } else {
          break;
        }
      }
      streak = lastWon ? `${sCount} W` : `${sCount} L`;
    }

    // Últimos hasta 10 juegos
    const last10Slice = gameOutcomes.slice(-10);
    const l10Wins = last10Slice.filter(Boolean).length;
    const l10Losses = last10Slice.filter((w) => !w).length;
    const last10 = `${l10Wins}-${l10Losses}`;

    // Cálculo dinámico de situaciones de presión y decisiones de pitcheo vía MLB Stats API
    let remontados = 0;
    let arribaWins = 0;
    let arribaLosses = 0;
    let terreneadas = 0;
    let pechofriadas = 0;
    let starterWins = 0;
    let starterLosses = 0;
    let relieverWins = 0;
    let relieverLosses = 0;
    let saves = 0;

    await Promise.all(
      sortedGames.map(async (g) => {
        const isHome = Number(g.home_team_id) === 695;
        const baseWon =
          (isHome ? Number(g.home_score ?? 0) : Number(g.away_score ?? 0)) >
          (isHome ? Number(g.away_score ?? 0) : Number(g.home_score ?? 0));

        try {
          const feed = await fetchGameLiveFeed(Number(g.game_pk || g.id));
          if (!feed) {
            if (isExtraInningGame(null, null, g.current_inning)) {
              if (baseWon) extraWins++;
              else extraLosses++;
            }
            return;
          }

          const live = feed.liveData || {};
          const linescore = live.linescore || {};
          const box = live.boxscore || {};
          const dec = live.decisions || {};

          const hScore = Number(linescore.teams?.home?.runs ?? g.home_score ?? 0);
          const aScore = Number(linescore.teams?.away?.runs ?? g.away_score ?? 0);
          const cScore = isHome ? hScore : aScore;
          const oScore = isHome ? aScore : hScore;
          const won = cScore > oScore;

          // Entradas extras oficiales desde linescore / última jugada del PBP
          const allPlays = live.plays?.allPlays || [];
          const lastPlay = allPlays[allPlays.length - 1] || {};
          const lastPlayHalf = lastPlay.about?.halfInning;
          const lastPlayInning = Number(lastPlay.about?.inning || 1);
          const scheduledInnings = Number(linescore.scheduledInnings || 9);

          if (isExtraInningGame(linescore, lastPlayInning, g.current_inning)) {
            if (won) extraWins++;
            else extraLosses++;
          }

          // Carreras acumuladas al término del 6to inning
          let cRuns6 = 0;
          let oRuns6 = 0;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (linescore.innings || []).slice(0, 6).forEach((inn: any) => {
            cRuns6 += Number((isHome ? inn.home?.runs : inn.away?.runs) || 0);
            oRuns6 += Number((isHome ? inn.away?.runs : inn.home?.runs) || 0);
          });

          const ledAfter6 = cRuns6 > oRuns6;
          const trailedAfter6 = cRuns6 < oRuns6;

          if (trailedAfter6 && won) remontados++;
          if (ledAfter6 && won) arribaWins++;
          if (ledAfter6 && !won) arribaLosses++;

          // Terreneadas: Leones como home team gana en la entrada final reglamentaria o extrainning dejando en el terreno
          const isWalkoffPlay = Boolean(lastPlay.about?.isWalkOff);

          if (
            isHome &&
            won &&
            ((lastPlayHalf === "bottom" && lastPlayInning >= scheduledInnings) || isWalkoffPlay)
          ) {
            terreneadas++;
          }

          if (isPechofriadaGame(isHome, won, allPlays, linescore)) {
            pechofriadas++;
          }

          // Decisiones oficiales de pitcheo
          const winnerId = dec.winner?.id;
          const loserId = dec.loser?.id;
          const saveId = dec.save?.id;

          const leoBox = box.teams?.[isHome ? "home" : "away"] || {};

          const pitchers = (leoBox.pitchers || []).map(Number);
          const starterId = pitchers[0];
          const relievers = pitchers.slice(1);

          if (won && winnerId && winnerId === starterId) starterWins++;
          if (!won && loserId && loserId === starterId) starterLosses++;
          if (won && winnerId && relievers.includes(winnerId)) relieverWins++;
          if (!won && loserId && relievers.includes(loserId)) relieverLosses++;
          if (won && saveId && pitchers.includes(saveId)) saves++;
        } catch (err) {
          console.warn(`Error procesando feed de juego ${g.id} para métricas avanzadas:`, err);
        }
      })
    );

    // Fallbacks defensivos si fallara la red de MLB
    const effectiveStarters =
      starterWins + starterLosses > 0 ? `${starterWins}-${starterLosses}` : `0-${losses}`;
    const effectiveRelievers =
      relieverWins + relieverLosses > 0 ? `${relieverWins}-${relieverLosses}` : `${wins}-0`;

    return {
      totalGames: rawGames.length,
      record: `${wins}-${losses}`,
      homeRecord: `${homeWins}-${homeLosses}`,
      awayRecord: `${awayWins}-${awayLosses}`,
      nightRecord: `${nightWins}-${nightLosses}`,
      dayRecord: `${dayWins}-${dayLosses}`,
      shutouts,
      streak,
      extraInning: `${extraWins}-${extraLosses}`,
      last10,
      oneRun: `${oneRunWins}-${oneRunLosses}`,
      remontados,
      up: `${arribaWins}-${arribaLosses}`,
      terreneadas,
      pechofriadas,
      starters: effectiveStarters,
      relievers: effectiveRelievers,
      saves,
      oct: `${octW}G-${octL}P`,
      nov: `${novW}G-${novL}P`,
      dec: `${decW}G-${decL}P`,
      jan: `${janW}G-${janL}P`,
      daysRecord: {
        lunes: `${daysCount[0].w}G-${daysCount[0].l}P`,
        martes: `${daysCount[1].w}G-${daysCount[1].l}P`,
        miercoles: `${daysCount[2].w}G-${daysCount[2].l}P`,
        jueves: `${daysCount[3].w}G-${daysCount[3].l}P`,
        viernes: `${daysCount[4].w}G-${daysCount[4].l}P`,
        sabado: `${daysCount[5].w}G-${daysCount[5].l}P`,
        domingo: `${daysCount[6].w}G-${daysCount[6].l}P`,
      },
    };
  } catch (error) {
    console.warn("Fallo cálculo dinámico de estadísticas de Leones, usando base limpia:", error);
    return CLEAN_ZERO_STATS;
  }
}

/**
 * Obtiene el desglose semana a semana de campeonato (semanas oficiales LVBP: martes a lunes).
 */
export async function getWeeklyRecords(
  season = ACTIVE_SEASON,
  phase: LeonesStatsPhase = "regular"
): Promise<WeeklyRecord[]> {
  if (season === 2025 && phase === "regular") {
    return BASELINE_2025_WEEKS;
  }

  // Generación limpia por defecto para 2026-2027
  const buildEmptyWeeks = () =>
    WEEKS_2026_CONFIG.map((w) => ({
      weekNum: w.weekNum,
      semana: w.semana,
      juegos: 0,
      w: 0,
      l: 0,
      pct: ".000",
      cf: 0,
      cp: 0,
      dif: "0",
      record: "0G-0P",
    }));

  try {
    const games = await getCanonicalPlayedGames(season, { phase, teamId: 695 });

    return WEEKS_2026_CONFIG.map((w) => {
      const weekGames = games.filter((g) => {
        const effDate = getVenezuelanDate(g.game_date, g.game_datetime);
        if (!effDate) return false;
        return effDate >= w.startDate && effDate <= w.endDate;
      });

      let wWins = 0;
      let wLosses = 0;
      let wCf = 0;
      let wCp = 0;

      weekGames.forEach((g) => {
        const isHome = Number(g.home_team_id) === 695;
        const cScore = isHome ? Number(g.home_score ?? 0) : Number(g.away_score ?? 0);
        const oScore = isHome ? Number(g.away_score ?? 0) : Number(g.home_score ?? 0);
        if (cScore > oScore) wWins++;
        else wLosses++;
        wCf += cScore;
        wCp += oScore;
      });

      const totalPlayed = weekGames.length;
      const pctVal = totalPlayed > 0 ? (wWins / totalPlayed).toFixed(3).replace(/^0+/, "") : ".000";
      const difNum = wCf - wCp;
      const difStr = difNum > 0 ? `+${difNum}` : `${difNum}`;

      return {
        weekNum: w.weekNum,
        semana: w.semana,
        juegos: totalPlayed,
        w: wWins,
        l: wLosses,
        pct: pctVal.startsWith(".") ? pctVal : `.${pctVal}`,
        cf: wCf,
        cp: wCp,
        dif: difStr,
        record: `${wWins}G-${wLosses}P`,
      };
    });
  } catch (err) {
    console.warn("Fallo cálculo dinámico de semanas 2026, usando semanas limpias:", err);
    return buildEmptyWeeks();
  }
}

/**
 * Obtiene los detalles y el MVP del último encuentro jugado en la fase indicada.
 */
export async function getLastGameDetail(
  season = ACTIVE_SEASON,
  phase: LeonesStatsPhase = "regular"
): Promise<LastGameDetail | null> {
  try {
    const canonicalGames = await getCanonicalPlayedGames(season, { phase, teamId: 695 });
    const rawGames = sortGamesByDate(canonicalGames, "desc").slice(0, 1);

    if (rawGames && rawGames.length > 0) {
      const g = rawGames[0];
      const isHomeLeones = Number(g.home_team_id) === 695;
      const homeTeam = getTeam(Number(g.home_team_id));
      const awayTeam = getTeam(Number(g.away_team_id));
      const homeScore = Number(g.home_score ?? 0);
      const awayScore = Number(g.away_score ?? 0);
      const leonesScore = isHomeLeones ? homeScore : awayScore;
      const oppScore = isHomeLeones ? awayScore : homeScore;
      const leonesWon = leonesScore > oppScore;

      const effDate = getVenezuelanDate(g.game_date, g.game_datetime);
      let gameDateFormatted = effDate || g.game_date || "";
      if (effDate && effDate.length >= 10) {
        const parts = effDate.slice(0, 10).split("-");
        const months = [
          "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
          "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
        ];
        const mIndex = parseInt(parts[1], 10) - 1;
        gameDateFormatted = `${parseInt(parts[2], 10)} de ${months[mIndex]}, ${parts[0]}`;
      }

      let mvp: GameMVP | null = season === 2025 && phase === "regular" ? BASELINE_2025_LAST_GAME.mvp : null;
      let topBatter: GameMVP | null = null;
      let topPitcher: GameMVP | null = null;

      try {
        const { processGameWpa } = await import("./wpa-engine");
        const targetGamePk = Number(g.game_pk || g.id);
        const gameWpa = await processGameWpa(targetGamePk);

        const gameIdList = Array.from(new Set([g.id, g.game_pk].filter(Boolean).map(Number)));

        // 1. Obtener estadísticas canónicas de caja de bateo y pitcheo de Leones (team 695)
        let { battingRows: batRows, pitchingRows: pitRows } = await getCanonicalGameBoxscoreRows(
          season,
          gameIdList,
          695
        );

        // Fallback directo al feed/live de MLB si el boxscore aún no estuviera disponible
        if (!batRows || batRows.length === 0 || !pitRows || pitRows.length === 0) {
          const feed = await fetchGameLiveFeed(targetGamePk);
          const leoBox = feed?.liveData?.boxscore?.teams?.[isHomeLeones ? "home" : "away"];
          if (leoBox?.players) {
            if (!batRows || batRows.length === 0) {
              const batters: number[] = Array.isArray(leoBox.batters) ? leoBox.batters : [];
              batRows = batters
                .map((pId: number) => {
                  const pData = leoBox.players[`ID${pId}`];
                  const b = pData?.stats?.batting;
                  if (!b) return null;
                  return {
                    game_id: targetGamePk,
                    player_id: pId,
                    team_id: 695,
                    player_name: pData?.person?.fullName || "Bateador",
                    ab: Number(b.atBats ?? 0),
                    r: Number(b.runs ?? 0),
                    h: Number(b.hits ?? 0),
                    doubles: Number(b.doubles ?? 0),
                    triples: Number(b.triples ?? 0),
                    hr: Number(b.homeRuns ?? 0),
                    rbi: Number(b.rbi ?? 0),
                    bb: Number(b.baseOnBalls ?? 0),
                    so: Number(b.strikeOuts ?? 0),
                    sb: Number(b.stolenBases ?? 0),
                    cs: Number(b.caughtStealing ?? 0),
                    hbp: Number(b.hitByPitch ?? 0),
                    sf: Number(b.sacFlies ?? 0),
                    sh: Number(b.sacBunts ?? 0),
                  };
                })
                .filter(Boolean);
            }
            if (!pitRows || pitRows.length === 0) {
              const pitchers: number[] = Array.isArray(leoBox.pitchers) ? leoBox.pitchers : [];
              pitRows = pitchers
                .map((pId: number) => {
                  const pData = leoBox.players[`ID${pId}`];
                  const p = pData?.stats?.pitching;
                  if (!p) return null;
                  const ipStr = String(p.inningsPitched || "0.0");
                  const [wholeStr, fracStr] = ipStr.split(".");
                  const ipDec =
                    (parseInt(wholeStr || "0", 10) || 0) + (parseInt(fracStr || "0", 10) || 0) / 3;
                  return {
                    game_id: targetGamePk,
                    player_id: pId,
                    team_id: 695,
                    player_name: pData?.person?.fullName || "Lanzador",
                    ip_string: ipStr,
                    ip_decimal: ipDec,
                    h: Number(p.hits ?? 0),
                    r: Number(p.runs ?? 0),
                    er: Number(p.earnedRuns ?? 0),
                    bb: Number(p.baseOnBalls ?? 0),
                    so: Number(p.strikeOuts ?? 0),
                    hr: Number(p.homeRuns ?? 0),
                  };
                })
                .filter(Boolean);
            }
          }
        }

          const batterMap: Record<number, any> = {};
          if (batRows) {
            for (const r of batRows) {
              batterMap[Number(r.player_id)] = r;
            }
          }

          const pitcherMap: Record<number, any> = {};
          if (pitRows) {
            for (const r of pitRows) {
              pitcherMap[Number(r.player_id)] = r;
            }
          }

          // 2. Extraer WPA por jugador de Leones en este encuentro
          const batterWpa: Record<number, { id: number; name: string; wpa: number; clutch: number }> = {};
          const pitcherWpa: Record<number, { id: number; name: string; wpa: number; clutch: number }> = {};

          if (gameWpa && gameWpa.plays && gameWpa.plays.length > 0) {
            for (const p of gameWpa.plays) {
              if (p.leonesBatting) {
                const bId = p.batterId;
                if (!bId) continue;
                if (!batterWpa[bId]) {
                  batterWpa[bId] = { id: bId, name: p.batter, wpa: 0, clutch: 0 };
                }
                batterWpa[bId].wpa += p.wpa;
                batterWpa[bId].clutch += p.wpa - p.wpaLi;
              } else {
                const pId = p.pitcherId;
                if (!pId) continue;
                if (!pitcherWpa[pId]) {
                  pitcherWpa[pId] = { id: pId, name: p.pitcher, wpa: 0, clutch: 0 };
                }
                pitcherWpa[pId].wpa += p.wpa;
                pitcherWpa[pId].clutch += p.wpa - p.wpaLi;
              }
            }
          }

          // Incluir jugadores presentes en boxscore aunque su WPA sea 0
          if (batRows) {
            for (const b of batRows) {
              const bId = Number(b.player_id);
              if (!batterWpa[bId]) {
                batterWpa[bId] = {
                  id: bId,
                  name: b.player_name || (b.players && b.players.full_name) || "Bateador",
                  wpa: 0,
                  clutch: 0,
                };
              }
            }
          }

          if (pitRows) {
            for (const p of pitRows) {
              const pId = Number(p.player_id);
              if (!pitcherWpa[pId]) {
                pitcherWpa[pId] = {
                  id: pId,
                  name: p.player_name || (p.players && p.players.full_name) || "Lanzador",
                  wpa: 0,
                  clutch: 0,
                };
              }
            }
          }

          // 3. Evaluar y rankear Bateadores por WPA (criterio sabermétrico primario Tango RE24)
          const rankedBatters = Object.values(batterWpa).map((b) => {
            const stats = batterMap[b.id] || {};
            const h = stats.h ?? 0;
            const ab = stats.ab ?? 0;
            const hr = stats.hr ?? 0;
            const rbi = stats.rbi ?? 0;
            const runs = stats.r ?? 0;
            const bb = stats.bb ?? 0;
            const tieBreaker = (hr * 10) + (rbi * 5) + (h * 3) + (runs * 2) + bb;
            const statsSummary = ab > 0 ? `${h}-${ab}${hr > 0 ? `, ${hr} HR` : ""}, ${rbi} CI` : `${b.wpa >= 0 ? `+${b.wpa.toFixed(3)}` : b.wpa.toFixed(3)} WPA`;
            return {
              ...b,
              statsSummary,
              tieBreaker,
            };
          }).sort((a, b) => {
            // Prioridad absoluta: mayor WPA (Win Probability Added)
            const diff = b.wpa - a.wpa;
            if (Math.abs(diff) >= 0.01) {
              return diff;
            }
            // Desempate si el WPA es virtualmente idéntico (< 0.010)
            return b.tieBreaker - a.tieBreaker;
          });

          if (rankedBatters.length > 0) {
            const bestBat = rankedBatters[0];
            const headline = bestBat.wpa > 0
              ? `${bestBat.statsSummary} — Mayor impacto de victoria (+${bestBat.wpa.toFixed(3)} WPA)`
              : `${bestBat.statsSummary} — Destacado ofensivo (${bestBat.wpa >= 0 ? `+${bestBat.wpa.toFixed(3)}` : bestBat.wpa.toFixed(3)} WPA)`;
            topBatter = {
              playerId: bestBat.id,
              playerName: bestBat.name,
              playerAvatar: getPlayerHeadshotUrl(bestBat.id),
              wpaTotal: Number(bestBat.wpa.toFixed(3)),
              wpaBat: Number(bestBat.wpa.toFixed(3)),
              wpaPit: 0.0,
              clutch: Number(bestBat.clutch.toFixed(3)),
              headline,
              type: "batter",
              statsSummary: bestBat.statsSummary,
            };
          }

          // 4. Evaluar y rankear Lanzadores con Tom Tango Game Score v2 y WPA
          const rankedPitchers = Object.values(pitcherWpa).map((p) => {
            const stats = pitcherMap[p.id] || {};
            const ipDec = Number(stats.ip_decimal || 0);
            const outs = Math.round(ipDec * 3);
            const so = Number(stats.so || 0);
            const bb = Number(stats.bb || 0);
            const h = Number(stats.h || 0);
            const er = Number(stats.er || 0);
            const runs = Number(stats.r ?? er);
            const unearned = Math.max(0, runs - er);

            // Fórmula oficial Tango Game Score v2:
            // 40 + (2 * outs) + (1 * so) - (2 * bb) - (2 * h) - (3 * er) - (1 * unearned)
            const gameScore = outs > 0
              ? Math.max(0, Math.round(40 + (2 * outs) + (1 * so) - (2 * bb) - (2 * h) - (3 * er) - (1 * unearned)))
              : 40;

            const ipString = stats.ip_string || (ipDec > 0 ? `${Math.floor(ipDec)}.${Math.round((ipDec % 1) * 3)}` : "0.0");
            const statsSummary = `${ipString} IP, ${er} CL, ${so} K, ${bb} BB`;
            return {
              ...p,
              statsSummary,
              gameScore,
            };
          }).sort((a, b) => {
            // Prioridad: WPA de pitcheo; desempate por Game Score
            const diff = b.wpa - a.wpa;
            if (Math.abs(diff) >= 0.01) {
              return diff;
            }
            return b.gameScore - a.gameScore;
          });

          if (rankedPitchers.length > 0) {
            const bestPit = rankedPitchers[0];
            const headline = bestPit.wpa > 0
              ? `${bestPit.statsSummary} — Mayor contención (${bestPit.wpa >= 0 ? `+${bestPit.wpa.toFixed(3)}` : bestPit.wpa.toFixed(3)} WPA)`
              : `${bestPit.statsSummary} — Game Score ${bestPit.gameScore} (${bestPit.wpa >= 0 ? `+${bestPit.wpa.toFixed(3)}` : bestPit.wpa.toFixed(3)} WPA)`;
            topPitcher = {
              playerId: bestPit.id,
              playerName: bestPit.name,
              playerAvatar: getPlayerHeadshotUrl(bestPit.id),
              wpaTotal: Number(bestPit.wpa.toFixed(3)),
              wpaBat: 0.0,
              wpaPit: Number(bestPit.wpa.toFixed(3)),
              clutch: Number(bestPit.clutch.toFixed(3)),
              headline,
              type: "pitcher",
              gameScore: bestPit.gameScore,
              statsSummary: bestPit.statsSummary,
            };
          }

          // 5. Determinar MVP / Destacado General
          if (leonesWon) {
            // En victoria: lanzador con salida dominante (Game Score >= 60 y WPA > 0)
            // o que supere al bateador en WPA
            if (
              topPitcher &&
              topPitcher.wpaTotal > 0 &&
              ((topPitcher.gameScore ?? 0) >= 60 || !topBatter || topPitcher.wpaTotal >= topBatter.wpaTotal)
            ) {
              mvp = topPitcher;
            } else {
              mvp = topBatter || topPitcher;
            }
          } else {
            // En derrota: el jugador con mayor impacto positivo (WPA)
            if (topPitcher && topBatter) {
              mvp = topPitcher.wpaTotal > topBatter.wpaTotal ? topPitcher : topBatter;
            } else {
              mvp = topBatter || topPitcher;
            }
          }
        } catch (err) {
          console.warn("Fallo calculando MVP balanceado del último juego:", err);
        }

        return {
          id: Number(g.id),
          gamePk: Number(g.game_pk ?? g.id),
          gameDate: g.game_date || "",
          gameDateFormatted,
          venue: (g as { venue?: string }).venue || (isHomeLeones ? "Estadio Monumental Simón Bolívar" : "Estadio Rival"),
          homeTeamName: homeTeam.name,
          homeTeamAbbr: homeTeam.abbreviation,
          homeTeamLogo: homeTeam.logoUrl,
          homeScore,
          awayTeamName: awayTeam.name,
          awayTeamAbbr: awayTeam.abbreviation,
          awayTeamLogo: awayTeam.logoUrl,
          awayScore,
          isHomeLeones,
          leonesWon,
          mvp,
          topBatter,
          topPitcher,
        };
      }
  } catch (err) {
    console.warn("Error consultando último juego de Leones:", err);
  }
  return phase === "regular" ? BASELINE_2025_LAST_GAME : null;
}

/**
 * Obtiene los últimos N encuentros jugados por Leones en la fase indicada.
 */
export async function getRecentTrends(
  limit = 10,
  season = ACTIVE_SEASON,
  phase: LeonesStatsPhase = "regular"
): Promise<TrendGameItem[]> {
  try {
    const canonicalGames = await getCanonicalPlayedGames(season, { phase, teamId: 695 });
    const rawGames = sortGamesByDate(canonicalGames, "desc").slice(0, limit);

    if (rawGames && rawGames.length > 0) {
      return rawGames.map((g) => {
        const isHome = Number(g.home_team_id) === 695;
        const rivalId = isHome ? Number(g.away_team_id) : Number(g.home_team_id);
        const rivalTeam = getTeam(rivalId);
        const caracasScore = isHome ? Number(g.home_score ?? 0) : Number(g.away_score ?? 0);
        const rivalScore = isHome ? Number(g.away_score ?? 0) : Number(g.home_score ?? 0);
        const won = caracasScore > rivalScore;

        const effDate = getVenezuelanDate(g.game_date, g.game_datetime);
        let fecha = effDate?.slice(5) || "";
        if (effDate && effDate.length >= 10) {
          const parts = effDate.slice(0, 10).split("-");
          fecha = `${parts[2]}/${parts[1]}`;
        }

        return {
          id: Number(g.id),
          fecha,
          rivalId,
          rivalName: rivalTeam.name,
          rivalAbbr: rivalTeam.abbreviation,
          rivalLogo: rivalTeam.logoUrl,
          isHome,
          score: `${caracasScore}-${rivalScore}`,
          won,
        };
      });
    }
  } catch (err) {
    console.warn("Error consultando tendencias de Leones:", err);
  }
  return phase === "regular" ? BASELINE_2025_TRENDS.slice(0, limit) : [];
}

/**
 * Obtiene los líderes de bateo y pitcheo de Leones del Caracas en la fase indicada.
 */
export async function getCaracasTeamLeaders(
  season = ACTIVE_SEASON,
  phase: LeonesStatsPhase = "regular"
): Promise<{
  batters: BatterLeaderItem[];
  pitchers: PitcherLeaderItem[];
}> {
  const gameType = phaseToMlbGameType(phase);
  try {
    // Filtrar con mínimo 0.1 IP para excluir bateadores o lanzadores sin outs registrados
    const [rawBatters, rawPitchers] = await Promise.all([
      getBattingStats(season, gameType, 695, 10, 0),
      getPitchingStats(season, gameType, 695, 10, 0.1),
    ]);

    const batters: BatterLeaderItem[] =
      rawBatters && rawBatters.length > 0
        ? rawBatters.slice(0, 5).map((b) => ({
            playerId: b.playerId,
            playerName: b.playerName,
            avatarUrl: b.playerAvatar,
            avg: b.avg ? b.avg.toFixed(3).replace(/^0+/, "") : ".000",
            hr: b.homeRuns,
            rbi: b.rbi,
            ops: b.ops ? b.ops.toFixed(3).replace(/^0+/, "") : ".000",
            ab: b.atBats,
            h: b.hits,
          }))
        : (season === 2025 && phase === "regular" ? BASELINE_2025_BATTERS : []);

    // Filtrar estrictamente lanzadores con al menos 0.1 IP (1 out registrado)
    const qualifiedPitchers = (rawPitchers || []).filter(
      (p) => (p.inningsPitched || 0) >= 0.1
    );

    const pitchers: PitcherLeaderItem[] =
      qualifiedPitchers.length > 0
        ? qualifiedPitchers.slice(0, 5).map((p) => ({
            playerId: p.playerId,
            playerName: p.playerName,
            avatarUrl: p.playerAvatar,
            era: p.era.toFixed(2),
            whip: p.whip.toFixed(2),
            ip: p.inningsDisplay,
            so: p.strikeouts,
            bb: p.walks,
          }))
        : (season === 2025 && phase === "regular" ? BASELINE_2025_PITCHERS : []);

    return { batters, pitchers };
  } catch (error) {
    console.warn("Fallo consulta de líderes, usando baseline:", error);
    return {
      batters: season === 2025 && phase === "regular" ? BASELINE_2025_BATTERS : [],
      pitchers: season === 2025 && phase === "regular" ? BASELINE_2025_PITCHERS : [],
    };
  }
}

/**
 * Mapeo de metadata de canales lineales y de señal abierta.
 */
interface ChannelConfig {
  key: string;
  name: string;
  logo: string;
}

const LINEAR_CHANNELS: Record<string, ChannelConfig> = {
  "bym sport": { key: "bym", name: "ByM Sport", logo: "/assets/channels/bym.png" },
  "1baseball": { key: "1baseball", name: "1Baseball Network", logo: "/assets/channels/one_baseball.png" },
  "ivc": { key: "ivc", name: "IVC", logo: "/assets/channels/ivc.png" },
  "televen": { key: "televen", name: "Televen", logo: "/assets/channels/televen.svg" },
  "venevisión": { key: "venevision", name: "Venevisión", logo: "/assets/channels/venevision.svg" },
  "venevision": { key: "venevision", name: "Venevisión", logo: "/assets/channels/venevision.svg" },
  "meridiano tv": { key: "meridiano", name: "Meridiano TV", logo: "/assets/channels/meridiano.png" },
  "meridiano": { key: "meridiano", name: "Meridiano TV", logo: "/assets/channels/meridiano.png" },
  "lvbp youtube": { key: "youtube", name: "LVBP YouTube", logo: "/assets/channels/youtube.svg" },
  "youtube": { key: "youtube", name: "LVBP YouTube", logo: "/assets/channels/youtube.svg" },
  "simpletv": { key: "simpletv", name: "SimpleTV", logo: "/assets/channels/simpletv.png" },
};

/**
 * Calcula el récord y cantidad de juegos asignados por cada canal de transmisión.
 * Excluye rigurosamente a BeisbolPlay de la comparativa competitiva.
 */
export async function getBroadcastChannelRecords(
  season = 2026,
  phase: LeonesStatsPhase = "regular"
): Promise<BroadcastChannelRecord[]> {
  const events = calendarData?.events || [];
  const channelMap: Record<
    string,
    {
      name: string;
      logo: string;
      scheduled: number;
      played: number;
      wins: number;
      losses: number;
    }
  > = {};

  // Inicializar canales lineales estándar
  Object.values(LINEAR_CHANNELS).forEach((cfg) => {
    if (!channelMap[cfg.key]) {
      channelMap[cfg.key] = {
        name: cfg.name,
        logo: cfg.logo,
        scheduled: 0,
        played: 0,
        wins: 0,
        losses: 0,
      };
    }
  });

  // Contabilizar juegos asignados en el calendario oficial 2026-2027
  events.forEach((ev) => {
    const rawTransmission = (ev.transmission || "").toLowerCase();
    const parts = rawTransmission.split(",").map((p) => p.trim());

    parts.forEach((part) => {
      // Excluir BeisbolPlay (transmite el 100%)
      if (part.includes("beisbolplay")) return;

      for (const [pattern, cfg] of Object.entries(LINEAR_CHANNELS)) {
        if (part === pattern || part.includes(pattern)) {
          if (channelMap[cfg.key]) {
            channelMap[cfg.key].scheduled += 1;
          }
          break;
        }
      }
    });
  });

  // Cruzar resultados jugados canónicos (Supabase + MLB Stats API) para acumular wins y losses
  try {
    const rawGames = await getCanonicalPlayedGames(season, { phase, teamId: 695 });

    if (rawGames && rawGames.length > 0) {
      rawGames.forEach((g) => {
        const effDate = getVenezuelanDate(g.game_date, g.game_datetime);
        const matchedEvent = events.find((ev) => ev.date === effDate);
        if (!matchedEvent) return;

        const isHome = Number(g.home_team_id) === 695;
        const leonesScore = isHome ? Number(g.home_score ?? 0) : Number(g.away_score ?? 0);
        const oppScore = isHome ? Number(g.away_score ?? 0) : Number(g.home_score ?? 0);
        const won = leonesScore > oppScore;

        const rawTrans = (matchedEvent.transmission || "").toLowerCase();
        const parts = rawTrans.split(",").map((p) => p.trim());

        parts.forEach((part) => {
          if (part.includes("beisbolplay")) return;
          for (const [pattern, cfg] of Object.entries(LINEAR_CHANNELS)) {
            if (part === pattern || part.includes(pattern)) {
              if (channelMap[cfg.key]) {
                channelMap[cfg.key].played += 1;
                if (won) channelMap[cfg.key].wins += 1;
                else channelMap[cfg.key].losses += 1;
              }
              break;
            }
          }
        });
      });
    }
  } catch {
    // Silencioso: mantendrá scheduled y played=0
  }

  // Filtrar solo los canales que tienen al menos 1 juego programado o jugado
  const results: BroadcastChannelRecord[] = Object.entries(channelMap)
    .filter(([_, data]) => data.scheduled > 0 || data.played > 0)
    .map(([key, data]) => {
      const pctVal = data.played > 0 ? (data.wins / data.played).toFixed(3).replace(/^0+/, "") : ".000";
      return {
        channelKey: key,
        channelName: data.name,
        logoUrl: data.logo,
        scheduledGames: data.scheduled,
        gamesPlayed: data.played,
        wins: data.wins,
        losses: data.losses,
        record: `${data.wins}G-${data.losses}P`,
        pct: pctVal.startsWith(".") ? pctVal : `.${pctVal}`,
      };
    });

  // Ordenar descendentemente por juegos asignados
  results.sort((a, b) => b.scheduledGames - a.scheduledGames);
  return results;
}

const LVBP_RIVALS: number[] = [696, 698, 693, 699, 692, 694, 697];

/**
 * Obtiene el récord de series particulares de Leones del Caracas contra los rivales de la fase.
 * En ronda regular: 8 encuentros contra cada franquicia. En postemporada: solo rivales enfrentados.
 */
export async function getHeadToHeadRecords(
  season = ACTIVE_SEASON,
  phase: LeonesStatsPhase = "regular"
): Promise<HeadToHeadRecord[]> {
  const defaultRecords: HeadToHeadRecord[] =
    phase === "regular"
      ? LVBP_RIVALS.map((rivalId) => {
          const rival = getTeam(rivalId);
          return {
            rivalId,
            rivalName: rival.name,
            rivalAbbr: rival.abbreviation,
            rivalLogo: rival.logoUrl,
            scheduledGames: 8,
            gamesPlayed: 0,
            remainingGames: 8,
            wins: 0,
            losses: 0,
            record: "0G-0P",
            pct: ".000",
            runsFor: 0,
            runsAgainst: 0,
            runDiff: "0",
            homeRecord: "0-0",
            awayRecord: "0-0",
            statusText: "Sin disputar",
          };
        })
      : [];

  try {
    const rawGames = await getCanonicalPlayedGames(season, { phase, teamId: 695 });

    if (!rawGames || rawGames.length === 0) {
      return defaultRecords;
    }

    const rivalMap: Record<
      number,
      {
        played: number;
        wins: number;
        losses: number;
        homeWins: number;
        homeLosses: number;
        awayWins: number;
        awayLosses: number;
        runsFor: number;
        runsAgainst: number;
      }
    > = {};

    LVBP_RIVALS.forEach((id) => {
      rivalMap[id] = {
        played: 0,
        wins: 0,
        losses: 0,
        homeWins: 0,
        homeLosses: 0,
        awayWins: 0,
        awayLosses: 0,
        runsFor: 0,
        runsAgainst: 0,
      };
    });

    rawGames.forEach((g) => {
      const isHome = Number(g.home_team_id) === 695;
      const rivId = isHome ? Number(g.away_team_id) : Number(g.home_team_id);
      if (!rivalMap[rivId]) return;

      const cScore = isHome ? Number(g.home_score ?? 0) : Number(g.away_score ?? 0);
      const oScore = isHome ? Number(g.away_score ?? 0) : Number(g.home_score ?? 0);
      const won = cScore > oScore;

      rivalMap[rivId].played += 1;
      if (won) {
        rivalMap[rivId].wins += 1;
        if (isHome) rivalMap[rivId].homeWins += 1;
        else rivalMap[rivId].awayWins += 1;
      } else {
        rivalMap[rivId].losses += 1;
        if (isHome) rivalMap[rivId].homeLosses += 1;
        else rivalMap[rivId].awayLosses += 1;
      }
      rivalMap[rivId].runsFor += cScore;
      rivalMap[rivId].runsAgainst += oScore;
    });

    const activeRivals =
      phase === "regular"
        ? LVBP_RIVALS
        : LVBP_RIVALS.filter((id) => rivalMap[id].played > 0);

    return activeRivals.map((rivalId) => {
      const rival = getTeam(rivalId);
      const stats = rivalMap[rivalId];
      const scheduledGames = phase === "regular" ? 8 : stats.played;
      const remainingGames =
        phase === "regular" ? Math.max(0, scheduledGames - stats.played) : 0;
      const pctVal =
        stats.played > 0
          ? (stats.wins / stats.played).toFixed(3).replace(/^0+/, "")
          : ".000";
      const diffVal = stats.runsFor - stats.runsAgainst;
      const runDiff = diffVal > 0 ? `+${diffVal}` : `${diffVal}`;

      let statusText = "Sin disputar";
      if (stats.played > 0) {
        if (stats.wins > stats.losses) {
          statusText = `Leones lidera ${stats.wins}-${stats.losses}`;
        } else if (stats.losses > stats.wins) {
          statusText = `${rival.abbreviation} lidera ${stats.losses}-${stats.wins}`;
        } else {
          statusText = `Empatada ${stats.wins}-${stats.losses}`;
        }
      }

      return {
        rivalId,
        rivalName: rival.name,
        rivalAbbr: rival.abbreviation,
        rivalLogo: rival.logoUrl,
        scheduledGames,
        gamesPlayed: stats.played,
        remainingGames,
        wins: stats.wins,
        losses: stats.losses,
        record: `${stats.wins}G-${stats.losses}P`,
        pct: pctVal.startsWith(".") ? pctVal : `.${pctVal}`,
        runsFor: stats.runsFor,
        runsAgainst: stats.runsAgainst,
        runDiff,
        homeRecord: `${stats.homeWins}-${stats.homeLosses}`,
        awayRecord: `${stats.awayWins}-${stats.awayLosses}`,
        statusText,
      };
    });
  } catch (error) {
    console.warn("Fallo cálculo de series particulares, usando predeterminadas:", error);
    return defaultRecords;
  }
}

/**
 * Obtiene toda la información consolidada para la suite de pestañas del Centro de Mando.
 */
export async function getDashboardTabsData(
  season = ACTIVE_SEASON,
  phase: LeonesStatsPhase = "regular"
): Promise<DashboardTabsData> {
  const [advancedStats, weeklyRecords, lastGame, trends, leaders, channelRecords, h2hRecords, streaks] =
    await Promise.all([
      getLeonesAdvancedStats(season, phase),
      getWeeklyRecords(season, phase),
      getLastGameDetail(season, phase),
      getRecentTrends(10, season, phase),
      getCaracasTeamLeaders(season, phase),
      getBroadcastChannelRecords(season, phase),
      getHeadToHeadRecords(season, phase),
      getStreaksData(season, phase).catch((err) => {
        console.error("Error al cargar rachas en dashboard:", err);
        return null;
      }),
    ]);

  return {
    advancedStats,
    weeklyRecords,
    lastGame,
    trends,
    leaders,
    channelRecords,
    h2hRecords,
    streaks: streaks || undefined,
  };
}
