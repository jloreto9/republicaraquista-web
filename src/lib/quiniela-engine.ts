import type {
  QuinielaPickStatus,
  QuinielaRankInfo,
  SavePickInput,
} from "@/types/quiniela";

export const LEONES_TEAM_ID = 695;
export const RETO_LEONES_POINTS = 15;
export const PERFECT_DAY_BONUS = 20;
export const PERFECT_DAY_MIN_GAMES = 3;

const PROB_MIN = 0.15;
const PROB_MAX = 0.85;
const DEFAULT_PROB = 0.5;
const DEFAULT_TOTAL_LINE = 9.5;

const RANK_TIERS: readonly Omit<QuinielaRankInfo, "nextRankLabel" | "nextRankPoints">[] = [
  { id: "novato", label: "Novato", minPoints: 0 },
  { id: "titular", label: "Titular", minPoints: 100 },
  { id: "cuarto-bate", label: "Cuarto Bate", minPoints: 250 },
  { id: "manager", label: "Mánager", minPoints: 500 },
  { id: "salon-fama", label: "Salón de la Fama", minPoints: 900 },
];

const ALIAS_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

const BLOCKED_ALIAS_SUBSTRINGS = [
  "puto",
  "puta",
  "marico",
  "maricon",
  "verga",
  "mamaguevo",
  "coño",
  "cono",
  "mierda",
  "culo",
  "pendejo",
  "cabron",
  "nazi",
  "hitler",
  "admin",
  "moderator",
];

const OPEN_GAME_STATUSES = new Set([
  "scheduled",
  "pre-game",
  "pregame",
  "warmup",
  "preview",
]);

export function calculateWinnerPoints(prob: number): number {
  const safeProb =
    typeof prob === "number" && Number.isFinite(prob) ? prob : DEFAULT_PROB;
  const clamped = Math.min(PROB_MAX, Math.max(PROB_MIN, safeProb));
  return Math.round(8 + (1 - clamped) * 16);
}

export function normalizeTotalLine(
  expectedTotalRuns: number | null | undefined
): number {
  if (
    typeof expectedTotalRuns !== "number" ||
    !Number.isFinite(expectedTotalRuns) ||
    expectedTotalRuns <= 0
  ) {
    return DEFAULT_TOTAL_LINE;
  }
  return Math.floor(expectedTotalRuns) + 0.5;
}

export function resolveCaraquistaRank(totalPoints: number): QuinielaRankInfo {
  const pts = Number.isFinite(totalPoints) ? Math.max(0, Math.floor(totalPoints)) : 0;
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (pts >= RANK_TIERS[i].minPoints) {
      idx = i;
    }
  }
  const current = RANK_TIERS[idx];
  const next = idx + 1 < RANK_TIERS.length ? RANK_TIERS[idx + 1] : null;
  return {
    ...current,
    nextRankLabel: next ? next.label : null,
    nextRankPoints: next ? next.minPoints : null,
  };
}

export function validateAlias(
  raw: string
): { valid: true; normalized: string } | { valid: false; error: string } {
  const normalized = (raw ?? "").trim();
  if (normalized.length < 3 || normalized.length > 20) {
    return {
      valid: false,
      error: "El alias debe tener entre 3 y 20 caracteres.",
    };
  }
  if (!ALIAS_PATTERN.test(normalized)) {
    return {
      valid: false,
      error: "Usa solo letras, números y guión bajo (_), sin espacios.",
    };
  }
  const lower = normalized.toLowerCase();
  for (const blocked of BLOCKED_ALIAS_SUBSTRINGS) {
    if (lower.includes(blocked)) {
      return {
        valid: false,
        error: "Ese alias no está permitido. Elige otro nombre.",
      };
    }
  }
  return { valid: true, normalized };
}

export function isGameLockedForPicks(
  game: { status?: string | null; gameDatetime?: string | null },
  nowMs: number = Date.now()
): boolean {
  const normalizedStatus = (game.status ?? "").trim().toLowerCase();
  if (normalizedStatus && !OPEN_GAME_STATUSES.has(normalizedStatus)) {
    return true;
  }
  if (game.gameDatetime) {
    const startMs = Date.parse(game.gameDatetime);
    if (Number.isFinite(startMs) && nowMs >= startMs) {
      return true;
    }
  }
  return false;
}

