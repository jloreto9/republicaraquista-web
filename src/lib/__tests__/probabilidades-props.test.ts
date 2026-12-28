import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import {
  extractTopProps,
  getDailyProjectionCard,
  LVBP_PARK_FACTORS,
  projectBatterProps,
  projectMatchup,
  projectStarterProps,
} from "@/lib/probabilidades-engine";
import { APP_ROUTE_CATALOG } from "@/lib/nav-assistant-catalog";
import type {
  BatterSeasonStats,
  StarterSeasonStats,
  TeamPropBaseline,
} from "@/types/probabilidades";

const park = LVBP_PARK_FACTORS["Estadio Monumental Simón Bolívar"];

test("conserva probabilidades sin NaN ni Infinity en juego, F5, totales y 1er inning", () => {
  const model = projectMatchup(695, 696, park);

  assert.ok(Number.isFinite(model.homeWinProb));
  assert.ok(Number.isFinite(model.awayWinProb));
  assert.ok(Math.abs(model.homeWinProb + model.awayWinProb - 1) < 1e-3);

  assert.ok(Math.abs(model.runlineHomeProb + model.runlineAwayProb - 1) < 1e-3);
  assert.ok(Math.abs(model.overProb + model.underProb - 1) < 1e-3);

  const f5Sum =
    model.props.f5.homeWinProb + model.props.f5.awayWinProb + model.props.f5.tieProb;
  assert.ok(Math.abs(f5Sum - 1) < 1e-3);

  const fiSum = model.props.firstInning.nrfiProb + model.props.firstInning.yrfiProb;
  assert.ok(Math.abs(fiSum - 1) < 1e-3);
});

test("mantiene monotonicidad en totales alternos, totales por equipo y props de abridor", () => {
  const model = projectMatchup(693, 695, park);

  for (let i = 1; i < model.props.totalLines.length; i++) {
    assert.ok(
      model.props.totalLines[i - 1].overProb >= model.props.totalLines[i].overProb,
      "Over total debe decrecer al subir la línea"
    );
  }
  for (let i = 1; i < model.props.homeTeamTotalLines.length; i++) {
    assert.ok(
      model.props.homeTeamTotalLines[i - 1].overProb >= model.props.homeTeamTotalLines[i].overProb
    );
  }

  const starterStats: StarterSeasonStats = {
    playerId: 101,
    playerName: "Abridor Prueba",
    teamId: 695,
    gamesStarted: 5,
    outs: 75, // 25 IP
    er: 9,
    h: 22,
    bb: 7,
    hbp: 1,
    so: 24,
    hr: 2,
    startLogs: [
      { gameId: 1, outs: 15, so: 5, er: 2 },
      { gameId: 2, outs: 15, so: 6, er: 1 },
      { gameId: 3, outs: 15, so: 4, er: 2 },
      { gameId: 4, outs: 15, so: 5, er: 2 },
      { gameId: 5, outs: 15, so: 4, er: 2 },
    ],
  };

  const st = projectStarterProps({
    starterName: starterStats.playerName,
    starterId: starterStats.playerId,
    teamId: 695,
    teamAbbr: "CAR",
    stats: starterStats,
    park,
  });

  assert.equal(st.hasSample, true);
  for (let i = 1; i < st.strikeoutLines.length; i++) {
    assert.ok(st.strikeoutLines[i - 1].overProb >= st.strikeoutLines[i].overProb);
  }
  for (let i = 1; i < st.outsLines.length; i++) {
    assert.ok(st.outsLines[i - 1].overProb >= st.outsLines[i].overProb);
  }
});

