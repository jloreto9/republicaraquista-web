export type QuinielaPickType = "winner" | "leones_total" | "leones_hr";

export type QuinielaPickStatus = "pending" | "won" | "lost" | "void";

export type QuinielaRankId =
  | "novato"
  | "titular"
  | "cuarto-bate"
  | "manager"
  | "salon-fama";

export interface QuinielaRankInfo {
  id: QuinielaRankId;
  label: string;
  minPoints: number;
  nextRankLabel: string | null;
  nextRankPoints: number | null;
}

export interface QuinielaProfileSummary {
  id: string;
  alias: string;
  season: number;
  totalPoints: number;
  currentStreak: number;
  bestStreak: number;
  correctPicks: number;
  totalPicks: number;
  rank: QuinielaRankInfo;
  position: number | null;
}

export interface QuinielaGameLine {
  gameId: number;
  season: number;
  gameDate: string;
  homeWinProb: number;
  awayWinProb: number;
  leonesTotalLine: number | null;
  lockedAt: string;
}

export interface QuinielaTeamSummary {
  id: number;
  name: string;
  shortName: string;
  abbr: string;
  logo: string;
  color: string;
}

export interface QuinielaConsensus {
  totalVotes: number;
  homePct: number;
  awayPct: number;
}

export interface QuinielaUserPick {
  gameId: number;
  pickType: QuinielaPickType;
  selection: string;
  lockedProb: number | null;
  lockedLine: number | null;
  status: QuinielaPickStatus;
  pointsAwarded: number;
}

export interface QuinielaSlateGame {
  gameId: number;
  gamePk: number | null;
  gameDate: string;
  gameDatetime: string | null;
  status: string;
  isLocked: boolean;
  isFinal: boolean;
  homeTeam: QuinielaTeamSummary;
  awayTeam: QuinielaTeamSummary;
  homeScore: number | null;
  awayScore: number | null;
  homeWinProb: number;
  awayWinProb: number;
  homePotentialPoints: number;
  awayPotentialPoints: number;
  venue: string | null;
  consensus: QuinielaConsensus | null;
  userPick: QuinielaUserPick | null;
}

export interface QuinielaRetoLeones {
  gameId: number;
  gameDatetime: string | null;
  isLocked: boolean;
  isFinal: boolean;
  opponent: QuinielaTeamSummary;
  isLeonesHome: boolean;
  totalLine: number;
  totalPointsReward: number;
  hrPointsReward: number;
  actualTotalRuns: number | null;
  actualLeonesHr: boolean | null;
  totalPick: QuinielaUserPick | null;
  hrPick: QuinielaUserPick | null;
}

export interface QuinielaSlateResponse {
  season: number;
  gameDate: string;
  mode: "live" | "practice";
  modeLabel: string;
  profile: QuinielaProfileSummary | null;
  games: QuinielaSlateGame[];
  retoLeones: QuinielaRetoLeones | null;
  topLeader: {
    alias: string;
    totalPoints: number;
    rankLabel: string;
  } | null;
  totalParticipants: number;
}

export interface QuinielaLeaderboardEntry {
  position: number;
  profileId: string;
  alias: string;
  points: number;
  currentStreak: number;
  bestStreak: number;
  correctPicks: number;
  totalPicks: number;
  accuracyPct: number;
  rank: QuinielaRankInfo;
  isCurrentUser: boolean;
}

export interface QuinielaLeaderboardResponse {
  season: number;
  scope: "season" | "weekly";
  entries: QuinielaLeaderboardEntry[];
  currentUserEntry: QuinielaLeaderboardEntry | null;
  totalParticipants: number;
}

export interface QuinielaHistoryPickItem {
  gameId: number;
  pickType: QuinielaPickType;
  selection: string;
  selectionLabel: string;
  matchupLabel: string;
  status: QuinielaPickStatus;
  pointsAwarded: number;
}

export interface QuinielaHistoryDay {
  gameDate: string;
  points: number;
  perfectDayBonus: number;
  winnersCorrect: number;
  winnersTotal: number;
  scheduledValidGames: number;
  leonesPropsCorrect: number;
  picks: QuinielaHistoryPickItem[];
}

export interface SavePickInput {
  gameId: number;
  pickType: QuinielaPickType;
  selection: string;
}

export interface QuinielaPracticeResult {
  pointsEarned: number;
  winnersCorrect: number;
  winnersTotal: number;
  perfectDayBonus: number;
  retoLeonesCorrect: number;
  retoLeonesTotal: number;
}
