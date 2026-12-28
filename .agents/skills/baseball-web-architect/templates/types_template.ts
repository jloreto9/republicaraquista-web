/**
 * Plantilla Universal de Definiciones de Tipos Sabermétricos
 * 
 * Adecuada para Next.js 16, React 19 y TypeScript 5+.
 * Cubre modelos de lanzadores, bateadores, game logs, standings,
 * ELO, matrices de apalancamiento y exportación gráfica.
 */

// ==========================================
// 1. Tipos de Lanzadores y Game Logs (PBP)
// ==========================================

export interface PitcherRole {
  isStarter: boolean;
  roleLabel: "Abridor" | "Relevista";
}

export interface PitcherGameLog {
  gamePk: number;
  date: string;
  opponent: string;
  opponentAbbr: string;
  opponentLogo?: string;
  isHome: boolean;
  role: "Abridor" | "Relevista";
  isStarter: boolean;
  decision?: "W" | "L" | "S" | "H" | "BS" | "-";
  
  // Métricas Clásicas
  inningsPitched: string;
  inningsDecimal: number;
  hits: number;
  runs: number;
  earnedRuns: number;
  baseOnBalls: number;
  strikeOuts: number;
  homeRuns: number;
  
  // Telemetría de Pitcheo
  pitches: number;
  strikes: number;
  balls: number;
  calledStrikes: number;
  whiffs: number;
  
  // Porcentajes Sabermétricos
  strikePct: number;
  whiffPct: number;
  cswPct: number;
  era: number;
  whip: number;
}

export interface PitcherSeasonSummary {
  playerId: number;
  playerName: string;
  jerseyNumber: string;
  teamId: number;
  teamName: string;
  teamAbbr: string;
  teamLogoUrl: string;
  headshotUrl: string;
  throwsHand: "R" | "L";
  season: number;
  
  // Acumulados
  gamesCount: number;
  gamesStarted: number;
  gamesRelieved: number;
  primaryRole: "Abridor" | "Relevista";
  
  wins: number;
  losses: number;
  saves: number;
  holds: number;
  
  inningsPitchedTotal: string;
  totalOuts: number;
  era: number;
  whip: number;
  fip?: number;
  kPer9: number;
  bbPer9: number;
  kBbRatio: number;
  
  totalPitches: number;
  totalStrikes: number;
  overallStrikePct: number;
  overallWhiffPct: number;
  overallCswPct: number;
  
  // Historial de Salidas (hasta 10 en orden cronológico descendente)
  recentGames: PitcherGameLog[];
}

// ==========================================
// 2. Parámetros para la Tarjeta Thomas Nestico
// ==========================================

export interface NesticoCardParams {
  mode: "single" | "season";
  activeGamePk?: number;
  pitcher: PitcherSeasonSummary;
  selectedGame?: PitcherGameLog;
  
  // Datos gráficos complementarios
  inningLoads?: {
    inning: number;
    strikes: number;
    balls: number;
    total: number;
  }[];
  
  leverageCurve?: {
    pitchNumber: number;
    inning: number;
    leverageIndex: number;
    eventDesc?: string;
  }[];
  
  platoonSplits?: {
    vsLhb: { pitches: number; strikePct: number; whiffPct: number; cswPct: number };
    vsRhb: { pitches: number; strikePct: number; whiffPct: number; cswPct: number };
  };
  
  customCredits?: {
    author: string;
    source: string;
  };
}

// ==========================================
// 3. Standings, ELO & Monte Carlo
// ==========================================

export interface TeamStanding {
  teamId: number;
  teamName: string;
  teamAbbr: string;
  logoUrl: string;
  wins: number;
  losses: number;
  pct: number;
  gamesBack: string;
  runsScored: number;
  runsAllowed: number;
  runDifferential: number;
  pythagoreanPct: number;
  expectedWins: number;
  streak: string;
  eloRating: number;
  playoffProbability: number;
  finalsProbability: number;
}

// ==========================================
// 4. Spray Charts & Dureza BIS
// ==========================================

export type BISHardness = "Soft" | "Medium" | "Hard";

export interface BattedBallPoint {
  playId: string;
  x: number;
  y: number;
  hardness: BISHardness;
  result: "single" | "double" | "triple" | "home_run" | "out" | "error";
  description: string;
  batterName: string;
  batterSide: "R" | "L";
  inning: number;
}

// ==========================================
// 5. Configuración de Liga & Adaptadores Multi-Liga
// ==========================================

