import { TeamStanding } from "@/types/sports";
import {
  CompactMagicBadge,
  DatedScheduledGame,
  H2HRecord,
  H2HStatus,
  MagicNumbersReport,
  MilestoneKey,
  MilestoneMagicInfo,
  MilestoneStatus,
  PlayedRegularGame,
  TeamMagicNumbers,
  TodayScenarioAlert,
} from "@/types/magic-numbers";
import { getVenezuelanToday } from "@/lib/utils";

export const TOTAL_LVBP_REGULAR_GAMES = 56;

const BASE_ELO = 1500;
const HOME_ADVANTAGE = 35;
const DEFAULT_SIMULATIONS = 2000;
const MIN_PROBABLE_DATE_THRESHOLD = 0.05;

const SPANISH_MONTHS_SHORT = [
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

interface MilestoneMeta {
  key: MilestoneKey;
  label: string;
  shortLabel: string;
  cutoffRank: 1 | 4 | 5 | 6;
}

const MILESTONE_META: MilestoneMeta[] = [
  { key: "firstPlace", label: "1° Lugar", shortLabel: "1° Lugar", cutoffRank: 1 },
  { key: "top4", label: "Top 4 Directo", shortLabel: "Top 4", cutoffRank: 4 },
  { key: "top5", label: "Top 5 Localía Comodín", shortLabel: "Top 5", cutoffRank: 5 },
  { key: "top6", label: "Top 6 Postemporada", shortLabel: "Top 6", cutoffRank: 6 },
];

const TODAY_CLINCH_MILESTONES: MilestoneKey[] = ["firstPlace", "top4", "top6"];

export interface ComputeMagicNumbersInput {
  season: number;
  standings: TeamStanding[];
  playedGames: PlayedRegularGame[];
  scheduledGames: DatedScheduledGame[];
  todayDate?: string;
  nSimulations?: number;
}

interface DaySchedule {
  date: string;
  games: DatedScheduledGame[];
}

interface TeamState {
  idx: number;
  teamId: number;
  teamName: string;
  teamAbbr: string;
  logoUrl: string;
  wins: number;
  losses: number;
  gamesPlayed: number;
  pct: number;
  runDifferential: number;
  elo: number;
  currentRank: number;
}

/**
 * Formatea una fecha ISO ("YYYY-MM-DD") al formato corto en español ("20 Dic").
 */
export function formatShortSpanishDate(isoDate: string): string {
  const clean = (isoDate || "").trim().slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return isoDate;
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (!Number.isFinite(day) || monthIdx < 0 || monthIdx >= 12) return isoDate;
  return `${day} ${SPANISH_MONTHS_SHORT[monthIdx]}`;
}

/**
 * Formatea una ventana de fechas ISO en español compacto ("18–22 Dic" o "29 Nov – 3 Dic").
 */
export function formatDateWindow(start: string, end: string): string {
  const s = (start || "").trim().slice(0, 10);
  const e = (end || "").trim().slice(0, 10);
  if (!s && !e) return "";
  if (!s) return formatShortSpanishDate(e);
  if (!e || s === e) return formatShortSpanishDate(s);

  const sp = s.split("-");
  const ep = e.split("-");
  if (sp.length === 3 && ep.length === 3 && sp[0] === ep[0] && sp[1] === ep[1]) {
    const monthIdx = parseInt(sp[1], 10) - 1;
    const d1 = parseInt(sp[2], 10);
    const d2 = parseInt(ep[2], 10);
    if (monthIdx >= 0 && monthIdx < 12 && Number.isFinite(d1) && Number.isFinite(d2)) {
      return `${d1}–${d2} ${SPANISH_MONTHS_SHORT[monthIdx]}`;
    }
  }
  return `${formatShortSpanishDate(s)} – ${formatShortSpanishDate(e)}`;
}

function getEffectiveGames(wins: number, losses: number): number {
  return Math.max(TOTAL_LVBP_REGULAR_GAMES, wins + losses);
}

function getMaxWins(wins: number, losses: number): number {
  return getEffectiveGames(wins, losses) - losses;
}

function expectedScore(rHome: number, rAway: number): number {
  return 1.0 / (1.0 + Math.pow(10, (rAway - (rHome + HOME_ADVANTAGE)) / 400.0));
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSeed(season: number, todayDate: string, teams: TeamState[]): number {
  const canonicalRecords = [...teams]
    .sort((a, b) => a.teamId - b.teamId)
    .map((t) => `${t.teamId}:${t.wins}:${t.losses}:${Math.round(t.elo * 10)}`)
    .join("|");
  return hashSeed(`${season}#${todayDate}#${canonicalRecords}`);
}

function groupScheduledByDate(scheduledGames: DatedScheduledGame[]): DaySchedule[] {
  const byDate = new Map<string, DatedScheduledGame[]>();
  for (const g of scheduledGames) {
    const date = (g.date || "").trim().slice(0, 10);
    if (!date || !g.homeTeamId || !g.awayTeamId || g.homeTeamId === g.awayTeamId) continue;
    let list = byDate.get(date);
    if (!list) {
      list = [];
      byDate.set(date, list);
    }
    list.push({ date, homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId });
  }
  return Array.from(byDate.keys())
    .sort((a, b) => a.localeCompare(b))
    .map((date) => ({ date, games: byDate.get(date)! }));
}

function compareMagicRivalIdx(
  idxA: number,
  idxB: number,
  wins: Int32Array,
  losses: Int32Array,
  teams: TeamState[]
): number {
  const maxA = getMaxWins(wins[idxA], losses[idxA]);
  const maxB = getMaxWins(wins[idxB], losses[idxB]);
  if (maxB !== maxA) return maxB - maxA;
  if (wins[idxB] !== wins[idxA]) return wins[idxB] - wins[idxA];
  const gpA = wins[idxA] + losses[idxA];
  const gpB = wins[idxB] + losses[idxB];
  const pctA = gpA > 0 ? wins[idxA] / gpA : teams[idxA].pct;
  const pctB = gpB > 0 ? wins[idxB] / gpB : teams[idxB].pct;
  if (pctB !== pctA) return pctB - pctA;
  return teams[idxB].runDifferential - teams[idxA].runDifferential;
}

function compareElimRivalIdx(
  idxA: number,
  idxB: number,
  wins: Int32Array,
  losses: Int32Array,
  teams: TeamState[]
): number {
  if (wins[idxB] !== wins[idxA]) return wins[idxB] - wins[idxA];
  if (losses[idxA] !== losses[idxB]) return losses[idxA] - losses[idxB];
  return teams[idxB].runDifferential - teams[idxA].runDifferential;
}

/**
 * Calcula el número mágico actual M_k para teamIdx sobre arreglos mutables (sin asignaciones innecesarias si se reutiliza buffer).
 */
function computeMagicNumberForArrays(
  teamIdx: number,
  cutoffRank: number,
  wins: Int32Array,
  losses: Int32Array,
  teams: TeamState[]
): number {
  const rivals: number[] = [];
  for (let i = 0; i < teams.length; i++) {
    if (i !== teamIdx) rivals.push(i);
  }
  if (rivals.length < cutoffRank) return 0;
  rivals.sort((a, b) => compareMagicRivalIdx(a, b, wins, losses, teams));
  const keyIdx = rivals[cutoffRank - 1];
  const keyMaxWins = getMaxWins(wins[keyIdx], losses[keyIdx]);
  return keyMaxWins + 1 - wins[teamIdx];
}

function computeElimNumberForArrays(
  teamIdx: number,
  cutoffRank: number,
  wins: Int32Array,
  losses: Int32Array,
  teams: TeamState[]
): number {
  const rivals: number[] = [];
  for (let i = 0; i < teams.length; i++) {
    if (i !== teamIdx) rivals.push(i);
  }
  if (rivals.length < cutoffRank) return 999;
  rivals.sort((a, b) => compareElimRivalIdx(a, b, wins, losses, teams));
  const gateIdx = rivals[cutoffRank - 1];
  const teamMaxWins = getMaxWins(wins[teamIdx], losses[teamIdx]);
  return teamMaxWins + 1 - wins[gateIdx];
}

function buildH2HRecord(
  teamA: TeamState,
  rival: TeamState,
  playedGames: PlayedRegularGame[],
  scheduledGames: DatedScheduledGame[]
): H2HRecord {
  let wins = 0;
  let losses = 0;
  for (const g of playedGames) {
    const isHome = g.homeTeamId === teamA.teamId && g.awayTeamId === rival.teamId;
    const isAway = g.awayTeamId === teamA.teamId && g.homeTeamId === rival.teamId;
    if (!isHome && !isAway) continue;
    if (g.homeScore === g.awayScore) continue;
    const aWon = isHome ? g.homeScore > g.awayScore : g.awayScore > g.homeScore;
    if (aWon) wins++;
    else losses++;
  }

  let remaining = 0;
  for (const g of scheduledGames) {
    if (
      (g.homeTeamId === teamA.teamId && g.awayTeamId === rival.teamId) ||
      (g.awayTeamId === teamA.teamId && g.homeTeamId === rival.teamId)
    ) {
      remaining++;
    }
  }

  const ownsTiebreaker = wins > losses + remaining;
  const lostTiebreaker = losses > wins + remaining;
  let status: H2HStatus;
  if (ownsTiebreaker) status = "clinched_advantage";
  else if (lostTiebreaker) status = "clinched_disadvantage";
  else if (wins > losses) status = "leading";
  else if (wins < losses) status = "trailing";
  else status = "tied";

  return {
    rivalTeamId: rival.teamId,
    rivalName: rival.teamName,
    rivalAbbr: rival.teamAbbr,
    wins,
    losses,
    remaining,
    status,
    ownsTiebreaker,
  };
}

function buildMinPathText(
  meta: MilestoneMeta,
  status: MilestoneStatus,
  magicNumber: number | null,
  h2hAdjustedMagicNumber: number | null,
  keyRivalAbbr: string | null,
  gamesRemaining: number,
  selfControlled: boolean
): string {
  if (status === "clinched") {
    return `${meta.label} asegurado`;
  }
  if (status === "eliminated" || magicNumber === null) {
    return `Sin opción matemática para ${meta.shortLabel}`;
  }
  if (selfControlled) {
    const winLabel = magicNumber === 1 ? "victoria propia" : "victorias propias";
    if (h2hAdjustedMagicNumber !== null && h2hAdjustedMagicNumber < magicNumber && keyRivalAbbr) {
      if (h2hAdjustedMagicNumber === 0) {
        return `Controla su destino con ventaja directa sobre ${keyRivalAbbr}`;
      }
      const adjLabel = h2hAdjustedMagicNumber === 1 ? "victoria" : "victorias";
      return `Controla su destino: ${magicNumber} ${winLabel} (${h2hAdjustedMagicNumber} ${adjLabel} con ventaja ante ${keyRivalAbbr})`;
    }
    return `Controla su destino: ${magicNumber} ${winLabel} aseguran ${meta.shortLabel}`;
  }
  const neededRivalLosses = Math.max(1, magicNumber - gamesRemaining);
  const lossLabel = neededRivalLosses === 1 ? "derrota de rivales" : "derrotas de rivales";
  if (gamesRemaining <= 0) {
    return `No le restan juegos; requiere ${neededRivalLosses} ${lossLabel}`;
  }
  return `Requiere ganar sus ${gamesRemaining} juegos y ${neededRivalLosses} ${lossLabel}`;
}

function buildCompactTop4Badge(
  top4: MilestoneMagicInfo,
  top6: MilestoneMagicInfo
): CompactMagicBadge {
  if (top4.status === "clinched") {
    return {
      display: "✓",
      kind: "clinched",
      tooltip: "Clasificado directo al Round Robin (Top 4 asegurado)",
    };
  }
  if (top4.status === "alive" && top4.magicNumber !== null) {
    return {
      display: String(top4.magicNumber),
      kind: "magic",
      tooltip: `Número mágico ${top4.magicNumber} para asegurar clasificación directa (Top 4)`,
    };
  }
  if (top6.status === "eliminated") {
    return {
      display: "✗",
      kind: "eliminated",
      tooltip: "Eliminado de la postemporada (sin opción al Top 6)",
    };
  }
  if (top6.status === "clinched") {
    return {
      display: "COM",
      kind: "elimination",
      tooltip: "Sin opción al Top 4 directo; clasificado al comodín (Top 6 asegurado)",
    };
  }
  const eNum = top6.eliminationNumber ?? 0;
  return {
    display: `E${eNum}`,
    kind: "elimination",
    tooltip: `Sin opción al Top 4 directo; número de eliminación ${eNum} para el Top 6`,
  };
}

function computeEarliestPossibleDate(
  teamIdx: number,
  cutoffRank: number,
  teams: TeamState[],
  teamIndexById: Map<number, number>,
  daySchedules: DaySchedule[]
): string | null {
  const n = teams.length;
  const simWins = new Int32Array(n);
  const simLosses = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    simWins[i] = teams[i].wins;
    simLosses[i] = teams[i].losses;
  }

  for (const day of daySchedules) {
    for (const g of day.games) {
      const hIdx = teamIndexById.get(g.homeTeamId);
      const aIdx = teamIndexById.get(g.awayTeamId);
      if (hIdx === undefined || aIdx === undefined) continue;

      if (hIdx === teamIdx) {
        simWins[hIdx]++;
        simLosses[aIdx]++;
      } else if (aIdx === teamIdx) {
        simWins[aIdx]++;
        simLosses[hIdx]++;
      } else {
        // En duelos entre rivales, pierde el rival con mayor maxWins (desempate por wins, pct, runDiff)
        const cmp = compareMagicRivalIdx(hIdx, aIdx, simWins, simLosses, teams);
        // cmp < 0 implica hIdx está mejor posicionado (mayor maxWins) que aIdx -> hIdx pierde
        if (cmp <= 0) {
          simLosses[hIdx]++;
          simWins[aIdx]++;
        } else {
          simLosses[aIdx]++;
          simWins[hIdx]++;
        }
      }
    }

    if (computeMagicNumberForArrays(teamIdx, cutoffRank, simWins, simLosses, teams) <= 0) {
      return day.date;
    }
  }

  return null;
}

function applyGameResult(
  winnerIdx: number,
  loserIdx: number,
  wins: Int32Array,
  losses: Int32Array
): void {
  wins[winnerIdx]++;
  losses[loserIdx]++;
}

function findTodayClinchConditions(
  teamIdx: number,
  cutoffRank: number,
  teams: TeamState[],
  teamIndexById: Map<number, number>,
  todayGames: DatedScheduledGame[]
): string[] | null {
  const n = teams.length;
  const team = teams[teamIdx];
  const baseWins = new Int32Array(n);
  const baseLosses = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    baseWins[i] = teams[i].wins;
    baseLosses[i] = teams[i].losses;
  }

  const teamGames: { oppIdx: number; label: string }[] = [];
  const rivalGames: { hIdx: number; aIdx: number }[] = [];

  for (const g of todayGames) {
    const hIdx = teamIndexById.get(g.homeTeamId);
    const aIdx = teamIndexById.get(g.awayTeamId);
    if (hIdx === undefined || aIdx === undefined) continue;
    if (hIdx === teamIdx) {
      applyGameResult(teamIdx, aIdx, baseWins, baseLosses);
      teamGames.push({
        oppIdx: aIdx,
        label: `Victoria de ${team.teamAbbr} ante ${teams[aIdx].teamAbbr}`,
      });
    } else if (aIdx === teamIdx) {
      applyGameResult(teamIdx, hIdx, baseWins, baseLosses);
      teamGames.push({
        oppIdx: hIdx,
        label: `Victoria de ${team.teamAbbr} ante ${teams[hIdx].teamAbbr}`,
      });
    } else {
      rivalGames.push({ hIdx, aIdx });
    }
  }

  // 1. Verificar si con las victorias de hoy del equipo ya alcanza M_k <= 0 sin depender de terceros
  if (
    teamGames.length > 0 &&
    computeMagicNumberForArrays(teamIdx, cutoffRank, baseWins, baseLosses, teams) <= 0
  ) {
    return teamGames.map((tg) => tg.label);
  }

  // 2. Construir posibles derrotas de rivales hoy (para cada juego rival, el rival con mayor maxWins pierde, o probar ambos si están empatados)
  if (rivalGames.length === 0) {
    return null;
  }

  // Ordenar juegos rivales por relevancia (mayor maxWins de sus participantes primero)
  const sortedRivalGames = [...rivalGames].sort((g1, g2) => {
    const max1 = Math.max(
      getMaxWins(baseWins[g1.hIdx], baseLosses[g1.hIdx]),
      getMaxWins(baseWins[g1.aIdx], baseLosses[g1.aIdx])
    );
    const max2 = Math.max(
      getMaxWins(baseWins[g2.hIdx], baseLosses[g2.hIdx]),
      getMaxWins(baseWins[g2.aIdx], baseLosses[g2.aIdx])
    );
    return max2 - max1;
  });

  // Búsqueda mínima exacta cuando hay pocos juegos rivales (<= 6 en una jornada LVBP)
  if (sortedRivalGames.length <= 6) {
    const m = sortedRivalGames.length;
    const totalStates = Math.pow(3, m); // 0: sin decidir, 1: h pierde (a gana), 2: a pierde (h gana)
    let bestChoices: number[] | null = null;
    let bestCount = Infinity;

    for (let mask = 1; mask < totalStates; mask++) {
      let tmp = mask;
      let count = 0;
      const choices = new Array<number>(m);
      for (let i = 0; i < m; i++) {
        const c = tmp % 3;
        tmp = Math.floor(tmp / 3);
        choices[i] = c;
        if (c !== 0) count++;
      }
      if (count >= bestCount) continue;

      const testWins = new Int32Array(baseWins);
      const testLosses = new Int32Array(baseLosses);
      for (let i = 0; i < m; i++) {
        if (choices[i] === 1) {
          applyGameResult(sortedRivalGames[i].aIdx, sortedRivalGames[i].hIdx, testWins, testLosses);
        } else if (choices[i] === 2) {
          applyGameResult(sortedRivalGames[i].hIdx, sortedRivalGames[i].aIdx, testWins, testLosses);
        }
      }

      if (computeMagicNumberForArrays(teamIdx, cutoffRank, testWins, testLosses, teams) <= 0) {
        bestCount = count;
        bestChoices = choices;
        if (bestCount === 1) break;
      }
    }

    if (bestChoices) {
      const conditions = teamGames.map((tg) => tg.label);
      for (let i = 0; i < m; i++) {
        const rg = sortedRivalGames[i];
        if (bestChoices[i] === 1) {
          conditions.push(`Derrota de ${teams[rg.hIdx].teamAbbr} ante ${teams[rg.aIdx].teamAbbr}`);
        } else if (bestChoices[i] === 2) {
          conditions.push(`Derrota de ${teams[rg.aIdx].teamAbbr} ante ${teams[rg.hIdx].teamAbbr}`);
        }
      }
      return conditions;
    }
    return null;
  }

  // Fallback greedy si hay > 6 juegos rivales el mismo día
  const greedyWins = new Int32Array(baseWins);
  const greedyLosses = new Int32Array(baseLosses);
  const picked: { winnerIdx: number; loserIdx: number }[] = [];
  for (const rg of sortedRivalGames) {
    const cmp = compareMagicRivalIdx(rg.hIdx, rg.aIdx, greedyWins, greedyLosses, teams);
    const loserIdx = cmp <= 0 ? rg.hIdx : rg.aIdx;
    const winnerIdx = loserIdx === rg.hIdx ? rg.aIdx : rg.hIdx;
    applyGameResult(winnerIdx, loserIdx, greedyWins, greedyLosses);
    picked.push({ winnerIdx, loserIdx });
    if (computeMagicNumberForArrays(teamIdx, cutoffRank, greedyWins, greedyLosses, teams) <= 0) {
      break;
    }
  }
  if (computeMagicNumberForArrays(teamIdx, cutoffRank, greedyWins, greedyLosses, teams) > 0) {
    return null;
  }
  const conditions = teamGames.map((tg) => tg.label);
  for (const p of picked) {
    conditions.push(`Derrota de ${teams[p.loserIdx].teamAbbr} ante ${teams[p.winnerIdx].teamAbbr}`);
  }
  return conditions;
}

