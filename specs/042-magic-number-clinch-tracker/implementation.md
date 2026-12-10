# Informe de Implementación y Verificación 042: Rastreador de Números Mágicos, Eliminación y Escenarios de Clasificación LVBP

**Slug:** `042-magic-number-clinch-tracker`  
**Fecha:** 2026-12-09  
**Estado:** Implementado y Verificado — Fase 1, Fase 2 y Fase 3 (Converged)

---

## 1. Resumen de Archivos Entregados

### Capa A — Contratos de Tipos, Motor Puro, Solver Max-Flow y Pruebas (`engine` & `engine-tests`)
- [`src/types/magic-numbers.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/types/magic-numbers.ts): contratos TypeScript completos (`MilestoneKey`, `MilestoneStatus`, `H2HStatus`, `DatedScheduledGame`, `PlayedRegularGame`, `H2HRecord`, `FinishRecordScenario`, `DirectMatchupGame`, `RivalClashGame`, `RivalClashesSummary`, `MilestoneMagicInfo` con `scheduleWinsToClinch`/`scheduleSavings`/`scheduleClinched`/`scheduleEliminated`, `TodayScenarioAlert`, `CompactMagicBadge`, `TeamMagicNumbers` con `finishScenarios`/`directMatchups`/`rivalClashes`, y `MagicNumbersReport`).
- [`src/lib/magic-numbers-engine.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/magic-numbers-engine.ts):
  - Motor determinístico puro (`TOTAL_LVBP_REGULAR_GAMES = 56`, `formatShortSpanishDate`, `formatDateWindow`, `computeMagicNumbersReport`) con cálculo oficial de `M#` (`56 + 1 - W - L_rival`), `E#` e indicador H2H no mutante (`h2hAdjustedMagicNumber` / `"-1 en empate directo"`).
  - Solver exacto Max-Flow acotado al calendario (`edmondsKarpMaxFlow`, `canRivalsBlockTeam`, `computeScheduleWinsToClinch`, `isScheduleEliminatedFromTopK`, guardia `hasCompleteSchedule`) con variantes planas optimizadas y podas tempranas (`canRivalsBlockTeamFlat`, `isScheduleEliminatedFromTopKFlat`, `runScheduleSimulations`, `computeEarliestPossibleDatesForTeam`).
  - Generación determinística de `todayScenarios` (VET `UTC-4`), mediana `P50` / ventana `P25–P75` vía `mulberry32`, bandas `finishScenarios` (con garantías exactas `✓ 100%`), `directMatchups` (impacto `-2`) y `rivalClashes` (`contenderAbbrs`, `totalMutualGames`, hasta 8 `upcomingClashes`).