export type SupportedLeagueCode =
  | "LVBP"    // Liga Venezolana de Béisbol Profesional
  | "LIDOM"   // Liga de Béisbol Profesional de la República Dominicana
  | "LBPRC"   // Liga de Béisbol Profesional Roberto Clemente (Puerto Rico)
  | "LMP"     // Liga Mexicana del Pacífico
  | "CS"      // Serie del Caribe
  | "WBC"     // World Baseball Classic (Clásico Mundial)
  | "AFL"     // Arizona Fall League
  | "ABL"     // Australian Baseball League
  | "DSL"        // Dominican Summer League (Rookie)
  | "ROOKIE_FCL" // Florida Complex League (Rookie)
  | "ROOKIE_ACL" // Arizona Complex League (Rookie)
  | "AAA"      // Triple-A Minor League Baseball
  | "AA"       // Double-A Minor League Baseball
  | "A_HIGH"   // High-A Minor League Baseball (Clase A Fuerte)
  | "A_SINGLE" // Single-A Minor League Baseball (Clase A Baja)
  | "LMB"      // Liga Mexicana de Béisbol (Verano)
  | "NPB"     // Nippon Professional Baseball (Japón)
  | "KBO"     // Korean Baseball Organization (Corea del Sur)
  | "CPBL"    // Chinese Professional Baseball League (Taiwán)
  | "MLB";    // Major League Baseball

export interface LeagueAdapterConfig {
  code: SupportedLeagueCode;
  sportId: number;
  leagueId: number;
  canonicalName: string;
  shortName: string;
  country: string;
  isWinterLeague: boolean;
  hasStatcast: boolean;
  currentSeason: number;
  historicalSeasons: number[];
  phases: {
    regular: string;
    roundRobin?: string;
    playoffs?: string;
    finals: string;
  };
  themeColor: string;
  secondaryColor: string;
}

