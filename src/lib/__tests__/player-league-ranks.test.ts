import assert from "node:assert/strict";
import { BattingStats, PitchingStats } from "../../types/sports";
import {
  computeBatterLeagueRanks,
  computeCompetitionRank,
  computePitcherLeagueRanks,
} from "../player-league-ranks";

function makeBatter(
  overrides: Partial<BattingStats> & { playerId: number; playerName: string }
): BattingStats {
  const ab = overrides.atBats ?? 120;
  const h = overrides.hits ?? 36;
  const bb = overrides.walks ?? 12;
  const avg = overrides.avg ?? Number((h / Math.max(1, ab)).toFixed(3));
  const obp = overrides.obp ?? Number(((h + bb) / Math.max(1, ab + bb)).toFixed(3));
  const slg = overrides.slg ?? 0.45;
  const ops = overrides.ops ?? Number((obp + slg).toFixed(3));
  return {
    playerId: overrides.playerId,
    playerName: overrides.playerName,
    playerAvatar: `/assets/players/${overrides.playerId}.png`,
    teamId: overrides.teamId ?? 695,
    teamName: overrides.teamName ?? "Leones del Caracas",
    teamAbbr: overrides.teamAbbr ?? "CAR",
    teamLogo: `/logos/${overrides.teamId ?? 695}.png`,
    games: overrides.games ?? 35,
    atBats: ab,
    plateAppearances: overrides.plateAppearances ?? ab + bb,
    runs: overrides.runs ?? 18,
    hits: h,
    doubles: overrides.doubles ?? 6,
    triples: overrides.triples ?? 1,
    homeRuns: overrides.homeRuns ?? 4,
    rbi: overrides.rbi ?? 16,
    walks: bb,
    strikeouts: overrides.strikeouts ?? 20,
    stolenBases: overrides.stolenBases ?? 2,
    caughtStealing: overrides.caughtStealing ?? 1,
    avg,
    obp,
    slg,
    ops,
    iso: overrides.iso ?? Math.max(0, slg - avg),
    babip: overrides.babip ?? 0.3,
  };
}

function makePitcher(
  overrides: Partial<PitchingStats> & { playerId: number; playerName: string }
): PitchingStats {
  const ip = overrides.inningsPitched ?? 40;
  return {
    playerId: overrides.playerId,
    playerName: overrides.playerName,
    playerAvatar: `/assets/players/${overrides.playerId}.png`,
    teamId: overrides.teamId ?? 695,
    teamName: overrides.teamName ?? "Leones del Caracas",
    teamAbbr: overrides.teamAbbr ?? "CAR",
    teamLogo: `/logos/${overrides.teamId ?? 695}.png`,
    games: overrides.games ?? 12,
    gamesStarted: overrides.gamesStarted ?? 8,
    inningsPitched: ip,
    inningsDisplay: overrides.inningsDisplay ?? `${Math.floor(ip)}.0`,
    hits: overrides.hits ?? 38,
    runs: overrides.runs ?? 16,
    earnedRuns: overrides.earnedRuns ?? 15,
    walks: overrides.walks ?? 12,
    strikeouts: overrides.strikeouts ?? 35,
    homeRuns: overrides.homeRuns ?? 3,
    era: overrides.era ?? 3.38,
    whip: overrides.whip ?? 1.25,
    kPer9: overrides.kPer9 ?? 7.9,
    bbPer9: overrides.bbPer9 ?? 2.7,
    kToBb: overrides.kToBb ?? 2.92,
  };
}

// 1. Empates con ranking de competencia (1, 1, 3) y sanitización de NaN/Infinity
{
  const tiedHigh = computeCompetitionRank(0.95, [0.95, 0.95, 0.85, 0.7]);
  assert.deepEqual(tiedHigh, { rank: 1, total: 4 });

  const afterTie = computeCompetitionRank(0.85, [0.95, 0.95, 0.85, 0.7]);
  assert.deepEqual(afterTie, { rank: 3, total: 4 });

  // lowerIsBetter (ERA/WHIP)
  const eraTie = computeCompetitionRank(2.1, [2.1, 2.1, 3.0, 4.2], { lowerIsBetter: true });
  assert.deepEqual(eraTie, { rank: 1, total: 4 });
  const eraThird = computeCompetitionRank(3.0, [2.1, 2.1, 3.0, 4.2], { lowerIsBetter: true });
  assert.deepEqual(eraThird, { rank: 3, total: 4 });

  // Sanitización de valores no finitos
  assert.deepEqual(computeCompetitionRank(Number.NaN, [1, 2, 3]), { rank: null, total: 0 });
  assert.deepEqual(
    computeCompetitionRank(2, [1, Number.NaN, Number.POSITIVE_INFINITY, null, 2, 3]),
    { rank: 2, total: 3 }
  );
}

