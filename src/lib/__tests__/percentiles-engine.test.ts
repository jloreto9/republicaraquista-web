import assert from "node:assert/strict";
import { BattingStats, PitchingStats } from "../../types/sports";
import {
  DARK_NAVY_SURFACE_HEX,
  clampPercentile,
  compositeHexOverSurface,
  getContrastRatio,
  getHeatmapCellStyle,
  getPercentileBadgeTextColor,
  getPercentileColor,
  getPercentileTierLabel,
} from "../percentile-colors";
import {
  computeBatterPercentiles,
  computeBattingTablePercentiles,
  computePercentileRank,
  computePitcherPercentiles,
  computePitchingTablePercentiles,
  makePlayerRowKey,
  resolveQualifiedBatters,
  resolveQualifiedPitchers,
  sanitizeNumeric,
} from "../percentiles-engine";

function makeBatter(
  overrides: Partial<BattingStats> & { playerId: number; playerName: string }
): BattingStats {
  const ab = overrides.atBats ?? 120;
  const h = overrides.hits ?? 36;
  const doubles = overrides.doubles ?? 7;
  const triples = overrides.triples ?? 1;
  const hr = overrides.homeRuns ?? 5;
  const bb = overrides.walks ?? 16;
  const so = overrides.strikeouts ?? 22;
  const avg = overrides.avg ?? Number((h / Math.max(1, ab)).toFixed(3));
  const obp = overrides.obp ?? Number(((h + bb) / Math.max(1, ab + bb)).toFixed(3));
  const slg =
    overrides.slg ??
    Number(((h + doubles + 2 * triples + 3 * hr) / Math.max(1, ab)).toFixed(3));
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
    runs: overrides.runs ?? 20,
    hits: h,
    doubles,
    triples,
    homeRuns: hr,
    rbi: overrides.rbi ?? 18,
    walks: bb,
    strikeouts: so,
    stolenBases: overrides.stolenBases ?? 3,
    caughtStealing: overrides.caughtStealing ?? 1,
    avg,
    obp,
    slg,
    ops,
    iso: overrides.iso ?? Number(Math.max(0, slg - avg).toFixed(3)),
    babip: overrides.babip ?? 0.31,
    woba: overrides.woba ?? 0.35,
    wrcPlus: overrides.wrcPlus ?? 110,
  };
}

function makePitcher(
  overrides: Partial<PitchingStats> & { playerId: number; playerName: string }
): PitchingStats {
  const ip = overrides.inningsPitched ?? 45;
  const er = overrides.earnedRuns ?? 18;
  const h = overrides.hits ?? 40;
  const bb = overrides.walks ?? 14;
  const so = overrides.strikeouts ?? 42;
  const hr = overrides.homeRuns ?? 4;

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
    hits: h,
    runs: overrides.runs ?? er,
    earnedRuns: er,
    walks: bb,
    strikeouts: so,
    homeRuns: hr,
    era: overrides.era ?? Number(((er * 9) / Math.max(1, ip)).toFixed(2)),
    whip: overrides.whip ?? Number(((h + bb) / Math.max(1, ip)).toFixed(2)),
    kPer9: overrides.kPer9 ?? Number(((so * 9) / Math.max(1, ip)).toFixed(1)),
    bbPer9: overrides.bbPer9 ?? Number(((bb * 9) / Math.max(1, ip)).toFixed(1)),
    kToBb: overrides.kToBb ?? Number((so / Math.max(1, bb)).toFixed(2)),
    fip: overrides.fip ?? 3.6,
    eraPlus: overrides.eraPlus ?? 115,
    whipPlus: overrides.whipPlus ?? 110,
    fipPlus: overrides.fipPlus ?? 112,
  };
}

function parseRgbaAlpha(rgba: string): number {
  const match = rgba.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/i);
  assert.ok(match, `Se esperaba rgba(...) válido y se recibió: ${rgba}`);
  return Number.parseFloat(match[1]);
}

