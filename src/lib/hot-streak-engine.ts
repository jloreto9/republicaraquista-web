import {
  BatterGameLine,
  BattingMetricId,
  ComputeHotStreakOptions,
  HotStreakAwardItem,
  HotStreakAwards,
  HotStreakBatterRecord,
  HotStreakCell,
  HotStreakComputedView,
  HotStreakDataset,
  HotStreakGameEntry,
  HotStreakLeagueEnv,
  HotStreakMatrixRow,
  HotStreakMetricDef,
  HotStreakMetricId,
  HotStreakMode,
  HotStreakPitcherRecord,
  HotStreakPlayerSummaryOption,
  HotStreakRollingPoint,
  HotStreakRollingSeries,
  HotStreakSpanPreset,
  PitcherGameLine,
  PitchingMetricId,
} from "@/types/hot-streak";
import { LVBP_WOBA_WEIGHTS, computeCanonicalWrcPlus } from "./woba-constants";
import { computeFIP, computeGSv2, outsToIp } from "./pitching-constants";

// ── FORMATEADORES DE NÚMEROS ────────────────────────────────────────────────

function fmtRate3(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  const rounded = v.toFixed(3);
  return v >= 0 && v < 1 ? rounded.replace(/^0/, "") : rounded;
}

function fmtDec2(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return v.toFixed(2);
}

function fmtPct1(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return `${v.toFixed(1)}%`;
}

function fmtInt(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return `${Math.round(v)}`;
}

function fmtIp(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return outsToIp(Math.round(v * 3));
}

function fmtSigned(v: number | null, metric: HotStreakMetricDef): string {
  if (v === null || !Number.isFinite(v)) return "—";
  const prefix = v > 0 ? "+" : "";
  if (metric.id === "wrc_plus" || metric.id === "gsv2" || metric.id === "hr" || metric.id === "h" || metric.id === "rbi" || metric.id === "r" || metric.id === "so" || metric.id === "er") {
    return `${prefix}${Math.round(v)}`;
  }
  if (metric.id === "k_pct" || metric.id === "bb_pct" || metric.id === "k_bb_pct") {
    return `${prefix}${v.toFixed(1)}%`;
  }
  if (metric.id === "fip" || metric.id === "era" || metric.id === "whip") {
    return `${prefix}${v.toFixed(2)}`;
  }
  if (metric.id === "ip") {
    return `${prefix}${v.toFixed(1)}`;
  }
  return `${prefix}${v.toFixed(3)}`;
}

// ── CATÁLOGOS DE MÉTRICAS ───────────────────────────────────────────────────

export const BATTING_METRICS: readonly HotStreakMetricDef[] = [
  {
    id: "wrc_plus",
    mode: "batting",
    label: "wRC+ (Parque)",
    shortLabel: "wRC+",
    higherIsBetter: true,
    format: fmtInt,
    leagueRef: () => 100,
    coldAnchor: 30,
    midAnchor: 100,
    hotAnchor: 175,
  },
  {
    id: "woba",
    mode: "batting",
    label: "wOBA",
    shortLabel: "wOBA",
    higherIsBetter: true,
    format: fmtRate3,
    leagueRef: (env) => env.lgWoba,
    coldAnchor: 0.21,
    midAnchor: 0.325,
    hotAnchor: 0.45,
  },
  {
    id: "ops",
    mode: "batting",
    label: "OPS",
    shortLabel: "OPS",
    higherIsBetter: true,
    format: fmtRate3,
    coldAnchor: 0.45,
    midAnchor: 0.72,
    hotAnchor: 1.05,
  },
  {
    id: "avg",
    mode: "batting",
    label: "AVG (Bateo)",
    shortLabel: "AVG",
    higherIsBetter: true,
    format: fmtRate3,
    coldAnchor: 0.14,
    midAnchor: 0.265,
    hotAnchor: 0.40,
  },
  {
    id: "obp",
    mode: "batting",
    label: "OBP (Embasado)",
    shortLabel: "OBP",
    higherIsBetter: true,
    format: fmtRate3,
    coldAnchor: 0.22,
    midAnchor: 0.34,
    hotAnchor: 0.47,
  },
  {
    id: "slg",
    mode: "batting",
    label: "SLG (Slugging)",
    shortLabel: "SLG",
    higherIsBetter: true,
    format: fmtRate3,
    coldAnchor: 0.22,
    midAnchor: 0.39,
    hotAnchor: 0.62,
  },
  {
    id: "iso",
    mode: "batting",
    label: "ISO (Poder Aislado)",
    shortLabel: "ISO",
    higherIsBetter: true,
    format: fmtRate3,
    coldAnchor: 0.02,
    midAnchor: 0.13,
    hotAnchor: 0.28,
  },
  {
    id: "bb_pct",
    mode: "batting",
    label: "BB% (Boletos)",
    shortLabel: "BB%",
    higherIsBetter: true,
    format: fmtPct1,
    coldAnchor: 2,
    midAnchor: 9,
    hotAnchor: 18,
  },
  {
    id: "k_pct",
    mode: "batting",
    label: "K% (Ponches)",
    shortLabel: "K%",
    higherIsBetter: false,
    format: fmtPct1,
    coldAnchor: 35,
    midAnchor: 20,
    hotAnchor: 8,
  },
  {
    id: "hr",
    mode: "batting",
    label: "HR (Jonrones)",
    shortLabel: "HR",
    higherIsBetter: true,
    format: fmtInt,
    coldAnchor: 0,
    midAnchor: 0.5,
    hotAnchor: 2,
  },
  {
    id: "h",
    mode: "batting",
    label: "H (Imparables)",
    shortLabel: "H",
    higherIsBetter: true,
    format: fmtInt,
    coldAnchor: 0,
    midAnchor: 1,
    hotAnchor: 3,
  },
  {
    id: "rbi",
    mode: "batting",
    label: "CI (Impulsadas)",
    shortLabel: "CI",
    higherIsBetter: true,
    format: fmtInt,
    coldAnchor: 0,
    midAnchor: 0.5,
    hotAnchor: 3,
  },
  {
    id: "r",
    mode: "batting",
    label: "CA (Anotadas)",
    shortLabel: "CA",
    higherIsBetter: true,
    format: fmtInt,
    coldAnchor: 0,
    midAnchor: 0.5,
    hotAnchor: 2,
  },
];