export function isGameFinalStatus(status: string | null | undefined): boolean {
  const s = (status ?? "").trim().toLowerCase();
  return (
    s === "final" ||
    s === "completed early" ||
    s === "game over" ||
    s.startsWith("final")
  );
}

export function selectRetoLeonesGameId(
  games: Array<{
    id: number;
    homeTeamId: number;
    awayTeamId: number;
    gameDatetime?: string | null;
  }>
): number | null {
  const leonesGames = games.filter(
    (g) => g.homeTeamId === LEONES_TEAM_ID || g.awayTeamId === LEONES_TEAM_ID
  );
  if (leonesGames.length === 0) return null;

  leonesGames.sort((a, b) => {
    const aMs = a.gameDatetime ? Date.parse(a.gameDatetime) : Number.POSITIVE_INFINITY;
    const bMs = b.gameDatetime ? Date.parse(b.gameDatetime) : Number.POSITIVE_INFINITY;
    if (aMs !== bMs) return aMs - bMs;
    return a.id - b.id;
  });

  return leonesGames[0].id;
}

export function evaluateWinnerPick(
  selection: string,
  homeTeamId: number,
  awayTeamId: number,
  homeScore: number,
  awayScore: number,
  lockedProb: number
): { status: QuinielaPickStatus; points: number } {
  if (homeScore === awayScore) {
    return { status: "void", points: 0 };
  }
  const winnerId = homeScore > awayScore ? String(homeTeamId) : String(awayTeamId);
  if (selection === winnerId) {
    return { status: "won", points: calculateWinnerPoints(lockedProb) };
  }
  return { status: "lost", points: 0 };
}

export function evaluateLeonesTotalPick(
  selection: "over" | "under",
  totalRuns: number,
  lockedLine: number
): { status: QuinielaPickStatus; points: number } {
  if (totalRuns === lockedLine) {
    return { status: "void", points: 0 };
  }
  const isOver = totalRuns > lockedLine;
  const won = (selection === "over" && isOver) || (selection === "under" && !isOver);
  return { status: won ? "won" : "lost", points: won ? RETO_LEONES_POINTS : 0 };
}

export function evaluateLeonesHrPick(
  selection: "yes" | "no",
  leonesHrCount: number
): { status: QuinielaPickStatus; points: number } {
  const hasHr = leonesHrCount > 0;
  const won = (selection === "yes" && hasHr) || (selection === "no" && !hasHr);
  return { status: won ? "won" : "lost", points: won ? RETO_LEONES_POINTS : 0 };
}

export interface DailyStreakInput {
  gameDate: string;
  winnersCorrect: number;
  winnersTotal: number;
  scheduledValidGames: number;
  hasUnresolvedGames?: boolean;
}

export function deduplicatePickInputs(picks: SavePickInput[]): SavePickInput[] {
  const byKey = new Map<string, SavePickInput>();
  for (const p of picks) {
    byKey.set(`${Number(p.gameId)}:${p.pickType}`, p);
  }
  return Array.from(byKey.values());
}

export function computeDailyBonusAndStreak(days: DailyStreakInput[]): {
  currentStreak: number;
  bestStreak: number;
  perfectDayDates: Set<string>;
} {
  const sorted = [...days].sort((a, b) => a.gameDate.localeCompare(b.gameDate));
  const perfectDayDates = new Set<string>();
  let currentStreak = 0;
  let bestStreak = 0;

  for (const day of sorted) {
    if (
      !day.hasUnresolvedGames &&
      day.scheduledValidGames >= PERFECT_DAY_MIN_GAMES &&
      day.winnersTotal === day.scheduledValidGames &&
      day.winnersCorrect === day.scheduledValidGames
    ) {
      perfectDayDates.add(day.gameDate);
    }

    // Días totalmente void o sin picks de ganadores (ej. solo Reto Leones) son neutros
    if (day.scheduledValidGames <= 0 || day.winnersTotal <= 0) {
      continue;
    }

    if (day.winnersCorrect / day.winnersTotal >= 0.5) {
      currentStreak += 1;
      if (currentStreak > bestStreak) {
        bestStreak = currentStreak;
      }
    } else {
      currentStreak = 0;
    }
  }

  return { currentStreak, bestStreak, perfectDayDates };
}
