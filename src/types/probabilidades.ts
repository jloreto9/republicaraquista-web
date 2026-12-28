export interface HitRate {
  hits: number;
  games: number;
  pct: number; // 0.0 - 1.0
}

export interface ParkFactor {
  stadiumName: string;
  city: string;
  runFactor: number; // 1.00 = neutral, >1.00 = bateador, <1.00 = lanzador
  hrFactor: number;
  elevationMeters: number;
  description: string;
}

export interface LineProbability {
  line: number;
  overProb: number; // 0.0 - 1.0
  underProb: number; // 0.0 - 1.0
  overHitRate?: HitRate;
  underHitRate?: HitRate;
}

export interface FirstFiveProps {
  homeWinProb: number;
  awayWinProb: number;
  tieProb: number;
  expectedHomeRuns: number;
  expectedAwayRuns: number;
  expectedTotalRuns: number;
  totalLines: LineProbability[];
}

export interface FirstInningProps {
  nrfiProb: number; // Sin carreras en el 1er inning
  yrfiProb: number; // Con al menos 1 carrera en el 1er inning
  expectedFirstInningRuns: number;
  source: "modelo";
}

export interface GameTeamProps {
  moneyline: {
    homeWinProb: number;
    awayWinProb: number;
    poissonHomeWinProb: number;
    poissonAwayWinProb: number;
    usedStrengthBlend: boolean;
    homeHitRate?: HitRate;
    awayHitRate?: HitRate;
  };
  runline: {
    homeMinus15Prob: number;
    awayPlus15Prob: number;
    awayMinus15Prob: number;
    homePlus15Prob: number;
    homeMinus15HitRate?: HitRate;
    awayMinus15HitRate?: HitRate;
  };
  recommendedTotal: number;
  totalLines: LineProbability[];
  homeTeamTotalLines: LineProbability[];
  awayTeamTotalLines: LineProbability[];
  f5: FirstFiveProps;
  firstInning: FirstInningProps;
}

export interface ModelProbabilities {
  homeWinProb: number; // 0.0 - 1.0 (híbrido 88% carreras + 12% rating interno si aplica)
  awayWinProb: number; // 0.0 - 1.0
  homeExpectedRuns: number; // ej. 5.2
  awayExpectedRuns: number; // ej. 4.3
  totalExpectedRuns: number; // ej. 9.5
  runlineHomeProb: number; // Local gana por 2 o más
  runlineAwayProb: number; // Visitante gana o pierde por máximo 1
  overProb: number; // Probabilidad Over para el total recomendado
  underProb: number;
  recommendedTotal: number; // Línea recomendada (ej. 8.5, 9.5)
  props: GameTeamProps;
}

export type BatterPropMarket =
  | "hits"
  | "total_bases"
  | "runs"
  | "rbi"
  | "hr";

export interface BatterPropLine {
  market: BatterPropMarket;
  label: string; // ej. "1+ Hit", "2+ Bases", "1+ Jonrón"
  threshold: number;
  probability: number; // 0.0 - 1.0
  expectedValue: number; // media esperada en el juego
  hitRate: HitRate;
}

export interface BatterPropProjection {
  playerId: number;
  playerName: string;
  teamId: number;
  teamAbbr: string;
  battingOrder?: number;
  isConfirmedLineup: boolean;
  gamesPlayed: number;
  plateAppearances: number;
  avg: number;
  obp: number;
  slg: number;
  expectedPa: number;
  props: BatterPropLine[];
}

export type StarterPropMarket = "strikeouts" | "earned_runs" | "outs";

export interface StarterPropLine {
  market: StarterPropMarket;
  line: number;
  overProb: number;
  underProb: number;
  overHitRate?: HitRate;
  underHitRate?: HitRate;
}

export interface StarterPropProjection {
  playerId?: number;
  playerName: string;
  teamId: number;
  teamAbbr: string;
  hasSample: boolean;
  gamesStarted: number;
  inningsPitched: number;
  era: number | null;
  fip: number | null;
  k9: number | null;
  bb9: number | null;
  avgOutsPerStart: number | null;
  expectedOuts: number;
  expectedStrikeouts: number;
  expectedEarnedRuns: number;
  strikeoutLines: StarterPropLine[];
  earnedRunLines: StarterPropLine[];
  outsLines: StarterPropLine[];
}

export type TopPropCategory = "juego" | "equipo" | "bateador" | "abridor";

export interface TopPropHighlight {
  id: string;
  gameId: string;
  matchupLabel: string; // ej. "CAR @ MAG"
  category: TopPropCategory;
  entityName: string; // ej. "Leones del Caracas" o "Harold Castro"
  teamAbbr: string;
  label: string; // ej. "1+ Hit", "Más de 8.5 carreras", "Más de 3.5 ponches"
  probability: number; // 0.0 - 1.0
  hitRate?: HitRate;
  subtitle: string;
}