export const PITCHING_METRICS: readonly HotStreakMetricDef[] = [
  {
    id: "fip",
    mode: "pitching",
    label: "FIP",
    shortLabel: "FIP",
    higherIsBetter: false,
    format: fmtDec2,
    leagueRef: (env) => env.lgEra,
    coldAnchor: 6.5,
    midAnchor: 4.5,
    hotAnchor: 2.5,
  },
  {
    id: "era",
    mode: "pitching",
    label: "ERA (Efectividad)",
    shortLabel: "ERA",
    higherIsBetter: false,
    format: fmtDec2,
    leagueRef: (env) => env.lgEra,
    coldAnchor: 7.5,
    midAnchor: 4.6,
    hotAnchor: 2.0,
  },
  {
    id: "whip",
    mode: "pitching",
    label: "WHIP",
    shortLabel: "WHIP",
    higherIsBetter: false,
    format: fmtDec2,
    coldAnchor: 2.1,
    midAnchor: 1.45,
    hotAnchor: 0.9,
  },
  {
    id: "gsv2",
    mode: "pitching",
    label: "GSv2 (Score)",
    shortLabel: "GSv2",
    higherIsBetter: true,
    format: fmtInt,
    leagueRef: () => 50,
    coldAnchor: 30,
    midAnchor: 50,
    hotAnchor: 70,
  },
  {
    id: "k_pct",
    mode: "pitching",
    label: "K% (Ponches)",
    shortLabel: "K%",
    higherIsBetter: true,
    format: fmtPct1,
    coldAnchor: 10,
    midAnchor: 20,
    hotAnchor: 32,
  },
  {
    id: "bb_pct",
    mode: "pitching",
    label: "BB% (Boletos)",
    shortLabel: "BB%",
    higherIsBetter: false,
    format: fmtPct1,
    coldAnchor: 16,
    midAnchor: 9,
    hotAnchor: 3,
  },
  {
    id: "k_bb_pct",
    mode: "pitching",
    label: "K-BB%",
    shortLabel: "K-BB%",
    higherIsBetter: true,
    format: fmtPct1,
    coldAnchor: 0,
    midAnchor: 11,
    hotAnchor: 24,
  },
  {
    id: "ip",
    mode: "pitching",
    label: "IP (Innings)",
    shortLabel: "IP",
    higherIsBetter: true,
    format: fmtIp,
    coldAnchor: 0.33,
    midAnchor: 2,
    hotAnchor: 6,
  },
  {
    id: "so",
    mode: "pitching",
    label: "SO (Ponches)",
    shortLabel: "SO",
    higherIsBetter: true,
    format: fmtInt,
    coldAnchor: 0,
    midAnchor: 2,
    hotAnchor: 7,
  },
  {
    id: "er",
    mode: "pitching",
    label: "CL (Limpias)",
    shortLabel: "CL",
    higherIsBetter: false,
    format: fmtInt,
    coldAnchor: 4,
    midAnchor: 1,
    hotAnchor: 0,
  },
];

export function getMetricsForMode(mode: HotStreakMode): readonly HotStreakMetricDef[] {
  return mode === "batting" ? BATTING_METRICS : PITCHING_METRICS;
}

export function getMetricDef(
  mode: HotStreakMode,
  metricId: HotStreakMetricId
): HotStreakMetricDef {
  const catalog = getMetricsForMode(mode);
  return catalog.find((m) => m.id === metricId) ?? catalog[0];
}

// ── UTILIDADES DE FILTRO Y MUESTRA ──────────────────────────────────────────

function sortGamesAscending(games: HotStreakGameEntry[]): HotStreakGameEntry[] {
  return [...games].sort((a, b) => {
    const da = a.date.slice(0, 10);
    const db = b.date.slice(0, 10);
    if (da !== db) return da.localeCompare(db);
    return a.gameId - b.gameId;
  });
}

export function filterSpanGames(
  games: HotStreakGameEntry[],
  spanPreset: HotStreakSpanPreset,
  customRange?: { from?: string; to?: string }
): HotStreakGameEntry[] {
  const sorted = sortGamesAscending(games);
  if (sorted.length === 0) return [];

  switch (spanPreset) {
    case "last_7":
      return sorted.slice(-7);
    case "last_10":
      return sorted.slice(-10);
    case "last_15":
      return sorted.slice(-15);
    case "custom": {
      const from = customRange?.from?.trim().slice(0, 10);
      const to = customRange?.to?.trim().slice(0, 10);
      return sorted.filter((g) => {
        const d = g.date.slice(0, 10);
        if (from && d < from) return false;
        if (to && d > to) return false;
        return true;
      });
    }
    case "full_phase":
    default:
      return sorted;
  }
}

