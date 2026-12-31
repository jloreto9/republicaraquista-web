import assert from "node:assert/strict";
import {
  formatShortGameDate,
  formatTickerStatusLabel,
  selectFallbackDates,
} from "@/lib/ticker-service";

function runTests() {
  // 1. formatShortGameDate: fechas reales en español sin desfase de zona horaria
  assert.equal(formatShortGameDate("2026-12-27"), "27 DIC");
  assert.equal(formatShortGameDate("2026-12-30"), "30 DIC");
  assert.equal(formatShortGameDate("2027-01-02"), "2 ENE");
  assert.equal(formatShortGameDate("2026-10-15"), "15 OCT");
  assert.equal(formatShortGameDate("fecha-invalida"), "fecha-invalida");

  const todayStr = "2026-12-31";
  const yesterdayStr = "2026-12-30";

  // 2. Juegos Final: hoy -> "FINAL", ayer -> "AYER", anteriores -> fecha real corta
  assert.equal(
    formatTickerStatusLabel({
      isLive: false,
      isFinal: true,
      gameDate: "2026-12-31",
      todayStr,
      yesterdayStr,
    }),
    "FINAL"
  );
  assert.equal(
    formatTickerStatusLabel({
      isLive: false,
      isFinal: true,
      gameDate: "2026-12-30",
      todayStr,
      yesterdayStr,
    }),
    "AYER"
  );
  assert.equal(
    formatTickerStatusLabel({
      isLive: false,
      isFinal: true,
      gameDate: "2026-12-27",
      todayStr,
      yesterdayStr,
    }),
    "27 DIC"
  );
  assert.equal(
    formatTickerStatusLabel({
      isLive: false,
      isFinal: true,
      gameDate: "2026-09-12",
      todayStr,
      yesterdayStr,
    }),
    "12 SEP"
  );

  // 3. Juegos Live mantienen prioridad y formato ALTA/BAJA
  assert.equal(
    formatTickerStatusLabel({
      isLive: true,
      isFinal: false,
      gameDate: "2026-12-31",
      todayStr,
      yesterdayStr,
      linescore: { currentInning: 6, isTopInning: true, currentInningOrdinal: "6th" },
    }),
    "ALTA 6th"
  );

  // 4. Juegos Preview: hoy solo hora / "HOY"; fecha futura incluye fecha corta
  const futurePreview = formatTickerStatusLabel({
    isLive: false,
    isFinal: false,
    gameDate: "2027-01-02",
    todayStr,
    yesterdayStr,
    isoGameDate: "2027-01-02T23:00:00Z",
  });
  assert.ok(futurePreview.startsWith("2 ENE "), `Esperaba prefijo "2 ENE ", obtuve "${futurePreview}"`);
  assert.equal(
    formatTickerStatusLabel({
      isLive: false,
      isFinal: false,
      gameDate: "2027-01-02",
      todayStr,
      yesterdayStr,
    }),
    "2 ENE"
  );
  assert.equal(
    formatTickerStatusLabel({
      isLive: false,
      isFinal: false,
      gameDate: "2026-12-31",
      todayStr,
      yesterdayStr,
    }),
    "HOY"
  );

  // 5. selectFallbackDates: prioriza próxima jornada si hay fechas futuras
  const withFuture = selectFallbackDates(
    [
      { date: "2026-12-26", games: [{ gamePk: 1 }] },
      { date: "2026-12-27", games: [{ gamePk: 2 }] },
      { date: "2027-01-03", games: [{ gamePk: 4 }] },
      { date: "2027-01-02", games: [{ gamePk: 3 }] },
      { date: "2026-12-28", games: [] },
    ],
    todayStr
  );
  assert.deepEqual(
    withFuture.map((d) => d.date),
    ["2027-01-02"]
  );

  // 6. selectFallbackDates: sin fechas futuras, devuelve las últimas 2 fechas jugadas
  const pastOnly = selectFallbackDates(
    [
      { date: "2026-12-20", games: [{ gamePk: 1 }] },
      { date: "2026-12-26", games: [{ gamePk: 2 }] },
      { date: "2026-12-27", games: [{ gamePk: 3 }] },
    ],
    todayStr
  );
  assert.deepEqual(
    pastOnly.map((d) => d.date),
    ["2026-12-26", "2026-12-27"]
  );

  assert.deepEqual(selectFallbackDates([], todayStr), []);

  console.log("ticker-service.test.ts: PASS");
}

runTests();
