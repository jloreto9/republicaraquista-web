import assert from "node:assert/strict";
import {
  PLATOON_MIN_SAMPLE,
  normalizeMatchupSide,
  selectPlatoonBadges,
  formatPlatoonSeasonTooltip,
  findBatterPlatoonRow,
  findPitcherPlatoonRow,
} from "../../components/game-center/matchup-platoon-strip";
import type { PitcherSplitRow, PlayerSplitRow } from "../../types/player-splits";

function runTests() {
  console.log("=== Ejecutando suite de pruebas: Duelo de platoon (Game Center) ===");

  // 1. Umbral de muestra
  assert.equal(PLATOON_MIN_SAMPLE, 20);

  // 2. Normalización L/R/S -> Z/D/A y preservación de Z/D/A
  assert.equal(normalizeMatchupSide("L"), "Z");
  assert.equal(normalizeMatchupSide("l"), "Z");
  assert.equal(normalizeMatchupSide("Z"), "Z");
  assert.equal(normalizeMatchupSide("R"), "D");
  assert.equal(normalizeMatchupSide("D"), "D");
  assert.equal(normalizeMatchupSide("S"), "A");
  assert.equal(normalizeMatchupSide("A"), "A");
  assert.equal(normalizeMatchupSide(""), null);
  assert.equal(normalizeMatchupSide(null), null);
  assert.equal(normalizeMatchupSide("X"), null);

  // 3. Selección de splits por lateralidad (incluyendo códigos crudos L/R/S y ambidiestros)
  assert.deepEqual(selectPlatoonBadges("D", "Z"), {
    batterBadges: ["vs LHP"],
    pitcherBadges: ["vs RHB"],
  });
  assert.deepEqual(selectPlatoonBadges("L", "R"), {
    batterBadges: ["vs RHP"],
    pitcherBadges: ["vs LHB"],
  });
  assert.deepEqual(selectPlatoonBadges("A", "Z"), {
    batterBadges: ["vs LHP", "vs RHP"],
    pitcherBadges: ["vs LHB", "vs RHB"],
  });
  assert.deepEqual(selectPlatoonBadges("S", "R"), {
    batterBadges: ["vs LHP", "vs RHP"],
    pitcherBadges: ["vs LHB", "vs RHB"],
  });

  // 4. Tooltip dinámico sin temporada fija
  assert.equal(
    formatPlatoonSeasonTooltip(2025),
    "Splits PBP/BIS LVBP · Temporada 2025 (2025–2026)"
  );
  assert.equal(
    formatPlatoonSeasonTooltip(2026),
    "Splits PBP/BIS LVBP · Temporada 2026 (2026–2027)"
  );

  // 5. Búsqueda de filas por badge y por splitName exacto
  const batterRows = [
    { splitName: "vs Lanzadores Zurdos (LHP)", badge: "vs LHP", category: "platoon", pa: 25, avg: ".310", ops: ".890" },
    { splitName: "vs Lanzadores Derechos (RHP)", category: "platoon", pa: 18, avg: ".240", ops: ".680" },
  ] as PlayerSplitRow[];

  assert.equal(findBatterPlatoonRow(batterRows, "vs LHP")?.avg, ".310");
  assert.equal(findBatterPlatoonRow(batterRows, "vs RHP")?.avg, ".240");

  const pitcherRows = [
    { splitName: "vs Bateadores Zurdos (LHB)", badge: "vs LHB", category: "platoon", bf: 22, era: "2.70", baa: ".210", ip: 5, ipDisplay: "5.0" },
    { splitName: "vs Bateadores Derechos (RHB)", category: "platoon", bf: 30, era: "3.40", baa: ".245", ip: 7, ipDisplay: "7.0" },
  ] as PitcherSplitRow[];

  assert.equal(findPitcherPlatoonRow(pitcherRows, "vs LHB")?.era, "2.70");
  assert.equal(findPitcherPlatoonRow(pitcherRows, "vs RHB")?.era, "3.40");

  console.log("=== TODAS LAS PRUEBAS DE DUELO DE PLATOON PASARON ===");
}

runTests();