export function defaultMinSample(mode: HotStreakMode, spanGamesCount: number): number {
  const n = Math.max(0, spanGamesCount);
  if (mode === "batting") {
    return Math.max(5, Math.round(n * 1.5));
  }
  return Math.max(6, Math.round(n * 0.75));
}

export function computeHeatIntensity(
  value: number | null,
  metricDef: HotStreakMetricDef,
  leagueEnv?: HotStreakLeagueEnv
): number {
  if (value === null || !Number.isFinite(value)) return 0;

  let mid = metricDef.midAnchor;
  if (leagueEnv && metricDef.leagueRef) {
    const ref = metricDef.leagueRef(leagueEnv);
    if (ref !== null && Number.isFinite(ref)) {
      mid = ref;
    }
  }

  let score = 0;
  if (metricDef.higherIsBetter) {
    if (value >= mid) {
      const denom = metricDef.hotAnchor - mid;
      score = denom > 0 ? (value - mid) / denom : 0;
    } else {
      const denom = mid - metricDef.coldAnchor;
      score = denom > 0 ? (value - mid) / denom : 0;
    }
  } else {
    if (value <= mid) {
      const denom = mid - metricDef.hotAnchor;
      score = denom > 0 ? (mid - value) / denom : 0;
    } else {
      const denom = metricDef.coldAnchor - mid;
      score = denom > 0 ? (mid - value) / denom : 0;
    }
  }

  if (!Number.isFinite(score)) return 0;
  return Math.max(-1, Math.min(1, Number(score.toFixed(4))));
}

// ── CÁLCULOS DE BATEO ───────────────────────────────────────────────────────

interface BattingTotals {
  ab: number;
  r: number;
  h: number;
  doubles: number;
  triples: number;
  hr: number;
  rbi: number;
  bb: number;
  so: number;
  hbp: number;
  sf: number;
  sh: number;
  sb: number;
  cs: number;
  pa: number;
  pfWeightedSum: number;
  pfWeight: number;
  games: number;
}

function emptyBattingTotals(): BattingTotals {
  return {
    ab: 0,
    r: 0,
    h: 0,
    doubles: 0,
    triples: 0,
    hr: 0,
    rbi: 0,
    bb: 0,
    so: 0,
    hbp: 0,
    sf: 0,
    sh: 0,
    sb: 0,
    cs: 0,
    pa: 0,
    pfWeightedSum: 0,
    pfWeight: 0,
    games: 0,
  };
}

function addBatterLine(
  acc: BattingTotals,
  line: BatterGameLine,
  parkFactor: number
): void {
  const pa =
    (line.ab || 0) +
    (line.bb || 0) +
    (line.hbp || 0) +
    (line.sf || 0) +
    (line.sh || 0);
  acc.ab += line.ab || 0;
  acc.r += line.r || 0;
  acc.h += line.h || 0;
  acc.doubles += line.doubles || 0;
  acc.triples += line.triples || 0;
  acc.hr += line.hr || 0;
  acc.rbi += line.rbi || 0;
  acc.bb += line.bb || 0;
  acc.so += line.so || 0;
  acc.hbp += line.hbp || 0;
  acc.sf += line.sf || 0;
  acc.sh += line.sh || 0;
  acc.sb += line.sb || 0;
  acc.cs += line.cs || 0;
  acc.pa += pa;
  if (pa > 0) {
    const pf = Number.isFinite(parkFactor) && parkFactor > 0 ? parkFactor : 1;
    acc.pfWeightedSum += pa * pf;
    acc.pfWeight += pa;
    acc.games += 1;
  }
}

function computeBattingMetricValue(
  totals: BattingTotals,
  metricId: BattingMetricId,
  leagueEnv: HotStreakLeagueEnv
): number | null {
  if (totals.pa <= 0 && metricId !== "r") return null;

  const singles = Math.max(0, totals.h - totals.doubles - totals.triples - totals.hr);
  const wobaDen = totals.ab + totals.bb + totals.hbp + totals.sf;
  const wobaNum =
    LVBP_WOBA_WEIGHTS.bb * totals.bb +
    LVBP_WOBA_WEIGHTS.hbp * totals.hbp +
    LVBP_WOBA_WEIGHTS.single * singles +
    LVBP_WOBA_WEIGHTS.double * totals.doubles +
    LVBP_WOBA_WEIGHTS.triple * totals.triples +
    LVBP_WOBA_WEIGHTS.hr * totals.hr;
  const wobaRaw = wobaDen > 0 ? wobaNum / wobaDen : null;

  const avg = totals.ab > 0 ? totals.h / totals.ab : null;
  const obp =
    wobaDen > 0 ? (totals.h + totals.bb + totals.hbp) / wobaDen : null;
  const tb = singles + 2 * totals.doubles + 3 * totals.triples + 4 * totals.hr;
  const slg = totals.ab > 0 ? tb / totals.ab : null;

  switch (metricId) {
    case "woba":
      return wobaRaw !== null ? Number(wobaRaw.toFixed(4)) : null;
    case "wrc_plus": {
      if (wobaRaw === null) return null;
      const weightedPf =
        totals.pfWeight > 0 ? totals.pfWeightedSum / totals.pfWeight : 1;
      return computeCanonicalWrcPlus({
        wobaRaw,
        lgWoba: leagueEnv.lgWoba,
        lgRunsPerPa: leagueEnv.lgRunsPerPa,
        parkFactor: weightedPf,
      });
    }
    case "avg":
      return avg;
    case "obp":
      return obp;
    case "slg":
      return slg;
    case "ops":
      return obp !== null && slg !== null ? obp + slg : null;
    case "iso":
      return avg !== null && slg !== null ? slg - avg : null;
    case "bb_pct":
      return totals.pa > 0 ? (totals.bb / totals.pa) * 100 : null;
    case "k_pct":
      return totals.pa > 0 ? (totals.so / totals.pa) * 100 : null;
    case "hr":
      return totals.hr;
    case "h":
      return totals.h;
    case "rbi":
      return totals.rbi;
    case "r":
      return totals.r;
    default:
      return null;
  }
}

