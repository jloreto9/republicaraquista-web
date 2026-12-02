# Informe de Implementación y Verificación 041: Ajuste por Factor de Parque en `wRC+`, `OPS+`, `ERA+` y `FIP+`

**Slug:** `041-park-adjusted-plus-stats`  
**Fecha:** 2026-12-02  
**Estado:** Implementado y Verificado (Converged)

---

## 1. Resumen de Archivos Entregados

### Capa A — Tipos, Resolución de Estadios y Factor Parque Empírico Ligero
- [`src/types/sports.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/types/sports.ts): añadido `parkFactor?: number` en `BattingStats` y `PitchingStats`.
- [`src/lib/stadiums-service.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/stadiums-service.ts): consolidado como módulo hoja puro con `DEFAULT_TEAM_VENUE_ID`, `resolveCanonicalVenueId`, `resolveTeamHomeVenueId` (incluyendo Tiburones `698` en `"universitario"` desde `2025` y `"macuto"` en `< 2025`) y `computeFallback5050ParkFactor`.
- [`src/lib/park-factors-service.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/park-factors-service.ts): re-exporta `DEFAULT_TEAM_VENUE_ID` y `resolveCanonicalVenueId`, añade `runParkFactorsCache`, `fetchSupabaseRegularRunsGames` (lectura exclusiva de `games` sin escanear `batting_stats`) y `getCanonicalRunParkFactorMap("multi")` (estabilizado `k = 30`, fail-safe `{}`).

### Capa B — Pipeline Canónico en `src/lib/supabase.ts`
- [`src/lib/supabase.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/supabase.ts):
  - Exportados `LVBP_WOBA_WEIGHTS`, `computeCanonicalWrcPlus` (fórmula aditiva de FanGraphs), `LeagueBattingPlusEnv`, `LeaguePitchingPlusEnv`, `computeLeagueBattingPlusEnv` y `computeLeaguePitchingPlusEnv`.
  - Actualizados `enrichBattingStatsWithPlus` (`wrcPlus` aditivo y `opsPlus` dividido por `pf`) y `enrichPitchingStatsWithPlus` (`eraPlus` y `fipPlus` con `lgEra * pf` en numerador).
  - Añadidos `venue, home_team_id` en las 4 consultas `games!inner(...)` (`getBattingStats` y `getPitchingStats`, temporada y rango de fechas) y en `reconciledBoxscoreCache`/`extractBoxscoreRowsFromFeed`.
  - Ponderado `parkFactor` juego a juego por `AP` en bateo y por `outs` en pitcheo (con respaldo 50/50 en `byDateRange` o ausencia de `venue`).
  - Corregido el sesgo de filtro por un solo equipo: el entorno de liga se calcula sobre toda la LVBP antes de filtrar por `targetTeamId`, preservando conteos exactos por equipo en jugadores cambiados.
  - Carga dinámica `await import("./park-factors-service")` evitando dependencias circulares estáticas.

