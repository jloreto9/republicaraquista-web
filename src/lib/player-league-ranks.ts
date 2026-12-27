import { BattingStats, PitchingStats } from "@/types/sports";
import {
  PercentileComputeOptions,
  getBatterPlateAppearances,
  resolveQualifiedBatters,
  resolveQualifiedPitchers,
  sanitizeNumeric,
} from "./percentiles-engine";

export interface LeagueRankItem {
  key: string;
  label: string;
  value: number | null;
  formattedValue: string;
  rank: number | null;
  total: number;
  lowerIsBetter: boolean;
  isQualifiedPool: boolean;
  isFallback: boolean;
}

export interface PlayerLeagueRanksResult {
  items: LeagueRankItem[];
  byKey: Record<string, LeagueRankItem>;
}

/**
 * Calcula el ranking de competencia (1, 1, 3) para un valor dentro de una lista numérica.
 * Nunca produce NaN; ignora valores null/NaN/Infinity.
 */
export function computeCompetitionRank(
  rawValue: number | null | undefined,
  poolValues: Array<number | null | undefined>,
  options?: { lowerIsBetter?: boolean }
): { rank: number | null; total: number } {
  const value = sanitizeNumeric(rawValue);
  if (value === null) {
    return { rank: null, total: 0 };
  }

  const cleanPool: number[] = [];
  for (const item of poolValues) {
    const num = sanitizeNumeric(item);
    if (num !== null) cleanPool.push(num);
  }

  const total = cleanPool.length;
  if (total === 0) {
    return { rank: null, total: 0 };
  }

  const lowerIsBetter = Boolean(options?.lowerIsBetter);
  let betterCount = 0;

  for (const v of cleanPool) {
    if (lowerIsBetter ? v < value : v > value) {
      betterCount += 1;
    }
  }

  return { rank: betterCount + 1, total };
}

function formatRate3(val: number | null): string {
  if (val === null) return "--";
  const fixed = val.toFixed(3);
  return val >= 0 && val < 1 ? fixed.replace(/^0(?=\.)/, "") : fixed;
}

function formatDec2(val: number | null): string {
  if (val === null) return "--";
  return val.toFixed(2);
}

function formatInt(val: number | null): string {
  if (val === null) return "--";
  return String(Math.round(val));
}

function buildResult(items: LeagueRankItem[]): PlayerLeagueRanksResult {
  const byKey: Record<string, LeagueRankItem> = {};
  for (const item of items) {
    byKey[item.key] = item;
  }
  return { items, byKey };
}

/**
 * Calcula el ranking real #N en la LVBP para los 4 KPIs clave de bateo:
 * AVG, OPS, HR y CI (RBI).
 * - AVG/OPS se miden contra bateadores calificados (con fallback al universo con AP > 0 si el jugador no alcanza el mínimo).
 * - HR/CI se miden contra todos los bateadores activos (AP > 0).
 */
export function computeBatterLeagueRanks(
  playerId: number,
  allBatters: BattingStats[],
  options?: PercentileComputeOptions
): PlayerLeagueRanksResult {
  if (!allBatters || allBatters.length === 0) {
    return buildResult([]);
  }

  const player = allBatters.find((b) => b.playerId === playerId);
  if (!player) {
    return buildResult([]);
  }

  const activePool = allBatters.filter((b) => getBatterPlateAppearances(b) > 0);
  const { qualified, isFallback: qualifiedFallback } = resolveQualifiedBatters(
    allBatters,
    options
  );
  const isPlayerInQualified = qualified.some((b) => b.playerId === playerId);
  const ratePool = isPlayerInQualified ? qualified : activePool;
  const rateIsFallback = !isPlayerInQualified || qualifiedFallback;
  const countPool = activePool.length > 0 ? activePool : allBatters;

  const avgVal = sanitizeNumeric(player.avg);
  const opsVal = sanitizeNumeric(player.ops);
  const hrVal = sanitizeNumeric(player.homeRuns);
  const rbiVal = sanitizeNumeric(player.rbi);

  const avgRank = computeCompetitionRank(
    avgVal,
    ratePool.map((b) => b.avg)
  );
  const opsRank = computeCompetitionRank(
    opsVal,
    ratePool.map((b) => b.ops)
  );
  const hrRank = computeCompetitionRank(
    hrVal,
    countPool.map((b) => b.homeRuns)
  );
  const rbiRank = computeCompetitionRank(
    rbiVal,
    countPool.map((b) => b.rbi)
  );

  return buildResult([
    {
      key: "avg",
      label: "AVG",
      value: avgVal,
      formattedValue: formatRate3(avgVal),
      rank: avgRank.rank,
      total: avgRank.total,
      lowerIsBetter: false,
      isQualifiedPool: isPlayerInQualified,
      isFallback: rateIsFallback,
    },
    {
      key: "ops",
      label: "OPS",
      value: opsVal,
      formattedValue: formatRate3(opsVal),
      rank: opsRank.rank,
      total: opsRank.total,
      lowerIsBetter: false,
      isQualifiedPool: isPlayerInQualified,
      isFallback: rateIsFallback,
    },
    {
      key: "homeRuns",
      label: "HR",
      value: hrVal,
      formattedValue: formatInt(hrVal),
      rank: hrRank.rank,
      total: hrRank.total,
      lowerIsBetter: false,
      isQualifiedPool: false,
      isFallback: false,
    },
    {
      key: "rbi",
      label: "CI",
      value: rbiVal,
      formattedValue: formatInt(rbiVal),
      rank: rbiRank.rank,
      total: rbiRank.total,
      lowerIsBetter: false,
      isQualifiedPool: false,
      isFallback: false,
    },
  ]);
}

