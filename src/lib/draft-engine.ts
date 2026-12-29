import type {
  AvailabilityStatus,
  DraftCandidate,
  DraftControlMode,
  DraftPick,
  DraftRoleCategory,
  DraftRoundOrderSlot,
  DraftRoundType,
  DraftSimulationResult,
  InteractiveDraftState,
  PlayInScenario,
  RawDraftPlayerInput,
  RoundRobinContext,
  SubstitutionComparison,
  SubstitutionTarget,
  TeamNeedItem,
  TeamNeedProfile,
} from "@/types/draft";
import type { GameSummary, TeamStanding } from "@/types/sports";
import type { PlayedRegularGame } from "@/types/magic-numbers";
import {
  matchPlayerInOfficialList,
  normalizeDraftPlayerName,
} from "@/data/lvbp-draft-official-list";
import { LEONES_WEEKLY_ROSTER } from "@/data/roster-data";
import { resolveFinalLvbpStandings } from "@/lib/final-lvbp-standings";
import { LVBP_PARK_FACTORS } from "@/lib/probabilidades-engine";

export const LEONES_TEAM_ID = 695;
export const CARIBES_TEAM_ID = 694;
export const MAGALLANES_TEAM_ID = 696;
export const BRAVOS_TEAM_ID = 697;
export const TIBURONES_TEAM_ID = 698;
export const DRAFT_ROUNDS = 4;

const DRAFT_ROLES: readonly DraftRoleCategory[] = ["SP", "RP", "C", "IF", "OF", "DH"];
const LINEUP_ROLES: readonly ("C" | "IF" | "OF" | "DH")[] = ["C", "IF", "OF", "DH"];

const ROLE_LABELS_ES: Record<DraftRoleCategory, string> = {
  SP: "Abridores",
  RP: "Relevistas",
  C: "Receptoría",
  IF: "Cuadro Interior",
  OF: "Jardines",
  DH: "Bateador Designado",
};

const MONUMENTAL_PARK =
  LVBP_PARK_FACTORS["Estadio Monumental Simón Bolívar"] ?? {
    stadiumName: "Estadio Monumental Simón Bolívar",
    city: "Caracas",
    runFactor: 1.02,
    hrFactor: 0.98,
    elevationMeters: 950,
    description: "",
  };