function findTodayEliminationConditions(
  teamIdx: number,
  cutoffRank: number,
  teams: TeamState[],
  teamIndexById: Map<number, number>,
  todayGames: DatedScheduledGame[]
): string[] | null {
  const n = teams.length;
  const team = teams[teamIdx];
  const baseWins = new Int32Array(n);
  const baseLosses = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    baseWins[i] = teams[i].wins;
    baseLosses[i] = teams[i].losses;
  }

  const teamGames: { oppIdx: number; label: string }[] = [];
  const rivalGames: { hIdx: number; aIdx: number }[] = [];

  for (const g of todayGames) {
    const hIdx = teamIndexById.get(g.homeTeamId);
    const aIdx = teamIndexById.get(g.awayTeamId);
    if (hIdx === undefined || aIdx === undefined) continue;
    if (hIdx === teamIdx) {
      applyGameResult(aIdx, teamIdx, baseWins, baseLosses);
      teamGames.push({
        oppIdx: aIdx,
        label: `Derrota de ${team.teamAbbr} ante ${teams[aIdx].teamAbbr}`,
      });
    } else if (aIdx === teamIdx) {
      applyGameResult(hIdx, teamIdx, baseWins, baseLosses);
      teamGames.push({
        oppIdx: hIdx,
        label: `Derrota de ${team.teamAbbr} ante ${teams[hIdx].teamAbbr}`,
      });
    } else {
      rivalGames.push({ hIdx, aIdx });
    }
  }

  // 1. Verificar si las derrotas del equipo hoy bastan para E_k <= 0
  if (
    teamGames.length > 0 &&
    computeElimNumberForArrays(teamIdx, cutoffRank, baseWins, baseLosses, teams) <= 0
  ) {
    return teamGames.map((tg) => tg.label);
  }

  if (rivalGames.length === 0) return null;

  // 2. Búsqueda mínima exacta de resultados entre rivales que fuerzan E_k <= 0
  if (rivalGames.length <= 6) {
    const m = rivalGames.length;
    const totalStates = Math.pow(3, m);
    let bestChoices: number[] | null = null;
    let bestCount = Infinity;

    for (let mask = 1; mask < totalStates; mask++) {
      let tmp = mask;
      let count = 0;
      const choices = new Array<number>(m);
      for (let i = 0; i < m; i++) {
        const c = tmp % 3;
        tmp = Math.floor(tmp / 3);
        choices[i] = c;
        if (c !== 0) count++;
      }
      if (count >= bestCount) continue;

      const testWins = new Int32Array(baseWins);
      const testLosses = new Int32Array(baseLosses);
      for (let i = 0; i < m; i++) {
        if (choices[i] === 1) {
          applyGameResult(rivalGames[i].hIdx, rivalGames[i].aIdx, testWins, testLosses);
        } else if (choices[i] === 2) {
          applyGameResult(rivalGames[i].aIdx, rivalGames[i].hIdx, testWins, testLosses);
        }
      }

      if (computeElimNumberForArrays(teamIdx, cutoffRank, testWins, testLosses, teams) <= 0) {
        bestCount = count;
        bestChoices = choices;
        if (bestCount === 1) break;
      }
    }

    if (bestChoices) {
      const conditions = teamGames.map((tg) => tg.label);
      for (let i = 0; i < m; i++) {
        const rg = rivalGames[i];
        if (bestChoices[i] === 1) {
          conditions.push(`Victoria de ${teams[rg.hIdx].teamAbbr} ante ${teams[rg.aIdx].teamAbbr}`);
        } else if (bestChoices[i] === 2) {
          conditions.push(`Victoria de ${teams[rg.aIdx].teamAbbr} ante ${teams[rg.hIdx].teamAbbr}`);
        }
      }
      return conditions;
    }
    return null;
  }

  return null;
}