function getBatterLineSecondary(line: BatterGameLine): string {
  const base = `${line.h}-${line.ab}`;
  if (line.hr > 0) return `${base}, ${line.hr} HR`;
  if (line.bb > 0) return `${base}, ${line.bb} BB`;
  return base;
}

// ── CÁLCULOS DE PITCHEO (SIEMPRE DESDE OUTS ENTEROS) ────────────────────────

interface PitchingTotals {
  outs: number;
  h: number;
  r: number;
  er: number;
  bb: number;
  so: number;
  hr: number;
  hbp: number;
  gsv2Sum: number;
  appearances: number;
}

function emptyPitchingTotals(): PitchingTotals {
  return {
    outs: 0,
    h: 0,
    r: 0,
    er: 0,
    bb: 0,
    so: 0,
    hr: 0,
    hbp: 0,
    gsv2Sum: 0,
    appearances: 0,
  };
}

function addPitcherLine(acc: PitchingTotals, line: PitcherGameLine): void {
  const outs = Math.max(0, Math.round(line.outs || 0));
  const h = line.h || 0;
  const r = line.r || 0;
  const er = line.er || 0;
  const bb = line.bb || 0;
  const so = line.so || 0;
  const hr = line.hr || 0;
  const hbp = line.hbp || 0;

  acc.outs += outs;
  acc.h += h;
  acc.r += r;
  acc.er += er;
  acc.bb += bb;
  acc.so += so;
  acc.hr += hr;
  acc.hbp += hbp;

  if (outs > 0 || h > 0 || bb > 0 || er > 0 || r > 0) {
    acc.gsv2Sum += computeGSv2({ outs, so, bb, h, er, hr });
    acc.appearances += 1;
  }
}

function computePitchingMetricValue(
  totals: PitchingTotals,
  metricId: PitchingMetricId,
  leagueEnv: HotStreakLeagueEnv
): number | null {
  if (totals.appearances <= 0) return null;

  const ip = totals.outs / 3;
  const bfEst = totals.outs + totals.h + totals.bb + totals.hbp;

  switch (metricId) {
    case "fip":
      return computeFIP(
        {
          hr: totals.hr,
          bb: totals.bb,
          hbp: totals.hbp,
          so: totals.so,
          outs: totals.outs,
        },
        leagueEnv.cFip
      );
    case "era":
      return totals.outs > 0 ? (totals.er * 9) / ip : null;
    case "whip":
      return totals.outs > 0 ? (totals.bb + totals.h) / ip : null;
    case "gsv2":
      return totals.appearances > 0 ? totals.gsv2Sum / totals.appearances : null;
    case "k_pct":
      return bfEst > 0 ? (totals.so / bfEst) * 100 : null;
    case "bb_pct":
      return bfEst > 0 ? (totals.bb / bfEst) * 100 : null;
    case "k_bb_pct":
      return bfEst > 0 ? ((totals.so - totals.bb) / bfEst) * 100 : null;
    case "ip":
      return ip;
    case "so":
      return totals.so;
    case "er":
      return totals.er;
    default:
      return null;
  }
}

function getPitcherLineSecondary(line: PitcherGameLine): string {
  const ip = outsToIp(line.outs);
  return `${ip} IP, ${line.er} CL, ${line.so} K`;
}

// ── ESTADÍSTICA DESCRIPTIVA (SIGMA POBLACIONAL) ─────────────────────────────

function computePopulationSigma(values: number[]): number | null {
  if (values.length < 3) return null;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / values.length;
  return Math.sqrt(variance);
}

function isBetter(
  candidate: number,
  currentBest: number,
  higherIsBetter: boolean
): boolean {
  return higherIsBetter ? candidate > currentBest : candidate < currentBest;
}

// ── CONSTRUCCIÓN DE FILAS ───────────────────────────────────────────────────

