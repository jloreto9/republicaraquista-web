import type {
  BatterPropLine,
  BatterPropProjection,
  BatterSeasonStats,
  DailyProjectionCard,
  DataSourceMeta,
  FirstFiveProps,
  FirstInningProps,
  GameProjection,
  GameTeamProps,
  HitRate,
  LeaguePropAverages,
  LineProbability,
  ModelProbabilities,
  NextScheduledGameSummary,
  ParkFactor,
  StarterPropLine,
  StarterPropProjection,
  StarterSeasonStats,
  TeamPropBaseline,
  TopPropHighlight,
} from "@/types/probabilidades";
import type { FullCalendarGame } from "@/types/calendar";
import { getTeam } from "@/lib/constants";
import {
  getDaysUntilGame,
  getFullCalendarGamesForDate,
  getGameForDate,
  getNextScheduledGame,
  isDateBeforeSeason,
} from "@/lib/calendar-service";
import { computeFIP, DEFAULT_LEAGUE_PITCHING_CONSTANTS } from "@/lib/pitching-constants";

// ── Constantes del Modelo ──
export const TOTAL_LINES: readonly number[] = [6.5, 7.5, 8.5, 9.5, 10.5, 11.5, 12.5];
export const TEAM_TOTAL_LINES: readonly number[] = [2.5, 3.5, 4.5, 5.5, 6.5];
export const F5_TOTAL_LINES: readonly number[] = [3.5, 4.5, 5.5, 6.5];
export const STARTER_K_LINES: readonly number[] = [2.5, 3.5, 4.5, 5.5];
export const STARTER_ER_LINES: readonly number[] = [1.5, 2.5, 3.5];
export const STARTER_OUTS_LINES: readonly number[] = [12.5, 15.5, 17.5];

export const STRENGTH_BLEND_WEIGHT = 0.12; // 88% carreras Poisson / 12% rating interno
export const POISSON_BLEND_WEIGHT = 1 - STRENGTH_BLEND_WEIGHT;
export const HOME_FIELD_RUN_FACTOR = 1.032;
export const AWAY_FIELD_RUN_FACTOR = 0.968;
export const FIRST_INNING_RUN_SHARE = 0.125; // Prima parte alta del lineup (~12.5% vs 11.1%)
export const MIN_GAMES_FOR_TOP_PROP = 3;

const LINEUP_EXPECTED_PA: Record<number, number> = {
  1: 4.6,
  2: 4.5,
  3: 4.35,
  4: 4.25,
  5: 4.1,
  6: 3.95,
  7: 3.8,
  8: 3.65,
  9: 3.5,
};

// ── Factores de Parque Base de la LVBP (fallback estático si no hay mapa canónico) ──
export const LVBP_PARK_FACTORS: Record<string, ParkFactor> = {
  "Estadio Monumental Simón Bolívar": {
    stadiumName: "Estadio Monumental Simón Bolívar",
    city: "Caracas (La Rinconada)",
    runFactor: 1.02,
    hrFactor: 0.98,
    elevationMeters: 950,
    description: "Sede principal de Leones del Caracas. Parque amplio de estándar MLB con altitud caraquista.",
  },
  "Estadio Universitario de Caracas": {
    stadiumName: "Estadio Universitario de Caracas",
    city: "Caracas",
    runFactor: 1.05,
    hrFactor: 1.1,
    elevationMeters: 900,
    description: "Parque bateador por altitud (900m) y dimensiones accesibles en los callejones.",
  },
  "Estadio José Bernardo Pérez": {
    stadiumName: "Estadio José Bernardo Pérez",
    city: "Valencia",
    runFactor: 0.98,
    hrFactor: 0.95,
    elevationMeters: 450,
    description: "Parque neutral tendiente a pitcheo nocturno.",
  },
  "Estadio Antonio Herrera Gutiérrez": {
    stadiumName: "Estadio Antonio Herrera Gutiérrez",
    city: "Barquisimeto",
    runFactor: 0.94,
    hrFactor: 0.88,
    elevationMeters: 560,
    description: "Fuerte parque de lanzadores por brisa nocturna en contra hacia el home.",
  },
  "Estadio José Pérez Colmenares": {
    stadiumName: "Estadio José Pérez Colmenares",
    city: "Maracay",
    runFactor: 1.02,
    hrFactor: 1.04,
    elevationMeters: 440,
    description: "Ligeramente favorable a bateadores zurdos.",
  },
  "Estadio Luis Aparicio 'El Grande'": {
    stadiumName: "Estadio Luis Aparicio 'El Grande'",
    city: "Maracaibo",
    runFactor: 0.92,
    hrFactor: 0.82,
    elevationMeters: 15,
    description: "Extensas dimensiones de jardines (400+ pies), parque élite para lanzadores.",
  },
  "Estadio Alfonso 'Chico' Carrasquel": {
    stadiumName: "Estadio Alfonso 'Chico' Carrasquel",
    city: "Puerto La Cruz",
    runFactor: 1.08,
    hrFactor: 1.18,
    elevationMeters: 10,
    description: "Parque marcadamente bateador por calor costero y viento favorable.",
  },
  "Estadio Jorge Luis García Carneiro": {
    stadiumName: "Estadio Jorge Luis García Carneiro (Forum La Guaira)",
    city: "La Guaira",
    runFactor: 0.97,
    hrFactor: 0.92,
    elevationMeters: 5,
    description: "Brisa marina densa que frena batazos profundos en la noche.",
  },
  "Estadio Nueva Esparta": {
    stadiumName: "Estadio Nueva Esparta (Guatamare)",
    city: "Porlamar",
    runFactor: 1.04,
    hrFactor: 1.02,
    elevationMeters: 30,
    description: "Condiciones de calor insular moderadamente favorables al bateo.",
  },
};

export const DEFAULT_PARK_FACTOR: ParkFactor = {
  stadiumName: "Estadio LVBP",
  city: "Venezuela",
  runFactor: 1.0,
  hrFactor: 1.0,
  elevationMeters: 400,
  description: "Condiciones estándar promedio de la liga.",
};

export const DEFAULT_TEAM_HOME_STADIUM: Record<number, string> = {
  695: "Estadio Monumental Simón Bolívar",
  696: "Estadio José Bernardo Pérez",
  698: "Estadio Jorge Luis García Carneiro",
  693: "Estadio Antonio Herrera Gutiérrez",
  699: "Estadio José Pérez Colmenares",
  692: "Estadio Luis Aparicio 'El Grande'",
  694: "Estadio Alfonso 'Chico' Carrasquel",
  697: "Estadio Nueva Esparta",
};