export const CANONICAL_LEAGUES: Record<SupportedLeagueCode, LeagueAdapterConfig> = {
  LVBP: {
    code: "LVBP",
    sportId: 17,
    leagueId: 135,
    canonicalName: "Liga Venezolana de Béisbol Profesional",
    shortName: "LVBP",
    country: "Venezuela",
    isWinterLeague: true,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023, 2022],
    phases: { regular: "R", roundRobin: "L", finals: "F" },
    themeColor: "#002D62",
    secondaryColor: "#FDB827",
  },
  LIDOM: {
    code: "LIDOM",
    sportId: 17,
    leagueId: 131,
    canonicalName: "Liga de Béisbol Profesional de la República Dominicana",
    shortName: "LIDOM",
    country: "República Dominicana",
    isWinterLeague: true,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023, 2022],
    phases: { regular: "R", roundRobin: "L", finals: "F" },
    themeColor: "#0A2240",
    secondaryColor: "#CE1126",
  },
  LBPRC: {
    code: "LBPRC",
    sportId: 17,
    leagueId: 133,
    canonicalName: "Liga de Béisbol Profesional Roberto Clemente",
    shortName: "LBPRC",
    country: "Puerto Rico",
    isWinterLeague: true,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023, 2022],
    phases: { regular: "R", playoffs: "S", finals: "F" },
    themeColor: "#003882",
    secondaryColor: "#ED1B2D",
  },
  LMP: {
    code: "LMP",
    sportId: 17,
    leagueId: 132,
    canonicalName: "Liga Mexicana del Pacífico",
    shortName: "LMP",
    country: "México",
    isWinterLeague: true,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023, 2022],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#006847",
    secondaryColor: "#CE1126",
  },
  CS: {
    code: "CS",
    sportId: 17,
    leagueId: 162,
    canonicalName: "Serie del Caribe",
    shortName: "Serie del Caribe",
    country: "Confederación del Caribe",
    isWinterLeague: true,
    hasStatcast: false,
    currentSeason: 2026,
    historicalSeasons: [2026, 2025, 2024, 2023],
    phases: { regular: "R", playoffs: "S", finals: "F" },
    themeColor: "#0D2240",
    secondaryColor: "#FFC72C",
  },
  WBC: {
    code: "WBC",
    sportId: 51,
    leagueId: 160,
    canonicalName: "World Baseball Classic (Clásico Mundial)",
    shortName: "WBC",
    country: "Mundial",
    isWinterLeague: false,
    hasStatcast: true,
    currentSeason: 2026,
    historicalSeasons: [2026, 2023, 2017],
    phases: { regular: "R", playoffs: "D", finals: "F" },
    themeColor: "#0B2341",
    secondaryColor: "#E31837",
  },
  AFL: {
    code: "AFL",
    sportId: 17,
    leagueId: 119,
    canonicalName: "Arizona Fall League",
    shortName: "AFL",
    country: "Estados Unidos",
    isWinterLeague: true,
    hasStatcast: true,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", finals: "F" },
    themeColor: "#8C2633",
    secondaryColor: "#EAAA00",
  },
  ABL: {
    code: "ABL",
    sportId: 17,
    leagueId: 595,
    canonicalName: "Australian Baseball League",
    shortName: "ABL",
    country: "Australia",
    isWinterLeague: true,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023, 2022],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#002B49",
    secondaryColor: "#00843D",
  },
  DSL: {
    code: "DSL",
    sportId: 16,
    leagueId: 130,
    canonicalName: "Dominican Summer League",
    shortName: "DSL",
    country: "República Dominicana",
    isWinterLeague: false,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#002B49",
    secondaryColor: "#D12630",
  },
  ROOKIE_FCL: {
    code: "ROOKIE_FCL",
    sportId: 16,
    leagueId: 124,
    canonicalName: "Florida Complex League (Rookie)",
    shortName: "FCL",
    country: "Estados Unidos",
    isWinterLeague: false,
    hasStatcast: true, // Cámaras Hawk-Eye en sedes de Spring Training
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#005A9C",
    secondaryColor: "#F47920",
  },
  ROOKIE_ACL: {
    code: "ROOKIE_ACL",
    sportId: 16,
    leagueId: 121,
    canonicalName: "Arizona Complex League (Rookie)",
    shortName: "ACL",
    country: "Estados Unidos",
    isWinterLeague: false,
    hasStatcast: true, // Cámaras Hawk-Eye en sedes de Spring Training
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#A71930",
    secondaryColor: "#E3D4AD",
  },
  AAA: {
    code: "AAA",
    sportId: 11,
    leagueId: 112,
    canonicalName: "Triple-A Minor League Baseball",
    shortName: "Triple-A",
    country: "Estados Unidos",
    isWinterLeague: false,
    hasStatcast: true,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#0C2340",
    secondaryColor: "#C99700",
  },
  AA: {
    code: "AA",
    sportId: 12,
    leagueId: 116,
    canonicalName: "Double-A Minor League Baseball",
    shortName: "Double-A",
    country: "Estados Unidos",
    isWinterLeague: false,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P" },
    themeColor: "#13294B",
    secondaryColor: "#4B9CD3",
  },
  A_HIGH: {
    code: "A_HIGH",
    sportId: 13,
    leagueId: 116,
    canonicalName: "High-A Minor League Baseball (Clase A Fuerte)",
    shortName: "High-A",
    country: "Estados Unidos",
    isWinterLeague: false,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P" },
    themeColor: "#1E3A8A",
    secondaryColor: "#F59E0B",
  },
  A_SINGLE: {
    code: "A_SINGLE",
    sportId: 14,
    leagueId: 122,
    canonicalName: "Single-A Minor League Baseball (Clase A Baja)",
    shortName: "Single-A",
    country: "Estados Unidos",
    isWinterLeague: false,
    hasStatcast: true, // Disponible en Florida State League
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P" },
    themeColor: "#047857",
    secondaryColor: "#10B981",
  },
  LMB: {
    code: "LMB",
    sportId: 17,
    leagueId: 125,
    canonicalName: "Liga Mexicana de Béisbol",
    shortName: "LMB",
    country: "México",
    isWinterLeague: false,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#003366",
    secondaryColor: "#CC0000",
  },
  NPB: {
    code: "NPB",
    sportId: 31,
    leagueId: 545,
    canonicalName: "Nippon Professional Baseball",
    shortName: "NPB",
    country: "Japón",
    isWinterLeague: false,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#B22222",
    secondaryColor: "#1C1C1C",
  },
  KBO: {
    code: "KBO",
    sportId: 32,
    leagueId: 161,
    canonicalName: "Korean Baseball Organization",
    shortName: "KBO",
    country: "Corea del Sur",
    isWinterLeague: false,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#003478",
    secondaryColor: "#D1102A",
  },
  CPBL: {
    code: "CPBL",
    sportId: 51,
    leagueId: 552,
    canonicalName: "Chinese Professional Baseball League",
    shortName: "CPBL",
    country: "Taiwán",
    isWinterLeague: false,
    hasStatcast: false,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023],
    phases: { regular: "R", playoffs: "P", finals: "F" },
    themeColor: "#003865",
    secondaryColor: "#F47920",
  },
  MLB: {
    code: "MLB",
    sportId: 1,
    leagueId: 103,
    canonicalName: "Major League Baseball",
    shortName: "MLB",
    country: "Estados Unidos / Canadá",
    isWinterLeague: false,
    hasStatcast: true,
    currentSeason: 2025,
    historicalSeasons: [2025, 2024, 2023, 2022],
    phases: { regular: "R", playoffs: "D", finals: "W" },
    themeColor: "#041E42",
    secondaryColor: "#BF0D3E",
  },
};