function buildBatterRow(
  record: HotStreakBatterRecord,
  spanGames: HotStreakGameEntry[],
  metric: HotStreakMetricDef,
  leagueEnv: HotStreakLeagueEnv,
  isTeam: boolean
): HotStreakMatrixRow {
  const metricId = metric.id as BattingMetricId;
  const allTotals = emptyBattingTotals();
  const winTotals = emptyBattingTotals();
  const lossTotals = emptyBattingTotals();
  const cellValues: number[] = [];

  const cells: HotStreakCell[] = spanGames.map((g) => {
    const line = record.gamesById[g.gameId];
    if (!line) {
      return {
        gameId: g.gameId,
        played: false,
        value: null,
        formatted: "—",
        heat: 0,
        sample: 0,
        sampleLabel: "0 PA",
        secondaryLabel: "",
        won: g.won,
        rivalAbbr: g.rivalAbbr,
        date: g.date,
      };
    }

    const cellTotals = emptyBattingTotals();
    addBatterLine(cellTotals, line, g.parkFactor);
    if (cellTotals.pa <= 0 && cellTotals.r <= 0) {
      return {
        gameId: g.gameId,
        played: false,
        value: null,
        formatted: "—",
        heat: 0,
        sample: 0,
        sampleLabel: "0 PA",
        secondaryLabel: "",
        won: g.won,
        rivalAbbr: g.rivalAbbr,
        date: g.date,
      };
    }

    addBatterLine(allTotals, line, g.parkFactor);
    if (g.won) addBatterLine(winTotals, line, g.parkFactor);
    else addBatterLine(lossTotals, line, g.parkFactor);

    const val = computeBattingMetricValue(cellTotals, metricId, leagueEnv);
    if (val !== null && Number.isFinite(val)) {
      cellValues.push(val);
    }

    return {
      gameId: g.gameId,
      played: true,
      value: val,
      formatted: metric.format(val),
      heat: computeHeatIntensity(val, metric, leagueEnv),
      sample: cellTotals.pa,
      sampleLabel: `${cellTotals.pa} PA`,
      secondaryLabel: getBatterLineSecondary(line),
      won: g.won,
      rivalAbbr: g.rivalAbbr,
      date: g.date,
    };
  });

  const summaryValue = computeBattingMetricValue(allTotals, metricId, leagueEnv);
  const winsValue = computeBattingMetricValue(winTotals, metricId, leagueEnv);
  const lossesValue = computeBattingMetricValue(lossTotals, metricId, leagueEnv);
  const deltaWinLoss =
    winsValue !== null && lossesValue !== null ? winsValue - lossesValue : null;
  const sigma = computePopulationSigma(cellValues);

  return {
    playerId: record.playerId,
    playerName: record.playerName,
    playerPhoto: record.playerPhoto,
    isTeam,
    gamesPlayed: allTotals.games,
    totalSample: allTotals.pa,
    totalSampleLabel: `${allTotals.pa} PA`,
    summaryValue,
    summaryFormatted: metric.format(summaryValue),
    summaryHeat: computeHeatIntensity(summaryValue, metric, leagueEnv),
    winsValue,
    winsFormatted: metric.format(winsValue),
    winsSample: winTotals.pa,
    lossesValue,
    lossesFormatted: metric.format(lossesValue),
    lossesSample: lossTotals.pa,
    deltaWinLoss,
    deltaFormatted: fmtSigned(deltaWinLoss, metric),
    sigma,
    sigmaFormatted: sigma !== null ? metric.format(sigma) : "—",
    cells,
  };
}

function buildPitcherRow(
  record: HotStreakPitcherRecord,
  spanGames: HotStreakGameEntry[],
  metric: HotStreakMetricDef,
  leagueEnv: HotStreakLeagueEnv,
  isTeam: boolean
): HotStreakMatrixRow {
  const metricId = metric.id as PitchingMetricId;
  const allTotals = emptyPitchingTotals();
  const winTotals = emptyPitchingTotals();
  const lossTotals = emptyPitchingTotals();
  const cellValues: number[] = [];

  const cells: HotStreakCell[] = spanGames.map((g) => {
    const line = record.gamesById[g.gameId];
    if (!line || (line.outs <= 0 && line.h <= 0 && line.bb <= 0 && line.er <= 0 && line.r <= 0)) {
      return {
        gameId: g.gameId,
        played: false,
        value: null,
        formatted: "—",
        heat: 0,
        sample: 0,
        sampleLabel: "0.0 IP",
        secondaryLabel: "",
        won: g.won,
        rivalAbbr: g.rivalAbbr,
        date: g.date,
      };
    }

    const cellTotals = emptyPitchingTotals();
    addPitcherLine(cellTotals, line);
    addPitcherLine(allTotals, line);
    if (g.won) addPitcherLine(winTotals, line);
    else addPitcherLine(lossTotals, line);

    const val = computePitchingMetricValue(cellTotals, metricId, leagueEnv);
    if (val !== null && Number.isFinite(val)) {
      cellValues.push(val);
    }

    return {
      gameId: g.gameId,
      played: true,
      value: val,
      formatted: metric.format(val),
      heat: computeHeatIntensity(val, metric, leagueEnv),
      sample: cellTotals.outs,
      sampleLabel: `${outsToIp(cellTotals.outs)} IP`,
      secondaryLabel: getPitcherLineSecondary(line),
      won: g.won,
      rivalAbbr: g.rivalAbbr,
      date: g.date,
    };
  });

  const summaryValue = computePitchingMetricValue(allTotals, metricId, leagueEnv);
  const winsValue = computePitchingMetricValue(winTotals, metricId, leagueEnv);
  const lossesValue = computePitchingMetricValue(lossTotals, metricId, leagueEnv);
  const deltaWinLoss =
    winsValue !== null && lossesValue !== null ? winsValue - lossesValue : null;
  const sigma = computePopulationSigma(cellValues);

  return {
    playerId: record.playerId,
    playerName: record.playerName,
    playerPhoto: record.playerPhoto,
    isTeam,
    gamesPlayed: allTotals.appearances,
    totalSample: allTotals.outs,
    totalSampleLabel: `${outsToIp(allTotals.outs)} IP`,
    summaryValue,
    summaryFormatted: metric.format(summaryValue),
    summaryHeat: computeHeatIntensity(summaryValue, metric, leagueEnv),
    winsValue,
    winsFormatted: metric.format(winsValue),
    winsSample: winTotals.outs,
    lossesValue,
    lossesFormatted: metric.format(lossesValue),
    lossesSample: lossTotals.outs,
    deltaWinLoss,
    deltaFormatted: fmtSigned(deltaWinLoss, metric),
    sigma,
    sigmaFormatted: sigma !== null ? metric.format(sigma) : "—",
    cells,
  };
}

