import { BattingStats, PitchingStats } from "@/types/sports";

export interface PercentileMetricItem {
  id: string;
  label: string;
  shortLabel: string;
  value: number | null;
  formattedValue: string;
  percentile: number | null;
  lowerIsBetter: boolean;
  category: "batting" | "pitching";
  description?: string;
}

export interface PercentileComputeOptions {
  maxGames?: number;
  teamGamesMap?: Record<number, number>;
  minPa?: number;
  minIp?: number;
  minPoolSize?: number;
}

/**
 * Métricas adicionales reales provenientes de PBP / BIS en LVBP.
 * Prohibición estricta: cero métricas Statcast / Hawk-Eye.
 */
export interface BatterExtraMetrics {
  playerId: number;
  oSwingPct?: number | null;
  zContactPct?: number | null;
  whiffPct?: number | null;
  hardPct?: number | null;
  wpa?: number | null;
}

export interface PitcherExtraMetrics {
  playerId: number;
  cswPct?: number | null;
  whiffPct?: number | null;
  wpa?: number | null;
}

export interface BatterPercentilesResult {
  items: PercentileMetricItem[];
  minPaUsed: number;
  qualifiedCount: number;
  totalPoolCount: number;
  playerQualified: boolean;
  playerPa: number;
  isFallbackThreshold: boolean;
}

export interface PitcherPercentilesResult {
  items: PercentileMetricItem[];
  minIpUsed: number;
  qualifiedCount: number;
  totalPoolCount: number;
  playerQualified: boolean;
  playerIp: number;
  isFallbackThreshold: boolean;
}

export interface QualifiedBattersResult {
  qualified: BattingStats[];
  minPaUsed: number;
  isFallback: boolean;
}

export interface QualifiedPitchersResult {
  qualified: PitchingStats[];
  minIpUsed: number;
  isFallback: boolean;
}

/**
 * Sanitiza cualquier valor numérico descartando NaN, Infinity y valores no finitos.
 */
export function sanitizeNumeric(val: unknown): number | null {
  if (typeof val !== "number" || !Number.isFinite(val)) {
    return null;
  }
  return val;
}

export function getBatterPlateAppearances(row: BattingStats): number {
  const explicit = sanitizeNumeric(row.plateAppearances ?? row.pa);
  if (explicit !== null && explicit >= 0) return explicit;
  const ab = sanitizeNumeric(row.atBats) ?? 0;
  const bb = sanitizeNumeric(row.walks) ?? 0;
  const hbp = sanitizeNumeric(row.hbp) ?? 0;
  const sf = sanitizeNumeric(row.sf) ?? 0;
  const sh = sanitizeNumeric(row.sh) ?? 0;
  return Math.max(0, ab + bb + hbp + sf + sh);
}

export function getBatterWalkPct(row: BattingStats): number | null {
  const pa = getBatterPlateAppearances(row);
  const bb = sanitizeNumeric(row.walks);
  if (pa <= 0 || bb === null) return null;
  return sanitizeNumeric((bb / pa) * 100);
}

export function getBatterStrikeoutPct(row: BattingStats): number | null {
  const pa = getBatterPlateAppearances(row);
  const so = sanitizeNumeric(row.strikeouts);
  if (pa <= 0 || so === null) return null;
  return sanitizeNumeric((so / pa) * 100);
}

export function getPitcherEstimatedBf(row: PitchingStats): number {
  const ip = sanitizeNumeric(row.inningsPitched) ?? 0;
  const outs = Math.max(0, Math.round(ip * 3));
  const h = sanitizeNumeric(row.hits) ?? 0;
  const bb = sanitizeNumeric(row.walks) ?? 0;
  const hbp = sanitizeNumeric(row.hbp) ?? 0;
  return Math.max(0, outs + h + bb + hbp);
}

export function getPitcherStrikeoutPct(row: PitchingStats): number | null {
  const bf = getPitcherEstimatedBf(row);
  const so = sanitizeNumeric(row.strikeouts);
  if (bf <= 0 || so === null) return null;
  return sanitizeNumeric((so / bf) * 100);
}

