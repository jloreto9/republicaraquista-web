# Plan Técnico 041: Ajuste por Factor de Parque Empírico en `wRC+`, `OPS+`, `ERA+`, `FIP+` y Unificación de Fórmulas

**Slug:** `041-park-adjusted-plus-stats`  
**Fecha:** 2026-12-02

---

## 1. Estrategia y Fuente de Verdad

Siguiendo las reglas de fuente única de verdad (`CLAUDE.md`) y minimalismo (`Ponytail`):
- **Una sola fuente empírica de Factores de Parque:** Reutilizar el modelo iterativo controlado por fuerza de equipo y estabilización bayesiana ($k=30$) de `src/lib/park-factors-service.ts`, exponiendo `getCanonicalRunParkFactorMap(scope = "multi")` con fallback ligero a la tabla `games` (sin escanear `batting_stats`).
- **Módulo hoja sin ciclos (`stadiums-service.ts`):** Extraer `DEFAULT_TEAM_VENUE_ID`, `resolveCanonicalVenueId`, `resolveTeamHomeVenueId` (incluyendo Tiburones `698` en `"universitario"` desde `2025`) y `computeFallback5050ParkFactor` hacia `src/lib/stadiums-service.ts`, manteniendo carga dinámica (`await import("./park-factors-service")`) en `src/lib/supabase.ts`.
- **Una sola fórmula canónica de `wRC+`:** Exportar `computeCanonicalWrcPlus` y `LVBP_WOBA_WEIGHTS` desde `src/lib/supabase.ts`, y hacer que `awards-engine.ts`, `matchup-engine.ts` y `tango-lineup-engine.ts` consuman los valores enriquecidos o deleguen a la función canónica.
- **Línea base de liga sin sesgo de equipo:** Calcular `LeagueBattingPlusEnv` y `LeaguePitchingPlusEnv` sobre el pool completo de la LVBP antes de aplicar filtros por `targetTeamId`.
- **UI sin cambios estructurales:** Mantener intactas las columnas de tablas y actualizar únicamente atributos `title`, leyendas y pie de tarjeta canvas.

---

## 2. Arquitectura y Flujo de Datos

```text
[src/lib/stadiums-service.ts (hoja pura)]
   ├─ resolveCanonicalVenueId(venue, homeTeamId)
   ├─ resolveTeamHomeVenueId(teamId, season)       ──► 698 -> "universitario" (>=2025)
   └─ computeFallback5050ParkFactor(teamId, map, s) ──► 0.5 * homePf + 0.5
        ▲                                                   ▲
        │ (static import)                                   │ (dynamic import)
[src/lib/park-factors-service.ts]                   [src/lib/supabase.ts]
   └─ getCanonicalRunParkFactorMap("multi") ◄────────── getBattingStats / getPitchingStats
        (MLB API -> fallback games only, k=30)           ├─ Pondera PF por PA / Outs juego a juego
                                                         ├─ Calcula LeagueEnv sobre pool completo LVBP
                                                         ├─ computeCanonicalWrcPlus (FanGraphs aditivo)
                                                         ├─ OPS+ / ERA+ / FIP+ ajustados por PF
                                                         └─ Aplica targetTeamId / minAb / minIp / limit
                                                               │
         ┌─────────────────────────────────────────────────────┴──────────────────────┐
         ▼                                                                            ▼
[Motores Unificados]                                                          [UI Layer D]
 ├─ awards-engine.ts (wrcPlus directo + ERA- con PF)                           ├─ batting-table.tsx
 ├─ matchup-engine.ts (wOBA c/ HBP+SF + computeCanonicalWrcPlus)               ├─ pitching-table.tsx
 └─ tango-lineup-engine.ts (prioriza stats.woba / stats.wrcPlus)               ├─ stathead-individual-search.tsx
                                                                               ├─ awards-view.tsx
                                                                               ├─ player-general-stats-card.tsx
                                                                               ├─ matchup-view.tsx
                                                                               └─ matchup-card-canvas.ts
```

---

## 3. Archivos Afectados

### Capa A — Tipos, Estadios y Factores de Parque (`core-engine`)
- `src/types/sports.ts`: `parkFactor?: number` en `BattingStats` y `PitchingStats`.
- `src/lib/stadiums-service.ts`: `DEFAULT_TEAM_VENUE_ID`, `resolveCanonicalVenueId`, `resolveTeamHomeVenueId`, `computeFallback5050ParkFactor`.
- `src/lib/park-factors-service.ts`: `runParkFactorsCache`, `fetchSupabaseRegularRunsGames`, `getCanonicalRunParkFactorMap`.

### Capa B — Motor de Datos y Estadísticas (`core-engine`)
- `src/lib/supabase.ts`: `computeCanonicalWrcPlus`, `LeagueBattingPlusEnv`, `LeaguePitchingPlusEnv`, `venue`/`home_team_id` en consultas `games!inner(...)`, ponderación juego a juego por `AP`/`outs` con respaldo 50/50, y desacoplamiento de baseline de liga respecto a `targetTeamId`.

### Capa C — Unificación de Motores y Pruebas (`core-engine`)
- `src/lib/awards-engine.ts`: reutilización de `player.wrcPlus` / `computeCanonicalWrcPlus` y ajuste de `eraMinus` por `parkFactor`.
- `src/lib/matchup-engine.ts`: corrección de `computeWoba`, `computeWrcPlus` y `CARD_FOOTER_NOTE`.
- `src/lib/tango-lineup-engine.ts`: priorización de `stats.woba` y `stats.wrcPlus`.
- `src/lib/__tests__/plus-stats.test.ts`, `park-factors.test.ts`, `awards-engine.test.ts`, `matchup-card.test.ts`, `test/best-available-lineup.test.mjs`, `test/gamecenter-lineup-optimizer.test.mjs`.

### Capa D — Interfaz de Usuario y Documentación (`ui-polish`)
- `src/components/stats/batting-table.tsx`
- `src/components/stats/pitching-table.tsx`
- `src/components/stats/stathead-individual-search.tsx`
- `src/components/stats/awards-view.tsx`
- `src/components/stats/splits/player-general-stats-card.tsx`
- `src/components/matchup/matchup-view.tsx`
- `src/lib/matchup-card-canvas.ts`
- `specs/041-park-adjusted-plus-stats/{spec.md, plan.md, tasks.md}`
- `specs/041-park-adjusted-plus-stats/implementation.md` (al cierre tras verificación)

---

## 4. Plan de Rollback

1. `parkFactor` es una propiedad opcional en `BattingStats` y `PitchingStats`; los componentes UI muestran tooltips genéricos si `parkFactor` está ausente.
2. Si `getCanonicalRunParkFactorMap` falla o retorna vacío, `parkFactor` toma valor neutro `1.000`, degradando con seguridad al comportamiento sin ajuste de parque.
3. No hay migraciones de base de datos; cualquier reversión se resuelve con `git revert` sobre los archivos fuente modificados.