function buildTeamAggregateBatterRecord(
  dataset: HotStreakDataset,
  games: HotStreakGameEntry[]
): HotStreakBatterRecord {
  const gamesById: Record<number, BatterGameLine> = {};
  for (const g of games) {
    let acc: BatterGameLine | null = null;
    for (const b of dataset.batters) {
      const line = b.gamesById[g.gameId];
      if (!line) continue;
      if (!acc) {
        acc = {
          gameId: g.gameId,
          ab: 0,
          r: 0,
          h: 0,
          doubles: 0,
          triples: 0,
          hr: 0,
          rbi: 0,
          bb: 0,
          so: 0,
          hbp: 0,
          sf: 0,
          sh: 0,
          sb: 0,
          cs: 0,
        };
      }
      acc.ab += line.ab || 0;
      acc.r += line.r || 0;
      acc.h += line.h || 0;
      acc.doubles += line.doubles || 0;
      acc.triples += line.triples || 0;
      acc.hr += line.hr || 0;
      acc.rbi += line.rbi || 0;
      acc.bb += line.bb || 0;
      acc.so += line.so || 0;
      acc.hbp += line.hbp || 0;
      acc.sf += line.sf || 0;
      acc.sh += line.sh || 0;
      acc.sb += line.sb || 0;
      acc.cs += line.cs || 0;
    }
    if (acc) gamesById[g.gameId] = acc;
  }

  return {
    playerId: -dataset.teamId,
    playerName: dataset.teamName,
    playerPhoto: dataset.teamLogo,
    gamesById,
  };
}

function buildTeamAggregatePitcherRecord(
  dataset: HotStreakDataset,
  games: HotStreakGameEntry[]
): HotStreakPitcherRecord {
  const gamesById: Record<number, PitcherGameLine> = {};
  for (const g of games) {
    let acc: PitcherGameLine | null = null;
    for (const p of dataset.pitchers) {
      const line = p.gamesById[g.gameId];
      if (!line) continue;
      if (!acc) {
        acc = {
          gameId: g.gameId,
          outs: 0,
          ipString: "0.0",
          h: 0,
          r: 0,
          er: 0,
          bb: 0,
          so: 0,
          hr: 0,
          hbp: 0,
        };
      }
      acc.outs += Math.max(0, Math.round(line.outs || 0));
      acc.h += line.h || 0;
      acc.r += line.r || 0;
      acc.er += line.er || 0;
      acc.bb += line.bb || 0;
      acc.so += line.so || 0;
      acc.hr += line.hr || 0;
      acc.hbp += line.hbp || 0;
    }
    if (acc) {
      acc.ipString = outsToIp(acc.outs);
      gamesById[g.gameId] = acc;
    }
  }

  return {
    playerId: -dataset.teamId,
    playerName: dataset.teamName,
    playerPhoto: dataset.teamLogo,
    gamesById,
  };
}

// ── PREMIOS DE CONTEXTO ─────────────────────────────────────────────────────