export interface TeamPropBaseline {
  teamId: number;
  gamesPlayed: number;
  runsPerGame: number;
  runsAllowedPerGame: number;
  bullpenFip: number;
  strikeoutRatePerPa: number; // tasa de K de la ofensiva (K/PA)
  internalStrengthRating: number | null; // obtenido de getStandings(season).eloRating (nunca expuesto en UI)
  winHitRate?: HitRate;
  coverMinus15HitRate?: HitRate;
  overByLine?: Record<number, HitRate>;
  teamTotalOverByLine?: Record<number, HitRate>;
}

export interface LeaguePropAverages {
  runsPerTeamGame: number;
  fip: number;
  strikeoutRatePerPa: number;
  hitsPerPa: number;
  singlesPerPa: number;
  doublesPerPa: number;
  triplesPerPa: number;
  hrPerPa: number;
  runsPerPa: number;
  rbiPerPa: number;
  starterK9: number;
  starterEr9: number;
  starterAvgOuts: number;
}

export interface DataSourceMeta {
  season: number;
  mode: "supabase_live" | "fallback_baseline";
  gamesAnalyzed: number;
  parkFactorSource: "canonical" | "static";
  lineupSource?: "confirmed" | "recent" | "none";
}

export interface SimulatorBaselines {
  season: number;
  mode: "supabase_live" | "fallback_baseline";
  gamesAnalyzed: number;
  teams: Record<number, TeamPropBaseline>;
  league: LeaguePropAverages;
  parkFactors: Record<string, ParkFactor>;
}

export interface BatterSeasonStats {
  playerId: number;
  playerName: string;
  teamId: number;
  gamesPlayed: number;
  plateAppearances: number;
  ab: number;
  h: number;
  doubles: number;
  triples: number;
  hr: number;
  r: number;
  rbi: number;
  bb: number;
  hbp: number;
  sf: number;
  gameLogs: Array<{
    gameId: number;
    h: number;
    tb: number;
    r: number;
    rbi: number;
    hr: number;
    pa: number;
  }>;
}

export interface StarterSeasonStats {
  playerId: number;
  playerName: string;
  teamId: number;
  gamesStarted: number;
  outs: number;
  er: number;
  h: number;
  bb: number;
  hbp: number;
  so: number;
  hr: number;
  startLogs: Array<{
    gameId: number;
    outs: number;
    so: number;
    er: number;
  }>;
}

export interface ScheduleGameEnrichment {
  officialDate: string;
  homeTeamId: number;
  awayTeamId: number;
  homeProbableStarter?: { id?: number; fullName: string };
  awayProbableStarter?: { id?: number; fullName: string };
  homeLineup: Array<{ playerId: number; fullName: string; battingOrder: number }>;
  awayLineup: Array<{ playerId: number; fullName: string; battingOrder: number }>;
}

export interface GameProjection {
  gameId: string;
  gameDate: string;
  gameTime?: string;
  isToday?: boolean;
  status: "scheduled" | "in_progress" | "final";
  homeTeamId: number;
  homeTeamName: string;
  homeTeamAbbr: string;
  homeTeamLogo: string;
  homeScore?: number;
  awayTeamId: number;
  awayTeamName: string;
  awayTeamAbbr: string;
  awayTeamLogo: string;
  awayScore?: number;
  stadium: string;
  city: string;
  parkFactor: ParkFactor;
  homeProbableStarter?: string;
  awayProbableStarter?: string;
  homeLineupSource: "confirmed" | "recent" | "none";
  awayLineupSource: "confirmed" | "recent" | "none";
  model: ModelProbabilities;
  batterProps: {
    away: BatterPropProjection[];
    home: BatterPropProjection[];
  };
  starterProps: {
    away: StarterPropProjection;
    home: StarterPropProjection;
  };
  isOfficialCalendarGame?: boolean;
  phaseLabel?: string;
  isIfNecessary?: boolean;
  seriesNote?: string;
}

export interface NextScheduledGameSummary {
  date: string;
  opponentId: number;
  opponentName: string;
  opponentAbbr: string;
  opponentLogo: string;
  isHome: boolean;
  stadiumName: string;
  timeDisplay: string;
  transmission: string;
  daysUntil: number;
}

export interface DailyProjectionCard {
  date: string;
  season: number;
  totalGames: number;
  projections: GameProjection[];
  topProps: TopPropHighlight[];
  dataMeta: DataSourceMeta;
  isCalendarScheduled?: boolean;
  calendarEventSummary?: string;
  isRestDay?: boolean;
  isPreSeason?: boolean;
  statusMessage?: string;
  nextScheduledGame?: NextScheduledGameSummary;
}