export function getPitcherWalkPct(row: PitchingStats): number | null {
  const bf = getPitcherEstimatedBf(row);
  const bb = sanitizeNumeric(row.walks);
  if (bf <= 0 || bb === null) return null;
  return sanitizeNumeric((bb / bf) * 100);
}

export function getPitcherHrPer9(row: PitchingStats): number | null {
  const ip = sanitizeNumeric(row.inningsPitched);
  const hr = sanitizeNumeric(row.homeRuns);
  if (ip === null || ip <= 0 || hr === null) return null;
  return sanitizeNumeric((hr * 9) / ip);
}

/**
 * Calcula el percentil entero (0–100) usando rango medio para empates.
 * Soporta inversión automática (`lowerIsBetter: true`) para métricas donde menor es mejor.
 */
export function computePercentileRank(
  rawValue: number | null | undefined,
  poolValues: Array<number | null | undefined>,
  options?: { lowerIsBetter?: boolean }
): number | null {
  const value = sanitizeNumeric(rawValue);
  if (value === null) return null;

  const cleanPool: number[] = [];
  for (const item of poolValues) {
    const num = sanitizeNumeric(item);
    if (num !== null) cleanPool.push(num);
  }

  const n = cleanPool.length;
  if (n === 0) return null;
  if (n === 1) return 50;

  const lowerIsBetter = Boolean(options?.lowerIsBetter);
  let worseCount = 0;
  let equalCount = 0;

  for (const v of cleanPool) {
    if (v === value) {
      equalCount += 1;
    } else if (lowerIsBetter ? v > value : v < value) {
      worseCount += 1;
    }
  }

  let pctRaw: number;
  if (equalCount > 0) {
    pctRaw = ((worseCount + 0.5 * (equalCount - 1)) / (n - 1)) * 100;
  } else {
    pctRaw = (worseCount / n) * 100;
  }

  const sanitized = sanitizeNumeric(pctRaw);
  if (sanitized === null) return null;
  return Math.max(0, Math.min(100, Math.round(sanitized)));
}

/**
 * Determina el universo de bateadores calificados de toda la LVBP.
 * Usa regla oficial 3.1 AP/J con fallback gradual para muestras tempranas de temporada.
 */
export function resolveQualifiedBatters(
  pool: BattingStats[],
  options?: PercentileComputeOptions
): QualifiedBattersResult {
  if (!pool || pool.length === 0) {
    return { qualified: [], minPaUsed: 0, isFallback: false };
  }

  const inferredMaxGames = pool.reduce(
    (acc, row) => Math.max(acc, sanitizeNumeric(row.games) ?? 0),
    0
  );
  const refMaxGames =
    typeof options?.maxGames === "number" && options.maxGames > 0
      ? options.maxGames
      : inferredMaxGames;

  const targetMinPa =
    typeof options?.minPa === "number" && Number.isFinite(options.minPa) && options.minPa >= 0
      ? Math.round(options.minPa)
      : Math.round(refMaxGames * 3.1);

  const desiredMinPool = Math.min(options?.minPoolSize ?? 8, pool.length);

  const filterByTeamAwareMin = (multiplier: number, flatFloor?: number): BattingStats[] => {
    return pool.filter((b) => {
      const pa = getBatterPlateAppearances(b);
      if (flatFloor !== undefined) return pa >= flatFloor;
      if (typeof options?.minPa === "number" && Number.isFinite(options.minPa)) {
        return pa >= Math.round(options.minPa * multiplier);
      }
      const teamGames =
        options?.teamGamesMap && typeof options.teamGamesMap[b.teamId] === "number"
          ? options.teamGamesMap[b.teamId]
          : refMaxGames;
      const reqPa = Math.max(1, Math.round(teamGames * 3.1 * multiplier));
      return pa >= reqPa;
    });
  };

  const full = targetMinPa > 0 ? filterByTeamAwareMin(1.0) : pool.filter((b) => getBatterPlateAppearances(b) > 0);
  if (full.length >= desiredMinPool) {
    return { qualified: full, minPaUsed: targetMinPa, isFallback: false };
  }

  // Fallback limpio para inicios de temporada o muestras reducidas
  const fallbackSteps: Array<{ labelPa: number; list: BattingStats[] }> = [
    { labelPa: Math.round(targetMinPa * 0.6), list: filterByTeamAwareMin(0.6) },
    { labelPa: Math.round(targetMinPa * 0.35), list: filterByTeamAwareMin(0.35) },
    { labelPa: 10, list: filterByTeamAwareMin(1, 10) },
    { labelPa: 1, list: filterByTeamAwareMin(1, 1) },
  ];

  for (const step of fallbackSteps) {
    if (step.list.length >= desiredMinPool) {
      return {
        qualified: step.list,
        minPaUsed: Math.max(1, step.labelPa),
        isFallback: true,
      };
    }
  }

  const nonZero = pool.filter((b) => getBatterPlateAppearances(b) > 0);
  return {
    qualified: nonZero.length > 0 ? nonZero : pool,
    minPaUsed: nonZero.length > 0 ? 1 : 0,
    isFallback: true,
  };
}