// Precomputed map for quick origin enrichment of Leones roster
const LEONES_ORIGIN_BY_ID = new Map<number, string>();
const LEONES_ORIGIN_BY_NAME = new Map<string, string>();
for (const rp of LEONES_WEEKLY_ROSTER) {
  if (rp.mlbId) LEONES_ORIGIN_BY_ID.set(rp.mlbId, rp.origin);
  LEONES_ORIGIN_BY_NAME.set(normalizeDraftPlayerName(rp.name), rp.origin);
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function safeFinite(value: number | undefined | null, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function round1(value: number): number {
  return Math.round(safeFinite(value, 0) * 10) / 10;
}

function round2(value: number): number {
  return Math.round(safeFinite(value, 0) * 100) / 100;
}

function median(values: number[]): number {
  if (values.length === 0) return 50;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

// Seeded deterministic PRNG (FNV-1a hash + Mulberry32)
function fnv1aHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toPlayedRegularGames(
  games: Array<GameSummary | PlayedRegularGame>
): PlayedRegularGame[] {
  const result: PlayedRegularGame[] = [];
  for (const g of games) {
    if ("date" in g && typeof g.date === "string") {
      result.push(g);
    } else if ("gameDate" in g && typeof g.gameDate === "string") {
      const status = (g.status || "").toLowerCase();
      if (
        !status ||
        status.includes("final") ||
        status.includes("completed") ||
        status.includes("over")
      ) {
        result.push({
          date: g.gameDate.slice(0, 10),
          homeTeamId: g.homeTeamId,
          awayTeamId: g.awayTeamId,
          homeScore: safeFinite(g.homeScore, 0),
          awayScore: safeFinite(g.awayScore, 0),
        });
      }
    }
  }
  return result;
}

function formatPlayerStatsSummary(p: RawDraftPlayerInput): string {
  if (p.isPitcher) {
    const era = safeFinite(p.era, 0).toFixed(2);
    const whip = safeFinite(p.whip, 0).toFixed(2);
    const ip = safeFinite(p.ip, 0).toFixed(1);
    return `${era} PCL · ${whip} WHIP · ${ip} EL`;
  }
  const avg = safeFinite(p.avg, 0).toFixed(3).replace(/^0/, "");
  const ops = safeFinite(p.ops, 0).toFixed(3).replace(/^0/, "");
  const hr = Math.round(safeFinite(p.hr, 0));
  return `${avg} AVE · ${ops} OPS · ${hr} HR`;
}

function getEffectiveRole(p: RawDraftPlayerInput): DraftRoleCategory {
  if (p.isPitcher) {
    const gs = safeFinite(p.gamesStarted, 0);
    const games = safeFinite(p.games, 0);
    if (p.role === "SP" || gs >= 3 || (games >= 3 && gs / Math.max(1, games) >= 0.4)) {
      return "SP";
    }
    return "RP";
  }
  if (p.role === "C" || p.role === "IF" || p.role === "OF" || p.role === "DH") {
    return p.role;
  }
  const pos = (p.primaryPosition || "").toUpperCase();
  if (pos === "C") return "C";
  if (["1B", "2B", "3B", "SS", "IF"].includes(pos)) return "IF";
  if (["LF", "CF", "RF", "OF"].includes(pos)) return "OF";
  return "DH";
}

function computeIntrinsicMetrics(p: RawDraftPlayerInput): {
  intrinsicValue: number;
  productionScore: number;
  sampleConfidence: number;
  monumentalFitDelta: number;
} {
  const role = getEffectiveRole(p);

  if (p.isPitcher) {
    const ip = Math.max(0, safeFinite(p.ip, 0));
    const isSP = role === "SP";
    const kIp = isSP ? 18 : 10;
    const sampleConfidence = ip / (ip + kIp);

    const rawFipPlus = safeFinite(p.fipPlus, 100) || 100;
    const rawEraPlus = safeFinite(p.eraPlus, 100) || 100;
    const rawWhipPlus = safeFinite(p.whipPlus, 100) || 100;

    const regFipPlus = (ip * rawFipPlus + kIp * 100) / (ip + kIp);
    const regEraPlus = (ip * rawEraPlus + kIp * 100) / (ip + kIp);
    const regWhipPlus = (ip * rawWhipPlus + kIp * 100) / (ip + kIp);

    const kToBb = clamp(safeFinite(p.kToBb, 1.5), 0, 12);
    const kToBbScore = clamp(kToBb / 4.0, 0, 1.25) * 76;
    const savesBonus = !isSP ? clamp(safeFinite(p.saves, 0) * 1.1, 0, 8) : 0;

    // Normalize index+ values around 50 baseline (100+ -> 50, 150+ -> 82, 60+ -> 24)
    const fipScore = clamp(50 + (regFipPlus - 100) * 0.65, 10, 96);
    const eraScore = clamp(50 + (regEraPlus - 100) * 0.6, 10, 96);
    const whipScore = clamp(50 + (regWhipPlus - 100) * 0.6, 10, 96);

    const productionScore = clamp(
      0.42 * fipScore + 0.24 * eraScore + 0.2 * whipScore + 0.14 * kToBbScore + savesBonus,
      8,
      97
    );

    const hrPer9 = ip > 0 ? (safeFinite(p.hrAllowed, 0) * 9) / ip : 1.0;
    const bbPer9 = safeFinite(p.bbPer9, 3.5);
    // Monumental suppresses HR slightly (0.98) and rewards strike-throwers with wide gaps
    const hrSuppressionFit = (1.05 - hrPer9) * 3.2 * (1 / MONUMENTAL_PARK.hrFactor);
    const commandFit = (3.4 - bbPer9) * 1.1;
    const monumentalFitDelta = round1(clamp(hrSuppressionFit + commandFit, -6, 6));

    const recentBonus = p.recent14dActive ? 2.5 : -1.5;
    const intrinsicValue = round1(clamp(productionScore + recentBonus, 5, 98));

    return {
      intrinsicValue,
      productionScore: round1(productionScore),
      sampleConfidence: round2(sampleConfidence),
      monumentalFitDelta,
    };
  }

  // Batter evaluation
  const pa = Math.max(0, safeFinite(p.pa, 0));
  const kPa = 60;
  const sampleConfidence = pa / (pa + kPa);

  const rawWrcPlus = safeFinite(p.wrcPlus, 100) || 100;
  const regWrcPlus = (pa * rawWrcPlus + kPa * 100) / (pa + kPa);
  const wrcScore = clamp(50 + (regWrcPlus - 100) * 0.65, 10, 96);

  const obp = clamp(safeFinite(p.obp, 0.31), 0, 0.65);
  const iso = clamp(safeFinite(p.iso, 0.11), 0, 0.55);
  const woba = clamp(safeFinite(p.woba, 0.32), 0, 0.6);

  const obpScore = clamp(((obp - 0.24) / 0.18) * 82, 8, 96);
  const isoScore = clamp((iso / 0.22) * 80, 10, 96);
  const wobaScore = clamp(((woba - 0.24) / 0.16) * 84, 8, 96);

  const regRateBlend = (pa * (0.4 * wobaScore + 0.35 * obpScore + 0.25 * isoScore) + kPa * 50) / (pa + kPa);
  const versatilityBonus = clamp(Math.max(0, (p.positions?.length || 1) - 1) * 2.5, 0, 6);
  const productionScore = clamp(0.55 * wrcScore + 0.45 * regRateBlend + versatilityBonus, 8, 97);

  // Monumental rewards OBP + speed/gaps over pure HR dependency
  const speedFit = clamp(safeFinite(p.sb, 0) * 0.45, 0, 3);
  const contactGapFit = (obp - 0.32) * 14 * MONUMENTAL_PARK.runFactor;
  const powerParkAdj = iso > 0.2 ? (MONUMENTAL_PARK.hrFactor - 1) * 15 : 0;
  const monumentalFitDelta = round1(clamp(speedFit + contactGapFit + powerParkAdj, -5, 6));

  const recentBonus = p.recent14dActive ? 2.5 : -1.5;
  const intrinsicValue = round1(clamp(productionScore + recentBonus, 5, 98));

  return {
    intrinsicValue,
    productionScore: round1(productionScore),
    sampleConfidence: round2(sampleConfidence),
    monumentalFitDelta,
  };
}

/**
 * Construye el contexto oficial del Round Robin LVBP 2026-2027 y el orden
 * ascendente del Draft (1° -> 5°) según el Capítulo VI §§6.02.2–6.02.3.
 */
export function buildRoundRobinContext(
  standings: TeamStanding[],
  playedGames: Array<GameSummary | PlayedRegularGame>,
  season: number,
  scenario: PlayInScenario,
  autoDetectedWinnerId: number | null = null
): RoundRobinContext {
  const playInWinnerId =
    scenario === "tiburones_advances" ? TIBURONES_TEAM_ID : MAGALLANES_TEAM_ID;
  const playInLoserId =
    scenario === "tiburones_advances" ? MAGALLANES_TEAM_ID : TIBURONES_TEAM_ID;

  const eliminatedTeamIds = [CARIBES_TEAM_ID, BRAVOS_TEAM_ID, playInLoserId];
  const eliminatedSet = new Set(eliminatedTeamIds);

  const regularGames = toPlayedRegularGames(playedGames);
  const resolved = resolveFinalLvbpStandings(standings, regularGames, season);

  // Top 4 seeds: exclude eliminated clubs and the Play-In winner (who takes slot 5 per §6.02.2)
  const directSeeds = resolved.standings.filter(
    (team) => !eliminatedSet.has(team.teamId) && team.teamId !== playInWinnerId
  );

  let topFour = directSeeds.slice(0, 4);
  if (topFour.length < 4) {
    // Fallback for synthetic test datasets with different team IDs
    const extra = resolved.standings.filter(
      (t) =>
        !topFour.some((x) => x.teamId === t.teamId) &&
        t.teamId !== playInWinnerId &&
        !eliminatedSet.has(t.teamId)
    );
    topFour = [...topFour, ...extra].slice(0, 4);
  }

  const playInWinnerTeam = resolved.standings.find((t) => t.teamId === playInWinnerId);
  const orderedTeams = playInWinnerTeam ? [...topFour, playInWinnerTeam] : [...topFour];

  const roundRobinOrder: DraftRoundOrderSlot[] = orderedTeams.map((team, index) => ({
    draftSlot: index + 1,
    teamId: team.teamId,
    teamName: team.teamName,
    teamAbbr: team.abbreviation,
    logoUrl: team.logoUrl,
    wins: team.wins,
    losses: team.losses,
    isPlayInWinner: team.teamId === playInWinnerId,
    isLeones: team.teamId === LEONES_TEAM_ID,
  }));

  const leonesSlot =
    roundRobinOrder.find((s) => s.teamId === LEONES_TEAM_ID)?.draftSlot ?? 1;

  let hasUnresolvedTiebreak = false;
  for (const team of topFour) {
    const range = resolved.rankRanges.get(team.teamId);
    if (range && (range.best !== range.worst || range.extraGame)) {
      hasUnresolvedTiebreak = true;
      break;
    }
  }

  const tiebreakNote = hasUnresolvedTiebreak
    ? "Existe un empate de posición entre los primeros cuatro clasificados pendiente de confirmación oficial de la LVBP."
    : undefined;

  return {
    season,
    scenario,
    autoDetectedWinnerId,
    isScenarioOfficial:
      autoDetectedWinnerId !== null && autoDetectedWinnerId === playInWinnerId,
    roundRobinOrder,
    eliminatedTeamIds,
    leonesSlot,
    hasUnresolvedTiebreak,
    tiebreakNote,
  };
}

/**
 * Calcula las brechas y pesos de necesidad por rol (SP, RP, C, IF, OF, DH)
 * para los 5 equipos del Round Robin frente a la mediana del grupo.
 */
export function computeFiveTeamNeeds(
  roundRobinOrder: DraftRoundOrderSlot[],
  allPlayers: RawDraftPlayerInput[]
): TeamNeedProfile[] {
  const byTeamAndRole = new Map<string, { weightedSum: number; totalWeight: number }>();

  for (const p of allPlayers) {
    const role = getEffectiveRole(p);
    const weight = p.isPitcher
      ? Math.max(0.1, safeFinite(p.ip, 0))
      : Math.max(1, safeFinite(p.pa, 0));
    const { intrinsicValue } = computeIntrinsicMetrics(p);

    const key = `${p.teamId}:${role}`;
    const current = byTeamAndRole.get(key) ?? { weightedSum: 0, totalWeight: 0 };
    current.weightedSum += intrinsicValue * weight;
    current.totalWeight += weight;
    byTeamAndRole.set(key, current);
  }

  const rawRatingsByTeam = new Map<number, Record<DraftRoleCategory, number>>();
  for (const slot of roundRobinOrder) {
    const ratings = {} as Record<DraftRoleCategory, number>;
    for (const role of DRAFT_ROLES) {
      const entry = byTeamAndRole.get(`${slot.teamId}:${role}`);
      ratings[role] =
        entry && entry.totalWeight > 0
          ? round1(entry.weightedSum / entry.totalWeight)
          : 44;
    }
    rawRatingsByTeam.set(slot.teamId, ratings);
  }

  const roleMedians = {} as Record<DraftRoleCategory, number>;
  for (const role of DRAFT_ROLES) {
    const vals = roundRobinOrder.map(
      (s) => rawRatingsByTeam.get(s.teamId)?.[role] ?? 44
    );
    roleMedians[role] = median(vals);
  }

  return roundRobinOrder.map((slot) => {
    const ratings = rawRatingsByTeam.get(slot.teamId)!;
    const needWeights = {} as Record<DraftRoleCategory, number>;
    const lineupGapsByPos = {} as Record<"C" | "IF" | "OF" | "DH", number>;
    const needItems: TeamNeedItem[] = [];

    for (const role of DRAFT_ROLES) {
      const gap = round1(roleMedians[role] - ratings[role]);
      const normalized = clamp(0.42 + gap * 0.032, 0.1, 1);
      needWeights[role] = round2(normalized);

      if (role === "C" || role === "IF" || role === "OF" || role === "DH") {
        lineupGapsByPos[role] = gap;
      }

      const severity = Math.round(normalized * 100);
      const label = ROLE_LABELS_ES[role];
      const detail =
        gap >= 4
          ? `Déficit de ${gap.toFixed(1)} pts frente a la mediana del grupo`
          : gap > 0
          ? `Ligera brecha de ${gap.toFixed(1)} pts vs. rivales`
          : `Por encima de la mediana (+${Math.abs(gap).toFixed(1)} pts)`;

      needItems.push({ role, label, severity, detail });
    }

    const spGap = round1(roleMedians.SP - ratings.SP);
    const rpGap = round1(roleMedians.RP - ratings.RP);
    const lineupGap = round1(
      LINEUP_ROLES.reduce((acc, r) => acc + lineupGapsByPos[r], 0) / LINEUP_ROLES.length
    );

    const totalGames = Math.max(1, slot.wins + slot.losses);
    const topNeeds = [...needItems]
      .sort((a, b) => b.severity - a.severity)
      .slice(0, 3);

    return {
      teamId: slot.teamId,
      teamName: slot.teamName,
      teamAbbr: slot.teamAbbr,
      logoUrl: slot.logoUrl,
      draftSlot: slot.draftSlot,
      wins: slot.wins,
      losses: slot.losses,
      pct: round2(slot.wins / totalGames),
      isPlayInWinner: slot.isPlayInWinner,
      isLeones: slot.isLeones,
      ratings,
      needWeights,
      spGap,
      rpGap,
      lineupGap,
      lineupGapsByPos,
      topNeeds,
    };
  });
}

/**
 * Aplica decaimiento a la urgencia de un rol tras una selección en el Draft.
 */
export function applyPickNeedDecay(
  teamNeeds: TeamNeedProfile[],
  teamId: number,
  role: DraftRoleCategory
): TeamNeedProfile[] {
  return teamNeeds.map((profile) => {
    if (profile.teamId !== teamId) return profile;

    const updatedRatings = {
      ...profile.ratings,
      [role]: round1(clamp(profile.ratings[role] + 5.5, 0, 99)),
    };
    const updatedWeights = {
      ...profile.needWeights,
      [role]: round2(clamp(profile.needWeights[role] * 0.58, 0.1, 1)),
    };

    const spGap = role === "SP" ? round1(profile.spGap - 5.5) : profile.spGap;
    const rpGap = role === "RP" ? round1(profile.rpGap - 5.5) : profile.rpGap;
    const lineupGapsByPos = { ...profile.lineupGapsByPos };
    if (role === "C" || role === "IF" || role === "OF" || role === "DH") {
      lineupGapsByPos[role] = round1(lineupGapsByPos[role] - 5.5);
    }
    const lineupGap = round1(
      LINEUP_ROLES.reduce((acc, r) => acc + lineupGapsByPos[r], 0) / LINEUP_ROLES.length
    );

    const topNeeds: TeamNeedItem[] = DRAFT_ROLES.map((r) => {
      const weight = updatedWeights[r];
      const gap =
        r === "SP"
          ? spGap
          : r === "RP"
          ? rpGap
          : lineupGapsByPos[r];
      return {
        role: r,
        label: ROLE_LABELS_ES[r],
        severity: Math.round(weight * 100),
        detail:
          gap >= 4
            ? `Déficit de ${gap.toFixed(1)} pts frente a la mediana del grupo`
            : gap > 0
            ? `Ligera brecha de ${gap.toFixed(1)} pts vs. rivales`
            : `Por encima de la mediana (+${Math.abs(gap).toFixed(1)} pts)`,
      };
    })
      .sort((a, b) => b.severity - a.severity)
      .slice(0, 3);

    return {
      ...profile,
      ratings: updatedRatings,
      needWeights: updatedWeights,
      spGap,
      rpGap,
      lineupGap,
      lineupGapsByPos,
      topNeeds,
    };
  });
}

export interface BuildCandidatePoolOptions {
  excludedPlayerIds?: number[] | Set<number>;
  officialListNames?: Set<string> | null;
  includeUncertain?: boolean;
}

/**
 * Filtra el universo de jugadores a los 3 clubes eliminados, deduplica por
 * playerId y asigna estado de disponibilidad oficial / reciente / incierto.
 */
export function buildCandidatePool(
  context: RoundRobinContext,
  allPlayers: RawDraftPlayerInput[],
  options: BuildCandidatePoolOptions = {}
): DraftCandidate[] {
  const eliminatedSet = new Set(context.eliminatedTeamIds);
  const excludedSet =
    options.excludedPlayerIds instanceof Set
      ? options.excludedPlayerIds
      : new Set(options.excludedPlayerIds ?? []);
  const officialNames =
    options.officialListNames && options.officialListNames.size > 0
      ? options.officialListNames
      : null;
  const includeUncertain = options.includeUncertain ?? true;

  // Deduplicate by playerId preferring recent activity then higher workload
  const bestById = new Map<number, RawDraftPlayerInput>();
  for (const p of allPlayers) {
    if (!eliminatedSet.has(p.teamId)) continue;
    const existing = bestById.get(p.playerId);
    if (!existing) {
      bestById.set(p.playerId, p);
      continue;
    }
    const existingScore =
      (existing.recent14dActive ? 1000 : 0) +
      (existing.decActive ? 500 : 0) +
      (existing.isPitcher ? existing.ip * 4 : existing.pa);
    const currentScore =
      (p.recent14dActive ? 1000 : 0) +
      (p.decActive ? 500 : 0) +
      (p.isPitcher ? p.ip * 4 : p.pa);
    if (currentScore > existingScore) {
      bestById.set(p.playerId, p);
    }
  }

  const candidates: DraftCandidate[] = [];
  for (const raw of bestById.values()) {
    const isExcluded = excludedSet.has(raw.playerId);
    const inOfficial = officialNames
      ? matchPlayerInOfficialList(raw.name, officialNames)
      : false;

    if (officialNames && !inOfficial && !isExcluded) {
      continue;
    }

    let availabilityStatus: AvailabilityStatus;
    if (isExcluded) {
      availabilityStatus = "excluded_manual";
    } else if (inOfficial) {
      availabilityStatus = "confirmed_official";
    } else if (raw.recent14dActive) {
      availabilityStatus = "active_recent";
    } else {
      availabilityStatus = "uncertain_availability";
    }

    if (!includeUncertain && availabilityStatus === "uncertain_availability") {
      continue;
    }

    const role = getEffectiveRole(raw);
    const metrics = computeIntrinsicMetrics({ ...raw, role });

    candidates.push({
      ...raw,
      role,
      availabilityStatus,
      intrinsicValue: metrics.intrinsicValue,
      monumentalFitDelta: metrics.monumentalFitDelta,
      leonesFitScore: metrics.intrinsicValue,
      availabilityAtLeonesPick: 100,
      denialValue: 0,
      topThreatTeamId: null,
      topThreatTeamAbbr: null,
      topThreatReason: null,
      netImpactScore: metrics.intrinsicValue,
      projectedRuns16G: 0,
      fitTags: [],
      valueBreakdown: {
        productionScore: metrics.productionScore,
        sampleConfidence: metrics.sampleConfidence,
        parkFitAdjustment: metrics.monumentalFitDelta,
        teamNeedBonus: 0,
        scarcityBonus: 0,
        denialComponent: 0,
      },
    });
  }

  candidates.sort((a, b) => b.intrinsicValue - a.intrinsicValue || a.playerId - b.playerId);
  return candidates;
}

function estimateProjectedRuns16G(fitScore: number, role: DraftRoleCategory): number {
  const baseline = 50;
  const delta = fitScore - baseline;
  if (role === "SP") return round2(delta * 0.145);
  if (role === "RP") return round2(delta * 0.085);
  return round2(delta * 0.125);
}

export interface EvaluateCandidatesOptions {
  round?: number;
  rollouts?: number;
  seedKey?: string;
}

/**
 * Evalúa candidatos para Leones combinando valor regresado bayesiano, encaje
 * en el Estadio Monumental, escasez posicional, probabilidad de disponibilidad
 * y valor de bloqueo ante rivales directos.
 */
export function evaluateCandidatesForLeones(
  context: RoundRobinContext,
  pool: DraftCandidate[],
  teamNeeds: TeamNeedProfile[],
  options: EvaluateCandidatesOptions = {}
): DraftCandidate[] {
  const round = options.round ?? 1;
  const rollouts = options.rollouts ?? 120;
  const activePool = pool.filter((c) => c.availabilityStatus !== "excluded_manual");

  const leonesNeed =
    teamNeeds.find((t) => t.teamId === LEONES_TEAM_ID) ??
    teamNeeds.find((t) => t.isLeones);

  // Scarcity per role based on top-tier supply in active pool
  const roleTopCounts = new Map<DraftRoleCategory, number>();
  for (const r of DRAFT_ROLES) {
    const count = activePool.filter((c) => c.role === r && c.intrinsicValue >= 56).length;
    roleTopCounts.set(r, count);
  }

  // Next-best player per role for drop-off calculation
  const sortedByRole = new Map<DraftRoleCategory, DraftCandidate[]>();
  for (const r of DRAFT_ROLES) {
    sortedByRole.set(
      r,
      activePool
        .filter((c) => c.role === r)
        .sort((a, b) => b.intrinsicValue - a.intrinsicValue)
    );
  }

  // Upstream & downstream rivals relative to Leones' draft slot
  const leonesSlot = context.leonesSlot;
  const upstreamRivals = teamNeeds
    .filter((t) => t.teamId !== LEONES_TEAM_ID && t.draftSlot < leonesSlot)
    .sort((a, b) => a.draftSlot - b.draftSlot);
  const downstreamSameRound = teamNeeds
    .filter((t) => t.teamId !== LEONES_TEAM_ID && t.draftSlot > leonesSlot)
    .sort((a, b) => a.draftSlot - b.draftSlot);
  // If Leones picks 5°, next round wraps back to 1°..4°
  const threatRivals =
    downstreamSameRound.length > 0
      ? downstreamSameRound
      : teamNeeds
          .filter((t) => t.teamId !== LEONES_TEAM_ID)
          .sort((a, b) => a.draftSlot - b.draftSlot);

  // Seeded availability simulation for upstream picks
  const takenCounts = new Map<number, number>();
  if (upstreamRivals.length > 0 && activePool.length > 0 && rollouts > 0) {
    const seedStr =
      options.seedKey ??
      `${context.season}-${context.scenario}-${round}-${activePool.length}`;
    const rng = createMulberry32(fnv1aHash(seedStr));
    const temperature = 7.5;

    for (let i = 0; i < rollouts; i++) {
      const taken = new Set<number>();
      for (const rival of upstreamRivals) {
        const available = activePool.filter((c) => !taken.has(c.playerId));
        if (available.length === 0) break;

        const utilities = available.map((c) => {
          const needW = rival.needWeights[c.role] ?? 0.5;
          return c.intrinsicValue * 0.8 + needW * 18;
        });
        const maxU = Math.max(...utilities);
        const weights = utilities.map((u) => Math.exp((u - maxU) / temperature));
        const totalW = weights.reduce((a, b) => a + b, 0);

        let r = rng() * totalW;
        let chosen = available[available.length - 1];
        for (let j = 0; j < available.length; j++) {
          r -= weights[j];
          if (r <= 0) {
            chosen = available[j];
            break;
          }
        }
        taken.add(chosen.playerId);
        takenCounts.set(chosen.playerId, (takenCounts.get(chosen.playerId) ?? 0) + 1);
      }
    }
  }

  return pool
    .map((c) => {
      if (c.availabilityStatus === "excluded_manual") {
        return {
          ...c,
          availabilityAtLeonesPick: 0,
          denialValue: 0,
          netImpactScore: 0,
          projectedRuns16G: 0,
        };
      }

      const roleNeed = leonesNeed?.needWeights[c.role] ?? 0.5;
      const teamNeedBonus = round1((roleNeed - 0.35) * 20);
      const supply = roleTopCounts.get(c.role) ?? 0;
      const scarcityBonus = round1(clamp((6 - supply) * 1.4, 0, 7));

      const leonesFitScore = round1(
        clamp(
          c.intrinsicValue + c.monumentalFitDelta + teamNeedBonus + scarcityBonus,
          5,
          99
        )
      );

      const takenTimes = takenCounts.get(c.playerId) ?? 0;
      const availabilityAtLeonesPick =
        upstreamRivals.length === 0
          ? 100
          : round1(clamp((1 - takenTimes / Math.max(1, rollouts)) * 100, 0, 100));

      // Denial value: positional drop-off × max rival urgency among downstream clubs
      const rolePeers = sortedByRole.get(c.role) ?? [];
      const myIdx = rolePeers.findIndex((p) => p.playerId === c.playerId);
      const nextBest =
        myIdx >= 0 && myIdx + 1 < rolePeers.length
          ? rolePeers[myIdx + 1]
          : null;
      const dropOff = nextBest
        ? Math.max(0, c.intrinsicValue - nextBest.intrinsicValue)
        : Math.max(6, c.intrinsicValue * 0.25);

      let bestRival: TeamNeedProfile | null = null;
      let maxRivalNeed = 0;
      for (const rival of threatRivals) {
        const w = rival.needWeights[c.role] ?? 0.3;
        if (w > maxRivalNeed) {
          maxRivalNeed = w;
          bestRival = rival;
        }
      }

      // Amplify drop-off impact when supply is thin and rival has severe gap
      const dropOffNorm = clamp(dropOff / 14, 0, 1);
      const scarcityFactor = clamp(0.65 + (6 - supply) * 0.08, 0.65, 1.15);
      const intrinsicFloor = clamp((c.intrinsicValue - 40) / 55, 0, 1);
      const denialValue = round1(
        clamp(
          maxRivalNeed * (0.55 * dropOffNorm + 0.45 * intrinsicFloor) * scarcityFactor * 100,
          0,
          100
        )
      );

      const topThreatTeamId = bestRival?.teamId ?? null;
      const topThreatTeamAbbr = bestRival?.teamAbbr ?? null;
      const topThreatReason = bestRival
        ? `Si Leones pasa, ${bestRival.teamName.split(" ")[0]} cubriría su brecha en ${ROLE_LABELS_ES[c.role].toLowerCase()}`
        : null;

      const denialComponent = round1(0.32 * denialValue);
      const netImpactScore = round1(
        clamp(0.68 * leonesFitScore + denialComponent, 0, 100)
      );
      const projectedRuns16G = estimateProjectedRuns16G(leonesFitScore, c.role);

      const fitTags: string[] = [];
      if (roleNeed >= 0.65) fitTags.push("Brecha clave");
      if (c.monumentalFitDelta >= 1.5) fitTags.push("Apto Monumental");
      if (c.recent14dActive) fitTags.push("Activo reciente");
      if (denialValue >= 60) fitTags.push("Bloqueo rival");
      if ((c.positions?.length || 1) >= 2 && !c.isPitcher) fitTags.push("Versátil");

      return {
        ...c,
        leonesFitScore,
        availabilityAtLeonesPick,
        denialValue,
        topThreatTeamId,
        topThreatTeamAbbr,
        topThreatReason,
        netImpactScore,
        projectedRuns16G,
        fitTags,
        valueBreakdown: {
          productionScore: c.valueBreakdown.productionScore,
          sampleConfidence: c.valueBreakdown.sampleConfidence,
          parkFitAdjustment: c.monumentalFitDelta,
          teamNeedBonus,
          scarcityBonus,
          denialComponent,
        },
      };
    })
    .sort((a, b) => b.netImpactScore - a.netImpactScore || b.leonesFitScore - a.leonesFitScore);
}

/**
 * Identifica los importados activos de Leones con menor aporte proyectado como
 * candidatos a sustitución en Rondas 2–4.
 * Regla LVBP §6.01: "la adición y la sustitución son parte del cupo de importados".
 * En las sustituciones únicamente puede salir un jugador IMPORTADO activo (nunca criollos).
 */
export function buildSubstitutionTargets(
  leonesPlayers: RawDraftPlayerInput[]
): SubstitutionTarget[] {
  const withOrigin = leonesPlayers.map((p) => {
    const origin =
      p.origin ||
      LEONES_ORIGIN_BY_ID.get(p.playerId) ||
      LEONES_ORIGIN_BY_NAME.get(normalizeDraftPlayerName(p.name)) ||
      "criollo";
    return { player: p, origin };
  });

  // Estricto §6.01: solo importados pueden salir en rondas de sustitución
  const importados = withOrigin.filter((item) => item.origin === "importado");
  if (importados.length === 0) return [];

  // Preferir exclusivamente los importados marcados como activos (no dejados libres)
  const hasExplicitActive = importados.some(
    (item) => item.player.isActiveImportado === true
  );
  const eligible = hasExplicitActive
    ? importados.filter((item) => item.player.isActiveImportado === true)
    : importados.filter((item) => item.player.isActiveImportado !== false);

  return eligible
    .map(({ player: p, origin }) => {
      const role = getEffectiveRole(p);
      const { intrinsicValue } = computeIntrinsicMetrics({ ...p, role });
      const sampleLabel = p.isPitcher
        ? `${round1(safeFinite(p.ip, 0))} EL`
        : `${Math.round(safeFinite(p.pa, 0))} AP`;

      return {
        playerId: p.playerId,
        name: p.name,
        avatar: p.avatar,
        role,
        primaryPosition: p.primaryPosition || role,
        origin,
        statsSummary: formatPlayerStatsSummary(p),
        baselineValue: intrinsicValue,
        sampleLabel,
      };
    })
    .sort((a, b) => a.baselineValue - b.baselineValue || a.playerId - b.playerId);
}

/**
 * Calcula comparaciones concretas "Entra X / Sale Y" y diferencial estimado
 * de carreras en 16 juegos de Round Robin.
 */
export function buildSubstitutionRecommendations(
  leonesPlayers: RawDraftPlayerInput[],
  rankedCandidates: DraftCandidate[]
): SubstitutionComparison[] {
  const targets = buildSubstitutionTargets(leonesPlayers);
  if (targets.length === 0 || rankedCandidates.length === 0) return [];

  const results: SubstitutionComparison[] = [];
  for (const candidate of rankedCandidates) {
    if (candidate.availabilityStatus === "excluded_manual") continue;

    // Prefer same role, then same unit (pitcher vs batter), then overall lowest
    const sameRole = targets.find((t) => t.role === candidate.role);
    const sameUnit = targets.find((t) =>
      candidate.isPitcher
        ? t.role === "SP" || t.role === "RP"
        : t.role !== "SP" && t.role !== "RP"
    );
    const outgoing = sameRole ?? sameUnit ?? targets[0];

    const inRuns = estimateProjectedRuns16G(candidate.leonesFitScore, candidate.role);
    const outRuns = estimateProjectedRuns16G(outgoing.baselineValue, outgoing.role);
    const runsDelta16G = round2(inRuns - outRuns);
    const sign = runsDelta16G >= 0 ? "+" : "";

    results.push({
      incomingPlayerId: candidate.playerId,
      outgoingPlayerId: outgoing.playerId,
      incomingName: candidate.name,
      outgoingName: outgoing.name,
      role: candidate.role,
      runsDelta16G,
      summary: `Entra ${candidate.name} / Sale ${outgoing.name} (${sign}${runsDelta16G.toFixed(1)} car. en 16J)`,
    });
  }

  return results;
}

function chooseBestPickForTeam(
  team: TeamNeedProfile,
  available: DraftCandidate[],
  round: number
): DraftCandidate | null {
  if (available.length === 0) return null;

  let best: DraftCandidate | null = null;
  let bestScore = -Infinity;

  for (const c of available) {
    const needWeight = team.needWeights[c.role] ?? 0.4;
    const score =
      team.isLeones
        ? c.netImpactScore + (round === 1 ? c.valueBreakdown.teamNeedBonus * 0.2 : 0)
        : c.intrinsicValue * 0.78 + needWeight * 22;

    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  return best;
}

export interface SimulateFullDraftOptions {
  leonesPlayers?: RawDraftPlayerInput[];
}

/**
 * Simula el Draft completo de 4 rondas × 5 equipos en orden ascendente 1° -> 5°
 * (Ronda 1 = adición, Rondas 2–4 = sustitución). Sin duplicados.
 */
export function simulateFullDraft(
  context: RoundRobinContext,
  pool: DraftCandidate[],
  teamNeeds: TeamNeedProfile[],
  options: SimulateFullDraftOptions = {}
): DraftSimulationResult {
  const remaining = new Map<number, DraftCandidate>();
  for (const c of pool) {
    if (c.availabilityStatus !== "excluded_manual") {
      remaining.set(c.playerId, c);
    }
  }

  let currentNeeds = teamNeeds.map((t) => ({
    ...t,
    ratings: { ...t.ratings },
    needWeights: { ...t.needWeights },
    lineupGapsByPos: { ...t.lineupGapsByPos },
    topNeeds: [...t.topNeeds],
  }));

  const substitutionPool = options.leonesPlayers
    ? buildSubstitutionTargets(options.leonesPlayers)
    : [];
  const usedSubIds = new Set<number>();

  const picks: DraftPick[] = [];
  const leonesPicks: DraftPick[] = [];
  let totalLeonesRuns16G = 0;
  const blockedRivalCounts = new Map<string, number>();

  let pickNumber = 1;
  for (let round = 1; round <= DRAFT_ROUNDS; round++) {
    const roundType: DraftRoundType = round === 1 ? "addition" : "substitution";
    const activePool = Array.from(remaining.values());
    const evaluatedForLeones = evaluateCandidatesForLeones(
      context,
      activePool,
      currentNeeds,
      { round, rollouts: 60 }
    );
    const evalMap = new Map(evaluatedForLeones.map((c) => [c.playerId, c]));

    for (const slot of context.roundRobinOrder) {
      const teamProfile = currentNeeds.find((t) => t.teamId === slot.teamId);
      const availableEvaluated = Array.from(remaining.keys())
        .map((id) => evalMap.get(id))
        .filter((c): c is DraftCandidate => Boolean(c));

      if (!teamProfile || availableEvaluated.length === 0) {
        picks.push({
          pickNumber,
          round,
          roundType,
          teamId: slot.teamId,
          teamAbbr: slot.teamAbbr,
          teamLogo: slot.logoUrl,
          playerId: null,
          playerName: null,
          playerRole: null,
          playerAvatar: null,
          playerStatsSummary: null,
          passed: true,
          replacedPlayerId: null,
          replacedPlayerName: null,
          rationale: "Sin candidatos disponibles en esta ronda.",
          isUserPick: slot.isLeones,
        });
        pickNumber++;
        continue;
      }

      const chosen = chooseBestPickForTeam(teamProfile, availableEvaluated, round);
      if (!chosen) {
        picks.push({
          pickNumber,
          round,
          roundType,
          teamId: slot.teamId,
          teamAbbr: slot.teamAbbr,
          teamLogo: slot.logoUrl,
          playerId: null,
          playerName: null,
          playerRole: null,
          playerAvatar: null,
          playerStatsSummary: null,
          passed: true,
          replacedPlayerId: null,
          replacedPlayerName: null,
          rationale: "Paso estratégico en esta ronda.",
          isUserPick: slot.isLeones,
        });
        pickNumber++;
        continue;
      }

      remaining.delete(chosen.playerId);

      let replacedPlayerId: number | null = null;
      let replacedPlayerName: string | null = null;
      if (slot.isLeones && roundType === "substitution" && substitutionPool.length > 0) {
        const unused = substitutionPool.filter((t) => !usedSubIds.has(t.playerId));
        const sameRole = unused.find((t) => t.role === chosen.role);
        const sameUnit = unused.find((t) =>
          chosen.isPitcher
            ? t.role === "SP" || t.role === "RP"
            : t.role !== "SP" && t.role !== "RP"
        );
        const target = sameRole ?? sameUnit ?? unused[0];
        if (target) {
          replacedPlayerId = target.playerId;
          replacedPlayerName = target.name;
          usedSubIds.add(target.playerId);
        }
      }

      const rationale = slot.isLeones
        ? chosen.topThreatReason && chosen.denialValue >= 55
          ? `${chosen.topThreatReason}.`
          : `Refuerza ${ROLE_LABELS_ES[chosen.role].toLowerCase()} con encaje ${chosen.leonesFitScore.toFixed(0)}/100.`
        : `Cubre necesidad en ${ROLE_LABELS_ES[chosen.role].toLowerCase()}.`;

      const pick: DraftPick = {
        pickNumber,
        round,
        roundType,
        teamId: slot.teamId,
        teamAbbr: slot.teamAbbr,
        teamLogo: slot.logoUrl,
        playerId: chosen.playerId,
        playerName: chosen.name,
        playerRole: chosen.role,
        playerAvatar: chosen.avatar,
        playerStatsSummary: formatPlayerStatsSummary(chosen),
        passed: false,
        replacedPlayerId,
        replacedPlayerName,
        rationale,
        isUserPick: slot.isLeones,
        denialValue: slot.isLeones ? chosen.denialValue : undefined,
        topThreatTeamAbbr: slot.isLeones ? chosen.topThreatTeamAbbr : undefined,
      };

      picks.push(pick);
      if (slot.isLeones) {
        leonesPicks.push(pick);
        totalLeonesRuns16G += chosen.projectedRuns16G;
        if (chosen.topThreatTeamAbbr && chosen.denialValue >= 45) {
          blockedRivalCounts.set(
            chosen.topThreatTeamAbbr,
            (blockedRivalCounts.get(chosen.topThreatTeamAbbr) ?? 0) + 1
          );
        }
      }

      currentNeeds = applyPickNeedDecay(currentNeeds, slot.teamId, chosen.role);
      pickNumber++;
    }
  }

  let topBlockedRival: string | null = null;
  let maxBlocked = 0;
  for (const [abbr, count] of blockedRivalCounts.entries()) {
    if (count > maxBlocked) {
      maxBlocked = count;
      topBlockedRival = abbr;
    }
  }

  return {
    picks,
    leonesPicks,
    updatedTeamNeeds: currentNeeds,
    totalLeonesRuns16G: round2(totalLeonesRuns16G),
    topBlockedRival,
  };
}

/**
 * Crea el estado inicial del simulador interactivo de Draft.
 */
export function createInteractiveDraftState(
  pool: DraftCandidate[],
  teamNeeds: TeamNeedProfile[],
  controlMode: DraftControlMode = "leones_only"
): InteractiveDraftState {
  return {
    currentPickIndex: 0,
    picks: [],
    remainingPlayerIds: pool
      .filter((c) => c.availabilityStatus !== "excluded_manual")
      .map((c) => c.playerId),
    teamNeeds: teamNeeds.map((t) => ({
      ...t,
      ratings: { ...t.ratings },
      needWeights: { ...t.needWeights },
      lineupGapsByPos: { ...t.lineupGapsByPos },
      topNeeds: [...t.topNeeds],
    })),
    controlMode,
    isComplete: false,
  };
}

function getSlotForPickIndex(
  context: RoundRobinContext,
  pickIndex: number
): { round: number; roundType: DraftRoundType; slot: DraftRoundOrderSlot } | null {
  const numTeams = context.roundRobinOrder.length;
  const totalPicks = DRAFT_ROUNDS * numTeams;
  if (numTeams === 0 || pickIndex < 0 || pickIndex >= totalPicks) return null;

  const round = Math.floor(pickIndex / numTeams) + 1;
  const roundType: DraftRoundType = round === 1 ? "addition" : "substitution";
  const slot = context.roundRobinOrder[pickIndex % numTeams];
  return { round, roundType, slot };
}

/**
 * Aplica un turno interactivo (selección o PASO según §6.02.5).
 */
export function applyInteractivePick(
  state: InteractiveDraftState,
  context: RoundRobinContext,
  pool: DraftCandidate[],
  selection: {
    playerId: number | null;
    passed?: boolean;
    replacedPlayerId?: number | null;
    replacedPlayerName?: string | null;
    rationale?: string;
  }
): InteractiveDraftState {
  if (state.isComplete) return state;

  const info = getSlotForPickIndex(context, state.currentPickIndex);
  if (!info) return { ...state, isComplete: true };

  const { round, roundType, slot } = info;
  const isPass = Boolean(selection.passed) || selection.playerId === null;
  const poolMap = new Map(pool.map((c) => [c.playerId, c]));

  if (!isPass && selection.playerId !== null) {
    if (!state.remainingPlayerIds.includes(selection.playerId)) {
      return state;
    }
  }

  const chosen =
    !isPass && selection.playerId !== null
      ? poolMap.get(selection.playerId) ?? null
      : null;

  const pick: DraftPick = {
    pickNumber: state.currentPickIndex + 1,
    round,
    roundType,
    teamId: slot.teamId,
    teamAbbr: slot.teamAbbr,
    teamLogo: slot.logoUrl,
    playerId: chosen?.playerId ?? null,
    playerName: chosen?.name ?? null,
    playerRole: chosen?.role ?? null,
    playerAvatar: chosen?.avatar ?? null,
    playerStatsSummary: chosen ? formatPlayerStatsSummary(chosen) : null,
    passed: isPass || !chosen,
    replacedPlayerId: selection.replacedPlayerId ?? null,
    replacedPlayerName: selection.replacedPlayerName ?? null,
    rationale:
      selection.rationale ??
      (isPass || !chosen
        ? "Turno cedido (Pase)."
        : `Refuerza ${ROLE_LABELS_ES[chosen.role].toLowerCase()}.`),
    isUserPick: state.controlMode === "all_teams" || slot.isLeones,
    denialValue: chosen?.denialValue,
    topThreatTeamAbbr: chosen?.topThreatTeamAbbr,
  };

  const remainingPlayerIds = chosen
    ? state.remainingPlayerIds.filter((id) => id !== chosen.playerId)
    : state.remainingPlayerIds;

  const teamNeeds = chosen
    ? applyPickNeedDecay(state.teamNeeds, slot.teamId, chosen.role)
    : state.teamNeeds;

  const nextIndex = state.currentPickIndex + 1;
  const totalPicks = DRAFT_ROUNDS * context.roundRobinOrder.length;

  return {
    ...state,
    currentPickIndex: nextIndex,
    picks: [...state.picks, pick],
    remainingPlayerIds,
    teamNeeds,
    isComplete: nextIndex >= totalPicks,
  };
}

/**
 * Avanza automáticamente los turnos de equipos rivales en modo "leones_only"
 * hasta el próximo turno de Leones o hasta completar las 4 rondas.
 */
export function autoAdvanceToNextUserTurn(
  state: InteractiveDraftState,
  context: RoundRobinContext,
  pool: DraftCandidate[]
): InteractiveDraftState {
  if (state.controlMode === "all_teams" || state.isComplete) return state;

  let current = state;
  const poolMap = new Map(pool.map((c) => [c.playerId, c]));

  while (!current.isComplete) {
    const info = getSlotForPickIndex(context, current.currentPickIndex);
    if (!info || info.slot.isLeones) break;

    const teamProfile = current.teamNeeds.find((t) => t.teamId === info.slot.teamId);
    const available = current.remainingPlayerIds
      .map((id) => poolMap.get(id))
      .filter((c): c is DraftCandidate => Boolean(c));

    const chosen =
      teamProfile && available.length > 0
        ? chooseBestPickForTeam(teamProfile, available, info.round)
        : null;

    current = applyInteractivePick(current, context, pool, {
      playerId: chosen?.playerId ?? null,
      passed: !chosen,
      rationale: chosen
        ? `Cubre necesidad en ${ROLE_LABELS_ES[chosen.role].toLowerCase()}.`
        : "Sin candidatos disponibles.",
    });
  }

  return current;
}

/**
 * Deshace la última selección aplicada (recalculando necesidades de forma exacta).
 */
export function undoInteractivePick(
  state: InteractiveDraftState,
  context: RoundRobinContext,
  pool: DraftCandidate[],
  initialTeamNeeds: TeamNeedProfile[]
): InteractiveDraftState {
  if (state.picks.length === 0) return state;

  const priorPicks = state.picks.slice(0, -1);
  const baseState = createInteractiveDraftState(
    pool,
    initialTeamNeeds,
    state.controlMode
  );

  let rebuilt = baseState;
  for (const p of priorPicks) {
    rebuilt = applyInteractivePick(rebuilt, context, pool, {
      playerId: p.playerId,
      passed: p.passed,
      replacedPlayerId: p.replacedPlayerId,
      replacedPlayerName: p.replacedPlayerName,
      rationale: p.rationale,
    });
  }
  return rebuilt;
}
