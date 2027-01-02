import assert from "node:assert/strict";
import {
  computeHeatIntensity,
  computeHotStreakView,
  defaultMinSample,
  filterSpanGames,
  getMetricDef,
} from "../hot-streak-engine";
import { computeCanonicalWrcPlus, LVBP_WOBA_WEIGHTS } from "../woba-constants";
import { computeFIP, computeGSv2, outsToIp } from "../pitching-constants";
import type { HotStreakDataset, HotStreakGameEntry } from "@/types/hot-streak";

function makeGames(count: number): HotStreakGameEntry[] {
  const games: HotStreakGameEntry[] = [];
  for (let i = 1; i <= count; i++) {
    const day = String(i).padStart(2, "0");
    games.push({
      gameId: 1000 + i,
      date: `2026-10-${day}`,
      rivalId: 696,
      rivalAbbr: "MAG",
      rivalName: "Navegantes del Magallanes",
      rivalLogo: "",
      isHome: i % 2 === 1,
      teamScore: i % 2 === 1 ? 6 : 2,
      rivalScore: i % 2 === 1 ? 3 : 5,
      won: i % 2 === 1,
      venue: "Estadio Monumental",
      parkFactor: i === 1 ? 1.05 : 0.98,
    });
  }
  return games;
}

function buildSampleDataset(games: HotStreakGameEntry[]): HotStreakDataset {
  const batterA: Record<number, {
    gameId: number; ab: number; r: number; h: number; doubles: number;
    triples: number; hr: number; rbi: number; bb: number; so: number;
    hbp: number; sf: number; sh: number; sb: number; cs: number;
  }> = {};
  const batterB: typeof batterA = {};
  const batterC: typeof batterA = {};

  const pitcherA: Record<number, {
    gameId: number; outs: number; ipString: string; h: number; r: number;
    er: number; bb: number; so: number; hr: number; hbp: number; isStarter?: boolean;
  }> = {};
  const pitcherB: typeof pitcherA = {};

  for (const g of games) {
    // Batter A: caliente en victorias, frío en derrotas (termómetro + carrying)
    batterA[g.gameId] = g.won
      ? { gameId: g.gameId, ab: 4, r: 2, h: 3, doubles: 1, triples: 0, hr: 1, rbi: 3, bb: 1, so: 0, hbp: 0, sf: 0, sh: 0, sb: 0, cs: 0 }
      : { gameId: g.gameId, ab: 4, r: 0, h: 0, doubles: 0, triples: 0, hr: 0, rbi: 0, bb: 0, so: 3, hbp: 0, sf: 0, sh: 0, sb: 0, cs: 0 };

    // Batter B: muy consistente (metrónomo)
    batterB[g.gameId] = {
      gameId: g.gameId, ab: 4, r: 1, h: 1, doubles: 0, triples: 0, hr: 0, rbi: 0, bb: 1, so: 1, hbp: 0, sf: 0, sh: 0, sb: 0, cs: 0,
    };

    // Batter C: muestra mínima (1 PA) para validar umbral minSample
    if (g.gameId === games[0].gameId) {
      batterC[g.gameId] = {
        gameId: g.gameId, ab: 1, r: 1, h: 1, doubles: 0, triples: 0, hr: 1, rbi: 2, bb: 0, so: 0, hbp: 0, sf: 0, sh: 0, sb: 0, cs: 0,
      };
    }

    // Pitcher A: outs enteros (2 outs = 0.2 IP; 5 outs = 1.2 IP -> suma 7 outs = 2.1 IP)
    pitcherA[g.gameId] = g.won
      ? { gameId: g.gameId, outs: 15, ipString: "5.0", h: 3, r: 1, er: 1, bb: 1, so: 6, hr: 0, hbp: 0, isStarter: true }
      : { gameId: g.gameId, outs: 9, ipString: "3.0", h: 6, r: 5, er: 4, bb: 3, so: 1, hr: 2, hbp: 1, isStarter: true };

    pitcherB[g.gameId] = {
      gameId: g.gameId, outs: 4, ipString: "1.1", h: 1, r: 0, er: 0, bb: 0, so: 2, hr: 0, hbp: 0, isStarter: false,
    };
  }

  return {
    teamId: 695,
    teamName: "Leones del Caracas",
    teamAbbr: "CAR",
    teamLogo: "",
    season: 2026,
    phase: "regular",
    availablePhases: ["regular"],
    games,
    batters: [
      { playerId: 101, playerName: "Bateador A", playerPhoto: "", gamesById: batterA },
      { playerId: 102, playerName: "Bateador B", playerPhoto: "", gamesById: batterB },
      { playerId: 103, playerName: "Bateador Corto", playerPhoto: "", gamesById: batterC },
    ],
    pitchers: [
      { playerId: 201, playerName: "Abridor A", playerPhoto: "", gamesById: pitcherA },
      { playerId: 202, playerName: "Relevista B", playerPhoto: "", gamesById: pitcherB },
    ],
    leagueEnv: {
      lgWoba: 0.325,
      lgRunsPerPa: 0.125,
      lgEra: 4.85,
      cFip: 3.45,
    },
    updatedAt: "2026-10-12T00:00:00.000Z",
  };
}

