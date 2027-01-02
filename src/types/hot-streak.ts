export type HotStreakMode = "batting" | "pitching";

export type HotStreakSpanPreset =
  | "last_7"
  | "last_10"
  | "last_15"
  | "full_phase"
  | "custom";

export type HotStreakRosterMode = "top9" | "all" | "custom";

export type BattingMetricId =
  | "wrc_plus"
  | "woba"
  | "ops"
  | "avg"
  | "obp"
  | "slg"
  | "iso"
  | "bb_pct"
  | "k_pct"
  | "hr"
  | "h"
  | "rbi"
  | "r";

export type PitchingMetricId =
  | "fip"
  | "era"
  | "whip"
  | "gsv2"
  | "k_pct"
  | "bb_pct"
  | "k_bb_pct"
  | "ip"
  | "so"
  | "er";

export type HotStreakMetricId = BattingMetricId | PitchingMetricId;

export interface HotStreakLeagueEnv {
  lgWoba: number;
  lgRunsPerPa: number;
  lgEra: number;
  cFip: number;
}

export interface HotStreakMetricDef {
  id: HotStreakMetricId;
  mode: HotStreakMode;
  label: string;
  shortLabel: string;
  higherIsBetter: boolean;
  format: (v: number | null) => string;
  leagueRef?: (env: HotStreakLeagueEnv) => number | null;
  coldAnchor: number;
  midAnchor: number;
  hotAnchor: number;
}

export interface HotStreakGameEntry {
  gameId: number;
  date: string;
  rivalId: number;
  rivalAbbr: string;
  rivalName: string;
  rivalLogo: string;
  isHome: boolean;
  teamScore: number;
  rivalScore: number;
  won: boolean;
  venue: string;
  parkFactor: number;
  opposingStarter?: {
    playerId: number;
    name: string;
    hand: "D" | "Z";
  };
}

export interface BatterGameLine {
  gameId: number;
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
}

export interface PitcherGameLine {
  gameId: number;
  outs: number;
  ipString: string;
  h: number;
  r: number;
  er: number;
  bb: number;
  so: number;
  hr: number;
  hbp: number;
  isStarter?: boolean;
}

export interface HotStreakBatterRecord {
  playerId: number;
  playerName: string;
  playerPhoto: string;
  gamesById: Record<number, BatterGameLine>;
}

export interface HotStreakPitcherRecord {
  playerId: number;
  playerName: string;
  playerPhoto: string;
  gamesById: Record<number, PitcherGameLine>;
}

export interface HotStreakDataset {
  teamId: number;
  teamName: string;
  teamAbbr: string;
  teamLogo: string;
  season: number;
  phase: string;
  availablePhases: string[];
  games: HotStreakGameEntry[];
  batters: HotStreakBatterRecord[];
  pitchers: HotStreakPitcherRecord[];
  leagueEnv: HotStreakLeagueEnv;
  updatedAt: string;
}

export interface HotStreakCell {
  gameId: number;
  played: boolean;
  value: number | null;
  formatted: string;
  heat: number; // [-1, 1]
  sample: number; // PA en bateo, outs en pitcheo
  sampleLabel: string;
  secondaryLabel: string;
  won: boolean;
  rivalAbbr: string;
  date: string;
}

export interface HotStreakMatrixRow {
  playerId: number;
  playerName: string;
  playerPhoto: string;
  isTeam: boolean;
  gamesPlayed: number;
  totalSample: number;
  totalSampleLabel: string;
  summaryValue: number | null;
  summaryFormatted: string;
  summaryHeat: number;
  winsValue: number | null;
  winsFormatted: string;
  winsSample: number;
  lossesValue: number | null;
  lossesFormatted: string;
  lossesSample: number;
  deltaWinLoss: number | null;
  deltaFormatted: string;
  sigma: number | null;
  sigmaFormatted: string;
  cells: HotStreakCell[];
}

export interface HotStreakAwardItem {
  playerId: number;
  playerName: string;
  playerPhoto: string;
  value: number;
  formatted: string;
  secondaryValue?: number | null;
  secondaryFormatted?: string;
  sample: number;
  sampleLabel: string;
  gamesPlayed: number;
  detail: string;
}

export interface HotStreakAwards {
  carrying: HotStreakAwardItem | null;
  weakLink: HotStreakAwardItem | null;
  thermometer: HotStreakAwardItem | null;
  metronome: HotStreakAwardItem | null;
}

export interface HotStreakRollingPoint {
  gameId: number;
  date: string;
  rivalAbbr: string;
  won: boolean;
  value: number | null;
  formatted: string;
  windowGamesUsed: number;
  windowSample: number;
}

export interface HotStreakRollingSeries {
  id: string;
  playerId: number;
  label: string;
  isTeam: boolean;
  points: HotStreakRollingPoint[];
}

export interface HotStreakPlayerSummaryOption {
  playerId: number;
  playerName: string;
  playerPhoto: string;
  gamesPlayed: number;
  totalSample: number;
  sampleLabel: string;
}

export interface ComputeHotStreakOptions {
  mode: HotStreakMode;
  metricId: HotStreakMetricId;
  spanPreset: HotStreakSpanPreset;
  customRange?: { from?: string; to?: string };
  rosterMode: HotStreakRosterMode;
  selectedPlayerIds?: number[];
  rollingWindow?: 5 | 7 | 10;
  minSample?: number | null;
}

export interface HotStreakComputedView {
  mode: HotStreakMode;
  metric: HotStreakMetricDef;
  spanPreset: HotStreakSpanPreset;
  rosterMode: HotStreakRosterMode;
  rollingWindow: 5 | 7 | 10;
  spanGames: HotStreakGameEntry[];
  wins: number;
  losses: number;
  teamRow: HotStreakMatrixRow;
  rows: HotStreakMatrixRow[];
  awards: HotStreakAwards;
  rollingSeries: HotStreakRollingSeries[];
  leagueRef: number | null;
  minSampleUsed: number;
  defaultMinSampleUsed: number;
  allPlayers: HotStreakPlayerSummaryOption[];
}
