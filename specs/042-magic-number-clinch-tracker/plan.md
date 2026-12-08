# Plan Técnico 042: Rastreador de Números Mágicos, Eliminación y Escenarios de Clasificación LVBP

**Slug:** `042-magic-number-clinch-tracker`  
**Fecha:** 2026-12-07

---

## 1. Estrategia y Fuente de Verdad

Siguiendo las reglas de fuente única de verdad (`CLAUDE.md`) y minimalismo (`Ponytail`):
- **Motor puro y sin efectos colaterales (`src/lib/magic-numbers-engine.ts`):** Toda la aritmética de Números Mágicos (`56 + 1 - W - L_rival`), Eliminación (`E#`), desempate H2H (`-1 en empate directo` sin mutar el oficial), solver exacto Max-Flow acotado al calendario (`edmondsKarpMaxFlow`), rango posible de posiciones, `minPathText`, fecha mínima, escenarios del día, escenarios de cierre (`finishScenarios`), duelos directos (`directMatchups`), choques entre rivales (`rivalClashes`) y proyección día a día con PRNG determinístico (`mulberry32`) vive en un único módulo puro en TypeScript.
- **Optimización de rutas calientes (`< 250ms`):** Aislamiento de simulaciones en `runScheduleSimulations`, cálculo agrupado `computeEarliestPossibleDatesForTeam`, podas tempranas y reducción de pares unidireccionales en `canRivalsBlockTeamFlat` / `isScheduleEliminatedFromTopKFlat`, y guardia `hasCompleteSchedule` para proteger pruebas parciales.
- **Reutilización de la fuente canónica de juegos (`src/lib/supabase.ts`):** `getMagicNumbersContext(season)` consume `getStandings` y `getCanonicalSeasonGames(season, "regular")` (que ya reconcilia Supabase + MLB Stats API con caché y deduplicación por `gamePk`), normalizando fechas a `VET (UTC-4)` y usando [`src/data/lvbp_full_calendar_2026_27.json`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/data/lvbp_full_calendar_2026_27.json) únicamente como respaldo para fechas futuras faltantes, manteniendo `getScheduledGames` intacto.
- **Enriquecimiento no disruptivo en `/api/standings`:** Agregar `magicNumbers` en la respuesta de fase regular sin alterar las claves existentes (`success`, `season`, `phase`, `count`, `data`).
- **UI determinística y modular:**
  - `StandingsTable` muestra únicamente el número mágico determinístico (`M#`, `✓`, `E#`, `COM`, `✗`) y resumen por calendario en fila expandible móvil, manteniendo la tabla oficial libre de Monte Carlo e iteraciones.
  - `MagicNumbersCard` encapsula la pestaña **"Números Mágicos"** en `/standings?tab=magic`, incluyendo las tarjetas de objetivos con `scheduleWinsToClinch` / `scheduleSavings`, la tabla **"Escenarios de Cierre — Posibles Resultados de Rivales"** y el panel dual **"Duelos Directos y Choques Entre Rivales"**.
  - `app/page.tsx` reutiliza `getMagicNumbersContext` + `computeMagicNumbersReport` para mostrar la franja resumen de Leones del Caracas (`695`) con enlace a `/standings?tab=magic` y poblar `M#` en el preview de tabla.

---

## 2. Arquitectura y Flujo de Datos

```text
[src/lib/supabase.ts]
   └─ getMagicNumbersContext(season) -> MagicNumbersContext
        ├─ getStandings + getCanonicalSeasonGames(season, "regular") ──► playedGames, H2H, VET (UTC-4)
        └─ fallback: src/data/lvbp_full_calendar_2026_27.json ──► scheduledGames, remainingPairs
              │
              ▼
[src/lib/magic-numbers-engine.ts (motor puro)] ◄──── [src/types/magic-numbers.ts]
   └─ computeMagicNumbersReport(...) -> MagicNumbersReport
        ├─ Oficial M# = 56 + 1 - W - L_rival (firstPlace, top4, top5, top6)
        ├─ Eliminación E# = 56 + 1 - W_umbral - L
        ├─ H2H no mutante: h2hAdjustedMagicNumber ("-1 en empate directo")
        ├─ Max-Flow (edmondsKarpMaxFlow + hasCompleteSchedule):
        │    ├─ computeScheduleWinsToClinch -> scheduleWinsToClinch & scheduleSavings
        │    └─ isScheduleEliminatedFromTopK -> scheduleClinched / scheduleEliminated
        ├─ Rango posible (bestPossibleRank .. worstPossibleRank), compactTop4 & minPathText
        ├─ computeEarliestPossibleDatesForTeam & todayScenarios (VET UTC-4)
        ├─ runScheduleSimulations (mulberry32) -> P50/P25–P75 + finishScenarios (c/ ✓ 100%)
        └─ directMatchups (impacto -2) & rivalClashes (contenderAbbrs, totalMutualGames, upcomingClashes)
              │
              ├──────────────────────────────────────────────────┐
              ▼                                                  ▼
[API: src/app/api/standings/route.ts]               [Server Pages & UI]
   └─ phase === "regular" -> adjunta magicNumbers    ├─ src/app/standings/page.tsx (?tab=magic)
                                                     │    └─ StandingsView -> StandingsTable (M#)
                                                     │                    -> MagicNumbersCard
                                                     └─ src/app/page.tsx
                                                          ├─ Franja resumen Leones (695)
                                                          └─ StandingsTable preview (M#)
```