test("bateador: 1+ Hit >= 2+ Hits, TB compuesto exacto y contracción en muestra pequeña", () => {
  const smallSample: BatterSeasonStats = {
    playerId: 1,
    playerName: "Novato Caliente",
    teamId: 695,
    gamesPlayed: 1,
    plateAppearances: 2,
    ab: 2,
    h: 2,
    doubles: 1,
    triples: 0,
    hr: 0,
    r: 1,
    rbi: 1,
    bb: 0,
    hbp: 0,
    sf: 0,
    gameLogs: [{ gameId: 1, h: 2, tb: 3, r: 1, rbi: 1, hr: 0, pa: 2 }],
  };

  const proj = projectBatterProps(smallSample, "CAR", {
    battingOrder: 3,
    isConfirmedLineup: true,
    park,
  });

  const p1Hit = proj.props.find((p) => p.market === "hits" && p.threshold === 1)!;
  const p2Hit = proj.props.find((p) => p.market === "hits" && p.threshold === 2)!;
  const p2Tb = proj.props.find((p) => p.market === "total_bases" && p.threshold === 2)!;
  const pHr = proj.props.find((p) => p.market === "hr" && p.threshold === 1)!;

  assert.ok(p1Hit.probability < 0.9, "Bayes Empírico debe frenar extremos en muestras pequeñas");
  assert.ok(p1Hit.probability >= p2Hit.probability);
  assert.ok(p2Tb.probability >= pHr.probability);
  assert.ok(p2Tb.probability <= p1Hit.probability + 1e-6);
  assert.equal(p1Hit.hitRate.hits, 1);
  assert.equal(p1Hit.hitRate.games, 1);
});

test("abridor dominante reduce carreras esperadas y mejora probabilidad de victoria y F5", () => {
  const ace: StarterSeasonStats = {
    playerId: 201,
    playerName: "As",
    teamId: 695,
    gamesStarted: 6,
    outs: 108, // 36 IP
    er: 8,
    h: 24,
    bb: 6,
    hbp: 1,
    so: 44,
    hr: 1,
    startLogs: [],
  };
  const weak: StarterSeasonStats = {
    playerId: 202,
    playerName: "Débil",
    teamId: 695,
    gamesStarted: 6,
    outs: 72, // 24 IP
    er: 22,
    h: 36,
    bb: 14,
    hbp: 2,
    so: 10,
    hr: 6,
    startLogs: [],
  };

  const withAce = projectMatchup(695, 696, park, { homeStarter: ace });
  const withWeak = projectMatchup(695, 696, park, { homeStarter: weak });

  assert.ok(withAce.awayExpectedRuns < withWeak.awayExpectedRuns);
  assert.ok(withAce.homeWinProb > withWeak.homeWinProb);
  assert.ok(withAce.props.f5.homeWinProb > withWeak.props.f5.homeWinProb);
});

test("mezcla híbrida interna 88/12 altera solo victoria sin tocar carreras, F5 ni NRFI", () => {
  const baseTeams: Record<number, TeamPropBaseline> = {
    695: {
      teamId: 695,
      gamesPlayed: 20,
      runsPerGame: 5.2,
      runsAllowedPerGame: 5.2,
      bullpenFip: 4.35,
      strikeoutRatePerPa: 0.195,
      internalStrengthRating: null,
    },
    696: {
      teamId: 696,
      gamesPlayed: 20,
      runsPerGame: 5.2,
      runsAllowedPerGame: 5.2,
      bullpenFip: 4.35,
      strikeoutRatePerPa: 0.195,
      internalStrengthRating: null,
    },
  };

  const pure = projectMatchup(695, 696, park, { teamBaselines: baseTeams });
  assert.equal(pure.props.moneyline.usedStrengthBlend, false);

  const blendedTeams: Record<number, TeamPropBaseline> = {
    695: { ...baseTeams[695], internalStrengthRating: 1620 },
    696: { ...baseTeams[696], internalStrengthRating: 1420 },
  };
  const blended = projectMatchup(695, 696, park, { teamBaselines: blendedTeams });

  assert.equal(blended.props.moneyline.usedStrengthBlend, true);
  assert.ok(blended.homeWinProb > pure.homeWinProb);
  assert.equal(blended.totalExpectedRuns, pure.totalExpectedRuns);
  assert.equal(blended.props.f5.homeWinProb, pure.props.f5.homeWinProb);
  assert.equal(blended.props.firstInning.nrfiProb, pure.props.firstInning.nrfiProb);
});

