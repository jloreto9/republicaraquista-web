# Tareas de Implementación 041: Ajuste por Factor de Parque Empírico en `wRC+`, `OPS+`, `ERA+`, `FIP+` y Unificación de Fórmulas

**Slug:** `041-park-adjusted-plus-stats`  
**Fecha:** 2026-12-02

---

## Capa A — Tipos, Estadios y Factores de Parque (`core-engine`)

- [x] **T001 [Capa A]**: Añadir `parkFactor?: number` a `BattingStats` y `PitchingStats` en `src/types/sports.ts`.
- [x] **T002 [Capa A]**: Mover y exportar `DEFAULT_TEAM_VENUE_ID` y `resolveCanonicalVenueId` a `src/lib/stadiums-service.ts`, e implementar `resolveTeamHomeVenueId` (con Tiburones `698` en `"universitario"` desde `2025`) y `computeFallback5050ParkFactor`.
- [x] **T003 [Capa A]**: Implementar `runParkFactorsCache`, `fetchSupabaseRegularRunsGames` (solo tabla `games`) y `getCanonicalRunParkFactorMap(scope = "multi")` en `src/lib/park-factors-service.ts`, re-exportando `resolveCanonicalVenueId`.

---

## Capa B — Pipeline de Enriquecimiento en `src/lib/supabase.ts` (`core-engine`)

- [x] **T004 [Capa B]**: Exportar `LVBP_WOBA_WEIGHTS`, `computeCanonicalWrcPlus`, `LeagueBattingPlusEnv` y `LeaguePitchingPlusEnv`; actualizar `enrichBattingStatsWithPlus` (`opsPlus`, `wrcPlus`) y `enrichPitchingStatsWithPlus` (`eraPlus`, `fipPlus`) con ajuste por `parkFactor` y soporte de `leagueEnv` externo.
- [x] **T005 [Capa B]**: Incluir `venue, home_team_id` en las 4 consultas `games!inner(...)` y en `reconciledBoxscoreCache`; ponderar `parkFactor` juego a juego por `AP` en `aggregateBattingRows` y por `outs` en `aggregatePitchingRows` (con respaldo `computeFallback5050ParkFactor` en ausencias y en `byDateRange`), y calcular `leagueEnv` sobre toda la LVBP antes de filtrar `targetTeamId`.

---

## Capa C — Unificación de Motores y Pruebas (`core-engine`)

- [x] **T006 [Capa C]**: Actualizar `src/lib/awards-engine.ts` para usar `player.wrcPlus` / `computeCanonicalWrcPlus` en MVP y ajustar `eraMinus` por `parkFactor` en Pitcher del Año.
- [x] **T007 [Capa C]**: Corregir `computeWoba` (incluir `hbp` y `sf`), delegar `computeWrcPlus` a `computeCanonicalWrcPlus` y actualizar `CARD_FOOTER_NOTE` en `src/lib/matchup-engine.ts`.
- [x] **T008 [Capa C]**: Priorizar `stats.woba` y `stats.wrcPlus` en `buildTangoPlayerFromBattingStats` dentro de `src/lib/tango-lineup-engine.ts`.
- [x] **T009 [Capa C]**: Actualizar y ampliar pruebas en `plus-stats.test.ts`, `park-factors.test.ts`, `awards-engine.test.ts`, `matchup-card.test.ts`, `test/best-available-lineup.test.mjs` y `test/gamecenter-lineup-optimizer.test.mjs`.

---

## Capa D — Interfaz de Usuario y Documentación (`ui-polish`)

- [x] **T010 [Capa D]**: Actualizar tooltips (`OPS+`, `wRC+`), leyenda `"100 = Promedio LVBP • OPS+ y wRC+ ajustados por parque"` y `PlusStatBadge` con `PF efectivo` en `src/components/stats/batting-table.tsx`.
- [x] **T011 [Capa D]**: Actualizar tooltips (`ERA+`, `FIP+`), leyenda `"100 = Promedio LVBP • ERA+ y FIP+ ajustados por parque"` y `PlusStatBadge` con `PF efectivo` en `src/components/stats/pitching-table.tsx`.
- [x] **T012 [Capa D]**: Actualizar tooltips de cabecera, leyenda contextual por grupo y `PlusStatBadge` con `PF efectivo` en `src/components/stats/stathead-individual-search.tsx`.
- [x] **T013 [Capa D]**: Añadir tooltips de `wRC+` ajustado por parque (con `PF efectivo` cuando exista) en tarjeta Hero, callout Caraquista y tabla de perseguidores dentro de `src/components/stats/awards-view.tsx`.
- [x] **T014 [Capa D]**: Actualizar leyenda, encabezados (`OPS+`, `wRC+`, `ERA+`, `FIP+`) y celdas por temporada con `PF efectivo` en `src/components/stats/splits/player-general-stats-card.tsx`.
- [x] **T015 [Capa D]**: Actualizar pie por defecto del canvas en `src/lib/matchup-card-canvas.ts` y tooltips/guía metodológica en `src/components/matchup/matchup-view.tsx`.
- [x] **T016 [Capa D]**: Redactar `specs/041-park-adjusted-plus-stats/{spec.md, plan.md, tasks.md}`.

---

## Capa E — Verificación Integral (`verifier` & `coordinator`)

- [x] **T017 [Capa E]**: Verificar `git diff`, ausencia de ciclos estáticos, auditoría de lenguaje deportivo, todas las suites de tests, `npm run lint`, `npm run build` y validación empírica en vivo con `npx tsx -e`, documentando el cierre en `specs/041-park-adjusted-plus-stats/implementation.md`.
