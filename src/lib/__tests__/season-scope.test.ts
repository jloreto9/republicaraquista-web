import assert from "node:assert/strict";
import {
  ACTIVE_SEASON,
  AVAILABLE_SEASONS,
  resolveModernSeason,
  resolveSeasonForPath,
  supportsHistoricalSeasons,
} from "../constants";

// 1. resolveModernSeason bloquea temporadas históricas (<= 2024) y valores inválidos
{
  assert.equal(resolveModernSeason(2026), 2026);
  assert.equal(resolveModernSeason(2025), 2025);
  assert.equal(resolveModernSeason(2024), ACTIVE_SEASON);
  assert.equal(resolveModernSeason(1985), ACTIVE_SEASON);
  assert.equal(resolveModernSeason(1946), ACTIVE_SEASON);
  assert.equal(resolveModernSeason(NaN), ACTIVE_SEASON);
  assert.equal(resolveModernSeason(undefined), ACTIVE_SEASON);
  assert.equal(resolveModernSeason(1985, 2025), 2025);
  assert.equal(resolveModernSeason(1985, 1990), ACTIVE_SEASON);
}

// 2. resolveSeasonForPath acota /matchup y demás rutas modernas a AVAILABLE_SEASONS
{
  const modernOnlyPaths = [
    "/",
    "/matchup",
    "/bullpen",
    "/wpa",
    "/spray-charts",
    "/situacional",
    "/pitching",
    "/park-factors",
    "/game-center",
    null,
    undefined,
  ];

  for (const path of modernOnlyPaths) {
    assert.equal(
      supportsHistoricalSeasons(path),
      false,
      `Ruta ${String(path)} no debe admitir temporadas históricas`
    );
    const resolvedFromOld = resolveSeasonForPath(1985, path);
    assert.ok(
      AVAILABLE_SEASONS.includes(resolvedFromOld),
      `Ruta ${String(path)} devolvió temporada fuera de AVAILABLE_SEASONS: ${resolvedFromOld}`
    );
    assert.equal(resolvedFromOld, ACTIVE_SEASON);
    assert.equal(resolveSeasonForPath(2025, path), 2025);
    assert.equal(resolveSeasonForPath(2026, path), 2026);
  }
}

// 3. resolveSeasonForPath preserva temporadas históricas válidas solo en rutas habilitadas
{
  const historicalPaths = [
    "/standings",
    "/individuales",
    "/colectivas",
    "/jugadores",
    "/mas",
  ];

  for (const path of historicalPaths) {
    assert.equal(supportsHistoricalSeasons(path), true);
    assert.equal(resolveSeasonForPath(1985, path), 1985);
    assert.equal(resolveSeasonForPath(1946, path), 1946);
    assert.equal(resolveSeasonForPath(2025, path), 2025);
    assert.equal(resolveSeasonForPath(2026, path), 2026);
    assert.equal(resolveSeasonForPath(1900, path), ACTIVE_SEASON);
  }
}

console.log("season-scope.test.ts: ALL PASSED");