test("extractTopProps respeta límite, orden descendente y filtro de muestra mínima", () => {
  const card = getDailyProjectionCard("2026-10-13");
  assert.ok(card.projections.length > 0);

  // Inyectar bateador de muestra pequeña (1 juego) que no debe aparecer en Top Props
  card.projections[0].batterProps.away.push({
    playerId: 999999,
    playerName: "Muestra Mínima",
    teamId: card.projections[0].awayTeamId,
    teamAbbr: card.projections[0].awayTeamAbbr,
    isConfirmedLineup: false,
    gamesPlayed: 1,
    plateAppearances: 4,
    avg: 1,
    obp: 1,
    slg: 2,
    expectedPa: 4,
    props: [
      {
        market: "hits",
        label: "1+ Hit",
        threshold: 1,
        probability: 0.99,
        expectedValue: 3,
        hitRate: { hits: 1, games: 1, pct: 1 },
      },
    ],
  });

  const top = extractTopProps(card.projections, 6);
  assert.ok(top.length <= 6 && top.length > 0);
  assert.ok(!top.some((t) => t.entityName === "Muestra Mínima"));
  for (let i = 1; i < top.length; i++) {
    assert.ok(top[i - 1].probability >= top[i].probability);
  }
});

test("guardrail de limpieza: cero cuotas, odds, tipster ni ELO en UI y catálogo", () => {
  const route = APP_ROUTE_CATALOG.find((r) => r.id === "probabilidades");
  assert.ok(route);
  assert.equal(route.title, "Probabilidades y Props");
  assert.ok(!route.keywords.includes("cuotas"));
  assert.ok(!route.keywords.includes("odds"));
  assert.ok(!route.keywords.includes("tipster"));

  const filesToScan = [
    "src/app/probabilidades/page.tsx",
    "src/components/probabilidades/top-props-banner.tsx",
    "src/components/probabilidades/game-probability-card.tsx",
    "src/components/probabilidades/probabilidades-view.tsx",
    "src/components/probabilidades/free-simulator-modal.tsx",
    "src/components/probabilidades/export-card-modal.tsx",
    "src/lib/probabilidades-card-canvas.ts",
  ];

  for (const rel of filesToScan) {
    const content = fs.readFileSync(path.join(process.cwd(), rel), "utf-8");
    assert.ok(!/\bELO\b/.test(content), `No debe exponer ELO en ${rel}`);
    assert.ok(!/\b(juegaenlinea|betcris|sellatuparley|apuestasroyal|kelly)\b/i.test(content), `No debe contener lógica de casas en ${rel}`);
    assert.ok(!/(Exit Velocity|Launch Angle|Sprint Speed|Barrels)/i.test(content), `Prohibido Statcast en ${rel}`);
  }
});

test("no muestra juegos pasados de Leones en el banner y prioriza postemporada", () => {
  const dec29NoCaracas = getDailyProjectionCard("2026-12-29", [], {
    postseasonGames: [],
  });
  assert.equal(dec29NoCaracas.nextScheduledGame, undefined);

  const dec29WithPostseason = getDailyProjectionCard("2026-12-29", [], {
    postseasonGames: [
      {
        gameId: "ps-car-test",
        date: "2027-01-02",
        time: "7:00 PM",
        homeTeamId: 695,
        homeTeamName: "Leones del Caracas",
        homeTeamAbbr: "CAR",
        awayTeamId: 696,
        awayTeamName: "Navegantes del Magallanes",
        awayTeamAbbr: "MAG",
        stadium: "Estadio Monumental Simón Bolívar",
        city: "Caracas",
        isCaracasGame: true,
        phase: "round_robin",
      },
    ],
  });
  assert.ok(dec29WithPostseason.nextScheduledGame);
  assert.equal(dec29WithPostseason.nextScheduledGame.date, "2027-01-02");
  assert.equal(dec29WithPostseason.nextScheduledGame.opponentName, "Navegantes del Magallanes");
  assert.equal(dec29WithPostseason.nextScheduledGame.daysUntil, 4);

  const oct12 = getDailyProjectionCard("2026-10-12");
  assert.ok(oct12.nextScheduledGame);
  assert.equal(oct12.nextScheduledGame.date, "2026-10-13");
  assert.equal(oct12.nextScheduledGame.opponentName, "Águilas del Zulia");

  const cardWithGames = getDailyProjectionCard("2026-10-13");
  const top = extractTopProps(cardWithGames.projections, 6);
  for (const item of top) {
    assert.notEqual(item.entityName, item.matchupLabel, "No debe repetir el matchup como entityName");
  }
});