---

## 3. Archivos Afectados

### Capa A — Contratos y Motor Puro (`core-engine` & `engine-tests`)
- `src/types/magic-numbers.ts` *(nuevo + extendido Fase 2)*: contratos base + `FinishRecordScenario`, `DirectMatchupGame`, `RivalClashGame`, `RivalClashesSummary` y campos `schedule*`.
- `src/lib/magic-numbers-engine.ts` *(nuevo + extendido Fase 2)*: motor determinístico + solver Max-Flow (`edmondsKarpMaxFlow`), `runScheduleSimulations`, escenarios de cierre, duelos directos y choques entre rivales.
- `src/lib/__tests__/magic-numbers.test.ts` *(nuevo + Suite 8 Fase 2)*: 8 suites cubriendo fórmulas LVBP, H2H, escenarios diarios, VET UTC-4, determinismo, solver Max-Flow, escenarios de cierre, duelos/choques y rendimiento `< 250ms`.

### Capa B — Datos y API (`core-engine`)
- `src/lib/supabase.ts`: exportación de `getMagicNumbersContext` reutilizando `getCanonicalSeasonGames` + respaldo de `src/data/lvbp_full_calendar_2026_27.json` con normalización VET (UTC-4).
- `src/app/api/standings/route.ts`: incorporación de `magicNumbers` en respuestas de fase `"regular"`.

### Capa C — Interfaz de Usuario (`ui`)
- `src/components/standings/magic-numbers-card.tsx` *(nuevo + Fase 2)*: vista de la pestaña **"Números Mágicos"**, hitos con métricas por calendario, tabla **"Escenarios de Cierre — Posibles Resultados de Rivales"** y paneles **"Duelos Directos y Choques Entre Rivales"**.
- `src/components/standings/standings-table.tsx`: columna determinística `M#` en móvil/escritorio y resumen determinístico en fila expandible móvil (sin datos Monte Carlo).
- `src/components/standings/standings-view.tsx`: pestaña `"Números Mágicos"` e `initialTab` sincronizado con `?tab=magic`.
- `src/app/standings/page.tsx`: lectura de `await searchParams` (`?tab=magic`), carga de `getMagicNumbersContext` y paso de props a `StandingsView`.
- `src/app/page.tsx`: franja resumen de Leones del Caracas (incluyendo `scheduleWinsToClinch` cuando `scheduleSavings > 0`) y columna `M#` en preview de posiciones.

### Capa D — Documentación Spec-Kit (`specs`)
- `specs/042-magic-number-clinch-tracker/{spec.md, plan.md, tasks.md, implementation.md}`.

---

## 4. Plan de Rollback

1. Las props nuevas en `StandingsTable` y `StandingsView` son opcionales o tienen valores por defecto seguros (`"standings"` si `tab` es inválido o ausente), preservando la visualización estándar si falla la carga de `magicNumbers`.
2. Los campos añadidos en Fase 2 (`scheduleWinsToClinch`, `finishScenarios`, `directMatchups`, `rivalClashes`) son retrocompatibles y no rompen consumidores de Fase 1; `hasCompleteSchedule` protege cualquier entrada parcial.
3. No existen migraciones de base de datos ni mutaciones de esquema en Supabase (`games`, `standings`, etc.); cualquier reversión se ejecuta limpiamente con `git revert` o eliminando los archivos nuevos de Spec 042.
