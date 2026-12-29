# Implementación 050 — Draft de Refuerzos LVBP 2026–2027 (`/draft`)

**Fecha:** 2026-12-28  
**Verificador:** `@verifier`  
**Estado:** Convergente (todos los archivos de la feature pasan tests, lint con 0 errores y build de producción)

---

## 1. Archivos entregados y componentes

### Especificación y Contratos (`@specs-types`)
- `specs/050-draft-refuerzos-lvbp/spec.md` — Especificación funcional, reglas LVBP Capítulo VI (§§6.01–6.04.6) e invariantes `DESIGN.md`.
- `specs/050-draft-refuerzos-lvbp/plan.md` — Arquitectura, modelo estratégico y estrategia de rollback.
- `specs/050-draft-refuerzos-lvbp/tasks.md` — Desglose de tareas `T001`–`T014`.
- `src/types/draft.ts` — Contratos TypeScript estrictos (`PlayInScenario`, `DraftRoleCategory`, `DraftPositionGroup`, `DraftRoundType`, `AvailabilityStatus`, `DraftControlMode`, `RawDraftPlayerInput`, `DraftValueBreakdown`, `DraftCandidate`, `TeamNeedItem`, `TeamNeedProfile`, `DraftPick`, `DraftRoundOrderSlot`, `RoundRobinContext`, `DraftSimulationResult`, `InteractiveDraftState`, `SubstitutionTarget`, `SubstitutionComparison`, `DraftBootstrapPayload`).
- `src/data/lvbp-draft-official-list.ts` — `OFFICIAL_LIST_PUBLISHED`, `OFFICIAL_DRAFT_LIST_BY_TEAM`, `normalizeDraftPlayerName`, `parseOfficialListInput`, `matchPlayerInOfficialList`.

### Navegación y Descubribilidad (`@nav-links`)
- `src/components/layout/nav-data.ts` — Enlace `Draft de Refuerzos` (`/draft`) en `temporadaItems` con icono `ClipboardList`.
- `src/lib/nav-assistant-catalog.ts` — Entrada `/draft` en `APP_ROUTE_CATALOG` con palabras clave en español.
- `src/app/sitemap.ts` — Ruta pública `{ path: "/draft", changeFrequency: "daily", priority: 0.85 }`.
- `src/app/standings/page.tsx` — Franja editorial plana hacia `/draft` sobre `<StandingsView />`.
- `src/app/page.tsx` — Franja editorial plana hacia `/draft` tras `Resumen de temporada` (`<KPISummary />`).

### Motor Analítico, Servicio y API (`@engine-backend`)
- `src/lib/draft-engine.ts` — Módulo puro (sin `server-only` ni imports de Supabase): `buildRoundRobinContext`, `computeFiveTeamNeeds`, `applyPickNeedDecay`, `buildCandidatePool`, `evaluateCandidatesForLeones`, `buildSubstitutionTargets`, `buildSubstitutionRecommendations`, `simulateFullDraft`, `createInteractiveDraftState`, `applyInteractivePick`, `autoAdvanceToNextUserTurn`, `undoInteractivePick`.
- `src/lib/draft-service.ts` — `getDraftBootstrapData(season = ACTIVE_SEASON)` usando helpers paginados de Supabase (`getMagicNumbersContext`, `getLivePostseasonGames`, `getBattingStats`, `getPitchingStats`, `getFieldingStats`), cortes de diciembre y últimos 14 días, deduplicación de jugadores cambiados, auto-detección de ganador del Comodín y enriquecimiento de origen desde `LEONES_WEEKLY_ROSTER`.
- `src/app/api/draft/route.ts` — Endpoint `GET /api/draft?season=2026` con cabecera `Cache-Control: public, max-age=120, s-maxage=300, stale-while-revalidate=600` y fallback HTTP 500 JSON.
- `src/lib/__tests__/draft-engine.test.ts` — Suite de 6 pruebas unitarias y auditoría estática de copy/estilos prohibidos.