- [`src/lib/__tests__/magic-numbers.test.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/__tests__/magic-numbers.test.ts): 8 suites de pruebas unitarias cubriendo fórmulas LVBP, H2H, escenarios de hoy, normalización `VET`, determinismo, snapshot real 2026-12-07, casos `scheduleClinched`/`scheduleEliminated`, `finishScenarios`, `directMatchups`, `rivalClashes` y rendimiento `< 250ms`.

### Capa B — Capa de Datos y API (`engine`)
- [`src/lib/supabase.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/supabase.ts): exportado `getMagicNumbersContext(season)` (`MagicNumbersContext`: `{ season, todayDate, standings, playedGames, scheduledGames, remainingPairs }`) reutilizando `getStandings` y `getCanonicalSeasonGames(season, "regular")` con normalización `VET (UTC-4)` y respaldo de [`src/data/lvbp_full_calendar_2026_27.json`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/data/lvbp_full_calendar_2026_27.json), preservando `getScheduledGames` intacto.
- [`src/app/api/standings/route.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/app/api/standings/route.ts): enriquece respuestas con `phase === "regular"` adjuntando `magicNumbers`.

### Capa C — Interfaz de Usuario (`ui`)
- [`src/components/standings/magic-numbers-card.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/standings/magic-numbers-card.tsx): vista dedicada de la pestaña **"Números Mágicos"** con **"Escenario de Hoy"**, selector de 8 franquicias (Caracas `695` por defecto), 4 tarjetas de hitos (`1° Lugar`, `Top 4 Directo`, `Top 5 Localía Comodín`, `Top 6 Postemporada`) con `{scheduleWinsToClinch}G por calendario`, `-{scheduleSavings} por choques entre rivales`, `"Asegurado por calendario"`, `-1 en empate directo`, sección **"Escenarios de Cierre — Posibles Resultados de Rivales"** (badges `✓ 100%`), sección de 2 paneles **"Duelos Directos y Choques Entre Rivales"** (con toggle `Ver todos (N)`), tabla comparativa de 8 equipos (escritorio + móvil con sub-etiqueta `{scheduleWinsToClinch}G`) y leyenda `M#`/`E#`/H2H.
- [`src/components/standings/standings-table.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/standings/standings-table.tsx): columna determinística `M#` (`compactTop4.display` + tooltip) en escritorio y móvil (grilla de 12 columnas) y resumen determinístico en fila expandible móvil enriquecido con `({scheduleWinsToClinch}G cal.)` cuando `scheduleSavings > 0`, sin datos ni llamadas Monte Carlo.
- [`src/components/standings/standings-view.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/standings/standings-view.tsx): pestaña **"Números Mágicos"** (`Target`), prop `initialTab` y propagación de `magicByTeamId` hacia `StandingsTable`.
- [`src/app/standings/page.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/app/standings/page.tsx): lectura Next.js 16 `await searchParams` (`?tab=magic`), carga mediante `getMagicNumbersContext`, cálculo de `computeMagicNumbersReport` y actualización de subtítulo de cabecera.
- [`src/app/page.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/app/page.tsx): fetch único vía `getMagicNumbersContext`, franja resumen de Leones del Caracas (`695`) mostrando `M# {display} ({scheduleWinsToClinch}G por calendario)` cuando `scheduleSavings > 0` con enlace a `/standings?tab=magic`, y `magicByTeamId` en `StandingsTable`.

### Capa D — Documentación Spec-Kit (`specs`)
- [`spec.md`](file:///c:/Users/Administrator/Projets/republicaraquista-web/specs/042-magic-number-clinch-tracker/spec.md), [`plan.md`](file:///c:/Users/Administrator/Projets/republicaraquista-web/specs/042-magic-number-clinch-tracker/plan.md), [`tasks.md`](file:///c:/Users/Administrator/Projets/republicaraquista-web/specs/042-magic-number-clinch-tracker/tasks.md) e `implementation.md`.

---

## 2. Evidencia Observada de Verificación (`verifier`)

### Fase 1 (Commit inicial `cfd03bc`)
- **Suites de pruebas:** 20/20 suites TS (`magic-numbers.test.ts`: 7 suites) y 4/4 suites MJS pasando (`exit 0`); ESLint `exit 0` sobre los 10 archivos; `tsc --noEmit` 0 errores en Spec 042; `npm run build` (`38.8s`, 19/19 páginas estáticas, `exit 0`).

### Fase 2 (Verificación final de convergencia)
- **Suites de pruebas TS (`npx --no-install tsx src/lib/__tests__/*.test.ts` — 20/20 pasando, 0 fallos):**
  - Todas las 20 suites TypeScript pasaron con `exit 0`, incluyendo [`magic-numbers.test.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/__tests__/magic-numbers.test.ts) (`Suite 8 runtimeMs=143.8ms`, `ALL MAGIC NUMBERS TESTS PASSED (8 suites)`).
- **Suites de pruebas MJS (`node --test test/*.test.mjs` — 4/4 pasando, 0 fallos):**
  - `best-available-lineup`, `bullpen-ir-irs`, `calendar-today`, `gamecenter-lineup-optimizer` (`MJS_EXIT:0`).
- **ESLint sobre los 10 archivos de Spec 042 (`npx eslint`):**
  - `ESLINT_EXIT:0` (0 errores, 0 warnings).
- **Typecheck (`npx tsc --noEmit`):**
  - `0` errores en cualquiera de los archivos de Spec 042 (8 errores preexistentes únicamente en archivos ajenos: `calendar-event-modal.tsx` [1], `game-center-view.tsx` [2], `scorecard-base-outs.test.ts` [2], `x-insights.test.ts` [3]).
- **Build de producción (`npm run build` — Next.js 16.3.6 Turbopack):**
  - `BUILD_EXIT:0`, compilado en `9.9s`, `19/19` páginas estáticas generadas en `2.7s`.
- **Verificación empírica en vivo (`getMagicNumbersContext` + `computeMagicNumbersReport`):**
  - **Temporada 2026 (`runtimeMs = 157.8ms` / `184.9ms` < `250ms`):** `asOfDate = '2026-12-07'`, `isSeasonCompleted = false`, `remainingLeagueGames = 56`, `teams = 8`, `hasNaN = false`.
    - `CAR (695, 25-16, 15 rem)`: `M1 = 15` (`schedule = 14`), `M4 = 11` (`schedule = 9`, `savings = 2`), `M5 = 11` (`schedule = 7`, `savings = 4`), `M6 = 6` (`schedule = 5`), `finishScenarios = 6`, `directMatchups = 15`, `rivalClashes.totalMutualGames = 41`, `upcomingClashes = 8`.
    - `ARA (699, 24-17)`: `M1 = 17` (`schedule = 15`), `M4 = 12` (`schedule = 10`, `selfControlled = true`).
    - `LAG (698, 22-21)`: `M4 = 14` (`schedule = 12`, `selfControlled = true`).
    - `MAG (696, 21-21)`: `M4 = 15` (`schedule = 13`, `selfControlled = true`).
  - **Temporada 2025 (`runtimeMs = 0.6ms`):** `isSeasonCompleted = true`, `teams = 8`, `finishScenarios` y `directMatchups` vacíos en los 8 equipos.
- **Auditoría de guardrails e Impeccable (`tasks/lessons.md` #1, #3, #4, #8):**
  - `0` ocurrencias de jerga académica prohibida en archivos de producción o UI de Spec 042 (solo comentario interno en `magic-numbers.test.ts:176`).
  - `0` ocurrencias de `ELO` en cadenas de UI.
  - `0` conteos de iteraciones en cadenas de UI (`3000` únicamente como argumento de código en `standings/page.tsx:53`).
  - `0` referencias o imports de Monte Carlo en `standings-table.tsx`.
  - Artesanía limpia verificada (sin eyebrow chips ni tarjetas anidadas).

### Fase 3 — Unificación de `M#` y `E#` al Calendario Completo, Fechas por Hito y Acotación de Rivales (2026-12-09)
- **Correcciones clave aplicadas:**
  - Unificación de `magicNumber` (`computeScheduleMagicNumberFlat` + `computeScheduleWinsToClinchFlat`) y `eliminationNumber` (`computeScheduleElimNumberFlat`) directamente sobre el calendario completo cuando `hasCompleteSchedule === true`, preservando `classicMagicNumber` y `classicEliminationNumber` como referencia secundaria.
  - Reescritura de `computeEarliestPossibleDatesForTeam` por corte (`k`) independiente con zona permitida `allowedAhead` (`top k-1` rivales), evitando que rivales clave pierdan artificialmente contra equipos fuera del corte.
  - Ampliación de la guardia de flujo máximo dentro de `runScheduleSimulations` a `SCHEDULE_CHECK_MAGIC_GUARD = 6`.
  - Acotación de `buildDirectMatchupsAndRivalClashes` a los contendientes reales de la carrera activa del equipo (excluyendo equipos rezagados fuera de la pelea).
  - Actualización de `magic-numbers-card.tsx`, `standings-table.tsx` y `src/app/page.tsx` para mostrar el `M#` unificado por calendario con la etiqueta secundaria `Clásico: X (-Y por calendario)` cuando aplica.
- **Evidencia observada tras la edición final:**
  - **Suites TS (`npx --no-install tsx src/lib/__tests__/*.test.ts`):** `20/20` pasando (`magic-numbers.test.ts`: `Suite 8 runtimeMs=174.5ms`, `ALL MAGIC NUMBERS TESTS PASSED (8 suites)`).
  - **Suites MJS (`node --test test/*.test.mjs`):** `4/4` pasando (`MJS_EXIT=0`).
  - **ESLint (`npx eslint` sobre los 10 archivos de Spec 042):** `ESLINT_EXIT=0`.
  - **Typecheck (`npx tsc --noEmit`):** `0` errores en archivos de Spec 042 (8 errores preexistentes únicamente en archivos ajenos).
  - **Build (`npm run build`):** Next.js 16.3.6 (Turbopack) compilado en `11.1s`, `19/19` páginas estáticas en `3.1s`, `BUILD_EXIT=0`.
  - **Verificación empírica en vivo (2026-12-09, `runtimeMs = 204.9ms` / `146.7ms`):** `CAR (26-16)`: `M1 = 13` (clásico `14`), `M4 = 8` (clásico `9`, `early4 = 14 Dic`, `prob4 = 18 Dic`), `M5 = 6` (clásico `9`), `M6 = 4` (clásico `5`), `contenders = ['ARA', 'LAR', 'LAG', 'MAG', 'ORI']`, `direct = 10`, `mutual = 19`; `ZUL E6 = 11` (clásico `12`), `MAR E6 = 9` (clásico `10`). Temporada 2025: `isSeasonCompleted = true`, `4` clasificados Top 4, `0` escenarios futuros.