export const DEFAULT_LEAGUE_AVERAGES: LeaguePropAverages = {
  runsPerTeamGame: 5.15,
  fip: 4.35,
  strikeoutRatePerPa: 0.195,
  hitsPerPa: 0.245,
  singlesPerPa: 0.175,
  doublesPerPa: 0.045,
  triplesPerPa: 0.005,
  hrPerPa: 0.02,
  runsPerPa: 0.132,
  rbiPerPa: 0.122,
  starterK9: 6.4,
  starterEr9: 4.55,
  starterAvgOuts: 13.5,
};

// Base defensiva usada únicamente si Supabase no tiene juegos de la temporada activa
export const DEFAULT_TEAM_BASELINES: Record<number, TeamPropBaseline> = {
  693: { teamId: 693, gamesPlayed: 0, runsPerGame: 5.6, runsAllowedPerGame: 5.0, bullpenFip: 4.15, strikeoutRatePerPa: 0.185, internalStrengthRating: null },
  696: { teamId: 696, gamesPlayed: 0, runsPerGame: 5.3, runsAllowedPerGame: 4.95, bullpenFip: 4.15, strikeoutRatePerPa: 0.19, internalStrengthRating: null },
  697: { teamId: 697, gamesPlayed: 0, runsPerGame: 5.2, runsAllowedPerGame: 5.1, bullpenFip: 4.25, strikeoutRatePerPa: 0.192, internalStrengthRating: null },
  694: { teamId: 694, gamesPlayed: 0, runsPerGame: 5.45, runsAllowedPerGame: 5.4, bullpenFip: 4.5, strikeoutRatePerPa: 0.2, internalStrengthRating: null },
  699: { teamId: 699, gamesPlayed: 0, runsPerGame: 4.95, runsAllowedPerGame: 4.95, bullpenFip: 4.25, strikeoutRatePerPa: 0.195, internalStrengthRating: null },
  698: { teamId: 698, gamesPlayed: 0, runsPerGame: 5.25, runsAllowedPerGame: 5.3, bullpenFip: 4.35, strikeoutRatePerPa: 0.198, internalStrengthRating: null },
  692: { teamId: 692, gamesPlayed: 0, runsPerGame: 4.8, runsAllowedPerGame: 5.25, bullpenFip: 4.35, strikeoutRatePerPa: 0.205, internalStrengthRating: null },
  695: { teamId: 695, gamesPlayed: 0, runsPerGame: 5.35, runsAllowedPerGame: 5.6, bullpenFip: 4.6, strikeoutRatePerPa: 0.195, internalStrengthRating: null },
};

