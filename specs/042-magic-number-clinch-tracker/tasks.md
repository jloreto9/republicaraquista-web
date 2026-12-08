# Tareas de Implementación 042: Rastreador de Números Mágicos, Eliminación y Escenarios de Clasificación LVBP

**Slug:** `042-magic-number-clinch-tracker`  
**Fecha:** 2026-12-07

---

## Fase 1 — Motor Base, Datos, API y UI Inicial

### Capa A — Contratos de Tipos, Motor Puro y Pruebas (`engine`)
- [x] **T001 [Capa A]**: Definir los contratos de dominio (`MilestoneKey`, `MilestoneMagicInfo`, `TodayScenarioAlert`, `CompactMagicBadge`, `TeamMagicNumbers`, `MagicNumbersReport`) en `src/types/magic-numbers.ts`.
- [x] **T002 [Capa A]**: Implementar el cálculo determinístico de Números Mágicos oficiales (`56 + 1 - W - L_rival`), Números de Eliminación (`E#`), indicador H2H (`h2hAdjustedMagicNumber` / `-1 en empate directo` sin mutar el oficial) y rango de posiciones (`bestPossibleRank` / `worstPossibleRank`) en `src/lib/magic-numbers-engine.ts`.
- [x] **T003 [Capa A]**: Implementar `minPathText`, `earliestPossibleDate`, evaluación de escenarios del día (`todayScenarios` en `VET / UTC-4`) y proyección día a día de fecha probable (`P50` y ventana `P25–P75` mediante `mulberry32` con semilla fija) en `src/lib/magic-numbers-engine.ts`.
- [x] **T004 [Capa A]**: Crear la suite unitaria inicial en `src/lib/__tests__/magic-numbers.test.ts` (7 suites) validando fórmulas oficiales LVBP, H2H sin mutación, fechas `VET (UTC-4)`, determinismo del PRNG, escenarios de hoy y casos borde.

### Capa B — Integración de Datos y API (`engine`)
- [x] **T005 [Capa B]**: Implementar `getMagicNumbersContext` en `src/lib/supabase.ts` reutilizando `getStandings` y `getCanonicalSeasonGames(season, "regular")` con normalización de fechas a `VET (UTC-4)` y respaldo de `src/data/lvbp_full_calendar_2026_27.json` para el calendario restante (manteniendo `getScheduledGames` intacto).
- [x] **T006 [Capa B]**: Enriquecer la respuesta de fase regular en `src/app/api/standings/route.ts` con `magicNumbers`, manteniendo compatibilidad hacia atrás para los demás campos y fases.

### Capa C — Interfaz de Usuario Inicial en `/standings` y `/` (`ui`)
- [x] **T007 [Capa C]**: Crear `src/components/standings/magic-numbers-card.tsx` para la pestaña `"Números Mágicos"` en `/standings`.
- [x] **T008 [Capa C]**: Añadir la columna determinística `M#` (`compactTop4.display` + tooltip y resumen en fila móvil expandible) en `src/components/standings/standings-table.tsx`, estrictamente sin datos ni simulaciones Monte Carlo.
- [x] **T009 [Capa C]**: Integrar la pestaña `"Números Mágicos"`, `initialTab` y el soporte de deep-link `?tab=magic` (con `await searchParams` de Next.js 16) en `src/components/standings/standings-view.tsx` y `src/app/standings/page.tsx`.
- [x] **T010 [Capa C]**: Añadir franja resumen del Número Mágico de Leones del Caracas (`695`) con enlace a `/standings?tab=magic` y columna `M#` en la tabla preview de `src/app/page.tsx`.

### Capa D & E — Documentación y Verificación Fase 1 (`specs` & `verifier`)
- [x] **T011 [Capa D]**: Redactar `specs/042-magic-number-clinch-tracker/{spec.md, plan.md, tasks.md}` y `implementation.md`.
- [x] **T012 [Capa E]**: Ejecutar verificación integral de Fase 1 (20 suites TS, 4 suites MJS, ESLint, `tsc --noEmit`, `npm run build`, comprobación empírica en vivo 2026/2025 y auditoría de guardrails), culminando en commit `cfd03bc`.

---

## Fase 2 — Solver Max-Flow por Calendario, Escenarios de Cierre y Duelos/Choques Entre Rivales

### Capa A — Extensión de Contratos, Max-Flow y Suite 8 (`engine` & `engine-tests`)
- [x] **T013 [Fase 2 — Capa A]**: Extender `src/types/magic-numbers.ts` con `FinishRecordScenario`, `DirectMatchupGame`, `RivalClashGame`, `RivalClashesSummary`, campos `scheduleWinsToClinch` / `scheduleSavings` / `scheduleClinched` / `scheduleEliminated` en `MilestoneMagicInfo`, y `finishScenarios` / `directMatchups` / `rivalClashes` en `TeamMagicNumbers`.
- [x] **T014 [Fase 2 — Capa A]**: Implementar solver Max-Flow acotado al calendario (`edmondsKarpMaxFlow`, `canRivalsBlockTeam`, `computeScheduleWinsToClinch`, `isScheduleEliminatedFromTopK`, guardia `hasCompleteSchedule`), escenarios de cierre (`finishScenarios` con garantías `✓ 100%`), `directMatchups`, `rivalClashes` y optimización de rutas calientes (`runScheduleSimulations`, `computeEarliestPossibleDatesForTeam`, podas planas para ejecución `< 250ms`) en `src/lib/magic-numbers-engine.ts`.
- [x] **T015 [Fase 2 — Capa A]**: Añadir **Suite 8** en `src/lib/__tests__/magic-numbers.test.ts` (snapshot real 2026-12-07, casos `scheduleClinched`/`scheduleEliminated`, `finishScenarios`, `directMatchups`, `rivalClashes` y aserción de rendimiento `< 250ms`).

### Capa C — Actualización de Interfaz de Usuario (`ui`)
- [x] **T016 [Fase 2 — Capa C]**: Actualizar `src/components/standings/magic-numbers-card.tsx` (métricas `{scheduleWinsToClinch}G por calendario` y `-{scheduleSavings} por choques entre rivales`, `"Escenarios de Cierre — Posibles Resultados de Rivales"` y `"Duelos Directos y Choques Entre Rivales"`), `src/components/standings/standings-table.tsx` (`({scheduleWinsToClinch}G cal.)` determinístico en fila expandible móvil) y `src/app/page.tsx` (`M# {display} ({scheduleWinsToClinch}G por calendario)` en la franja de Leones).

### Capa D & E — Documentación y Verificación Final Fase 2 (`specs` & `verifier`)
- [x] **T017 [Fase 2 — Capas D & E]**: Actualizar `specs/042-magic-number-clinch-tracker/{spec.md, plan.md, tasks.md, implementation.md}` y ejecutar la verificación integral completa de Fase 2 (20/20 suites TS con 8 suites en `magic-numbers.test.ts`, 4/4 MJS, ESLint, `tsc --noEmit`, `npm run build`, validación empírica en vivo 2026/2025 y auditoría de guardrails UI).