// ── 1. Escala de colores y contraste WCAG AA ──────────────────────────────────
{
  assert.equal(getPercentileColor(0), "#2B6CB0");
  assert.equal(getPercentileColor(25), "#5A98D4");
  assert.equal(getPercentileColor(50), "#6E7D96");
  assert.equal(getPercentileColor(75), "#E06B6B");
  assert.equal(getPercentileColor(100), "#DC2626");

  // Clamping seguro
  assert.equal(clampPercentile(-20), 0);
  assert.equal(clampPercentile(145), 100);
  assert.equal(clampPercentile(Number.NaN), 50);
  assert.equal(clampPercentile(Number.POSITIVE_INFINITY), 50);
  assert.equal(getPercentileColor(-10), "#2B6CB0");
  assert.equal(getPercentileColor(150), "#DC2626");

  // Interpolación intermedia diferente a los extremos
  const midCold = getPercentileColor(12.5);
  const midWarm = getPercentileColor(87.5);
  assert.notEqual(midCold, "#2B6CB0");
  assert.notEqual(midCold, "#5A98D4");
  assert.notEqual(midWarm, "#E06B6B");
  assert.notEqual(midWarm, "#DC2626");

  // Etiquetas de nivel
  assert.equal(getPercentileTierLabel(10), "Bajo");
  assert.equal(getPercentileTierLabel(50), "Promedio");
  assert.equal(getPercentileTierLabel(95), "Élite");

  // Contraste WCAG AA (>= 4.5:1) para TODOS los enteros 0..100 en badge y celda heatmap
  for (let pct = 0; pct <= 100; pct++) {
    const bgHex = getPercentileColor(pct);
    const badgeText = getPercentileBadgeTextColor(pct);
    const badgeRatio = getContrastRatio(bgHex, badgeText);
    assert.ok(
      badgeRatio >= 4.5,
      `Badge percentil ${pct} (${bgHex} vs ${badgeText}) tiene contraste ${badgeRatio.toFixed(2)} < 4.5`
    );

    const cell = getHeatmapCellStyle(pct);
    const alpha = parseRgbaAlpha(cell.backgroundColor);
    const compositedBg = compositeHexOverSurface(bgHex, alpha, DARK_NAVY_SURFACE_HEX);
    const cellRatio = getContrastRatio(compositedBg, cell.color);
    assert.ok(
      cellRatio >= 4.5,
      `Heatmap percentil ${pct} (${compositedBg} vs ${cell.color}) tiene contraste ${cellRatio.toFixed(2)} < 4.5`
    );
  }

  // Fallback limpio para null / NaN
  const nullCell = getHeatmapCellStyle(null);
  assert.equal(nullCell.backgroundColor, "transparent");
  const nanCell = getHeatmapCellStyle(Number.NaN);
  assert.equal(nanCell.backgroundColor, "transparent");
}

// ── 2. computePercentileRank: extremos, inversión, empates y sanitización ─────
{
  // Sanitización
  assert.equal(sanitizeNumeric(Number.NaN), null);
  assert.equal(sanitizeNumeric(Number.POSITIVE_INFINITY), null);
  assert.equal(sanitizeNumeric(Number.NEGATIVE_INFINITY), null);
  assert.equal(sanitizeNumeric(undefined), null);
  assert.equal(sanitizeNumeric(null), null);
  assert.equal(sanitizeNumeric(0), 0);

  // Extremos 0, 50, 100
  const pool = [10, 20, 30, 40, 50];
  assert.equal(computePercentileRank(10, pool), 0);
  assert.equal(computePercentileRank(30, pool), 50);
  assert.equal(computePercentileRank(50, pool), 100);

  // Inversión automática (lowerIsBetter: true) para ERA, WHIP, K%, O-Swing%
  const eraPool = [1.8, 2.75, 3.5, 4.4, 5.9];
  assert.equal(computePercentileRank(1.8, eraPool, { lowerIsBetter: true }), 100);
  assert.equal(computePercentileRank(3.5, eraPool, { lowerIsBetter: true }), 50);
  assert.equal(computePercentileRank(5.9, eraPool, { lowerIsBetter: true }), 0);

  // Empates parciales y totales
  const tiePool = [0.6, 0.75, 0.75, 0.75, 0.95];
  assert.equal(computePercentileRank(0.6, tiePool), 0);
  assert.equal(computePercentileRank(0.75, tiePool), 50);
  assert.equal(computePercentileRank(0.95, tiePool), 100);
  assert.equal(computePercentileRank(3.0, [3.0, 3.0, 3.0], { lowerIsBetter: true }), 50);

  // Muestra única y pool vacío
  assert.equal(computePercentileRank(0.85, [0.85]), 50);
  assert.equal(computePercentileRank(0.85, []), null);

  // Valores fuera del pool calificado
  assert.equal(computePercentileRank(1.2, [0.7, 0.8, 0.9]), 100);
  assert.equal(computePercentileRank(0.4, [0.7, 0.8, 0.9]), 0);
  assert.equal(computePercentileRank(0.9, [2.0, 3.0, 4.0], { lowerIsBetter: true }), 100);
  assert.equal(computePercentileRank(7.5, [2.0, 3.0, 4.0], { lowerIsBetter: true }), 0);

  // NaN / Infinity / null nunca producen NaN
  const dirtyPool = [0.7, Number.NaN, 0.8, Number.POSITIVE_INFINITY, null, 0.9];
  assert.equal(computePercentileRank(0.8, dirtyPool), 50);
  assert.equal(computePercentileRank(Number.NaN, dirtyPool), null);
  assert.equal(computePercentileRank(Number.POSITIVE_INFINITY, dirtyPool), null);
  assert.equal(computePercentileRank(null, dirtyPool), null);
}

