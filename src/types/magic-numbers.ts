export type MilestoneKey = "firstPlace" | "top4" | "top5" | "top6";
export type MilestoneStatus = "clinched" | "alive" | "eliminated";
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

export interface MilestoneMagicInfo {
  key: MilestoneKey;
  label: string; // "1° Lugar" | "Top 4 Directo" | "Top 5 Localía Comodín" | "Top 6 Postemporada"
  shortLabel: string; // "1° Lugar" | "Top 4" | "Top 5" | "Top 6"
  cutoffRank: 1 | 4 | 5 | 6;
  status: MilestoneStatus;
  magicNumber: number | null; // null when eliminated; 0 when clinched; >= 1 when alive
  eliminationNumber: number | null; // null when clinched; 0 when eliminated; >= 1 when alive
  h2hAdjustedMagicNumber: number | null; // magicNumber - 1 when ownsTiebreaker && alive, else null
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
  clinchProbability: number; // 0.0 - 1.0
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
}

export interface MagicNumbersReport {
  season: number;
  asOfDate: string;
  totalSeasonGames: number;
  isSeasonCompleted: boolean;
  remainingLeagueGames: number;
  teams: TeamMagicNumbers[];
  byTeamId: Record<number, TeamMagicNumbers>;
  todayScenarios: TodayScenarioAlert[];
}