/**
 * Determina el universo de lanzadores calificados de toda la LVBP.
 * Usa regla oficial 1.0 IP/J con fallback gradual para muestras tempranas o cuerpos de relevo.
 */
export function resolveQualifiedPitchers(
  pool: PitchingStats[],
  options?: PercentileComputeOptions
): QualifiedPitchersResult {
  if (!pool || pool.length === 0) {
    return { qualified: [], minIpUsed: 0, isFallback: false };
  }

  const inferredMaxGames = pool.reduce(
    (acc, row) => Math.max(acc, sanitizeNumeric(row.games) ?? 0),
    0
  );
  const refMaxGames =
    typeof options?.maxGames === "number" && options.maxGames > 0
      ? options.maxGames
      : inferredMaxGames;

  const targetMinIp =
    typeof options?.minIp === "number" && Number.isFinite(options.minIp) && options.minIp >= 0
      ? Number(options.minIp.toFixed(1))
      : Number((refMaxGames * 1.0).toFixed(1));

  const desiredMinPool = Math.min(options?.minPoolSize ?? 8, pool.length);

  const filterByTeamAwareMin = (multiplier: number, flatFloor?: number): PitchingStats[] => {
    return pool.filter((p) => {
      const ip = sanitizeNumeric(p.inningsPitched) ?? 0;
      if (flatFloor !== undefined) return ip >= flatFloor - 0.05;
      if (typeof options?.minIp === "number" && Number.isFinite(options.minIp)) {
        const req = options.minIp * multiplier;
        return ip >= (req > 0 ? req - 0.05 : 0);
      }
      const teamGames =
        options?.teamGamesMap && typeof options.teamGamesMap[p.teamId] === "number"
          ? options.teamGamesMap[p.teamId]
          : refMaxGames;
      const reqIp = teamGames * 1.0 * multiplier;
      return ip >= (reqIp > 0 ? reqIp - 0.05 : 0);
    });
  };

  const full =
    targetMinIp > 0
      ? filterByTeamAwareMin(1.0)
      : pool.filter((p) => (sanitizeNumeric(p.inningsPitched) ?? 0) > 0);
  if (full.length >= desiredMinPool) {
    return { qualified: full, minIpUsed: targetMinIp, isFallback: false };
  }

  const fallbackSteps: Array<{ labelIp: number; list: PitchingStats[] }> = [
    { labelIp: Number((targetMinIp * 0.5).toFixed(1)), list: filterByTeamAwareMin(0.5) },
    { labelIp: Number((targetMinIp * 0.25).toFixed(1)), list: filterByTeamAwareMin(0.25) },
    { labelIp: 5.0, list: filterByTeamAwareMin(1, 5.0) },
    { labelIp: 1.0, list: filterByTeamAwareMin(1, 1.0) },
  ];

  for (const step of fallbackSteps) {
    if (step.list.length >= desiredMinPool) {
      return {
        qualified: step.list,
        minIpUsed: Math.max(1.0, step.labelIp),
        isFallback: true,
      };
    }
  }

  const nonZero = pool.filter((p) => (sanitizeNumeric(p.inningsPitched) ?? 0) > 0);
  return {
    qualified: nonZero.length > 0 ? nonZero : pool,
    minIpUsed: nonZero.length > 0 ? 1.0 : 0,
    isFallback: true,
  };
}