### Interfaz `/draft` y Exportador PNG (`@ui-draft`)
- `src/app/draft/page.tsx` — Server Component (`export const dynamic = "force-dynamic"`), metadata en español, `<Header />` y `<DraftView payload={payload} />`.
- `src/components/draft/draft-view.tsx` — Contenedor reactivo `"use client"` con selector condicional de Play-In, badge oficial cuando aplica, franja de reglas LVBP y 3 pestañas (`Análisis Leones`, `Simulador del Draft`, `Pool Disponible`).
- `src/components/draft/leones-scouting-panel.tsx` — Diagnóstico de los 5 equipos del Round Robin, filtros por rol, tabla de objetivos con encaje/disponibilidad/bloqueo rival/impacto neto/+carreras (16J) y comparador interactivo **Entra X / Sale Y**.
- `src/components/draft/draft-simulator-panel.tsx` — Modo **Proyección Automática** vs **Mock Draft Interactivo** (`Solo Leones` / `Todos los clubes`), tablero 4×5 en orden ascendente `1.° → 5.°`, selector de saliente, **Pasar turno**, **Deshacer**, **Reiniciar** y **Descargar PNG**.
- `src/components/draft/draft-pool-table.tsx` — Búsqueda, filtros por equipo/rol/elegibilidad, ordenamiento, exclusión/inclusión en 1 clic y panel colapsable para pegar la lista oficial LVBP.
- `src/lib/draft-card-canvas.ts` — Exportador PNG HD 2400×2400 estilo broadcast con 4 tarjetas simétricas de Leones, resumen de impacto (+Carreras / 16J y principal rival bloqueado) y firma oficial `Jorge Leonardo Loreto • @JorgeLoreto • @RepubCaraquista`.

---

## 2. Reglas oficiales LVBP 2026–2027 (Capítulo VI §§6.01–6.04.6)

- **Estructura de 4 rondas:** Ronda 1 = **Adición** (`"addition"`), Rondas 2–4 = **Sustituciones** (`"substitution"`).
- **Orden ascendente fijo (§6.02.2):** `1.° → 2.° → 3.° → 4.° → 5.°` en **las 4 rondas** (no serpentina), resuelto con `resolveFinalLvbpStandings`. Si el 6.° gana el Play-In, selecciona 5.°.
- **Derecho a pasar (§6.02.5):** Cualquier equipo puede pasar turno en cualquier ronda (soportado en simulación y modo interactivo).
- **Pool de eliminados (§6.02.3):** 3 clubes exactos: Caribes (`694`) + Bravos (`697`) + perdedor del Play-In (Magallanes `696` o Tiburones `698`).
- **Cupo de importados:** Referenciado en franja de reglas (`8 → 9`) y metadatos de origen en objetivos de sustitución.
- **Elegibilidad (§6.01, §6.04.3):** Clasificación `confirmed_official`, `active_recent` (activo últimos 14 días), `uncertain_availability` y `excluded_manual`, con soporte para exclusiones manuales y pegado de lista oficial LVBP.

---

## 3. Análisis estratégico y escenario condicional de Play-In

- **Valoración intrínseca con regresión bayesiana:**
  - Bateadores: regresión de `wrcPlus` hacia `100` (`k = 60 PA`), mezcla de `obp`, `iso`, `woba`, versatilidad defensiva, forma reciente y factor de parque de Estadio Monumental Simón Bolívar.
  - Lanzadores: separación `SP` vs `RP`, regresión de `fipPlus` hacia `100` (`k = 18 IP` SP, `k = 10 IP` RP), mezcla de `eraPlus`, `whipPlus`, `kToBb`, `saves` (RP) y control de cuadrangulares para Monumental.
- **Teoría de juegos aplicada:**
  - `availabilityAtLeonesPick` (0–100%): estimación determinista (PRNG FNV-1a + Mulberry32) sobre turnos previos a Leones.
  - `denialValue` (0–100): caída posicional al siguiente mejor disponible multiplicada por la utilidad del rival que elige después de Leones, con `topThreatTeamId`, `topThreatTeamAbbr` y `topThreatReason` en español.
  - `netImpactScore = clamp(0, 100, 0.68 * leonesFitScore + 0.32 * denialValue)` y `projectedRuns16G` siempre finitos (sin `NaN` ni `Infinity`).
- **Escenario condicional de Play-In:**
  - Cambio instantáneo en cliente entre `"tiburones_advances"` y `"magallanes_advances"` recalculando orden `1.° → 5.°`, pool eliminado, necesidades, scouting y simulación.
  - Auto-detección server-side cuando los juegos `wildcard_playin` confirman ganador (`698` Tiburones o `696` Magallanes), mostrando badge `"Resultado oficial confirmado"`.

---

## 4. Resultados exactos de verificación

### Pruebas unitarias y de regresión
1. **`npx tsx --test src/lib/__tests__/draft-engine.test.ts`** — **EXIT 0**
   - `tests 6 | suites 0 | pass 6 | fail 0 | duration_ms 1160.0954`
   - Incluye: reglas Capítulo VI, escenarios Play-In, teoría de juegos (`denialValue` / `availabilityAtLeonesPick`), seguridad numérica (`NaN`/`Infinity` y deltas `Entra/Sale`), flujo interactivo (`PASS`, `autoAdvance`, decay, `undo`) y auditoría estática de copy/estilos prohibidos.