// ── 3. Calificación proporcional LVBP y fallback temprano ─────────────────────
{
  const earlyBatters: BattingStats[] = [
    makeBatter({ playerId: 1, playerName: "A", games: 20, plateAppearances: 25, atBats: 22, walks: 3 }),
    makeBatter({ playerId: 2, playerName: "B", games: 20, plateAppearances: 22, atBats: 20, walks: 2 }),
    makeBatter({ playerId: 3, playerName: "C", games: 20, plateAppearances: 18, atBats: 16, walks: 2 }),
    makeBatter({ playerId: 4, playerName: "D", games: 20, plateAppearances: 14, atBats: 12, walks: 2 }),
  ];

  // Regla completa para 20 juegos = 62 AP -> nadie llega -> debe activar fallback limpio
  const fallbackRes = resolveQualifiedBatters(earlyBatters, { maxGames: 20 });
  assert.equal(fallbackRes.isFallback, true);
  assert.equal(fallbackRes.qualified.length, 4);
  assert.ok(fallbackRes.minPaUsed > 0);

  const earlyPitchers: PitchingStats[] = [
    makePitcher({ playerId: 11, playerName: "P1", games: 15, inningsPitched: 7.0 }),
    makePitcher({ playerId: 12, playerName: "P2", games: 15, inningsPitched: 6.0 }),
    makePitcher({ playerId: 13, playerName: "P3", games: 15, inningsPitched: 5.2 }),
  ];
  const fallbackPit = resolveQualifiedPitchers(earlyPitchers, { maxGames: 20 });
  assert.equal(fallbackPit.isFallback, true);
  assert.equal(fallbackPit.qualified.length, 3);
}