function fmtRate3(val: number | null): string {
  if (val === null) return "--";
  const fixed = val.toFixed(3);
  return val >= 0 && val < 1 ? fixed.replace(/^0/, "") : fixed;
}

function fmtDec2(val: number | null): string {
  if (val === null) return "--";
  return val.toFixed(2);
}

function fmtDec1(val: number | null): string {
  if (val === null) return "--";
  return val.toFixed(1);
}

function fmtPct1(val: number | null): string {
  if (val === null) return "--";
  return `${val.toFixed(1)}%`;
}

function fmtInt(val: number | null): string {
  if (val === null) return "--";
  return String(Math.round(val));
}

function fmtSigned2(val: number | null): string {
  if (val === null) return "--";
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(2)}`;
}

/**
 * Calcula los percentiles 0–100 de un bateador contra los bateadores calificados de toda la LVBP.
 * Solo utiliza métricas oficiales LVBP + BIS + PBP (cero Statcast).
 */
export function computeBatterPercentiles(
  player: BattingStats,
  leaguePool: BattingStats[],
  options?: PercentileComputeOptions & {
    extras?: BatterExtraMetrics;
    extrasPool?: BatterExtraMetrics[];
  }
): BatterPercentilesResult {
  const { qualified, minPaUsed, isFallback } = resolveQualifiedBatters(leaguePool, options);
  const playerPa = getBatterPlateAppearances(player);
  const playerQualified = playerPa >= minPaUsed;

  const items: PercentileMetricItem[] = [
    {
      id: "ops",
      label: "OPS",
      shortLabel: "OPS",
      value: sanitizeNumeric(player.ops),
      formattedValue: fmtRate3(sanitizeNumeric(player.ops)),
      percentile: computePercentileRank(
        player.ops,
        qualified.map((r) => r.ops)
      ),
      lowerIsBetter: false,
      category: "batting",
      description: "Embasado más Slugging (OBP + SLG)",
    },
    {
      id: "woba",
      label: "wOBA",
      shortLabel: "wOBA",
      value: sanitizeNumeric(player.woba),
      formattedValue: fmtRate3(sanitizeNumeric(player.woba)),
      percentile: computePercentileRank(
        player.woba,
        qualified.map((r) => r.woba)
      ),
      lowerIsBetter: false,
      category: "batting",
      description: "Promedio ponderado en base (constantes LVBP)",
    },
    {
      id: "wrcPlus",
      label: "wRC+",
      shortLabel: "wRC+",
      value: sanitizeNumeric(player.wrcPlus),
      formattedValue: fmtInt(sanitizeNumeric(player.wrcPlus)),
      percentile: computePercentileRank(
        player.wrcPlus,
        qualified.map((r) => r.wrcPlus)
      ),
      lowerIsBetter: false,
      category: "batting",
      description: "Carreras creadas ponderadas ajustadas por parque y liga",
    },
    {
      id: "iso",
      label: "Poder Aislado (ISO)",
      shortLabel: "ISO",
      value: sanitizeNumeric(player.iso),
      formattedValue: fmtRate3(sanitizeNumeric(player.iso)),
      percentile: computePercentileRank(
        player.iso,
        qualified.map((r) => r.iso)
      ),
      lowerIsBetter: false,
      category: "batting",
      description: "Bases extra por turno (SLG - AVG)",
    },
    {
      id: "avg",
      label: "Promedio (AVG)",
      shortLabel: "AVG",
      value: sanitizeNumeric(player.avg),
      formattedValue: fmtRate3(sanitizeNumeric(player.avg)),
      percentile: computePercentileRank(
        player.avg,
        qualified.map((r) => r.avg)
      ),
      lowerIsBetter: false,
      category: "batting",
      description: "Hits por turno oficial al bate",
    },
    {
      id: "obp",
      label: "Embasado (OBP)",
      shortLabel: "OBP",
      value: sanitizeNumeric(player.obp),
      formattedValue: fmtRate3(sanitizeNumeric(player.obp)),
      percentile: computePercentileRank(
        player.obp,
        qualified.map((r) => r.obp)
      ),
      lowerIsBetter: false,
      category: "batting",
      description: "Porcentaje de embasado",
    },
    {
      id: "slg",
      label: "Slugging (SLG)",
      shortLabel: "SLG",
      value: sanitizeNumeric(player.slg),
      formattedValue: fmtRate3(sanitizeNumeric(player.slg)),
      percentile: computePercentileRank(
        player.slg,
        qualified.map((r) => r.slg)
      ),
      lowerIsBetter: false,
      category: "batting",
      description: "Bases alcanzadas por turno al bate",
    },
    {
      id: "bbPct",
      label: "Boletos (BB%)",
      shortLabel: "BB%",
      value: getBatterWalkPct(player),
      formattedValue: fmtPct1(getBatterWalkPct(player)),
      percentile: computePercentileRank(
        getBatterWalkPct(player),
        qualified.map((r) => getBatterWalkPct(r))
      ),
      lowerIsBetter: false,
      category: "batting",
      description: "Porcentaje de apariciones con boleto",
    },
    {
      id: "kPct",
      label: "Ponches (K%)",
      shortLabel: "K%",
      value: getBatterStrikeoutPct(player),
      formattedValue: fmtPct1(getBatterStrikeoutPct(player)),
      percentile: computePercentileRank(
        getBatterStrikeoutPct(player),
        qualified.map((r) => getBatterStrikeoutPct(r)),
        { lowerIsBetter: true }
      ),
      lowerIsBetter: true,
      category: "batting",
      description: "Menor porcentaje de ponches equivale a percentil más alto",
    },
  ];

  // Métricas opcionales PBP / BIS cuando están disponibles en el pool
  const extras = options?.extras;
  const extrasPool = options?.extrasPool ?? [];
  if (extras && extrasPool.length > 0) {
    const appendExtra = (
      id: string,
      label: string,
      shortLabel: string,
      val: number | null | undefined,
      poolVals: Array<number | null | undefined>,
      lowerIsBetter: boolean,
      formatter: (v: number | null) => string,
      description: string
    ) => {
      const cleanVal = sanitizeNumeric(val);
      if (cleanVal === null) return;
      const pct = computePercentileRank(cleanVal, poolVals, { lowerIsBetter });
      if (pct === null) return;
      items.push({
        id,
        label,
        shortLabel,
        value: cleanVal,
        formattedValue: formatter(cleanVal),
        percentile: pct,
        lowerIsBetter,
        category: "batting",
        description,
      });
    };

    appendExtra(
      "oSwingPct",
      "Persecución (O-Swing%)",
      "O-Swing%",
      extras.oSwingPct,
      extrasPool.map((e) => e.oSwingPct),
      true,
      fmtPct1,
      "Swings a envíos fuera de la zona (menor es mejor)"
    );
    appendExtra(
      "zContactPct",
      "Contacto en Zona (Z-Contact%)",
      "Z-Con%",
      extras.zContactPct,
      extrasPool.map((e) => e.zContactPct),
      false,
      fmtPct1,
      "Contacto en swings dentro de la zona de strike"
    );
    appendExtra(
      "whiffPct",
      "Abanicos (Whiff%)",
      "Whiff%",
      extras.whiffPct,
      extrasPool.map((e) => e.whiffPct),
      true,
      fmtPct1,
      "Swings fallidos sobre swings totales (menor es mejor)"
    );
    appendExtra(
      "hardPct",
      "Contacto Fuerte BIS (Hard%)",
      "Hard%",
      extras.hardPct,
      extrasPool.map((e) => e.hardPct),
      false,
      fmtPct1,
      "Porcentaje de batazos clasificados como duros (BIS)"
    );
    appendExtra(
      "wpa",
      "Probabilidad de Victoria (WPA)",
      "WPA",
      extras.wpa,
      extrasPool.map((e) => e.wpa),
      false,
      fmtSigned2,
      "Aporte acumulado a la probabilidad de victoria"
    );
  }

  return {
    items: items.filter((item) => item.value !== null || item.id === "ops" || item.id === "avg"),
    minPaUsed,
    qualifiedCount: qualified.length,
    totalPoolCount: leaguePool.length,
    playerQualified,
    playerPa,
    isFallbackThreshold: isFallback,
  };
}

/**
 * Calcula los percentiles 0–100 de un lanzador contra los lanzadores calificados de toda la LVBP.
 * Invierte automáticamente ERA, FIP, WHIP, BB% y HR/9 (menor es mejor).
 */
export function computePitcherPercentiles(
  player: PitchingStats,
  leaguePool: PitchingStats[],
  options?: PercentileComputeOptions & {
    extras?: PitcherExtraMetrics;
    extrasPool?: PitcherExtraMetrics[];
  }
): PitcherPercentilesResult {
  const { qualified, minIpUsed, isFallback } = resolveQualifiedPitchers(leaguePool, options);
  const playerIp = sanitizeNumeric(player.inningsPitched) ?? 0;
  const playerQualified = playerIp >= (minIpUsed > 0 ? minIpUsed - 0.05 : 0);

  const items: PercentileMetricItem[] = [
    {
      id: "era",
      label: "Efectividad (ERA)",
      shortLabel: "ERA",
      value: sanitizeNumeric(player.era),
      formattedValue: fmtDec2(sanitizeNumeric(player.era)),
      percentile: computePercentileRank(
        player.era,
        qualified.map((r) => r.era),
        { lowerIsBetter: true }
      ),
      lowerIsBetter: true,
      category: "pitching",
      description: "Carreras limpias cada 9 entradas (menor es mejor)",
    },
    {
      id: "fip",
      label: "FIP",
      shortLabel: "FIP",
      value: sanitizeNumeric(player.fip),
      formattedValue: fmtDec2(sanitizeNumeric(player.fip)),
      percentile: computePercentileRank(
        player.fip,
        qualified.map((r) => r.fip),
        { lowerIsBetter: true }
      ),
      lowerIsBetter: true,
      category: "pitching",
      description: "Pitcheo independiente de fildeo (menor es mejor)",
    },
    {
      id: "whip",
      label: "WHIP",
      shortLabel: "WHIP",
      value: sanitizeNumeric(player.whip),
      formattedValue: fmtDec2(sanitizeNumeric(player.whip)),
      percentile: computePercentileRank(
        player.whip,
        qualified.map((r) => r.whip),
        { lowerIsBetter: true }
      ),
      lowerIsBetter: true,
      category: "pitching",
      description: "Boletos y hits permitidos por entrada (menor es mejor)",
    },
    {
      id: "kPct",
      label: "Ponches (K%)",
      shortLabel: "K%",
      value: getPitcherStrikeoutPct(player),
      formattedValue: fmtPct1(getPitcherStrikeoutPct(player)),
      percentile: computePercentileRank(
        getPitcherStrikeoutPct(player),
        qualified.map((r) => getPitcherStrikeoutPct(r))
      ),
      lowerIsBetter: false,
      category: "pitching",
      description: "Porcentaje de bateadores ponchados",
    },
    {
      id: "bbPct",
      label: "Boletos (BB%)",
      shortLabel: "BB%",
      value: getPitcherWalkPct(player),
      formattedValue: fmtPct1(getPitcherWalkPct(player)),
      percentile: computePercentileRank(
        getPitcherWalkPct(player),
        qualified.map((r) => getPitcherWalkPct(r)),
        { lowerIsBetter: true }
      ),
      lowerIsBetter: true,
      category: "pitching",
      description: "Porcentaje de boletos otorgados (menor es mejor)",
    },
    {
      id: "kPer9",
      label: "Ponches por 9 IP (K/9)",
      shortLabel: "K/9",
      value: sanitizeNumeric(player.kPer9),
      formattedValue: fmtDec1(sanitizeNumeric(player.kPer9)),
      percentile: computePercentileRank(
        player.kPer9,
        qualified.map((r) => r.kPer9)
      ),
      lowerIsBetter: false,
      category: "pitching",
      description: "Ponches recetados por cada 9 entradas",
    },
    {
      id: "hrPer9",
      label: "Jonrones por 9 IP (HR/9)",
      shortLabel: "HR/9",
      value: getPitcherHrPer9(player),
      formattedValue: fmtDec2(getPitcherHrPer9(player)),
      percentile: computePercentileRank(
        getPitcherHrPer9(player),
        qualified.map((r) => getPitcherHrPer9(r)),
        { lowerIsBetter: true }
      ),
      lowerIsBetter: true,
      category: "pitching",
      description: "Jonrones permitidos cada 9 entradas (menor es mejor)",
    },
  ];

  const extras = options?.extras;
  const extrasPool = options?.extrasPool ?? [];
  if (extras && extrasPool.length > 0) {
    const appendExtra = (
      id: string,
      label: string,
      shortLabel: string,
      val: number | null | undefined,
      poolVals: Array<number | null | undefined>,
      lowerIsBetter: boolean,
      formatter: (v: number | null) => string,
      description: string
    ) => {
      const cleanVal = sanitizeNumeric(val);
      if (cleanVal === null) return;
      const pct = computePercentileRank(cleanVal, poolVals, { lowerIsBetter });
      if (pct === null) return;
      items.push({
        id,
        label,
        shortLabel,
        value: cleanVal,
        formattedValue: formatter(cleanVal),
        percentile: pct,
        lowerIsBetter,
        category: "pitching",
        description,
      });
    };

    appendExtra(
      "cswPct",
      "Strikes Cantados + Whiff (CSW%)",
      "CSW%",
      extras.cswPct,
      extrasPool.map((e) => e.cswPct),
      false,
      fmtPct1,
      "Porcentaje de envíos cantados strike o abanicados (PBP)"
    );
    appendExtra(
      "whiffPct",
      "Abanicos Generados (Whiff%)",
      "Whiff%",
      extras.whiffPct,
      extrasPool.map((e) => e.whiffPct),
      false,
      fmtPct1,
      "Porcentaje de swings fallidos inducidos (PBP)"
    );
    appendExtra(
      "wpa",
      "Probabilidad de Victoria (WPA)",
      "WPA",
      extras.wpa,
      extrasPool.map((e) => e.wpa),
      false,
      fmtSigned2,
      "Aporte acumulado a la probabilidad de victoria"
    );
  }

  return {
    items: items.filter((item) => item.value !== null || item.id === "era" || item.id === "whip"),
    minIpUsed,
    qualifiedCount: qualified.length,
    totalPoolCount: leaguePool.length,
    playerQualified,
    playerIp,
    isFallbackThreshold: isFallback,
  };
}

export type BattingHeatmapField =
  | "avg"
  | "obp"
  | "slg"
  | "ops"
  | "iso"
  | "woba"
  | "wrcPlus"
  | "bbPct"
  | "kPct";

export type PitchingHeatmapField =
  | "era"
  | "whip"
  | "fip"
  | "kPer9"
  | "bbPer9"
  | "kToBb"
  | "eraPlus"
  | "fipPlus";

export function makePlayerRowKey(playerId: number, teamId: number): string {
  return `${playerId}-${teamId}`;
}

/**
 * Calcula un mapa de percentiles LVBP para colorear celdas heatmap en la tabla de bateo.
 */
export function computeBattingTablePercentiles(
  rows: BattingStats[],
  leaguePool: BattingStats[],
  options?: PercentileComputeOptions
): Map<string, Record<BattingHeatmapField, number | null>> {
  const result = new Map<string, Record<BattingHeatmapField, number | null>>();
  if (!rows.length) return result;

  const { qualified } = resolveQualifiedBatters(
    leaguePool.length > 0 ? leaguePool : rows,
    options
  );

  const pools: Record<BattingHeatmapField, Array<number | null | undefined>> = {
    avg: qualified.map((r) => r.avg),
    obp: qualified.map((r) => r.obp),
    slg: qualified.map((r) => r.slg),
    ops: qualified.map((r) => r.ops),
    iso: qualified.map((r) => r.iso),
    woba: qualified.map((r) => r.woba),
    wrcPlus: qualified.map((r) => r.wrcPlus),
    bbPct: qualified.map((r) => getBatterWalkPct(r)),
    kPct: qualified.map((r) => getBatterStrikeoutPct(r)),
  };

  for (const row of rows) {
    result.set(makePlayerRowKey(row.playerId, row.teamId), {
      avg: computePercentileRank(row.avg, pools.avg),
      obp: computePercentileRank(row.obp, pools.obp),
      slg: computePercentileRank(row.slg, pools.slg),
      ops: computePercentileRank(row.ops, pools.ops),
      iso: computePercentileRank(row.iso, pools.iso),
      woba: computePercentileRank(row.woba, pools.woba),
      wrcPlus: computePercentileRank(row.wrcPlus, pools.wrcPlus),
      bbPct: computePercentileRank(getBatterWalkPct(row), pools.bbPct),
      kPct: computePercentileRank(getBatterStrikeoutPct(row), pools.kPct, {
        lowerIsBetter: true,
      }),
    });
  }

  return result;
}

/**
 * Calcula un mapa de percentiles LVBP para colorear celdas heatmap en la tabla de pitcheo.
 */
export function computePitchingTablePercentiles(
  rows: PitchingStats[],
  leaguePool: PitchingStats[],
  options?: PercentileComputeOptions
): Map<string, Record<PitchingHeatmapField, number | null>> {
  const result = new Map<string, Record<PitchingHeatmapField, number | null>>();
  if (!rows.length) return result;

  const { qualified } = resolveQualifiedPitchers(
    leaguePool.length > 0 ? leaguePool : rows,
    options
  );

  const pools: Record<PitchingHeatmapField, Array<number | null | undefined>> = {
    era: qualified.map((r) => r.era),
    whip: qualified.map((r) => r.whip),
    fip: qualified.map((r) => r.fip),
    kPer9: qualified.map((r) => r.kPer9),
    bbPer9: qualified.map((r) => r.bbPer9),
    kToBb: qualified.map((r) => r.kToBb),
    eraPlus: qualified.map((r) => r.eraPlus),
    fipPlus: qualified.map((r) => r.fipPlus),
  };

  for (const row of rows) {
    result.set(makePlayerRowKey(row.playerId, row.teamId), {
      era: computePercentileRank(row.era, pools.era, { lowerIsBetter: true }),
      whip: computePercentileRank(row.whip, pools.whip, { lowerIsBetter: true }),
      fip: computePercentileRank(row.fip, pools.fip, { lowerIsBetter: true }),
      kPer9: computePercentileRank(row.kPer9, pools.kPer9),
      bbPer9: computePercentileRank(row.bbPer9, pools.bbPer9, { lowerIsBetter: true }),
      kToBb: computePercentileRank(row.kToBb, pools.kToBb),
      eraPlus: computePercentileRank(row.eraPlus, pools.eraPlus),
      fipPlus: computePercentileRank(row.fipPlus, pools.fipPlus),
    });
  }

  return result;
}