// 1. Verificar wOBA y wRC+ exactos contra computeCanonicalWrcPlus
{
  const games = makeGames(1);
  const ds = buildSampleDataset(games);
  const view = computeHotStreakView(ds, {
    mode: "batting",
    metricId: "wrc_plus",
    spanPreset: "full_phase",
    rosterMode: "all",
  });
  const rowA = view.rows.find((r) => r.playerId === 101);
  assert.ok(rowA, "Debe existir Bateador A");
  // En juego 1 (won): 1B=1, 2B=1, 3B=0, HR=1, BB=1, HBP=0, SF=0, AB=4 -> wobaDen=5
  const expectedWobaNum =
    LVBP_WOBA_WEIGHTS.bb * 1 +
    LVBP_WOBA_WEIGHTS.single * 1 +
    LVBP_WOBA_WEIGHTS.double * 1 +
    LVBP_WOBA_WEIGHTS.hr * 1;
  const expectedWoba = expectedWobaNum / 5;
  const expectedWrcPlus = computeCanonicalWrcPlus({
    wobaRaw: expectedWoba,
    lgWoba: ds.leagueEnv.lgWoba,
    lgRunsPerPa: ds.leagueEnv.lgRunsPerPa,
    parkFactor: games[0].parkFactor,
  });
  assert.equal(rowA.summaryValue, expectedWrcPlus, "wRC+ debe coincidir exactamente con computeCanonicalWrcPlus");
  const wrcZeroWoba = computeCanonicalWrcPlus({
    wobaRaw: 0,
    lgWoba: ds.leagueEnv.lgWoba,
    lgRunsPerPa: ds.leagueEnv.lgRunsPerPa,
    parkFactor: 1,
  });
  assert.ok(wrcZeroWoba < 0, "wRC+ debe permitir valores negativos cuando wOBA es .000");
}

// 2. Verificar pitcheo con outs enteros (FIP, ERA, WHIP, GSv2)
{
  const games = makeGames(2);
  const ds = buildSampleDataset(games);
  const fipView = computeHotStreakView(ds, {
    mode: "pitching",
    metricId: "fip",
    spanPreset: "full_phase",
    rosterMode: "all",
  });
  const pA = fipView.rows.find((r) => r.playerId === 201);
  assert.ok(pA);
  // Game 1 (won): 15 outs, 0 HR, 1 BB, 0 HBP, 6 SO
  // Game 2 (lost): 9 outs, 2 HR, 3 BB, 1 HBP, 1 SO
  // Total: 24 outs (8.0 IP), 2 HR, 4 BB, 1 HBP, 7 SO, 5 ER, 9 H
  assert.equal(pA.totalSample, 24);
  assert.equal(pA.totalSampleLabel, "8.0 IP");
  const expectedFip = computeFIP({ hr: 2, bb: 4, hbp: 1, so: 7, outs: 24 }, ds.leagueEnv.cFip);
  assert.equal(pA.summaryValue, expectedFip, "FIP debe calcularse desde outs enteros");

  const pB = fipView.rows.find((r) => r.playerId === 202);
  assert.ok(pB);
  // 4 + 4 = 8 outs -> "2.2 IP" (nunca "2.2" + float drift)
  assert.equal(pB.totalSample, 8);
  assert.equal(pB.totalSampleLabel, outsToIp(8) + " IP");

  const gsv2View = computeHotStreakView(ds, {
    mode: "pitching",
    metricId: "gsv2",
    spanPreset: "full_phase",
    rosterMode: "all",
  });
  const gA = gsv2View.rows.find((r) => r.playerId === 201);
  assert.ok(gA);
  const expectedGs1 = computeGSv2({ outs: 15, so: 6, bb: 1, h: 3, er: 1, hr: 0 });
  const expectedGs2 = computeGSv2({ outs: 9, so: 1, bb: 3, h: 6, er: 4, hr: 2 });
  assert.equal(gA.cells[0].value, expectedGs1);
  assert.equal(gA.cells[1].value, expectedGs2);
  assert.equal(gA.summaryValue, (expectedGs1 + expectedGs2) / 2);
}

