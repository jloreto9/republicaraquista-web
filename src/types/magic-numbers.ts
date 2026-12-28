export type MilestoneKey = "firstPlace" | "top4" | "top5" | "top6";
export type MilestoneStatus = "clinched" | "alive" | "eliminated" | "pending_tiebreak";
export type H2HStatus = "clinched_advantage" | "leading" | "tied" | "trailing" | "clinched_disadvantage";

export interface DatedScheduledGame {
  date: string;
  homeTeamId: number;
  awayTeamId: number;
}

export interface PlayedRegularGame {
  date: string;
  homeTeamId: number;
  awayTeamId: number;
  homeScore: number;
  awayScore: number;
}

export interface H2HRecord {
  rivalTeamId: number;
  rivalName: string;
  rivalAbbr: string;
  wins: number;
  losses: number;
  remaining: number;
  status: H2HStatus;
  ownsTiebreaker: boolean;
}

export interface FinishRecordScenario {
  label: string; // e.g. "11-4 o mejor", "9-6", "8-7", "7-8", "6-9 o peor"
  minWins: number;
  maxWins: number;
  projectedFinalRecord: string; // e.g. "34-22" or "36-20+"
  firstPlaceProb: number; // 0.0 - 1.0
  top4Prob: number;
  top5Prob: number;
  top6Prob: number;
  guaranteedFirst: boolean;
  guaranteedTop4: boolean;
  guaranteedTop6: boolean;
}

export interface DirectMatchupGame {
  date: string; // YYYY-MM-DD (VET)
  dateLabel: string; // e.g. "12 Dic"
  opponentId: number;
  opponentName: string;
  opponentAbbr: string;
  opponentLogoUrl: string;
  opponentRecord: string; // e.g. "21-21"
  isHome: boolean;
  h2hSummary: string; // e.g. "3-3"
  impactMilestones: MilestoneKey[]; // e.g. ["top4", "top5"]
  swingNote: string; // e.g. "Triunfo recorta -2 al M# vs MAG"
}

export interface RivalClashGame {
  date: string; // YYYY-MM-DD (VET)
  dateLabel: string; // e.g. "8 Dic"
  homeTeamId: number;
  homeAbbr: string;
  homeRecord: string;
  awayTeamId: number;
  awayAbbr: string;
  awayRecord: string;
  preferredLoserAbbr: string;
  preferredWinnerAbbr: string;
  benefitNote: string; // e.g. "Conviene derrota de MAG (ayuda en Top 4)"
}

export interface RivalClashesSummary {
  contenderAbbrs: string[];
  totalMutualGames: number;
  upcomingClashes: RivalClashGame[]; // up to 8 next chronological rival clashes
}

export interface MilestoneMagicInfo {
  key: MilestoneKey;
  label: string; // "1° Lugar" | "Top 4 Directo" | "Top 5 Localía Comodín" | "Top 6 Postemporada"
  shortLabel: string; // "1° Lugar" | "Top 4" | "Top 5" | "Top 6"
  cutoffRank: 1 | 4 | 5 | 6;
  status: MilestoneStatus;
  magicNumber: number | null; // null when eliminated; 0 when clinched; >= 1 when alive (schedule-exact when full schedule available)
  classicMagicNumber: number | null; // pairwise 56 + 1 - W - L_rival reference
  eliminationNumber: number | null; // null when clinched; 0 when eliminated; >= 1 when alive (schedule-exact when full schedule available)
  classicEliminationNumber: number | null; // pairwise elimination reference
  h2hAdjustedMagicNumber: number | null; // magicNumber - 1 when ownsTiebreaker && alive, else null
  scheduleWinsToClinch: number | null;
  scheduleSavings: number;
  scheduleClinched: boolean;
  scheduleEliminated: boolean;
  keyRival: {
    teamId: number;
    teamName: string;
    teamAbbr: string;
    wins: number;
    losses: number;
    maxWins: number;
  } | null;
  h2h: H2HRecord | null;
  earliestPossibleDate: string | null;
  earliestPossibleLabel: string | null;
  probableDate: string | null;
  probableDateLabel: string | null;
  probableWindowStart: string | null;
  probableWindowEnd: string | null;
  probableWindowLabel: string | null;
  clinchProbability: number | null; // 0.0 - 1.0; null si el desempate está pendiente
  selfControlled: boolean;
  requiredWinsAlone: number | null;
  directGamesVsKeyRival: number;
  minPathText: string;
}

export interface TodayScenarioAlert {
  teamId: number;
  teamName: string;
  teamAbbr: string;
  type: "clinch" | "eliminate";
  milestoneKey: MilestoneKey;
  milestoneLabel: string;
  summary: string;
  conditions: string[];
}

export interface CompactMagicBadge {
  display: string; // "✓" | "7" | "E3" | "COM" | "✗"
  kind: "clinched" | "magic" | "elimination" | "eliminated";
  tooltip: string;
}

export interface TeamMagicNumbers {
  teamId: number;
  teamName: string;
  teamAbbr: string;
  logoUrl: string;
  currentRank: number;
  wins: number;
  losses: number;
  gamesPlayed: number;
  gamesRemaining: number;
  homeRemaining: number;
  awayRemaining: number;
  bestPossibleRank: number;
  worstPossibleRank: number;
  milestones: Record<MilestoneKey, MilestoneMagicInfo>;
  compactTop4: CompactMagicBadge;
  finishScenarios: FinishRecordScenario[];
  directMatchups: DirectMatchupGame[];
  rivalClashes: RivalClashesSummary;
}

export interface MagicNumbersReport {
  season: number;
  asOfDate: string;
  totalSeasonGames: number;
  isSeasonCompleted: boolean;
  scheduleIncomplete?: boolean;
  remainingLeagueGames: number;
  teams: TeamMagicNumbers[];
  byTeamId: Record<number, TeamMagicNumbers>;
  todayScenarios: TodayScenarioAlert[];
}
