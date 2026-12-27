export type RecordTone = "positive" | "neutral" | "negative";

export interface ParsedRecord {
  wins: number;
  losses: number;
  total: number;
  winPct: number | null;
  display: string;
}

export interface DayRangeSummary {
  bestDay: string | null;
  worstDay: string | null;
}

const RECORD_REGEX = /^\s*(\d+)\s*[gGwW]?\s*[-–]\s*(\d+)\s*[pPlL]?/;

/**
 * Parsea de forma defensiva cadenas de récord como "18-9", "0-0", "6G-6P", "4-2 (3)".
 * Nunca devuelve NaN ni lanza excepciones ante entradas vacías o inválidas.
 */
export function parseRecordString(raw?: string): ParsedRecord {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (!trimmed) {
    return {
      wins: 0,
      losses: 0,
      total: 0,
      winPct: null,
      display: "—",
    };
  }

  const match = RECORD_REGEX.exec(trimmed);
  if (!match) {
    return {
      wins: 0,
      losses: 0,
      total: 0,
      winPct: null,
      display: trimmed,
    };
  }

  const wins = Number.parseInt(match[1], 10);
  const losses = Number.parseInt(match[2], 10);

  if (!Number.isFinite(wins) || !Number.isFinite(losses) || wins < 0 || losses < 0) {
    return {
      wins: 0,
      losses: 0,
      total: 0,
      winPct: null,
      display: trimmed,
    };
  }

  const total = wins + losses;
  const winPct = total > 0 ? wins / total : null;

  return {
    wins,
    losses,
    total,
    winPct: winPct !== null && Number.isFinite(winPct) ? winPct : null,
    display: trimmed,
  };
}

/**
 * Clasifica el tono visual de un porcentaje de victorias:
 * >= 0.55 positivo (#34D399), <= 0.45 negativo (#F87171), intermedio/nulo neutral (#FDB827).
 */
export function getRecordTone(winPct: number | null): RecordTone {
  if (winPct === null || typeof winPct !== "number" || !Number.isFinite(winPct)) {
    return "neutral";
  }
  if (winPct >= 0.55) return "positive";
  if (winPct <= 0.45) return "negative";
  return "neutral";
}

export function getRecordToneColor(tone: RecordTone): string {
  switch (tone) {
    case "positive":
      return "#34D399";
    case "negative":
      return "#F87171";
    default:
      return "#FDB827";
  }
}

export function formatWinPct(winPct: number | null): string {
  if (winPct === null || !Number.isFinite(winPct)) return "—";
  if (winPct >= 1) return "1.000";
  return winPct.toFixed(3).replace(/^0/, "");
}

/**
 * Identifica el mejor y el peor día de la semana entre días con al menos 1 juego disputado.
 * Si solo hay un día con juegos o no existe diferencia real entre extremos, worstDay es null.
 */
export function findBestAndWorstDay(
  days: Record<string, string> | undefined | null
): DayRangeSummary {
  if (!days || typeof days !== "object") {
    return { bestDay: null, worstDay: null };
  }

  const played = Object.entries(days)
    .map(([key, value]) => ({ key, parsed: parseRecordString(value) }))
    .filter((entry) => entry.parsed.total >= 1 && entry.parsed.winPct !== null);

  if (played.length === 0) {
    return { bestDay: null, worstDay: null };
  }

  const sortedBest = [...played].sort((a, b) => {
    const pctDiff = (b.parsed.winPct ?? 0) - (a.parsed.winPct ?? 0);
    if (Math.abs(pctDiff) > 1e-9) return pctDiff;
    const winsDiff = b.parsed.wins - a.parsed.wins;
    if (winsDiff !== 0) return winsDiff;
    return b.parsed.total - a.parsed.total;
  });

  const best = sortedBest[0];

  if (played.length === 1) {
    return { bestDay: best.key, worstDay: null };
  }

  const sortedWorst = [...played].sort((a, b) => {
    const pctDiff = (a.parsed.winPct ?? 0) - (b.parsed.winPct ?? 0);
    if (Math.abs(pctDiff) > 1e-9) return pctDiff;
    const lossesDiff = b.parsed.losses - a.parsed.losses;
    if (lossesDiff !== 0) return lossesDiff;
    return b.parsed.total - a.parsed.total;
  });

  const worst = sortedWorst[0];
  const samePct =
    Math.abs((best.parsed.winPct ?? 0) - (worst.parsed.winPct ?? 0)) <= 1e-9;

  return {
    bestDay: best.key,
    worstDay: worst.key !== best.key && !samePct ? worst.key : null,
  };
}