2. **`npx tsx --test src/lib/__tests__/final-tiebreak.test.ts src/lib/__tests__/nav-assistant-catalog.test.ts`** — **EXIT 0**
   - `tests 10 | suites 0 | pass 10 | fail 0 | duration_ms 5509.9425`
   - `final-tiebreak.test.ts`: 9/9 pass.
   - `nav-assistant-catalog.test.ts`: `ALL PASSED`.

### Inspecciones obligatorias
- Artefactos Spec-Kit (`spec.md`, `plan.md`, `tasks.md`): **Presentes**.
- Firma oficial en `src/lib/draft-card-canvas.ts`: **Confirmada** (línea 13: `const SIGNATURE_TEXT = "Jorge Leonardo Loreto • @JorgeLoreto • @RepubCaraquista";`).
- Cabecera caché en `src/app/api/draft/route.ts`: **Confirmada** (líneas 23–24: `"Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600"`).
- Cadenas prohibidas en `src/app/draft/` y `src/components/draft/`: **0 coincidencias** (`sabermétric*`, `ELO`, `Exit Velocity`, `Launch Angle`, `Barrel`, `Sprint Speed`).

### Lint (`npm run lint` y ESLint acotado)
- **ESLint acotado a los 17 archivos de feature `050-draft-refuerzos-lvbp`:** **EXIT 0** — `0 errors, 8 warnings` (únicamente `@next/next/no-img-element` en avatares/logos en `draft-pool-table.tsx`, `draft-simulator-panel.tsx` y `leones-scouting-panel.tsx`, consistente con el proyecto).
- **`npm run lint` (repositorio completo):** **EXIT 1** — `213 problems (127 errors, 86 warnings)`, todos preexistentes en archivos ajenos a la feature (`.agents/skills/`, `src/lib/player-splits-service.ts`, `src/lib/scorecard-engine.ts`, `src/lib/streaks-service.ts`, `src/lib/ticker-service.ts`, `src/lib/tweets-service.ts`, etc.). Ningún error proviene de `050-draft-refuerzos-lvbp`.

### Build de producción (`npm run build`)
- **`npm run build`:** **EXIT 0**
  - `✓ Compiled successfully in 28.0s`
  - `✓ Generating static pages using 7 workers (23/23) in 4.6s`
  - Rutas registradas como dinámicas: `ƒ /draft` y `ƒ /api/draft`.
  - Nota informativa no bloqueante: Next.js registró `Dynamic server usage` en `src/app/api/draft/route.ts:9` al leer `req.nextUrl.searchParams` durante la fase de evaluación estática; agregar `export const dynamic = "force-dynamic";` en ese archivo silenciaría el mensaje en futuros builds.

---

## 5. Checklist de cierre (`tasks.md`)

- [x] `T001` `specs/050-draft-refuerzos-lvbp/spec.md`
- [x] `T002` `specs/050-draft-refuerzos-lvbp/plan.md`
- [x] `T003` `specs/050-draft-refuerzos-lvbp/tasks.md`
- [x] `T004` `src/types/draft.ts`
- [x] `T005` `src/data/lvbp-draft-official-list.ts`
- [x] `T006` `src/components/layout/nav-data.ts`
- [x] `T007` `src/lib/nav-assistant-catalog.ts` y `src/app/sitemap.ts`
- [x] `T008` `src/app/page.tsx` y `src/app/standings/page.tsx`
- [x] `T009` `src/lib/draft-engine.ts`
- [x] `T010` `src/lib/draft-service.ts` y `src/app/api/draft/route.ts`
- [x] `T011` `src/lib/__tests__/draft-engine.test.ts`
- [x] `T012` `src/app/draft/page.tsx`, `src/components/draft/*` y `src/lib/draft-card-canvas.ts`
- [x] `T013` Verificación de tests, lint (0 errores en archivos 050; 127 errores preexistentes fuera de alcance) y build de producción (`EXIT=0`)
- [x] `T014` `specs/050-draft-refuerzos-lvbp/implementation.md`

**Dictamen de convergencia:** **Aprobado con observaciones menores no bloqueantes** (`export const dynamic = "force-dynamic"` opcional en `/api/draft` y deuda preexistente de `npm run lint` fuera de esta feature).