### Capa C — Unificación de Motores y Pruebas
- [`src/lib/awards-engine.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/awards-engine.ts): `calculateMvpRace` consume `player.wrcPlus` canónico (con respaldo `computeCanonicalWrcPlus`) y `calculatePitcherOfYearRace` ajusta `eraMinus` por `parkFactor`.
- [`src/lib/matchup-engine.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/matchup-engine.ts): `computeWoba` incorpora `hbp`/`sf`; `computeWrcPlus` delega en `computeCanonicalWrcPlus` (corrigiendo el divisor erróneo `leagueWoba`); actualizado `CARD_FOOTER_NOTE`.
- [`src/lib/tango-lineup-engine.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/tango-lineup-engine.ts): `buildTangoPlayerFromBattingStats` prioriza `stats.woba` y `stats.wrcPlus`.
- Pruebas actualizadas/ampliadas: [`plus-stats.test.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/__tests__/plus-stats.test.ts), [`park-factors.test.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/__tests__/park-factors.test.ts), [`awards-engine.test.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/__tests__/awards-engine.test.ts), [`matchup-card.test.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/__tests__/matchup-card.test.ts), [`best-available-lineup.test.mjs`](file:///c:/Users/Administrator/Projets/republicaraquista-web/test/best-available-lineup.test.mjs) y [`gamecenter-lineup-optimizer.test.mjs`](file:///c:/Users/Administrator/Projets/republicaraquista-web/test/gamecenter-lineup-optimizer.test.mjs).

### Capa D — UI Tooltips, Leyendas y Documentación Spec-Kit
- [`batting-table.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/stats/batting-table.tsx), [`pitching-table.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/stats/pitching-table.tsx), [`stathead-individual-search.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/stats/stathead-individual-search.tsx), [`awards-view.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/stats/awards-view.tsx), [`player-general-stats-card.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/stats/splits/player-general-stats-card.tsx), [`matchup-view.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/matchup/matchup-view.tsx) y [`matchup-card-canvas.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/matchup-card-canvas.ts).
- [`spec.md`](file:///c:/Users/Administrator/Projets/republicaraquista-web/specs/041-park-adjusted-plus-stats/spec.md), [`plan.md`](file:///c:/Users/Administrator/Projets/republicaraquista-web/specs/041-park-adjusted-plus-stats/plan.md) y [`tasks.md`](file:///c:/Users/Administrator/Projets/republicaraquista-web/specs/041-park-adjusted-plus-stats/tasks.md).

---

## 2. Evidencia Observada de Verificación (`verifier`)

- **Suites de pruebas (23/23 pasando, 0 fallos):**
  - 19 suites TS (`npx --no-install tsx src/lib/__tests__/*.test.ts`): `exit 0` (`awards-engine`, `collective-pitching-roles`, `fielding-stats`, `individual-date-range`, `leones-stats-extrainning`, `lineup-card`, `lob-tracker`, `matchup-card`, `park-factors`, `pitch-telemetry`, `player-career`, `player-leverage-and-splits`, `player-splits`, `plus-stats`, `realtime-postgame-sync`, `scorecard-base-outs`, `stats-pagination-integrity`, `streaks-service`, `x-insights`).
  - 4 suites MJS (`node --test test/*.test.mjs`): `exit 0` (`best-available-lineup`, `bullpen-ir-irs`, `calendar-today`, `gamecenter-lineup-optimizer`).
- **ESLint sobre los 20 archivos modificados (`npx eslint`):** `exit 0` (0 errores; 1 warning preexistente en `test/gamecenter-lineup-optimizer.test.mjs:92`).
- **Typecheck (`npx tsc --noEmit`):** 0 errores en los archivos de Spec 041 (8 errores preexistentes en archivos ajenos).
- **Build de producción (`npm run build` — Next.js 16.3.6 Turbopack):** `exit 0`, compilado en `13.2s`, `19/19` páginas estáticas generadas sin errores.
- **Verificación empírica en vivo (`npx --no-install tsx -e`):**
  - `getCanonicalRunParkFactorMap("multi")`: 10 sedes, media `0.9989`, rango `[0.909, 1.192]`.
  - `getBattingStats(2025, "R", "all", 1000)`: `189/189` bateadores con `parkFactor`, media ponderada por AP de `wRC+` = **`100.85`**.
  - `getBattingStats(2026, "R", "all", 1000)`: `183/183` bateadores con `parkFactor`, media ponderada por AP de `wRC+` = **`100.34`**.
  - `getPitchingStats(2025, "R", "all", 1000)` y `(2026, "R", "all", 1000)`: `246/246` (2025) y `262/262` (2026) lanzadores con `parkFactor`.
  - Consistencia filtro de equipo (`teamId=695` vs `"all"` en 2026): `18/18` bateadores de Caracas idénticos (`diffCount = 0`).
- **Auditoría de lenguaje en diff:** 0 ocurrencias de `sabermétric` / `sabermetr` introducidas en UI o lógica de negocio.