// ── Utilidades Matemáticas Puras ──

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function roundTo(value: number, digits: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function poissonPmf(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  if (k < 0) return 0;
  // Cálculo en log-espacio para evitar overflow en k grandes
  let logFact = 0;
  for (let i = 2; i <= k; i++) logFact += Math.log(i);
  return Math.exp(k * Math.log(lambda) - lambda - logFact);
}

function poissonOverProb(lambda: number, line: number): number {
  const safeLambda = Math.max(0, lambda);
  // Para línea .5 (ej. 8.5), Over significa X >= 9 (floor(line) + 1)
  const threshold = Number.isInteger(line) ? line + 1 : Math.floor(line) + 1;
  let underSum = 0;
  for (let k = 0; k < threshold; k++) {
    underSum += poissonPmf(k, safeLambda);
  }
  return clamp(1 - underSum, 0.005, 0.995);
}

function buildLineProbabilities(
  lambda: number,
  lines: readonly number[],
  overHitRates?: Record<number, HitRate>
): LineProbability[] {
  return lines.map((line) => {
    const overProb = roundTo(poissonOverProb(lambda, line), 4);
    const underProb = roundTo(1 - overProb, 4);
    const overHitRate = overHitRates?.[line];
    const underHitRate =
      overHitRate && overHitRate.games > 0
        ? {
            hits: overHitRate.games - overHitRate.hits,
            games: overHitRate.games,
            pct: roundTo((overHitRate.games - overHitRate.hits) / overHitRate.games, 3),
          }
        : undefined;
    return { line, overProb, underProb, overHitRate, underHitRate };
  });
}

function makeHitRate(hits: number, games: number): HitRate {
  const safeGames = Math.max(0, games);
  const safeHits = clamp(hits, 0, safeGames);
  return {
    hits: safeHits,
    games: safeGames,
    pct: safeGames > 0 ? roundTo(safeHits / safeGames, 3) : 0,
  };
}

/**
 * Normaliza y resuelve el factor de parque adecuado para cualquier nombre de estadio.
 */
export function resolveParkFactor(
  stadiumName?: string,
  canonicalRunFactorOverride?: number
): ParkFactor {
  let base = DEFAULT_PARK_FACTOR;
  if (stadiumName) {
    const norm = stadiumName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['"“”]/g, "");

    if (norm.includes("monumental") || norm.includes("rinconada")) {
      base = LVBP_PARK_FACTORS["Estadio Monumental Simón Bolívar"];
    } else if (norm.includes("universitario")) {
      base = LVBP_PARK_FACTORS["Estadio Universitario de Caracas"];
    } else if (norm.includes("bernardo perez") || norm.includes("valencia")) {
      base = LVBP_PARK_FACTORS["Estadio José Bernardo Pérez"];
    } else if (norm.includes("herrera") || norm.includes("barquisimeto")) {
      base = LVBP_PARK_FACTORS["Estadio Antonio Herrera Gutiérrez"];
    } else if (norm.includes("perez colmenares") || norm.includes("maracay")) {
      base = LVBP_PARK_FACTORS["Estadio José Pérez Colmenares"];
    } else if (norm.includes("aparicio") || norm.includes("maracaibo") || norm.includes("zulia")) {
      base = LVBP_PARK_FACTORS["Estadio Luis Aparicio 'El Grande'"];
    } else if (
      norm.includes("carrasquel") ||
      norm.includes("chico") ||
      norm.includes("anzoategui") ||
      norm.includes("puerto")
    ) {
      base = LVBP_PARK_FACTORS["Estadio Alfonso 'Chico' Carrasquel"];
    } else if (norm.includes("garcia carneiro") || norm.includes("la guaira") || norm.includes("forum")) {
      base = LVBP_PARK_FACTORS["Estadio Jorge Luis García Carneiro"];
    } else if (norm.includes("esparta") || norm.includes("guatamare") || norm.includes("margarita")) {
      base = LVBP_PARK_FACTORS["Estadio Nueva Esparta"];
    } else {
      base = LVBP_PARK_FACTORS[stadiumName] || DEFAULT_PARK_FACTOR;
    }
  }

  if (
    typeof canonicalRunFactorOverride === "number" &&
    Number.isFinite(canonicalRunFactorOverride) &&
    canonicalRunFactorOverride > 0.7 &&
    canonicalRunFactorOverride < 1.35
  ) {
    return {
      ...base,
      runFactor: roundTo(canonicalRunFactorOverride, 3),
    };
  }
  return base;
}

/**
 * Probabilidad implícita de victoria local según diferencia de rating interno.
 * Se mantiene estrictamente interna (nunca se expone en UI ni tarjetas).
 */
function internalStrengthWinProb(
  homeRating: number | null | undefined,
  awayRating: number | null | undefined
): number | null {
  if (
    typeof homeRating !== "number" ||
    typeof awayRating !== "number" ||
    !Number.isFinite(homeRating) ||
    !Number.isFinite(awayRating) ||
    homeRating <= 0 ||
    awayRating <= 0
  ) {
    return null;
  }
  const diff = awayRating - (homeRating + 35);
  return clamp(1 / (1 + Math.pow(10, diff / 400)), 0.05, 0.95);
}

function getTeamBaseline(
  teamId: number,
  baselines?: Record<number, TeamPropBaseline>
): TeamPropBaseline {
  return (
    baselines?.[teamId] ||
    DEFAULT_TEAM_BASELINES[teamId] || {
      teamId,
      gamesPlayed: 0,
      runsPerGame: DEFAULT_LEAGUE_AVERAGES.runsPerTeamGame,
      runsAllowedPerGame: DEFAULT_LEAGUE_AVERAGES.runsPerTeamGame,
      bullpenFip: DEFAULT_LEAGUE_AVERAGES.fip,
      strikeoutRatePerPa: DEFAULT_LEAGUE_AVERAGES.strikeoutRatePerPa,
      internalStrengthRating: null,
    }
  );
}

function computeStarterImpact(
  starter: StarterSeasonStats | undefined,
  bullpenFip: number,
  league: LeaguePropAverages
): { factor: number; f5Factor: number; expectedIp: number } {
  const safeBullpenFactor = clamp(bullpenFip / Math.max(2.5, league.fip), 0.75, 1.35);
  if (!starter || starter.outs < 9) {
    return { factor: safeBullpenFactor, f5Factor: safeBullpenFactor, expectedIp: 4.0 };
  }

  const ip = starter.outs / 3;
  const fipRaw = computeFIP(
    {
      hr: starter.hr,
      bb: starter.bb,
      hbp: starter.hbp,
      so: starter.so,
      outs: starter.outs,
    },
    DEFAULT_LEAGUE_PITCHING_CONSTANTS.lvbp.cFip
  );
  const eraRaw = ip > 0 ? (starter.er * 9) / ip : league.starterEr9;
  const starterMetric = fipRaw !== null ? fipRaw * 0.65 + eraRaw * 0.35 : eraRaw;

  // Contracción Bayes Empírica hacia la media de la liga (prior = 12 IP)
  const priorIp = 12;
  const shrunkMetric = (starterMetric * ip + league.fip * priorIp) / (ip + priorIp);
  const starterFactor = clamp(shrunkMetric / Math.max(2.5, league.fip), 0.65, 1.45);

  // Entradas esperadas del abridor (prior = 3 salidas * 4.5 IP)
  const avgStartOuts =
    starter.gamesStarted > 0 ? starter.outs / starter.gamesStarted : league.starterAvgOuts;
  const shrunkOuts = (avgStartOuts * starter.gamesStarted + league.starterAvgOuts * 3) / (starter.gamesStarted + 3);
  const expectedIp = clamp(shrunkOuts / 3, 3.5, 5.5);

  const gameFactor = (expectedIp / 9) * starterFactor + ((9 - expectedIp) / 9) * safeBullpenFactor;
  const f5Share = Math.min(1, expectedIp / 5);
  const f5Factor = f5Share * starterFactor + (1 - f5Share) * safeBullpenFactor;

  return {
    factor: clamp(gameFactor, 0.72, 1.38),
    f5Factor: clamp(f5Factor, 0.68, 1.42),
    expectedIp,
  };
}

function solveBivariatePoisson(
  homeExp: number,
  awayExp: number,
  includeExtraInnings: boolean,
  maxScore = 20
): {
  homeWin: number;
  awayWin: number;
  tie: number;
  homeMinus15: number;
  awayMinus15: number;
} {
  let homeWin = 0;
  let awayWin = 0;
  let tie = 0;
  let homeMinus15 = 0;
  let awayMinus15 = 0;

  for (let h = 0; h <= maxScore; h++) {
    const pH = poissonPmf(h, homeExp);
    for (let a = 0; a <= maxScore; a++) {
      const pJoint = pH * poissonPmf(a, awayExp);
      if (h > a) {
        homeWin += pJoint;
        if (h - a >= 2) homeMinus15 += pJoint;
      } else if (a > h) {
        awayWin += pJoint;
        if (a - h >= 2) awayMinus15 += pJoint;
      } else {
        tie += pJoint;
      }
    }
  }

  if (includeExtraInnings) {
    const finalHome = homeWin + tie * 0.53;
    const finalAway = awayWin + tie * 0.47;
    const sum = finalHome + finalAway || 1;
    return {
      homeWin: finalHome / sum,
      awayWin: finalAway / sum,
      tie: 0,
      homeMinus15: clamp(homeMinus15, 0.05, 0.9),
      awayMinus15: clamp(awayMinus15, 0.05, 0.9),
    };
  }

  const sum = homeWin + awayWin + tie || 1;
  return {
    homeWin: homeWin / sum,
    awayWin: awayWin / sum,
    tie: tie / sum,
    homeMinus15: clamp(homeMinus15, 0.05, 0.9),
    awayMinus15: clamp(awayMinus15, 0.05, 0.9),
  };
}

export interface ProjectMatchupOptions {
  teamBaselines?: Record<number, TeamPropBaseline>;
  leagueAverages?: LeaguePropAverages;
  homeStarter?: StarterSeasonStats;
  awayStarter?: StarterSeasonStats;
}

/**
 * Motor multi-factor puro de probabilidades y props de juego/equipo.
 */
export function projectMatchup(
  homeTeamId: number,
  awayTeamId: number,
  park: ParkFactor,
  options: ProjectMatchupOptions = {}
): ModelProbabilities {
  const league = options.leagueAverages || DEFAULT_LEAGUE_AVERAGES;
  const homeBase = getTeamBaseline(homeTeamId, options.teamBaselines);
  const awayBase = getTeamBaseline(awayTeamId, options.teamBaselines);

  // Contracción leve a la media de liga para ofensivas con pocos juegos (prior = 10 juegos)
  const priorGames = 10;
  const homeOff =
    (homeBase.runsPerGame * homeBase.gamesPlayed + league.runsPerTeamGame * priorGames) /
    (homeBase.gamesPlayed + priorGames);
  const awayOff =
    (awayBase.runsPerGame * awayBase.gamesPlayed + league.runsPerTeamGame * priorGames) /
    (awayBase.gamesPlayed + priorGames);

  const homeOffFactor = clamp(homeOff / Math.max(2.5, league.runsPerTeamGame), 0.72, 1.32);
  const awayOffFactor = clamp(awayOff / Math.max(2.5, league.runsPerTeamGame), 0.72, 1.32);

  // Pitcheo ajustado por abridor probable cuando existe muestra suficiente
  const homePitch = computeStarterImpact(options.homeStarter, homeBase.bullpenFip, league);
  const awayPitch = computeStarterImpact(options.awayStarter, awayBase.bullpenFip, league);

  const hExp = roundTo(
    clamp(
      league.runsPerTeamGame * homeOffFactor * awayPitch.factor * park.runFactor * HOME_FIELD_RUN_FACTOR,
      2.0,
      10.5
    ),
    2
  );
  const aExp = roundTo(
    clamp(
      league.runsPerTeamGame * awayOffFactor * homePitch.factor * park.runFactor * AWAY_FIELD_RUN_FACTOR,
      1.8,
      10.0
    ),
    2
  );
  const totalExp = roundTo(hExp + aExp, 1);

  // Matriz Poisson 9 entradas
  const fullGame = solveBivariatePoisson(hExp, aExp, true, 20);

  // Mezcla híbrida interna 88% carreras Poisson / 12% rating de fuerza del calendario (sin exponer "ELO")
  const strengthHomeProb = internalStrengthWinProb(
    homeBase.internalStrengthRating,
    awayBase.internalStrengthRating
  );
  const usedStrengthBlend = strengthHomeProb !== null;
  const rawHomeWin = usedStrengthBlend
    ? POISSON_BLEND_WEIGHT * fullGame.homeWin + STRENGTH_BLEND_WEIGHT * strengthHomeProb
    : fullGame.homeWin;

  const homeWinProb = roundTo(clamp(rawHomeWin, 0.05, 0.95), 4);
  const awayWinProb = roundTo(1 - homeWinProb, 4);

  const runlineHomeProb = roundTo(fullGame.homeMinus15, 4);
  const runlineAwayProb = roundTo(1 - runlineHomeProb, 4);
  const awayMinus15Prob = roundTo(fullGame.awayMinus15, 4);
  const homePlus15Prob = roundTo(1 - awayMinus15Prob, 4);

  // Totales alternos y línea recomendada más cercana (formato .5)
  const recommendedTotal = clamp(Math.floor(totalExp) + 0.5, 6.5, 12.5);
  const totalLines = buildLineProbabilities(totalExp, TOTAL_LINES, homeBase.overByLine);
  const recLine =
    totalLines.find((l) => l.line === recommendedTotal) ||
    buildLineProbabilities(totalExp, [recommendedTotal])[0];

  // Totales por equipo
  const homeTeamTotalLines = buildLineProbabilities(
    hExp,
    TEAM_TOTAL_LINES,
    homeBase.teamTotalOverByLine
  );
  const awayTeamTotalLines = buildLineProbabilities(
    aExp,
    TEAM_TOTAL_LINES,
    awayBase.teamTotalOverByLine
  );

  // Primeras 5 entradas (F5) ponderadas hacia el abridor probable
  const f5HomeRatio = awayPitch.factor > 0 ? awayPitch.f5Factor / awayPitch.factor : 1;
  const f5AwayRatio = homePitch.factor > 0 ? homePitch.f5Factor / homePitch.factor : 1;
  const f5HomeExp = roundTo(clamp(hExp * (5 / 9) * f5HomeRatio, 1.0, 6.5), 2);
  const f5AwayExp = roundTo(clamp(aExp * (5 / 9) * f5AwayRatio, 0.9, 6.2), 2);
  const f5TotalExp = roundTo(f5HomeExp + f5AwayExp, 1);
  const f5Matrix = solveBivariatePoisson(f5HomeExp, f5AwayExp, false, 15);
  const f5: FirstFiveProps = {
    homeWinProb: roundTo(f5Matrix.homeWin, 4),
    awayWinProb: roundTo(f5Matrix.awayWin, 4),
    tieProb: roundTo(Math.max(0, 1 - roundTo(f5Matrix.homeWin, 4) - roundTo(f5Matrix.awayWin, 4)), 4),
    expectedHomeRuns: f5HomeExp,
    expectedAwayRuns: f5AwayExp,
    expectedTotalRuns: f5TotalExp,
    totalLines: buildLineProbabilities(f5TotalExp, F5_TOTAL_LINES),
  };

  // NRFI / YRFI (1er inning con prima de parte alta del lineup)
  const firstInningExp = roundTo(totalExp * FIRST_INNING_RUN_SHARE, 3);
  const nrfiProb = roundTo(clamp(Math.exp(-firstInningExp), 0.1, 0.9), 4);
  const firstInning: FirstInningProps = {
    nrfiProb,
    yrfiProb: roundTo(1 - nrfiProb, 4),
    expectedFirstInningRuns: firstInningExp,
    source: "modelo",
  };

  const props: GameTeamProps = {
    moneyline: {
      homeWinProb,
      awayWinProb,
      poissonHomeWinProb: roundTo(fullGame.homeWin, 4),
      poissonAwayWinProb: roundTo(1 - roundTo(fullGame.homeWin, 4), 4),
      usedStrengthBlend,
      homeHitRate: homeBase.winHitRate,
      awayHitRate: awayBase.winHitRate,
    },
    runline: {
      homeMinus15Prob: runlineHomeProb,
      awayPlus15Prob: runlineAwayProb,
      awayMinus15Prob,
      homePlus15Prob,
      homeMinus15HitRate: homeBase.coverMinus15HitRate,
      awayMinus15HitRate: awayBase.coverMinus15HitRate,
    },
    recommendedTotal,
    totalLines,
    homeTeamTotalLines,
    awayTeamTotalLines,
    f5,
    firstInning,
  };

  return {
    homeWinProb,
    awayWinProb,
    homeExpectedRuns: hExp,
    awayExpectedRuns: aExp,
    totalExpectedRuns: totalExp,
    runlineHomeProb,
    runlineAwayProb,
    overProb: recLine.overProb,
    underProb: recLine.underProb,
    recommendedTotal,
    props,
  };
}

/**
 * Proyecta props de un bateador con contracción Bayes Empírica y compuesto exacto para 2+ Bases.
 */
export function projectBatterProps(
  batter: BatterSeasonStats,
  teamAbbr: string,
  options: {
    battingOrder?: number;
    isConfirmedLineup?: boolean;
    park: ParkFactor;
    oppPitchingFactor?: number;
    leagueAverages?: LeaguePropAverages;
  }
): BatterPropProjection {
  const league = options.leagueAverages || DEFAULT_LEAGUE_AVERAGES;
  const pa = Math.max(0, batter.plateAppearances);
  const expectedPa =
    options.battingOrder && LINEUP_EXPECTED_PA[options.battingOrder]
      ? LINEUP_EXPECTED_PA[options.battingOrder]
      : 4.0;

  const oppFactor = clamp(options.oppPitchingFactor ?? 1.0, 0.85, 1.15);
  const hitParkFactor = clamp(Math.sqrt(options.park.runFactor), 0.9, 1.12);
  const hrParkFactor = clamp(options.park.hrFactor, 0.8, 1.25);

  const singles = Math.max(0, batter.h - batter.doubles - batter.triples - batter.hr);

  // Contracción hacia media de liga (prior = 40 PA; 80 PA para HR)
  const kPa = 40;
  const kHr = 80;
  const rateH = ((batter.h + league.hitsPerPa * kPa) / (pa + kPa)) * oppFactor * hitParkFactor;
  const rate1B = ((singles + league.singlesPerPa * kPa) / (pa + kPa)) * oppFactor * hitParkFactor;
  const rate2B = ((batter.doubles + league.doublesPerPa * kPa) / (pa + kPa)) * oppFactor * hitParkFactor;
  const rate3B = ((batter.triples + league.triplesPerPa * kPa) / (pa + kPa)) * oppFactor * hitParkFactor;
  const rateHr = ((batter.hr + league.hrPerPa * kHr) / (pa + kHr)) * oppFactor * hrParkFactor;
  const rateR = ((batter.r + league.runsPerPa * kPa) / (pa + kPa)) * oppFactor * hitParkFactor;
  const rateRbi = ((batter.rbi + league.rbiPerPa * kPa) / (pa + kPa)) * oppFactor * hitParkFactor;

  const muH = Math.max(0, rateH * expectedPa);
  const mu1B = Math.max(0, rate1B * expectedPa);
  const mu2B = Math.max(0, rate2B * expectedPa);
  const mu3B = Math.max(0, rate3B * expectedPa);
  const muHr = Math.max(0, rateHr * expectedPa);
  const muR = Math.max(0, rateR * expectedPa);
  const muRbi = Math.max(0, rateRbi * expectedPa);

  const muAllHits = mu1B + mu2B + mu3B + muHr;
  const pTb0 = Math.exp(-muAllHits);
  const pTb1 = mu1B * pTb0;
  const p2PlusTb = clamp(1 - pTb0 - pTb1, 0.01, 0.95);

  const p1PlusHit = clamp(1 - Math.exp(-muH), 0.02, 0.95);
  const p2PlusHits = clamp(Math.min(p1PlusHit, 1 - (1 + muH) * Math.exp(-muH)), 0.005, 0.85);
  const p1PlusRun = clamp(1 - Math.exp(-muR), 0.01, 0.88);
  const p1PlusRbi = clamp(1 - Math.exp(-muRbi), 0.01, 0.85);
  const p1PlusHr = clamp(1 - Math.exp(-muHr), 0.005, 0.55);

  const logs = batter.gameLogs;
  const gamesLogged = logs.length || batter.gamesPlayed;

  const props: BatterPropLine[] = [
    {
      market: "hits",
      label: "1+ Hit",
      threshold: 1,
      probability: roundTo(p1PlusHit, 4),
      expectedValue: roundTo(muH, 2),
      hitRate: makeHitRate(logs.filter((g) => g.h >= 1).length, gamesLogged),
    },
    {
      market: "hits",
      label: "2+ Hits",
      threshold: 2,
      probability: roundTo(p2PlusHits, 4),
      expectedValue: roundTo(muH, 2),
      hitRate: makeHitRate(logs.filter((g) => g.h >= 2).length, gamesLogged),
    },
    {
      market: "total_bases",
      label: "2+ Bases",
      threshold: 2,
      probability: roundTo(p2PlusTb, 4),
      expectedValue: roundTo(mu1B + 2 * mu2B + 3 * mu3B + 4 * muHr, 2),
      hitRate: makeHitRate(logs.filter((g) => g.tb >= 2).length, gamesLogged),
    },
    {
      market: "runs",
      label: "1+ Carrera",
      threshold: 1,
      probability: roundTo(p1PlusRun, 4),
      expectedValue: roundTo(muR, 2),
      hitRate: makeHitRate(logs.filter((g) => g.r >= 1).length, gamesLogged),
    },
    {
      market: "rbi",
      label: "1+ Impulsada",
      threshold: 1,
      probability: roundTo(p1PlusRbi, 4),
      expectedValue: roundTo(muRbi, 2),
      hitRate: makeHitRate(logs.filter((g) => g.rbi >= 1).length, gamesLogged),
    },
    {
      market: "hr",
      label: "1+ Jonrón",
      threshold: 1,
      probability: roundTo(p1PlusHr, 4),
      expectedValue: roundTo(muHr, 2),
      hitRate: makeHitRate(logs.filter((g) => g.hr >= 1).length, gamesLogged),
    },
  ];

  const totalBases = singles + 2 * batter.doubles + 3 * batter.triples + 4 * batter.hr;
  const avg = batter.ab > 0 ? roundTo(batter.h / batter.ab, 3) : 0;
  const obpDenom = batter.ab + batter.bb + batter.hbp + batter.sf;
  const obp = obpDenom > 0 ? roundTo((batter.h + batter.bb + batter.hbp) / obpDenom, 3) : 0;
  const slg = batter.ab > 0 ? roundTo(totalBases / batter.ab, 3) : 0;

  return {
    playerId: batter.playerId,
    playerName: batter.playerName,
    teamId: batter.teamId,
    teamAbbr,
    battingOrder: options.battingOrder,
    isConfirmedLineup: Boolean(options.isConfirmedLineup),
    gamesPlayed: batter.gamesPlayed,
    plateAppearances: pa,
    avg,
    obp,
    slg,
    expectedPa: roundTo(expectedPa, 2),
    props,
  };
}

/**
 * Proyecta props de un lanzador abridor probable (Ponches, Carreras Limpias y Outs).
 */
export function projectStarterProps(params: {
  starterName?: string;
  starterId?: number;
  teamId: number;
  teamAbbr: string;
  stats?: StarterSeasonStats;
  park: ParkFactor;
  oppStrikeoutRate?: number;
  oppOffenseFactor?: number;
  leagueAverages?: LeaguePropAverages;
}): StarterPropProjection {
  const league = params.leagueAverages || DEFAULT_LEAGUE_AVERAGES;
  const s = params.stats;
  const displayName = params.starterName || s?.playerName || "Por confirmar";

  if (!s || s.outs < 6 || s.gamesStarted === 0) {
    return {
      playerId: params.starterId ?? s?.playerId,
      playerName: displayName,
      teamId: params.teamId,
      teamAbbr: params.teamAbbr,
      hasSample: false,
      gamesStarted: s?.gamesStarted ?? 0,
      inningsPitched: s ? roundTo(s.outs / 3, 1) : 0,
      era: null,
      fip: null,
      k9: null,
      bb9: null,
      avgOutsPerStart: null,
      expectedOuts: roundTo(league.starterAvgOuts, 1),
      expectedStrikeouts: roundTo((league.starterK9 * league.starterAvgOuts) / 27, 2),
      expectedEarnedRuns: roundTo((league.starterEr9 * league.starterAvgOuts) / 27, 2),
      strikeoutLines: [],
      earnedRunLines: [],
      outsLines: [],
    };
  }

  const ip = s.outs / 3;
  const era = roundTo((s.er * 9) / ip, 2);
  const fip = computeFIP(
    { hr: s.hr, bb: s.bb, hbp: s.hbp, so: s.so, outs: s.outs },
    DEFAULT_LEAGUE_PITCHING_CONSTANTS.lvbp.cFip
  );
  const k9 = roundTo((s.so * 9) / ip, 2);
  const bb9 = roundTo((s.bb * 9) / ip, 2);
  const avgOutsPerStart = roundTo(s.outs / s.gamesStarted, 1);

  // Contracción de outs esperados hacia 13.5 (4.5 IP), prior = 3 salidas
  const expectedOuts = roundTo(
    clamp((avgOutsPerStart * s.gamesStarted + league.starterAvgOuts * 3) / (s.gamesStarted + 3), 9, 18),
    1
  );

  // Contracción K/9 y ER/9 (prior = 12 IP)
  const priorIp = 12;
  const shrunkK9 = (k9 * ip + league.starterK9 * priorIp) / (ip + priorIp);
  const shrunkEr9 = (era * ip + league.starterEr9 * priorIp) / (ip + priorIp);

  const oppKFactor = clamp(
    (params.oppStrikeoutRate ?? league.strikeoutRatePerPa) / Math.max(0.08, league.strikeoutRatePerPa),
    0.85,
    1.15
  );
  const oppOffFactor = clamp(params.oppOffenseFactor ?? 1.0, 0.8, 1.25);

  const expectedStrikeouts = roundTo(
    clamp(shrunkK9 * (expectedOuts / 27) * oppKFactor, 0.8, 9.5),
    2
  );
  const expectedEarnedRuns = roundTo(
    clamp(shrunkEr9 * (expectedOuts / 27) * oppOffFactor * params.park.runFactor, 0.5, 6.5),
    2
  );

  const logs = s.startLogs;
  const buildStarterLines = (
    market: "strikeouts" | "earned_runs" | "outs",
    lambda: number,
    lines: readonly number[],
    getter: (l: { outs: number; so: number; er: number }) => number
  ): StarterPropLine[] =>
    lines.map((line) => {
      const overProb = roundTo(poissonOverProb(lambda, line), 4);
      const underProb = roundTo(1 - overProb, 4);
      const overHits = logs.filter((l) => getter(l) > line).length;
      const games = logs.length;
      return {
        market,
        line,
        overProb,
        underProb,
        overHitRate: games > 0 ? makeHitRate(overHits, games) : undefined,
        underHitRate: games > 0 ? makeHitRate(games - overHits, games) : undefined,
      };
    });

  return {
    playerId: params.starterId ?? s.playerId,
    playerName: displayName,
    teamId: params.teamId,
    teamAbbr: params.teamAbbr,
    hasSample: true,
    gamesStarted: s.gamesStarted,
    inningsPitched: roundTo(ip, 1),
    era,
    fip,
    k9,
    bb9,
    avgOutsPerStart,
    expectedOuts,
    expectedStrikeouts,
    expectedEarnedRuns,
    strikeoutLines: buildStarterLines("strikeouts", expectedStrikeouts, STARTER_K_LINES, (l) => l.so),
    earnedRunLines: buildStarterLines("earned_runs", expectedEarnedRuns, STARTER_ER_LINES, (l) => l.er),
    outsLines: buildStarterLines("outs", expectedOuts, STARTER_OUTS_LINES, (l) => l.outs),
  };
}

/**
 * Extrae los mejores props destacados de la jornada balanceando categorías.
 */
export function extractTopProps(
  projections: GameProjection[],
  limit = 6
): TopPropHighlight[] {
  if (projections.length === 0 || limit <= 0) return [];

  const candidates: TopPropHighlight[] = [];

  for (const game of projections) {
    const matchupLabel = `${game.awayTeamAbbr} @ ${game.homeTeamAbbr}`;

    // 1. Juego: Ganador (favorito)
    const homeFav = game.model.homeWinProb >= game.model.awayWinProb;
    candidates.push({
      id: `${game.gameId}-ml`,
      gameId: game.gameId,
      matchupLabel,
      category: "juego",
      entityName: homeFav ? game.homeTeamName : game.awayTeamName,
      teamAbbr: homeFav ? game.homeTeamAbbr : game.awayTeamAbbr,
      label: "Victoria del partido",
      probability: homeFav ? game.model.homeWinProb : game.model.awayWinProb,
      hitRate: homeFav ? game.model.props.moneyline.homeHitRate : game.model.props.moneyline.awayHitRate,
      subtitle: `Proy. ${game.model.awayExpectedRuns.toFixed(1)} – ${game.model.homeExpectedRuns.toFixed(1)}`,
    });

    // 2. Juego: Mejor Total (alterno conservador)
    const bestTotal = game.model.props.totalLines
      .map((l) => ({
        line: l.line,
        isOver: l.overProb >= l.underProb,
        prob: Math.max(l.overProb, l.underProb),
        hr: l.overProb >= l.underProb ? l.overHitRate : l.underHitRate,
      }))
      .filter((t) => t.prob >= 0.58 && t.prob <= 0.85)
      .sort((a, b) => b.prob - a.prob)[0];
    if (bestTotal) {
      candidates.push({
        id: `${game.gameId}-tot-${bestTotal.line}`,
        gameId: game.gameId,
        matchupLabel,
        category: "equipo",
        entityName: "Total del partido",
        teamAbbr: game.homeTeamAbbr,
        label: `${bestTotal.isOver ? "Más de" : "Menos de"} ${bestTotal.line} carreras`,
        probability: bestTotal.prob,
        hitRate: bestTotal.hr,
        subtitle: `Total proy.: ${game.model.totalExpectedRuns.toFixed(1)}`,
      });
    }

    // 3. Juego: NRFI si es destacado
    if (game.model.props.firstInning.nrfiProb >= 0.54) {
      candidates.push({
        id: `${game.gameId}-nrfi`,
        gameId: game.gameId,
        matchupLabel,
        category: "juego",
        entityName: "Primer inning",
        teamAbbr: game.awayTeamAbbr,
        label: "Sin carreras en 1er inning",
        probability: game.model.props.firstInning.nrfiProb,
        subtitle: `Esp. 1ro: ${game.model.props.firstInning.expectedFirstInningRuns.toFixed(2)} carreras`,
      });
    }

    // 4. Bateadores: mejor 1+ Hit con muestra mínima
    const allBatters = [...game.batterProps.away, ...game.batterProps.home].filter(
      (b) => b.gamesPlayed >= MIN_GAMES_FOR_TOP_PROP
    );
    const bestBatter = allBatters
      .map((b) => ({
        batter: b,
        prop: b.props.find((p) => p.market === "hits" && p.threshold === 1),
      }))
      .filter((item): item is { batter: BatterPropProjection; prop: BatterPropLine } => Boolean(item.prop))
      .sort((a, b) => b.prop.probability - a.prop.probability)[0];

    if (bestBatter) {
      candidates.push({
        id: `${game.gameId}-bat-${bestBatter.batter.playerId}`,
        gameId: game.gameId,
        matchupLabel,
        category: "bateador",
        entityName: bestBatter.batter.playerName,
        teamAbbr: bestBatter.batter.teamAbbr,
        label: bestBatter.prop.label,
        probability: bestBatter.prop.probability,
        hitRate: bestBatter.prop.hitRate,
        subtitle: `${bestBatter.batter.teamAbbr} · AVG ${bestBatter.batter.avg.toFixed(3).replace(/^0/, "")}`,
      });
    }

    // 5. Abridores: mejor prop de ponches con muestra mínima
    const starters = [game.starterProps.away, game.starterProps.home].filter(
      (st) => st.hasSample && st.gamesStarted >= MIN_GAMES_FOR_TOP_PROP
    );
    const bestStarter = starters
      .flatMap((st) =>
        st.strikeoutLines.map((line) => ({
          starter: st,
          line,
          isOver: line.overProb >= line.underProb,
          prob: Math.max(line.overProb, line.underProb),
        }))
      )
      .filter((x) => x.prob >= 0.58 && x.prob <= 0.88)
      .sort((a, b) => b.prob - a.prob)[0];

    if (bestStarter) {
      candidates.push({
        id: `${game.gameId}-st-${bestStarter.starter.playerName}`,
        gameId: game.gameId,
        matchupLabel,
        category: "abridor",
        entityName: bestStarter.starter.playerName,
        teamAbbr: bestStarter.starter.teamAbbr,
        label: `${bestStarter.isOver ? "Más de" : "Menos de"} ${bestStarter.line.line} ponches`,
        probability: bestStarter.prob,
        hitRate: bestStarter.isOver ? bestStarter.line.overHitRate : bestStarter.line.underHitRate,
        subtitle: `${bestStarter.starter.teamAbbr} · Proy. ${bestStarter.starter.expectedStrikeouts.toFixed(1)} K`,
      });
    }
  }

  // Selección balanceada por categoría primero, luego por mayor probabilidad
  const sorted = candidates.sort((a, b) => b.probability - a.probability);
  const picked: TopPropHighlight[] = [];
  const usedIds = new Set<string>();
  const usedCategories = new Set<string>();

  for (const c of sorted) {
    if (picked.length >= limit) break;
    if (!usedCategories.has(c.category)) {
      picked.push(c);
      usedIds.add(c.id);
      usedCategories.add(c.category);
    }
  }

  for (const c of sorted) {
    if (picked.length >= limit) break;
    if (!usedIds.has(c.id)) {
      picked.push(c);
      usedIds.add(c.id);
    }
  }

  return picked.sort((a, b) => b.probability - a.probability);
}

function diffDaysUtc(targetDateStr: string, refDateStr: string): number {
  const [ty, tm, td] = targetDateStr.split("-").map(Number);
  const [ry, rm, rd] = refDateStr.split("-").map(Number);
  if (!ty || !tm || !td || !ry || !rm || !rd) return 0;
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(ry, rm - 1, rd)) / 86_400_000);
}