/**
 * Calcula el ranking real #N en la LVBP para los 4 KPIs clave de pitcheo:
 * ERA, WHIP, SO e IP.
 * - ERA/WHIP (menor es mejor) se miden contra lanzadores calificados (con fallback al universo con IP > 0).
 * - SO/IP (mayor es mejor) se miden contra todos los lanzadores activos (IP > 0).
 */
export function computePitcherLeagueRanks(
  playerId: number,
  allPitchers: PitchingStats[],
  options?: PercentileComputeOptions
): PlayerLeagueRanksResult {
  if (!allPitchers || allPitchers.length === 0) {
    return buildResult([]);
  }

  const player = allPitchers.find((p) => p.playerId === playerId);
  if (!player) {
    return buildResult([]);
  }

  const activePool = allPitchers.filter((p) => (sanitizeNumeric(p.inningsPitched) ?? 0) > 0);
  const { qualified, isFallback: qualifiedFallback } = resolveQualifiedPitchers(
    allPitchers,
    options
  );
  const isPlayerInQualified = qualified.some((p) => p.playerId === playerId);
  const ratePool = isPlayerInQualified ? qualified : activePool;
  const rateIsFallback = !isPlayerInQualified || qualifiedFallback;
  const countPool = activePool.length > 0 ? activePool : allPitchers;

  const eraVal = sanitizeNumeric(player.era);
  const whipVal = sanitizeNumeric(player.whip);
  const soVal = sanitizeNumeric(player.strikeouts);
  const ipVal = sanitizeNumeric(player.inningsPitched);

  const eraRank = computeCompetitionRank(
    eraVal,
    ratePool.map((p) => p.era),
    { lowerIsBetter: true }
  );
  const whipRank = computeCompetitionRank(
    whipVal,
    ratePool.map((p) => p.whip),
    { lowerIsBetter: true }
  );
  const soRank = computeCompetitionRank(
    soVal,
    countPool.map((p) => p.strikeouts)
  );
  const ipRank = computeCompetitionRank(
    ipVal,
    countPool.map((p) => p.inningsPitched)
  );

  return buildResult([
    {
      key: "era",
      label: "ERA",
      value: eraVal,
      formattedValue: formatDec2(eraVal),
      rank: eraRank.rank,
      total: eraRank.total,
      lowerIsBetter: true,
      isQualifiedPool: isPlayerInQualified,
      isFallback: rateIsFallback,
    },
    {
      key: "whip",
      label: "WHIP",
      value: whipVal,
      formattedValue: formatDec2(whipVal),
      rank: whipRank.rank,
      total: whipRank.total,
      lowerIsBetter: true,
      isQualifiedPool: isPlayerInQualified,
      isFallback: rateIsFallback,
    },
    {
      key: "strikeouts",
      label: "SO",
      value: soVal,
      formattedValue: formatInt(soVal),
      rank: soRank.rank,
      total: soRank.total,
      lowerIsBetter: false,
      isQualifiedPool: false,
      isFallback: false,
    },
    {
      key: "inningsPitched",
      label: "IP",
      value: ipVal,
      formattedValue:
        player.inningsDisplay && player.inningsDisplay.trim()
          ? player.inningsDisplay
          : ipVal !== null
          ? ipVal.toFixed(1)
          : "--",
      rank: ipRank.rank,
      total: ipRank.total,
      lowerIsBetter: false,
      isQualifiedPool: false,
      isFallback: false,
    },
  ]);
}