export function computeContextAwards(
  rows: HotStreakMatrixRow[],
  metric: HotStreakMetricDef,
  minSample: number,
  winsCount: number,
  lossesCount: number
): HotStreakAwards {
  const eligible = rows.filter((r) => !r.isTeam && r.totalSample >= minSample);
  const sampleUnit = metric.mode === "batting" ? "PA" : "IP";
  const formatSample = (sample: number) =>
    metric.mode === "batting" ? `${sample} PA` : `${outsToIp(sample)} IP`;

  let carrying: HotStreakAwardItem | null = null;
  if (winsCount > 0) {
    let bestRow: HotStreakMatrixRow | null = null;
    for (const r of eligible) {
      if (r.winsValue === null || r.winsSample <= 0) continue;
      if (
        !bestRow ||
        bestRow.winsValue === null ||
        isBetter(r.winsValue, bestRow.winsValue, metric.higherIsBetter)
      ) {
        bestRow = r;
      }
    }
    if (bestRow && bestRow.winsValue !== null) {
      carrying = {
        playerId: bestRow.playerId,
        playerName: bestRow.playerName,
        playerPhoto: bestRow.playerPhoto,
        value: bestRow.winsValue,
        formatted: bestRow.winsFormatted,
        sample: bestRow.winsSample,
        sampleLabel: formatSample(bestRow.winsSample),
        gamesPlayed: bestRow.gamesPlayed,
        detail: `${bestRow.winsFormatted} en victorias (${formatSample(bestRow.winsSample)})`,
      };
    }
  }

  let weakLink: HotStreakAwardItem | null = null;
  if (lossesCount > 0) {
    let worstRow: HotStreakMatrixRow | null = null;
    for (const r of eligible) {
      if (r.lossesValue === null || r.lossesSample <= 0) continue;
      if (
        !worstRow ||
        worstRow.lossesValue === null ||
        isBetter(r.lossesValue, worstRow.lossesValue, !metric.higherIsBetter)
      ) {
        worstRow = r;
      }
    }
    if (worstRow && worstRow.lossesValue !== null) {
      weakLink = {
        playerId: worstRow.playerId,
        playerName: worstRow.playerName,
        playerPhoto: worstRow.playerPhoto,
        value: worstRow.lossesValue,
        formatted: worstRow.lossesFormatted,
        sample: worstRow.lossesSample,
        sampleLabel: formatSample(worstRow.lossesSample),
        gamesPlayed: worstRow.gamesPlayed,
        detail: `${worstRow.lossesFormatted} en derrotas (${formatSample(worstRow.lossesSample)})`,
      };
    }
  }

  let thermometer: HotStreakAwardItem | null = null;
  if (winsCount > 0 && lossesCount > 0) {
    let bestRow: HotStreakMatrixRow | null = null;
    let bestFavDelta = -Infinity;
    for (const r of eligible) {
      if (
        r.winsValue === null ||
        r.lossesValue === null ||
        r.winsSample <= 0 ||
        r.lossesSample <= 0
      ) {
        continue;
      }
      const favDelta = metric.higherIsBetter
        ? r.winsValue - r.lossesValue
        : r.lossesValue - r.winsValue;
      if (favDelta > bestFavDelta) {
        bestFavDelta = favDelta;
        bestRow = r;
      }
    }
    if (bestRow && bestRow.deltaWinLoss !== null) {
      thermometer = {
        playerId: bestRow.playerId,
        playerName: bestRow.playerName,
        playerPhoto: bestRow.playerPhoto,
        value: bestRow.deltaWinLoss,
        formatted: bestRow.deltaFormatted,
        secondaryValue: bestRow.winsValue,
        secondaryFormatted: `${bestRow.winsFormatted} / ${bestRow.lossesFormatted}`,
        sample: bestRow.totalSample,
        sampleLabel: formatSample(bestRow.totalSample),
        gamesPlayed: bestRow.gamesPlayed,
        detail: `V: ${bestRow.winsFormatted} vs D: ${bestRow.lossesFormatted} (${bestRow.deltaFormatted})`,
      };
    }
  }

  let metronome: HotStreakAwardItem | null = null;
  let bestSigmaRow: HotStreakMatrixRow | null = null;
  for (const r of eligible) {
    if (r.gamesPlayed < 3 || r.sigma === null) continue;
    if (
      !bestSigmaRow ||
      bestSigmaRow.sigma === null ||
      r.sigma < bestSigmaRow.sigma
    ) {
      bestSigmaRow = r;
    }
  }
  if (bestSigmaRow && bestSigmaRow.sigma !== null) {
    metronome = {
      playerId: bestSigmaRow.playerId,
      playerName: bestSigmaRow.playerName,
      playerPhoto: bestSigmaRow.playerPhoto,
      value: bestSigmaRow.sigma,
      formatted: bestSigmaRow.sigmaFormatted,
      secondaryValue: bestSigmaRow.summaryValue,
      secondaryFormatted: bestSigmaRow.summaryFormatted,
      sample: bestSigmaRow.totalSample,
      sampleLabel: formatSample(bestSigmaRow.totalSample),
      gamesPlayed: bestSigmaRow.gamesPlayed,
      detail: `σ ${bestSigmaRow.sigmaFormatted} en ${bestSigmaRow.gamesPlayed} juegos (${sampleUnit}: ${formatSample(bestSigmaRow.totalSample)})`,
    };
  }

  return { carrying, weakLink, thermometer, metronome };
}

// ── SERIES DE MEDIA MÓVIL ───────────────────────────────────────────────────

export function computeRollingSeries(
  allOrderedGames: HotStreakGameEntry[],
  spanGames: HotStreakGameEntry[],
  selectedBatters: HotStreakBatterRecord[],
  selectedPitchers: HotStreakPitcherRecord[],
  teamBatter: HotStreakBatterRecord,
  teamPitcher: HotStreakPitcherRecord,
  teamLabel: string,
  teamId: number,
  mode: HotStreakMode,
  metric: HotStreakMetricDef,
  leagueEnv: HotStreakLeagueEnv,
  rollingWindow: 5 | 7 | 10
): HotStreakRollingSeries[] {
  const indexByGameId = new Map<number, number>();
  allOrderedGames.forEach((g, idx) => indexByGameId.set(g.gameId, idx));

  const buildForBatter = (
    id: string,
    playerId: number,
    label: string,
    isTeam: boolean,
    record: HotStreakBatterRecord
  ): HotStreakRollingSeries => {
    const metricId = metric.id as BattingMetricId;
    const points: HotStreakRollingPoint[] = spanGames.map((g) => {
      const endIdx = indexByGameId.get(g.gameId) ?? -1;
      const startIdx = Math.max(0, endIdx - rollingWindow + 1);
      const slice = endIdx >= 0 ? allOrderedGames.slice(startIdx, endIdx + 1) : [g];

      const totals = emptyBattingTotals();
      for (const sg of slice) {
        const line = record.gamesById[sg.gameId];
        if (line) addBatterLine(totals, line, sg.parkFactor);
      }

      const value = computeBattingMetricValue(totals, metricId, leagueEnv);
      return {
        gameId: g.gameId,
        date: g.date,
        rivalAbbr: g.rivalAbbr,
        won: g.won,
        value,
        formatted: metric.format(value),
        windowGamesUsed: slice.length,
        windowSample: totals.pa,
      };
    });
    return { id, playerId, label, isTeam, points };
  };

  const buildForPitcher = (
    id: string,
    playerId: number,
    label: string,
    isTeam: boolean,
    record: HotStreakPitcherRecord
  ): HotStreakRollingSeries => {
    const metricId = metric.id as PitchingMetricId;
    const points: HotStreakRollingPoint[] = spanGames.map((g) => {
      const endIdx = indexByGameId.get(g.gameId) ?? -1;
      const startIdx = Math.max(0, endIdx - rollingWindow + 1);
      const slice = endIdx >= 0 ? allOrderedGames.slice(startIdx, endIdx + 1) : [g];

      const totals = emptyPitchingTotals();
      for (const sg of slice) {
        const line = record.gamesById[sg.gameId];
        if (line) addPitcherLine(totals, line);
      }

      const value = computePitchingMetricValue(totals, metricId, leagueEnv);
      return {
        gameId: g.gameId,
        date: g.date,
        rivalAbbr: g.rivalAbbr,
        won: g.won,
        value,
        formatted: metric.format(value),
        windowGamesUsed: slice.length,
        windowSample: totals.outs,
      };
    });
    return { id, playerId, label, isTeam, points };
  };

  if (mode === "batting") {
    return [
      buildForBatter(`team-${teamId}`, -teamId, teamLabel, true, teamBatter),
      ...selectedBatters.map((b) =>
        buildForBatter(`p-${b.playerId}`, b.playerId, b.playerName, false, b)
      ),
    ];
  }

  return [
    buildForPitcher(`team-${teamId}`, -teamId, teamLabel, true, teamPitcher),
    ...selectedPitchers.map((p) =>
      buildForPitcher(`p-${p.playerId}`, p.playerId, p.playerName, false, p)
    ),
  ];
}