/**
 * Calcula el reporte completo de números mágicos, desempates directos, fechas mínimas,
 * escenarios de hoy y fechas probables determinísticas (P50 / P25–P75) para LVBP.
 */
export function computeMagicNumbersReport(input: ComputeMagicNumbersInput): MagicNumbersReport {
  const {
    season,
    standings,
    playedGames,
    scheduledGames,
    todayDate = getVenezuelanToday().dateString,
    nSimulations = DEFAULT_SIMULATIONS,
  } = input;

  const sortedStandings = [...standings].sort(
    (a, b) => b.pct - a.pct || b.runDifferential - a.runDifferential || b.wins - a.wins
  );

  const teams: TeamState[] = sortedStandings.map((s, idx) => ({
    idx,
    teamId: s.teamId,
    teamName: s.teamName,
    teamAbbr: s.abbreviation,
    logoUrl: s.logoUrl,
    wins: s.wins,
    losses: s.losses,
    gamesPlayed: s.gamesPlayed ?? s.wins + s.losses,
    pct: s.pct,
    runDifferential: s.runDifferential,
    elo: Number.isFinite(s.eloRating) && s.eloRating > 0 ? s.eloRating : BASE_ELO,
    currentRank: idx + 1,
  }));

  if (teams.length === 0) {
    return {
      season,
      asOfDate: todayDate,
      totalSeasonGames: TOTAL_LVBP_REGULAR_GAMES,
      isSeasonCompleted: false,
      remainingLeagueGames: scheduledGames.length,
      teams: [],
      byTeamId: {},
      todayScenarios: [],
    };
  }

  const n = teams.length;
  const teamIndexById = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    teamIndexById.set(teams[i].teamId, i);
  }

  const totalPlayedTeamGames = teams.reduce((acc, t) => acc + t.wins + t.losses, 0);
  const isSeasonCompleted =
    scheduledGames.length === 0 &&
    (teams.some((t) => t.gamesPlayed >= 50) || totalPlayedTeamGames >= 440);

  const daySchedules = groupScheduledByDate(scheduledGames);
  const todayGames = scheduledGames.filter((g) => (g.date || "").slice(0, 10) === todayDate);

  const baseWins = new Int32Array(n);
  const baseLosses = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    baseWins[i] = teams[i].wins;
    baseLosses[i] = teams[i].losses;
  }

  // Precalcular estatus base para cada equipo x hito
  const baseMilestoneStatus: MilestoneStatus[][] = Array.from({ length: n }, () =>
    new Array<MilestoneStatus>(MILESTONE_META.length)
  );
  const baseMagicNumbers: (number | null)[][] = Array.from({ length: n }, () =>
    new Array<number | null>(MILESTONE_META.length)
  );
  const baseElimNumbers: (number | null)[][] = Array.from({ length: n }, () =>
    new Array<number | null>(MILESTONE_META.length)
  );
  const baseKeyRivalIdx: (number | null)[][] = Array.from({ length: n }, () =>
    new Array<number | null>(MILESTONE_META.length)
  );

  for (let i = 0; i < n; i++) {
    const team = teams[i];
    const rivalIndices: number[] = [];
    for (let j = 0; j < n; j++) {
      if (j !== i) rivalIndices.push(j);
    }
    const rivalsMagic = [...rivalIndices].sort((a, b) =>
      compareMagicRivalIdx(a, b, baseWins, baseLosses, teams)
    );
    const rivalsElim = [...rivalIndices].sort((a, b) =>
      compareElimRivalIdx(a, b, baseWins, baseLosses, teams)
    );

    for (let m = 0; m < MILESTONE_META.length; m++) {
      const k = MILESTONE_META[m].cutoffRank;
      const keyIdx = rivalsMagic.length >= k ? rivalsMagic[k - 1] : null;
      const gateIdx = rivalsElim.length >= k ? rivalsElim[k - 1] : null;
      baseKeyRivalIdx[i][m] = keyIdx;

      if (isSeasonCompleted) {
        if (team.currentRank <= k) {
          baseMilestoneStatus[i][m] = "clinched";
          baseMagicNumbers[i][m] = 0;
          baseElimNumbers[i][m] = null;
        } else {
          baseMilestoneStatus[i][m] = "eliminated";
          baseMagicNumbers[i][m] = null;
          baseElimNumbers[i][m] = 0;
        }
        continue;
      }

      if (keyIdx === null) {
        baseMilestoneStatus[i][m] = "clinched";
        baseMagicNumbers[i][m] = 0;
        baseElimNumbers[i][m] = null;
        continue;
      }

      const rawMagic = getMaxWins(baseWins[keyIdx], baseLosses[keyIdx]) + 1 - baseWins[i];
      const rawElim =
        gateIdx !== null ? getMaxWins(baseWins[i], baseLosses[i]) + 1 - baseWins[gateIdx] : 999;

      if (rawMagic <= 0) {
        baseMilestoneStatus[i][m] = "clinched";
        baseMagicNumbers[i][m] = 0;
        baseElimNumbers[i][m] = null;
      } else if (rawElim <= 0) {
        baseMilestoneStatus[i][m] = "eliminated";
        baseMagicNumbers[i][m] = null;
        baseElimNumbers[i][m] = 0;
      } else {
        baseMilestoneStatus[i][m] = "alive";
        baseMagicNumbers[i][m] = rawMagic;
        baseElimNumbers[i][m] = rawElim;
      }
    }
  }

  // Simulación determinística día por día con mulberry32
  const simClinchDates: string[][][] = Array.from({ length: n }, () =>
    Array.from({ length: MILESTONE_META.length }, () => [])
  );

  const effectiveSims = !isSeasonCompleted && daySchedules.length > 0 && nSimulations > 0 ? nSimulations : 0;
  if (effectiveSims > 0) {
    const rng = mulberry32(buildSeed(season, todayDate, teams));
    const simWins = new Int32Array(n);
    const simLosses = new Int32Array(n);
    const clinchedDateBuf: (string | null)[][] = Array.from({ length: n }, () =>
      new Array<string | null>(MILESTONE_META.length).fill(null)
    );
    const lastScheduleDate = daySchedules[daySchedules.length - 1].date;

    for (let s = 0; s < effectiveSims; s++) {
      for (let i = 0; i < n; i++) {
        simWins[i] = teams[i].wins;
        simLosses[i] = teams[i].losses;
        for (let m = 0; m < MILESTONE_META.length; m++) {
          clinchedDateBuf[i][m] = null;
        }
      }

      for (const day of daySchedules) {
        for (const g of day.games) {
          const hIdx = teamIndexById.get(g.homeTeamId);
          const aIdx = teamIndexById.get(g.awayTeamId);
          if (hIdx === undefined || aIdx === undefined) continue;
          const pHome = expectedScore(teams[hIdx].elo, teams[aIdx].elo);
          if (rng() < pHome) {
            simWins[hIdx]++;
            simLosses[aIdx]++;
          } else {
            simWins[aIdx]++;
            simLosses[hIdx]++;
          }
        }

        for (let i = 0; i < n; i++) {
          for (let m = 0; m < MILESTONE_META.length; m++) {
            if (baseMilestoneStatus[i][m] !== "alive" || clinchedDateBuf[i][m] !== null) continue;
            const k = MILESTONE_META[m].cutoffRank;
            if (computeMagicNumberForArrays(i, k, simWins, simLosses, teams) <= 0) {
              clinchedDateBuf[i][m] = day.date;
            }
          }
        }
      }

      // Resolver empates de cierre solo si el calendario simulado completó efectivamente la ronda regular
      let allNearFullSeason = true;
      for (let i = 0; i < n; i++) {
        if (simWins[i] + simLosses[i] < 50) {
          allNearFullSeason = false;
          break;
        }
      }

      if (allNearFullSeason) {
        const finalOrder = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
          const gpA = simWins[a] + simLosses[a];
          const gpB = simWins[b] + simLosses[b];
          const pctA = gpA > 0 ? simWins[a] / gpA : 0;
          const pctB = gpB > 0 ? simWins[b] / gpB : 0;
          if (pctB !== pctA) return pctB - pctA;
          if (simWins[b] !== simWins[a]) return simWins[b] - simWins[a];
          if (teams[b].runDifferential !== teams[a].runDifferential) {
            return teams[b].runDifferential - teams[a].runDifferential;
          }
          return teams[b].elo - teams[a].elo;
        });

        for (let rankIdx = 0; rankIdx < finalOrder.length; rankIdx++) {
          const tIdx = finalOrder[rankIdx];
          const finalRank = rankIdx + 1;
          for (let m = 0; m < MILESTONE_META.length; m++) {
            if (
              baseMilestoneStatus[tIdx][m] === "alive" &&
              clinchedDateBuf[tIdx][m] === null &&
              finalRank <= MILESTONE_META[m].cutoffRank
            ) {
              clinchedDateBuf[tIdx][m] = lastScheduleDate;
            }
          }
        }
      }

      for (let i = 0; i < n; i++) {
        for (let m = 0; m < MILESTONE_META.length; m++) {
          const dt = clinchedDateBuf[i][m];
          if (dt !== null) {
            simClinchDates[i][m].push(dt);
          }
        }
      }
    }
  }

  // Contar homeRemaining / awayRemaining por equipo
  const homeRemByIdx = new Int32Array(n);
  const awayRemByIdx = new Int32Array(n);
  for (const g of scheduledGames) {
    const hIdx = teamIndexById.get(g.homeTeamId);
    const aIdx = teamIndexById.get(g.awayTeamId);
    if (hIdx !== undefined && aIdx !== undefined && hIdx !== aIdx) {
      homeRemByIdx[hIdx]++;
      awayRemByIdx[aIdx]++;
    }
  }

  const teamResults: TeamMagicNumbers[] = [];
  const byTeamId: Record<number, TeamMagicNumbers> = {};
  const todayScenarios: TodayScenarioAlert[] = [];

  for (let i = 0; i < n; i++) {
    const team = teams[i];
    const teamMaxWins = getMaxWins(team.wins, team.losses);
    const gamesRemaining = isSeasonCompleted
      ? 0
      : Math.max(0, getEffectiveGames(team.wins, team.losses) - (team.wins + team.losses));

    let bestPossibleRank: number;
    let worstPossibleRank: number;
    if (isSeasonCompleted) {
      bestPossibleRank = team.currentRank;
      worstPossibleRank = team.currentRank;
    } else {
      let rivalsStrictlyAhead = 0;
      let rivalsGuaranteedBehind = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        if (teams[j].wins > teamMaxWins) rivalsStrictlyAhead++;
        if (getMaxWins(teams[j].wins, teams[j].losses) < team.wins) rivalsGuaranteedBehind++;
      }
      bestPossibleRank = 1 + rivalsStrictlyAhead;
      worstPossibleRank = n - rivalsGuaranteedBehind;
    }

    const milestones = {} as Record<MilestoneKey, MilestoneMagicInfo>;

    for (let m = 0; m < MILESTONE_META.length; m++) {
      const meta = MILESTONE_META[m];
      const status = baseMilestoneStatus[i][m];
      const magicNumber = baseMagicNumbers[i][m];
      const eliminationNumber = baseElimNumbers[i][m];
      const keyIdx = baseKeyRivalIdx[i][m];
      const keyTeam = keyIdx !== null ? teams[keyIdx] : null;

      const keyRival = keyTeam
        ? {
            teamId: keyTeam.teamId,
            teamName: keyTeam.teamName,
            teamAbbr: keyTeam.teamAbbr,
            wins: keyTeam.wins,
            losses: keyTeam.losses,
            maxWins: getMaxWins(keyTeam.wins, keyTeam.losses),
          }
        : null;

      const h2h = keyTeam ? buildH2HRecord(team, keyTeam, playedGames, scheduledGames) : null;
      const directGamesVsKeyRival = h2h ? h2h.remaining : 0;
      const h2hAdjustedMagicNumber =
        status === "alive" && h2h?.ownsTiebreaker && magicNumber !== null
          ? Math.max(0, magicNumber - 1)
          : null;

      const selfControlled =
        status === "clinched" ||
        (status === "alive" && magicNumber !== null && magicNumber <= gamesRemaining);

      const requiredWinsAlone =
        status === "clinched"
          ? 0
          : status === "alive" && selfControlled && magicNumber !== null
            ? magicNumber
            : null;

      let earliestPossibleDate: string | null = null;
      let earliestPossibleLabel: string | null = null;
      if (status === "alive" && !isSeasonCompleted && daySchedules.length > 0) {
        earliestPossibleDate = computeEarliestPossibleDate(
          i,
          meta.cutoffRank,
          teams,
          teamIndexById,
          daySchedules
        );
        earliestPossibleLabel = earliestPossibleDate
          ? formatShortSpanishDate(earliestPossibleDate)
          : null;
      }

      let clinchProbability = 0;
      let probableDate: string | null = null;
      let probableDateLabel: string | null = null;
      let probableWindowStart: string | null = null;
      let probableWindowEnd: string | null = null;
      let probableWindowLabel: string | null = null;

      if (status === "clinched") {
        clinchProbability = 1.0;
      } else if (status === "eliminated" || isSeasonCompleted) {
        clinchProbability = 0.0;
      } else if (effectiveSims > 0) {
        const dates = simClinchDates[i][m];
        clinchProbability = dates.length / effectiveSims;
        if (clinchProbability >= MIN_PROBABLE_DATE_THRESHOLD && dates.length > 0) {
          dates.sort((a, b) => a.localeCompare(b));
          const len = dates.length;
          const p25Idx = Math.min(len - 1, Math.floor((len - 1) * 0.25));
          const p50Idx = Math.min(len - 1, Math.floor((len - 1) * 0.5));
          const p75Idx = Math.min(len - 1, Math.floor((len - 1) * 0.75));
          probableWindowStart = dates[p25Idx];
          probableDate = dates[p50Idx];
          probableWindowEnd = dates[p75Idx];
          probableDateLabel = formatShortSpanishDate(probableDate);
          probableWindowLabel = formatDateWindow(probableWindowStart, probableWindowEnd);
        }
      }

      const minPathText = buildMinPathText(
        meta,
        status,
        magicNumber,
        h2hAdjustedMagicNumber,
        keyRival?.teamAbbr ?? null,
        gamesRemaining,
        selfControlled
      );

      milestones[meta.key] = {
        key: meta.key,
        label: meta.label,
        shortLabel: meta.shortLabel,
        cutoffRank: meta.cutoffRank,
        status,
        magicNumber,
        eliminationNumber,
        h2hAdjustedMagicNumber,
        keyRival,
        h2h,
        earliestPossibleDate,
        earliestPossibleLabel,
        probableDate,
        probableDateLabel,
        probableWindowStart,
        probableWindowEnd,
        probableWindowLabel,
        clinchProbability,
        selfControlled,
        requiredWinsAlone,
        directGamesVsKeyRival,
        minPathText,
      };
    }

    const compactTop4 = buildCompactTop4Badge(milestones.top4, milestones.top6);

    const teamObj: TeamMagicNumbers = {
      teamId: team.teamId,
      teamName: team.teamName,
      teamAbbr: team.teamAbbr,
      logoUrl: team.logoUrl,
      currentRank: team.currentRank,
      wins: team.wins,
      losses: team.losses,
      gamesPlayed: team.gamesPlayed,
      gamesRemaining,
      homeRemaining: isSeasonCompleted ? 0 : homeRemByIdx[i],
      awayRemaining: isSeasonCompleted ? 0 : awayRemByIdx[i],
      bestPossibleRank,
      worstPossibleRank,
      milestones,
      compactTop4,
    };

    teamResults.push(teamObj);
    byTeamId[team.teamId] = teamObj;

    // Escenarios de hoy (solo si hay juegos programados exactamente en todayDate)
    if (!isSeasonCompleted && todayGames.length > 0) {
      for (const mKey of TODAY_CLINCH_MILESTONES) {
        const info = milestones[mKey];
        if (info.status === "alive" && info.earliestPossibleDate === todayDate) {
          const conditions = findTodayClinchConditions(
            i,
            info.cutoffRank,
            teams,
            teamIndexById,
            todayGames
          );
          if (conditions && conditions.length > 0) {
            todayScenarios.push({
              teamId: team.teamId,
              teamName: team.teamName,
              teamAbbr: team.teamAbbr,
              type: "clinch",
              milestoneKey: mKey,
              milestoneLabel: info.label,
              summary: `${team.teamName} puede asegurar ${info.label} hoy`,
              conditions,
            });
          }
        }
      }

      const top6Info = milestones.top6;
      if (top6Info.status === "alive") {
        const elimConditions = findTodayEliminationConditions(
          i,
          top6Info.cutoffRank,
          teams,
          teamIndexById,
          todayGames
        );
        if (elimConditions && elimConditions.length > 0) {
          todayScenarios.push({
            teamId: team.teamId,
            teamName: team.teamName,
            teamAbbr: team.teamAbbr,
            type: "eliminate",
            milestoneKey: "top6",
            milestoneLabel: top6Info.label,
            summary: `${team.teamName} podría quedar eliminado de ${top6Info.label} hoy`,
            conditions: elimConditions,
          });
        }
      }
    }
  }

  // Ordenar todayScenarios determinísticamente: clinch antes que eliminate, luego prioridad de hito, luego rank
  const milestoneOrder: Record<MilestoneKey, number> = {
    firstPlace: 0,
    top4: 1,
    top5: 2,
    top6: 3,
  };
  todayScenarios.sort((a, b) => {
    if (a.type !== b.type) return a.type === "clinch" ? -1 : 1;
    if (a.milestoneKey !== b.milestoneKey) {
      return milestoneOrder[a.milestoneKey] - milestoneOrder[b.milestoneKey];
    }
    return (byTeamId[a.teamId]?.currentRank ?? 99) - (byTeamId[b.teamId]?.currentRank ?? 99);
  });

  return {
    season,
    asOfDate: todayDate,
    totalSeasonGames: TOTAL_LVBP_REGULAR_GAMES,
    isSeasonCompleted,
    remainingLeagueGames: isSeasonCompleted ? 0 : scheduledGames.length,
    teams: teamResults,
    byTeamId,
    todayScenarios,
  };
}