// 3. Verificar métricas invertidas (higherIsBetter = false)
{
  const env = { lgWoba: 0.325, lgRunsPerPa: 0.125, lgEra: 4.85, cFip: 3.45 };
  const batK = getMetricDef("batting", "k_pct");
  assert.equal(batK.higherIsBetter, false);
  assert.ok(computeHeatIntensity(5, batK, env) > 0, "K% bajo debe ser caliente");
  assert.ok(computeHeatIntensity(35, batK, env) < 0, "K% alto debe ser frío");

  for (const id of ["fip", "era", "whip", "bb_pct", "er"] as const) {
    const def = getMetricDef("pitching", id);
    assert.equal(def.higherIsBetter, false, `${id} en pitcheo debe ser invertida`);
  }
}

// 4. Verificar 4 premios de contexto, minSample y caso 0 derrotas
{
  const games = makeGames(10);
  const ds = buildSampleDataset(games);
  const view = computeHotStreakView(ds, {
    mode: "batting",
    metricId: "wrc_plus",
    spanPreset: "last_10",
    rosterMode: "all",
  });

  assert.equal(view.defaultMinSampleUsed, defaultMinSample("batting", 10));
  assert.equal(view.awards.carrying?.playerId, 101, "Bateador A carga en victorias");
  assert.equal(view.awards.weakLink?.playerId, 101, "Bateador A cae en derrotas");
  assert.equal(view.awards.thermometer?.playerId, 101, "Bateador A tiene mayor delta V-D");
  assert.equal(view.awards.metronome?.playerId, 102, "Bateador B es el metrónomo");
  assert.notEqual(view.awards.carrying?.playerId, 103, "Bateador Corto debe excluirse por minSample");

  // Con 0 derrotas, weakLink y thermometer deben ser null
  const onlyWins = games.filter((g) => g.won);
  const dsNoLosses: HotStreakDataset = { ...ds, games: onlyWins };
  const viewNoLosses = computeHotStreakView(dsNoLosses, {
    mode: "batting",
    metricId: "wrc_plus",
    spanPreset: "full_phase",
    rosterMode: "all",
  });
  assert.equal(viewNoLosses.losses, 0);
  assert.equal(viewNoLosses.awards.weakLink, null);
  assert.equal(viewNoLosses.awards.thermometer, null);
  assert.ok(viewNoLosses.awards.carrying !== null);
}

// 5. Verificar rolling windows 5 / 7 / 10 y custom date range
{
  const games = makeGames(12);
  const ds = buildSampleDataset(games);

  const custom = filterSpanGames(games, "custom", {
    from: "2026-10-04",
    to: "2026-10-08",
  });
  assert.equal(custom.length, 5);
  assert.equal(custom[0].date, "2026-10-04");
  assert.equal(custom[4].date, "2026-10-08");

  for (const rw of [5, 7, 10] as const) {
    const view = computeHotStreakView(ds, {
      mode: "batting",
      metricId: "ops",
      spanPreset: "last_7",
      rosterMode: "top9",
      rollingWindow: rw,
    });
    assert.equal(view.rollingWindow, rw);
    assert.equal(view.rollingSeries[0].isTeam, true);
    assert.equal(view.rollingSeries[0].points.length, 7);
    // El último juego de last_7 (juego 12) tiene suficientes juegos previos para ventana completa
    assert.equal(view.rollingSeries[0].points[6].windowGamesUsed, rw);
  }
}

console.log("PASS: hot-streak-engine.test.ts (5 bloques verificados)");