// ── FUNCIÓN PRINCIPAL ───────────────────────────────────────────────────────

export function computeHotStreakView(
  dataset: HotStreakDataset,
  options: ComputeHotStreakOptions
): HotStreakComputedView {
  const mode = options.mode;
  const metric = getMetricDef(mode, options.metricId);
  const rollingWindow: 5 | 7 | 10 = options.rollingWindow ?? 5;
  const allOrderedGames = sortGamesAscending(dataset.games);
  const spanGames = filterSpanGames(
    allOrderedGames,
    options.spanPreset,
    options.customRange
  );

  const wins = spanGames.filter((g) => g.won).length;
  const losses = spanGames.length - wins;
  const defaultMin = defaultMinSample(mode, spanGames.length);
  const minSampleUsed =
    typeof options.minSample === "number" &&
    Number.isFinite(options.minSample) &&
    options.minSample >= 0
      ? Math.round(options.minSample)
      : defaultMin;

  const teamBatter = buildTeamAggregateBatterRecord(dataset, allOrderedGames);
  const teamPitcher = buildTeamAggregatePitcherRecord(dataset, allOrderedGames);

  const teamRow =
    mode === "batting"
      ? buildBatterRow(teamBatter, spanGames, metric, dataset.leagueEnv, true)
      : buildPitcherRow(teamPitcher, spanGames, metric, dataset.leagueEnv, true);

  const allBuiltRows: HotStreakMatrixRow[] =
    mode === "batting"
      ? dataset.batters
          .map((b) => buildBatterRow(b, spanGames, metric, dataset.leagueEnv, false))
          .filter((r) => r.totalSample > 0 || r.gamesPlayed > 0)
      : dataset.pitchers
          .map((p) => buildPitcherRow(p, spanGames, metric, dataset.leagueEnv, false))
          .filter((r) => r.totalSample > 0 || r.gamesPlayed > 0);

  // Ordenar por muestra total descendente, luego juegos jugados
  allBuiltRows.sort((a, b) => {
    if (b.totalSample !== a.totalSample) return b.totalSample - a.totalSample;
    if (b.gamesPlayed !== a.gamesPlayed) return b.gamesPlayed - a.gamesPlayed;
    return a.playerName.localeCompare(b.playerName);
  });

  const allPlayers: HotStreakPlayerSummaryOption[] = allBuiltRows.map((r) => ({
    playerId: r.playerId,
    playerName: r.playerName,
    playerPhoto: r.playerPhoto,
    gamesPlayed: r.gamesPlayed,
    totalSample: r.totalSample,
    sampleLabel: r.totalSampleLabel,
  }));

  let rows: HotStreakMatrixRow[];
  if (options.rosterMode === "top9") {
    rows = allBuiltRows.slice(0, 9);
  } else if (options.rosterMode === "custom" && options.selectedPlayerIds?.length) {
    const selectedSet = new Set(options.selectedPlayerIds);
    rows = allBuiltRows.filter((r) => selectedSet.has(r.playerId));
  } else {
    rows = allBuiltRows;
  }

  const awards = computeContextAwards(
    allBuiltRows,
    metric,
    minSampleUsed,
    wins,
    losses
  );

  const selectedIds = new Set(rows.map((r) => r.playerId));
  const selectedBatters =
    mode === "batting"
      ? dataset.batters.filter((b) => selectedIds.has(b.playerId))
      : [];
  const selectedPitchers =
    mode === "pitching"
      ? dataset.pitchers.filter((p) => selectedIds.has(p.playerId))
      : [];

  const rollingSeries = computeRollingSeries(
    allOrderedGames,
    spanGames,
    selectedBatters,
    selectedPitchers,
    teamBatter,
    teamPitcher,
    dataset.teamName,
    dataset.teamId,
    mode,
    metric,
    dataset.leagueEnv,
    rollingWindow
  );

  const leagueRef = metric.leagueRef ? metric.leagueRef(dataset.leagueEnv) : null;

  return {
    mode,
    metric,
    spanPreset: options.spanPreset,
    rosterMode: options.rosterMode,
    rollingWindow,
    spanGames,
    wins,
    losses,
    teamRow,
    rows,
    awards,
    rollingSeries,
    leagueRef,
    minSampleUsed,
    defaultMinSampleUsed: defaultMin,
    allPlayers,
  };
}