// ── 4. Percentiles completos de Bateador y Lanzador + Cero Statcast ───────────
{
  const batters: BattingStats[] = [
    makeBatter({
      playerId: 101,
      playerName: "Élite Caraquista",
      plateAppearances: 180,
      atBats: 150,
      hits: 55,
      walks: 28,
      strikeouts: 14, // K% = 7.8% (el más bajo -> percentil 100)
      avg: 0.367,
      obp: 0.461,
      slg: 0.62,
      ops: 1.081,
      iso: 0.253,
      woba: 0.455,
      wrcPlus: 175,
    }),
    makeBatter({
      playerId: 102,
      playerName: "Regular 1",
      plateAppearances: 170,
      atBats: 150,
      walks: 18,
      strikeouts: 28,
      avg: 0.28,
      obp: 0.35,
      slg: 0.43,
      ops: 0.78,
      iso: 0.15,
      woba: 0.34,
      wrcPlus: 105,
    }),
    makeBatter({
      playerId: 103,
      playerName: "Regular 2",
      plateAppearances: 165,
      atBats: 150,
      walks: 12,
      strikeouts: 34,
      avg: 0.26,
      obp: 0.32,
      slg: 0.39,
      ops: 0.71,
      iso: 0.13,
      woba: 0.31,
      wrcPlus: 92,
    }),
    makeBatter({
      playerId: 104,
      playerName: "Bajo Rendimiento",
      plateAppearances: 160,
      atBats: 150,
      walks: 6,
      strikeouts: 52, // K% más alto -> percentil 0
      avg: 0.195,
      obp: 0.235,
      slg: 0.275,
      ops: 0.51,
      iso: 0.08,
      woba: 0.23,
      wrcPlus: 52,
    }),
  ];

  const extrasPool = [
    { playerId: 101, oSwingPct: 21.0, zContactPct: 91.5, whiffPct: 14.0, hardPct: 44.0, wpa: 2.1 },
    { playerId: 102, oSwingPct: 29.0, zContactPct: 85.0, whiffPct: 22.0, hardPct: 36.0, wpa: 0.4 },
    { playerId: 103, oSwingPct: 33.0, zContactPct: 81.0, whiffPct: 26.0, hardPct: 31.0, wpa: -0.2 },
    { playerId: 104, oSwingPct: 41.0, zContactPct: 72.0, whiffPct: 35.0, hardPct: 22.0, wpa: -1.4 },
  ];

  const eliteRes = computeBatterPercentiles(batters[0], batters, {
    maxGames: 45,
    minPoolSize: 4,
    extras: extrasPool[0],
    extrasPool,
  });

  const byId = new Map(eliteRes.items.map((item) => [item.id, item]));
  assert.equal(byId.get("ops")?.percentile, 100);
  assert.equal(byId.get("woba")?.percentile, 100);
  assert.equal(byId.get("wrcPlus")?.percentile, 100);
  assert.equal(byId.get("kPct")?.percentile, 100, "Menor K% debe recibir percentil 100");
  assert.equal(byId.get("oSwingPct")?.percentile, 100, "Menor O-Swing% debe recibir percentil 100");
  assert.equal(byId.get("whiffPct")?.percentile, 100, "Menor Whiff% debe recibir percentil 100");
  assert.equal(byId.get("hardPct")?.percentile, 100);

  // Verificación estricta: cero métricas Statcast/Hawk-Eye
  const forbiddenPattern = /(exit\s*velo|launch\s*angle|barrel|sprint\s*speed|statcast|hawk-eye)/i;
  for (const item of eliteRes.items) {
    assert.ok(!forbiddenPattern.test(item.id), `ID prohibido Statcast detectado: ${item.id}`);
    assert.ok(!forbiddenPattern.test(item.label), `Label prohibido Statcast detectado: ${item.label}`);
    assert.ok(item.percentile === null || Number.isFinite(item.percentile));
  }

  // Pitcheo
  const pitchers: PitchingStats[] = [
    makePitcher({
      playerId: 201,
      playerName: "As Caraquista",
      inningsPitched: 55,
      hits: 38,
      walks: 10,
      strikeouts: 62,
      homeRuns: 1,
      era: 1.64,
      whip: 0.87,
      fip: 2.15,
      kPer9: 10.1,
      bbPer9: 1.6,
      kToBb: 6.2,
    }),
    makePitcher({
      playerId: 202,
      playerName: "Abridor Medio",
      inningsPitched: 50,
      hits: 48,
      walks: 18,
      strikeouts: 40,
      homeRuns: 5,
      era: 3.78,
      whip: 1.32,
      fip: 3.9,
      kPer9: 7.2,
      bbPer9: 3.2,
      kToBb: 2.22,
    }),
    makePitcher({
      playerId: 203,
      playerName: "Castigado",
      inningsPitched: 48,
      hits: 68,
      walks: 28,
      strikeouts: 22,
      homeRuns: 11,
      era: 6.75,
      whip: 2.0,
      fip: 6.4,
      kPer9: 4.1,
      bbPer9: 5.3,
      kToBb: 0.79,
    }),
  ];

  const aceRes = computePitcherPercentiles(pitchers[0], pitchers, {
    maxGames: 45,
    minPoolSize: 3,
  });
  const aceById = new Map(aceRes.items.map((item) => [item.id, item]));
  assert.equal(aceById.get("era")?.percentile, 100, "Menor ERA debe dar percentil 100");
  assert.equal(aceById.get("fip")?.percentile, 100, "Menor FIP debe dar percentil 100");
  assert.equal(aceById.get("whip")?.percentile, 100, "Menor WHIP debe dar percentil 100");
  assert.equal(aceById.get("bbPct")?.percentile, 100, "Menor BB% debe dar percentil 100");
  assert.equal(aceById.get("kPct")?.percentile, 100, "Mayor K% en pitcheo debe dar percentil 100");
  assert.equal(aceById.get("hrPer9")?.percentile, 100, "Menor HR/9 debe dar percentil 100");

  // Mapas de tablas heatmap
  const batMap = computeBattingTablePercentiles(batters, batters, {
    maxGames: 45,
    minPoolSize: 4,
  });
  const eliteRowPct = batMap.get(makePlayerRowKey(101, 695));
  assert.equal(eliteRowPct?.ops, 100);
  assert.equal(eliteRowPct?.kPct, 100);

  const pitMap = computePitchingTablePercentiles(pitchers, pitchers, {
    maxGames: 45,
    minPoolSize: 3,
  });
  const aceRowPct = pitMap.get(makePlayerRowKey(201, 695));
  assert.equal(aceRowPct?.era, 100);
  assert.equal(aceRowPct?.whip, 100);
}

console.log("percentiles-engine.test.ts: ALL PASSED");
