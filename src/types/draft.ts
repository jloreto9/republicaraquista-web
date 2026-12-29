import type { GameSummary, TeamStanding } from "./sports";

export type PlayInScenario = "tiburones_advances" | "magallanes_advances";

export type DraftRoleCategory = "SP" | "RP" | "C" | "IF" | "OF" | "DH";

export type DraftPositionGroup = "SP" | "RP" | "C" | "IF" | "OF" | "DH";

export type DraftRoundType = "addition" | "substitution";

export type AvailabilityStatus =
  | "confirmed_official"
  | "active_recent"
  | "uncertain_availability"
  | "excluded_manual";

export type DraftControlMode = "leones_only" | "all_teams";

export interface RawDraftPlayerInput {
  playerId: number;
  name: string;
  avatar: string;
  teamId: number;
  teamName: string;
  teamAbbr: string;
  teamLogo: string;
  role: DraftRoleCategory;
  primaryPosition: string;
  positions: DraftPositionGroup[];
  origin?: string;
  isActiveImportado?: boolean;
  isPitcher: boolean;
  // Batting stats
  pa: number;
  ab: number;
  avg: number;
  obp: number;
  slg: number;
  ops: number;
  opsPlus: number;
  woba: number;
  wrcPlus: number;
  hr: number;
  rbi: number;
  sb: number;
  iso: number;
  // Pitching stats
  ip: number;
  games: number;
  gamesStarted: number;
  era: number;
  eraPlus: number;
  whip: number;
  whipPlus: number;
  fip: number;
  fipPlus: number;
  kPer9: number;
  bbPer9: number;
  kToBb: number;
  saves: number;
  hrAllowed: number;
  // Availability & fielding context
  decActive: boolean;
  recent14dActive: boolean;
  fieldingGames: Record<string, number>;
}

export interface DraftValueBreakdown {
  productionScore: number;
  sampleConfidence: number;
  parkFitAdjustment: number;
  teamNeedBonus: number;
  scarcityBonus: number;
  denialComponent: number;
}

export interface DraftCandidate extends RawDraftPlayerInput {
  availabilityStatus: AvailabilityStatus;
  intrinsicValue: number;
  monumentalFitDelta: number;
  leonesFitScore: number;
  availabilityAtLeonesPick: number;
  denialValue: number;
  topThreatTeamId: number | null;
  topThreatTeamAbbr: string | null;
  topThreatReason: string | null;
  netImpactScore: number;
  projectedRuns16G: number;
  fitTags: string[];
  valueBreakdown: DraftValueBreakdown;
}

export interface TeamNeedItem {
  role: DraftRoleCategory;
  label: string;
  severity: number;
  detail: string;
}

export interface TeamNeedProfile {
  teamId: number;
  teamName: string;
  teamAbbr: string;
  logoUrl: string;
  draftSlot: number;
  wins: number;
  losses: number;
  pct: number;
  isPlayInWinner: boolean;
  isLeones: boolean;
  ratings: Record<DraftRoleCategory, number>;
  needWeights: Record<DraftRoleCategory, number>;
  spGap: number;
  rpGap: number;
  lineupGap: number;
  lineupGapsByPos: Record<"C" | "IF" | "OF" | "DH", number>;
  topNeeds: TeamNeedItem[];
}

export interface DraftPick {
  pickNumber: number;
  round: number;
  roundType: DraftRoundType;
  teamId: number;
  teamAbbr: string;
  teamLogo: string;
  playerId: number | null;
  playerName: string | null;
  playerRole: DraftRoleCategory | null;
  playerAvatar: string | null;
  playerStatsSummary: string | null;
  passed: boolean;
  replacedPlayerId: number | null;
  replacedPlayerName: string | null;
  rationale: string;
  isUserPick: boolean;
  denialValue?: number;
  topThreatTeamAbbr?: string | null;
}

export interface DraftRoundOrderSlot {
  draftSlot: number;
  teamId: number;
  teamName: string;
  teamAbbr: string;
  logoUrl: string;
  wins: number;
  losses: number;
  isPlayInWinner: boolean;
  isLeones: boolean;
}

export interface RoundRobinContext {
  season: number;
  scenario: PlayInScenario;
  autoDetectedWinnerId: number | null;
  isScenarioOfficial: boolean;
  roundRobinOrder: DraftRoundOrderSlot[];
  eliminatedTeamIds: number[];
  leonesSlot: number;
  hasUnresolvedTiebreak: boolean;
  tiebreakNote?: string;
}

export interface DraftSimulationResult {
  picks: DraftPick[];
  leonesPicks: DraftPick[];
  updatedTeamNeeds: TeamNeedProfile[];
  totalLeonesRuns16G: number;
  topBlockedRival: string | null;
}

export interface InteractiveDraftState {
  currentPickIndex: number;
  picks: DraftPick[];
  remainingPlayerIds: number[];
  teamNeeds: TeamNeedProfile[];
  controlMode: DraftControlMode;
  isComplete: boolean;
}

export interface SubstitutionTarget {
  playerId: number;
  name: string;
  avatar: string;
  role: DraftRoleCategory;
  primaryPosition: string;
  origin: string;
  statsSummary: string;
  baselineValue: number;
  sampleLabel: string;
}

export interface SubstitutionComparison {
  incomingPlayerId: number;
  outgoingPlayerId: number;
  incomingName: string;
  outgoingName: string;
  role: DraftRoleCategory;
  runsDelta16G: number;
  summary: string;
}

export interface DraftBootstrapPayload {
  season: number;
  updatedAt: string;
  standings: TeamStanding[];
  playedGames: GameSummary[];
  autoDetectedWinnerId: number | null;
  playInStatusNote: string;
  allPlayers: RawDraftPlayerInput[];
  officialListPublished: boolean;
  officialListByTeam: Record<number, string[]>;
  recentCutoffDate: string;
  decCutoffDate: string;
}
