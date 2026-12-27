import assert from "node:assert/strict";
import {
  parseRecordString,
  getRecordTone,
  getRecordToneColor,
  formatWinPct,
  findBestAndWorstDay,
} from "../leones-stats-visual";

function runTests() {
  console.log("=== Ejecutando suite de pruebas: leones-stats-visual ===");

  // 1. parseRecordString — formatos estándar y variantes
  const r1 = parseRecordString("18-9");
  assert.equal(r1.wins, 18);
  assert.equal(r1.losses, 9);
  assert.equal(r1.total, 27);
  assert.ok(r1.winPct !== null && Math.abs(r1.winPct - 18 / 27) < 1e-9);
  assert.equal(r1.display, "18-9");

  const rZero = parseRecordString("0-0");
  assert.deepEqual(rZero, {
    wins: 0,
    losses: 0,
    total: 0,
    winPct: null,
    display: "0-0",
  });

  const rSuffix = parseRecordString("4-2 (3)");
  assert.equal(rSuffix.wins, 4);
  assert.equal(rSuffix.losses, 2);
  assert.equal(rSuffix.total, 6);
  assert.ok(rSuffix.winPct !== null && Math.abs(rSuffix.winPct - 4 / 6) < 1e-9);
  assert.equal(rSuffix.display, "4-2 (3)");

  const rSpanish = parseRecordString("10G-14P");
  assert.equal(rSpanish.wins, 10);
  assert.equal(rSpanish.losses, 14);
  assert.equal(rSpanish.total, 24);
  assert.ok(rSpanish.winPct !== null && Math.abs(rSpanish.winPct - 10 / 24) < 1e-9);
  assert.equal(rSpanish.display, "10G-14P");

  const rZeroEs = parseRecordString("0G-0P");
  assert.equal(rZeroEs.total, 0);
  assert.equal(rZeroEs.winPct, null);

  // 2. Entradas defensivas: undefined, vacío, inválido — nunca NaN
  for (const bad of [undefined, "", "   ", "N/A", "---", "abc-def"]) {
    const parsed = parseRecordString(bad);
    assert.equal(Number.isNaN(parsed.wins), false);
    assert.equal(Number.isNaN(parsed.losses), false);
    assert.equal(Number.isNaN(parsed.total), false);
    assert.equal(parsed.winPct, null);
  }

  // 3. getRecordTone y colores
  assert.equal(getRecordTone(0.75), "positive");
  assert.equal(getRecordTone(0.55), "positive");
  assert.equal(getRecordTone(0.549), "neutral");
  assert.equal(getRecordTone(0.5), "neutral");
  assert.equal(getRecordTone(0.451), "neutral");
  assert.equal(getRecordTone(0.45), "negative");
  assert.equal(getRecordTone(0.2), "negative");
  assert.equal(getRecordTone(null), "neutral");
  assert.equal(getRecordTone(Number.NaN), "neutral");

  assert.equal(getRecordToneColor("positive"), "#34D399");
  assert.equal(getRecordToneColor("neutral"), "#FDB827");
  assert.equal(getRecordToneColor("negative"), "#F87171");

  // 4. formatWinPct
  assert.equal(formatWinPct(0.5), ".500");
  assert.equal(formatWinPct(1), "1.000");
  assert.equal(formatWinPct(null), "—");

  // 5. findBestAndWorstDay
  const days = {
    lunes: "0G-0P",
    martes: "4G-1P",
    miercoles: "3G-3P",
    jueves: "1G-4P",
    viernes: "2G-2P",
    sabado: "3G-2P",
    domingo: "2G-3P",
  };
  const range = findBestAndWorstDay(days);
  assert.equal(range.bestDay, "martes");
  assert.equal(range.worstDay, "jueves");

  // Desempate por mayor cantidad de victorias
  const tiedBest = findBestAndWorstDay({
    lunes: "1G-0P",
    martes: "3G-0P",
    miercoles: "0G-2P",
  });
  assert.equal(tiedBest.bestDay, "martes");
  assert.equal(tiedBest.worstDay, "miercoles");

  // Todos en 0-0
  assert.deepEqual(findBestAndWorstDay({ lunes: "0G-0P", martes: "0-0" }), {
    bestDay: null,
    worstDay: null,
  });

  // Un solo día jugado
  assert.deepEqual(findBestAndWorstDay({ lunes: "0G-0P", sabado: "2G-1P" }), {
    bestDay: "sabado",
    worstDay: null,
  });

  // Todos empatados con el mismo porcentaje
  assert.deepEqual(findBestAndWorstDay({ martes: "2-2", jueves: "1-1" }), {
    bestDay: "martes",
    worstDay: null,
  });

  console.log("=== TODAS LAS PRUEBAS DE leones-stats-visual PASARON ===");
}

runTests();
