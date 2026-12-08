# Tareas de Implementación 042: Rastreador de Números Mágicos, Eliminación y Escenarios de Clasificación LVBP

**Slug:** `042-magic-number-clinch-tracker`  
**Fecha:** 2026-12-07

---

## Capa A — Contratos de Tipos, Motor Puro y Pruebas (`core-engine`)

- [x] **T001 [Capa A]**: Definir los contratos de dominio (`MilestoneKey`, `MilestoneMagicInfo`, `TodayScenarioAlert`, `CompactMagicBadge`, `TeamMagicNumbers`, `MagicNumbersReport`) en `src/types/magic-numbers.ts`.
- [x] **T002 [Capa A]**: Implementar el cálculo determinístico de Números Mágicos oficiales (`56 + 1 - W - L_rival`), Números de Eliminación (`E#`), indicador H2H (`h2hAdjustedMagicNumber` / `-1 en empate directo` sin mutar el oficial) y rango de posiciones (`bestPossibleRank` / `worstPossibleRank`) en `src/lib/magic-numbers-engine.ts`.
- [x] **T003 [Capa A]**: Implementar `minPathText`, `earliestPossibleDate`, evaluación de escenarios del día (`todayScenarios` en `VET / UTC-4`) y proyección día a día de fecha probable (`P50` y ventana `P25–P75` mediante `mulberry32` con semilla fija) en `src/lib/magic-numbers-engine.ts`.
- [x] **T004 [Capa A]**: Crear la suite unitaria en `src/lib/__tests__/magic-numbers.test.ts` (7 sub-suites) validando fórmulas oficiales LVBP, H2H sin mutación, fechas `VET (UTC-4)`, determinismo del PRNG, escenarios de hoy y casos borde.

---

## Capa B — Integración de Datos y API (`core-engine`)

- [x] **T005 [Capa B]**: Implementar `getMagicNumbersContext` en `src/lib/supabase.ts` reutilizando `getStandings` y `getCanonicalSeasonGames(season, "regular")` con normalización de fechas a `VET (UTC-4)` y respaldo de `src/data/lvbp_full_calendar_2026_27.json` para el calendario restante (manteniendo `getScheduledGames` intacto).
- [x] **T006 [Capa B]**: Enriquecer la respuesta de fase regular en `src/app/api/standings/route.ts` con `magicNumbers`, manteniendo compatibilidad hacia atrás para los demás campos y fases.

---

## Capa C — Interfaz de Usuario en `/standings` y `/` (`ui-polish`)

- [x] **T007 [Capa C]**: Crear `src/components/standings/magic-numbers-card.tsx` para la pestaña `"Números Mágicos"` en `/standings` (`Escenarios de Hoy`, selector de 8 equipos con Caracas `695` por defecto, 4 tarjetas de metas LVBP, `E#`, badge `-1 en empate directo`, `minPathText`, rango de posiciones, fecha mínima, ventana probable o `"Improbable"` y tabla comparativa, sin menciones a ELO, iteraciones ni lenguaje prohibido).
- [x] **T008 [Capa C]**: Añadir la columna determinística `M#` (`compactTop4.display` + tooltip y resumen en fila móvil expandible) en `src/components/standings/standings-table.tsx`, estrictamente sin datos ni simulaciones Monte Carlo.
- [x] **T009 [Capa C]**: Integrar la pestaña `"Números Mágicos"`, `initialTab` y el soporte de deep-link `?tab=magic` (con `await searchParams` de Next.js 16) en `src/components/standings/standings-view.tsx` y `src/app/standings/page.tsx`.
- [x] **T010 [Capa C]**: Añadir franja resumen del Número Mágico de Leones del Caracas (`695`) con enlace a `/standings?tab=magic` y columna `M#` en la tabla preview de `src/app/page.tsx`.

---

## Capa D — Documentación Spec-Kit (`specs`)

- [x] **T011 [Capa D]**: Redactar `specs/042-magic-number-clinch-tracker/{spec.md, plan.md, tasks.md}` y el borrador inicial de `implementation.md`.

---

## Capa E — Verificación Integral (`verifier` & `coordinator`)

- [x] **T012 [Capa E]**: Ejecutar 20 suites TS (`magic-numbers.test.ts` y existentes), 4 suites MJS, ESLint sobre los 10 archivos, `npx tsc --noEmit`, `npm run build`, verificación empírica en vivo 2026/2025 y auditoría de guardrails UI (`tasks/lessons.md` #1, #3, #4, #8), cerrando `specs/042-magic-number-clinch-tracker/implementation.md` con la evidencia observada.