/**
 * Constructor puro de cartelera diaria (con fallback defensivo sin dependencias de red).
 */
export function getDailyProjectionCard(
  dateStr: string,
  overrideLeagueGames?: FullCalendarGame[],
  options: {
    season?: number;
    teamBaselines?: Record<number, TeamPropBaseline>;
    leagueAverages?: LeaguePropAverages;
    dataMeta?: DataSourceMeta;
    postseasonGames?: FullCalendarGame[];
  } = {}
): DailyProjectionCard {
  const season = options.season ?? 2026;
  const isPre = isDateBeforeSeason(dateStr);
  const calEvent = getGameForDate(dateStr);

  // Priorizar próximo juego de postemporada de Leones (>= dateStr).
  const upcomingPostseasonCaracas = (options.postseasonGames || [])
    .filter((g) => g.date >= dateStr && (g.homeTeamId === 695 || g.awayTeamId === 695))
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const baseMeta: DataSourceMeta = options.dataMeta ?? {
    season,
    mode: "fallback_baseline",
    gamesAnalyzed: 0,
    parkFactorSource: "static",
    lineupSource: "none",
  };

  let nextScheduledGameSummary: NextScheduledGameSummary | undefined = undefined;
  if (upcomingPostseasonCaracas) {
    const isHome = upcomingPostseasonCaracas.homeTeamId === 695;
    const oppId = isHome
      ? upcomingPostseasonCaracas.awayTeamId
      : upcomingPostseasonCaracas.homeTeamId;
    const oppTeam = getTeam(oppId);
    nextScheduledGameSummary = {
      date: upcomingPostseasonCaracas.date,
      opponentId: oppId,
      opponentName: oppTeam.name,
      opponentAbbr: oppTeam.abbreviation,
      opponentLogo: oppTeam.logoUrl,
      isHome,
      stadiumName: upcomingPostseasonCaracas.stadium,
      timeDisplay: upcomingPostseasonCaracas.time || "Por definir",
      transmission: upcomingPostseasonCaracas.seriesLabel || "",
      daysUntil: Math.max(0, diffDaysUtc(upcomingPostseasonCaracas.date, dateStr)),
    };
  } else {
    const nextRegular = getNextScheduledGame(dateStr);
    // Nunca mostrar un juego del pasado (getNextScheduledGame cae a events[0] cuando termina la ronda regular).
    if (nextRegular && nextRegular.date >= dateStr) {
      nextScheduledGameSummary = {
        date: nextRegular.date,
        opponentId: nextRegular.opponentId,
        opponentName: nextRegular.opponentName,
        opponentAbbr: nextRegular.opponentAbbr,
        opponentLogo: nextRegular.opponentLogo,
        isHome: nextRegular.isHome,
        stadiumName: nextRegular.stadiumName,
        timeDisplay: nextRegular.timeDisplay,
        transmission: nextRegular.transmission,
        daysUntil: Math.max(0, getDaysUntilGame(nextRegular.date, dateStr)),
      };
    }
  }

  if (isPre) {
    return {
      date: dateStr,
      season,
      totalGames: 0,
      projections: [],
      topProps: [],
      dataMeta: baseMeta,
      isCalendarScheduled: false,
      isRestDay: false,
      isPreSeason: true,
      statusMessage:
        "La temporada regular 2026-2027 de la LVBP inicia oficialmente el lunes 12 de octubre de 2026 con el juego inaugural La Guaira en Magallanes (7:00 PM). No existen encuentros oficiales antes de esta fecha.",
      nextScheduledGame: nextScheduledGameSummary,
    };
  }

  const leagueGames = overrideLeagueGames ?? getFullCalendarGamesForDate(dateStr);
  if (leagueGames.length === 0) {
    return {
      date: dateStr,
      season,
      totalGames: 0,
      projections: [],
      topProps: [],
      dataMeta: baseMeta,
      isCalendarScheduled: false,
      isRestDay: true,
      isPreSeason: false,
      statusMessage:
        "Día de descanso oficial en el calendario de la LVBP. No hay encuentros programados en toda la liga para esta jornada.",
      nextScheduledGame: nextScheduledGameSummary,
    };
  }

  const projections: GameProjection[] = leagueGames.map((g) => {
    const homeTeam = getTeam(g.homeTeamId);
    const awayTeam = getTeam(g.awayTeamId);
    const park = resolveParkFactor(g.stadium);

    return {
      gameId: g.gameId,
      gameDate: dateStr,
      gameTime: g.time,
      isToday: true,
      status: "scheduled",
      isOfficialCalendarGame: true,
      phaseLabel: g.seriesLabel,
      isIfNecessary: g.isIfNecessary,
      seriesNote: g.seriesNote,
      homeTeamId: g.homeTeamId,
      homeTeamName: homeTeam.name,
      homeTeamAbbr: homeTeam.abbreviation,
      homeTeamLogo: homeTeam.logoUrl,
      awayTeamId: g.awayTeamId,
      awayTeamName: awayTeam.name,
      awayTeamAbbr: awayTeam.abbreviation,
      awayTeamLogo: awayTeam.logoUrl,
      stadium: g.stadium,
      city: g.city,
      parkFactor: park,
      homeLineupSource: "none",
      awayLineupSource: "none",
      model: projectMatchup(g.homeTeamId, g.awayTeamId, park, {
        teamBaselines: options.teamBaselines,
        leagueAverages: options.leagueAverages,
      }),
      batterProps: { away: [], home: [] },
      starterProps: {
        away: projectStarterProps({
          teamId: g.awayTeamId,
          teamAbbr: awayTeam.abbreviation,
          park,
          leagueAverages: options.leagueAverages,
        }),
        home: projectStarterProps({
          teamId: g.homeTeamId,
          teamAbbr: homeTeam.abbreviation,
          park,
          leagueAverages: options.leagueAverages,
        }),
      },
    };
  });

  return {
    date: dateStr,
    season,
    totalGames: projections.length,
    projections,
    topProps: extractTopProps(projections, 6),
    dataMeta: baseMeta,
    isCalendarScheduled: true,
    calendarEventSummary: calEvent?.summary,
    isRestDay: false,
    isPreSeason: false,
    nextScheduledGame: nextScheduledGameSummary,
  };
}