// 2. Bateadores: rankings calificados, empates y fallback cuando no califica
{
  const batters: BattingStats[] = [
    makeBatter({
      playerId: 1,
      playerName: "Líder OPS",
      plateAppearances: 180,
      avg: 0.35,
      ops: 1.02,
      homeRuns: 10,
      rbi: 32,
    }),
    makeBatter({
      playerId: 2,
      playerName: "Empatado HR",
      plateAppearances: 170,
      avg: 0.31,
      ops: 0.91,
      homeRuns: 10,
      rbi: 28,
    }),
    makeBatter({
      playerId: 3,
      playerName: "Tercero",
      plateAppearances: 165,
      avg: 0.28,
      ops: 0.8,
      homeRuns: 6,
      rbi: 20,
    }),
    // Jugador no calificado (pocos PA)
    makeBatter({
      playerId: 4,
      playerName: "Novato",
      plateAppearances: 20,
      avg: 0.4,
      ops: 1.15,
      homeRuns: 1,
      rbi: 3,
    }),
  ];

  const r1 = computeBatterLeagueRanks(1, batters, { maxGames: 45, minPoolSize: 3 });
  assert.equal(r1.byKey.avg.rank, 1);
  assert.equal(r1.byKey.avg.total, 3, "AVG calificado no debe incluir al novato con 20 PA");
  assert.equal(r1.byKey.avg.isQualifiedPool, true);
  assert.equal(r1.byKey.ops.rank, 1);
  assert.equal(r1.byKey.homeRuns.rank, 1, "Empate en HR debe dar #1");
  assert.equal(r1.byKey.homeRuns.total, 4, "HR cuenta a los 4 bateadores activos");
  assert.equal(r1.byKey.rbi.rank, 1);

  const r3 = computeBatterLeagueRanks(3, batters, { maxGames: 45, minPoolSize: 3 });
  assert.equal(r3.byKey.homeRuns.rank, 3, "Tras empate 1-1 en HR, el siguiente es #3");

  // Fallback limpio para jugador no calificado
  const r4 = computeBatterLeagueRanks(4, batters, { maxGames: 45, minPoolSize: 3 });
  assert.equal(r4.byKey.avg.isQualifiedPool, false);
  assert.equal(r4.byKey.avg.isFallback, true);
  assert.equal(r4.byKey.avg.rank, 1);
  assert.equal(r4.byKey.avg.total, 4);

  // Jugador ausente o lista vacía
  assert.equal(computeBatterLeagueRanks(999, batters).items.length, 0);
  assert.equal(computeBatterLeagueRanks(1, []).items.length, 0);
}

// 3. Lanzadores: ERA/WHIP invertidos, SO/IP descendentes y formato inningsDisplay
{
  const pitchers: PitchingStats[] = [
    makePitcher({
      playerId: 10,
      playerName: "As",
      inningsPitched: 52.2,
      inningsDisplay: "52.2",
      era: 1.88,
      whip: 0.92,
      strikeouts: 60,
    }),
    makePitcher({
      playerId: 11,
      playerName: "Segundo",
      inningsPitched: 48.0,
      inningsDisplay: "48.0",
      era: 2.81,
      whip: 1.15,
      strikeouts: 45,
    }),
    makePitcher({
      playerId: 12,
      playerName: "Tercero",
      inningsPitched: 45.0,
      inningsDisplay: "45.0",
      era: 4.2,
      whip: 1.4,
      strikeouts: 30,
    }),
    makePitcher({
      playerId: 13,
      playerName: "Relevista Corto",
      inningsPitched: 3.1,
      inningsDisplay: "3.1",
      era: 0.0,
      whip: 0.6,
      strikeouts: 6,
    }),
  ];

  const p10 = computePitcherLeagueRanks(10, pitchers, { maxGames: 45, minPoolSize: 3 });
  assert.equal(p10.byKey.era.rank, 1, "As calificado debe ser #1 ERA excluyendo relevista corto");
  assert.equal(p10.byKey.era.total, 3);
  assert.equal(p10.byKey.whip.rank, 1);
  assert.equal(p10.byKey.strikeouts.rank, 1);
  assert.equal(p10.byKey.strikeouts.total, 4);
  assert.equal(p10.byKey.inningsPitched.rank, 1);
  assert.equal(p10.byKey.inningsPitched.formattedValue, "52.2");

  const p13 = computePitcherLeagueRanks(13, pitchers, { maxGames: 45, minPoolSize: 3 });
  assert.equal(p13.byKey.era.isFallback, true);
  assert.equal(p13.byKey.era.rank, 1);
  assert.equal(p13.byKey.era.total, 4);
  assert.equal(p13.byKey.inningsPitched.rank, 4);
}

console.log("player-league-ranks.test.ts: ALL PASSED");
