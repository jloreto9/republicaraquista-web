# Spec 041: Ajuste por Factor de Parque Empírico en `wRC+`, `OPS+`, `ERA+`, `FIP+` y Unificación de Fórmulas

**Slug:** `041-park-adjusted-plus-stats`  
**Autor:** Jorge Leonardo Loreto & Swarm  
**Fecha:** 2026-12-02  
**Estado:** Implementado en código — Pendiente verificación integral (Track 2: Spec-Driven Development)  
**Repositorio:** `republicaraquista-web` (Next.js 16 / React 19 / TypeScript)  
**Relacionados:** [`src/types/sports.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/types/sports.ts) · [`src/lib/stadiums-service.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/stadiums-service.ts) · [`src/lib/park-factors-service.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/park-factors-service.ts) · [`src/lib/supabase.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/supabase.ts) · [`src/lib/awards-engine.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/awards-engine.ts) · [`src/lib/matchup-engine.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/matchup-engine.ts) · [`src/lib/tango-lineup-engine.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/tango-lineup-engine.ts)

---

## 1. Contexto y Problema

Tras la auditoría integral del cálculo de `wRC+` e índices ajustados (`Stats+`) en `republicaraquista-web`, se detectaron cinco brechas estructurales:

1. **Ausencia total de ajuste por parque:** Las métricas `wRC+`, `OPS+`, `ERA+`, `FIP+` y `ERA-` asumían implícitamente `PF = 1.000`, desconectadas del motor empírico iterativo de Factores de Parque ya existente en [`src/lib/park-factors-service.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/park-factors-service.ts) (Spec 031). Esto distorsionaba la comparación entre estadios extremos de la LVBP (ej. Estadio Universitario / Monumental vs. Valencia / Maracaibo).
2. **Fórmulas duplicadas y divergentes:** Existían implementaciones independientes de `wRC+` en `supabase.ts`, `awards-engine.ts`, `matchup-engine.ts` y `tango-lineup-engine.ts`, incluyendo un error matemático en `matchup-engine.ts` (`computeWrcPlus` sumaba y dividía por `leagueWoba` en lugar de `lgRunsPerPa` y omitía `HBP`/`SF` en `computeWoba`) y llamadas incondicionales en `tango-lineup-engine.ts` que ignoraban el `wrcPlus` ya calculado.
3. **Distorsión de línea base al consultar un solo equipo (`teamId !== "all"`):** `getBattingStats` y `getPitchingStats` filtraban por equipo antes de calcular `lgWoba`, `lgRunsPerPa`, `lgObp`, `lgSlg` y `lgEra`, provocando que la referencia de liga (`100`) se calculara solo sobre los jugadores de ese club (ej. Leones `695`).
4. **Sede local de Tiburones (`698`) en temporadas recientes:** `DEFAULT_TEAM_VENUE_ID[698]` apuntaba únicamente a `"macuto"`, pese a que en `2025` (20 de 28 juegos) y `2026` (100% de juegos) disputaron sus partidos como local en el Estadio Universitario (`"universitario"`).
5. **Tooltips y leyendas desactualizados en UI:** Las tablas de `/individuales`, el Buscador por Rango de Fechas, la vista de Premios, el Perfil de Carrera y Matchup 360 indicaban únicamente `"100 = Promedio LVBP"` sin explicar el ajuste por estadio ni mostrar el `PF efectivo` por jugador.

---

## 2. Escenarios de Usuario y Criterios de Aceptación

### Historia 1 — Índices `Stats+` Ajustados por Parque y Liga (P1)
Como analista o aficionado de la LVBP, quiero que `wRC+`, `OPS+`, `ERA+` y `FIP+` incorporen el Factor de Parque empírico ponderado juego a juego según los estadios donde jugó cada pelotero, para comparar con justicia a bateadores y lanzadores de plazas ofensivas frente a plazas favorables al pitcheo.

### Historia 2 — Consistencia de Línea Base por Equipo y Entre Módulos (P1)
Como usuario, quiero que el `wRC+`, `OPS+`, `ERA+` y `FIP+` de un jugador de Leones del Caracas sea idéntico tanto al filtrar por Caracas como en la tabla completa de la LVBP, y que Premios MVP, Matchup 360 y el Optimizador de Lineup utilicen la misma fórmula canónica.

### Historia 3 — Transparencia Visual sin Ruido de Columnas (P1)
Como usuario en `/individuales`, Premios, Perfil de Carrera y Matchup 360, quiero leer en tooltips (`title`) y leyendas que los índices están ajustados por parque y poder inspeccionar el `PF efectivo` (base 100) al pasar el cursor sobre el badge de cada jugador, sin añadir columnas nuevas que saturen las tablas.

---

## 3. Requerimientos Funcionales y Contrato Técnico

### RF-01: Contrato de Tipos (`src/types/sports.ts`)
- Añadir `parkFactor?: number` como campo opcional en `BattingStats` (después de `wrcPlus`) y en `PitchingStats` (después de `fipPlus`), representando el factor de parque efectivo del jugador (escala multiplicador, ej. `1.064`).

### RF-02: Módulo Hoja de Estadios y Fallback 50/50 (`src/lib/stadiums-service.ts`)
- Mover y exportar `DEFAULT_TEAM_VENUE_ID` y `resolveCanonicalVenueId(venueName?, fallbackHomeTeamId?)` hacia `stadiums-service.ts` (módulo puro sin imports de `supabase.ts` ni `park-factors-service.ts`).
- Exportar `resolveTeamHomeVenueId(teamId?, season?)`: retorna `"universitario"` cuando `teamId === 698 && (season === undefined || season >= 2025)`, y en los demás casos `DEFAULT_TEAM_VENUE_ID[teamId]`.
- Exportar `computeFallback5050ParkFactor(teamId, runPfMap, season?)`: calcula `Number((0.5 * homePf + 0.5).toFixed(3))` asumiendo mitad de juegos en casa y mitad como visitante en liga neutra (`1.000`), con fallback seguro a `1`.

### RF-03: Mapa Canónico de Carreras Multi-Año (`src/lib/park-factors-service.ts`)
- Re-exportar `resolveCanonicalVenueId` desde `./stadiums-service`.
- Exponer `getCanonicalRunParkFactorMap(scope: ParkFactorScope = "multi"): Promise<Record<string, number>>`:
  - Utiliza `scope = "multi"` por defecto con regresión bayesiana `PARK_FACTOR_PRIOR_WEIGHT = 30` (`(n * raw + 30 * 1.0) / (n + 30)`).
  - Reutiliza `parkFactorsCache` si está caliente; de lo contrario usa un mapa dedicado `runParkFactorsCache` (limpiado en `clearParkFactorsCache()`).
  - Obtiene juegos regulares desde `fetchMlbRegularRunsGames`, con fallback `fetchSupabaseRegularRunsGames(seasons)` consultando **exclusivamente la tabla `games`** (sin escanear `batting_stats`).
  - Ante error o ausencia total de datos, retorna `{}` sin cachear resultados vacíos.

### RF-04: Ponderación Juego a Juego, Fórmulas Canónicas y Fix de Baseline (`src/lib/supabase.ts`)
1. **Importación sin ciclos:** Importar `resolveCanonicalVenueId` y `computeFallback5050ParkFactor` desde `./stadiums-service` de forma estática, y cargar `getCanonicalRunParkFactorMap("multi")` mediante `await import("./park-factors-service")` dentro de `getBattingStats` y `getPitchingStats`.
2. **Selección de sede en consultas:** Incluir `venue, home_team_id` en `games!inner(...)` dentro de `RawBattingRow["games"]`, `RawPitchingRow["games"]`, las 4 consultas `.select(...)` y la propagación de `reconciledBoxscoreCache`.
3. **Ponderación juego a juego y fallback:**
   - En `aggregateBattingRows`: ponderar `venuePf = runPfMap[venueId] ?? 1` por `rowPa = ab + bb + hbp + sf + sh`; si `pfWeight > 0`, asignar `parkFactor = Number((pfWeightedSum / pfWeight).toFixed(3))`, o en ausencia usar `computeFallback5050ParkFactor(team.id, runPfMap, season)`.
   - En `aggregatePitchingRows`: ponderar `venuePf` por `rowOuts`, con idéntico fallback 50/50.
   - En ramas `byDateRange` (MLB Stats API): asignar `computeFallback5050ParkFactor(team.id, runPfMap, season)` cuando `runPfMap` no esté vacío.
4. **Fórmulas canónicas exportadas:**
   - Exportar `LVBP_WOBA_WEIGHTS` y `computeCanonicalWrcPlus({ wobaRaw, lgWoba, lgRunsPerPa, parkFactor = 1, wobaScale = LVBP_WOBA_WEIGHTS.scale })`:
     $$\text{wRC+} = \max\left(0, \text{round}\left(100 \cdot \frac{\frac{\text{wOBA} - \text{lgwOBA}}{\text{wOBAScale}} + \text{lgR/PA} + (1 - \text{PF}) \cdot \text{lgR/PA}}{\text{lgR/PA}}\right)\right)$$
   - `opsPlus`: `Math.max(0, Math.round(100 * ((obp / lgObp + slg / lgSlg - 1) / pf)))`
   - `eraPlus`: `lgEra > 0 ? Math.min(500, Math.round(100 * ((lgEra * pf) / Math.max(0.15, era)))) : 0`
   - `fipPlus`: `lgEra > 0 ? Math.min(500, Math.round(100 * ((lgEra * pf) / Math.max(0.15, fip)))) : 0`
5. **Línea base de liga completa (`LeagueBattingPlusEnv` / `LeaguePitchingPlusEnv`):**
   - Calcular las constantes de liga sobre **todos los equipos de la LVBP** antes de filtrar/agregar por `targetTeamId`, pasando `leagueEnv` opcional a `enrichBattingStatsWithPlus` y `enrichPitchingStatsWithPlus`. Así, jugadores traspasados conservan sus conteos por equipo y reciben índices `Stats+` comparables contra toda la liga.

### RF-05: Unificación de Motores (`awards-engine.ts`, `matchup-engine.ts`, `tango-lineup-engine.ts`)
- **`awards-engine.ts`:** En `calculateMvpRace`, reutilizar `Math.round(player.wrcPlus)` cuando exista como valor finito `> 0`; de lo contrario invocar `computeCanonicalWrcPlus` con `player.parkFactor ?? 1`. En `calculatePitcherOfYearRace`, ajustar `eraMinus` por parque: `round(100 * (player.era / (environment.lgEra * pf)))`.
- **`matchup-engine.ts`:** Corregir `computeWoba` incluyendo `hbp` y `sf` en denominador y `LVBP_WOBA_WEIGHTS.hbp * hbp` en numerador; delegar `computeWrcPlus(woba, leagueWoba, leagueRunsPerPa, parkFactor)` a `computeCanonicalWrcPlus` (fallback `100` si `leagueRunsPerPa <= 0`); actualizar `CARD_FOOTER_NOTE` para reflejar el ajuste por parque en la Tarjeta PNG.
- **`tango-lineup-engine.ts`:** En `buildTangoPlayerFromBattingStats`, priorizar `stats.woba` y `stats.wrcPlus` cuando sean finitos `> 0`, usando `computeWoba` / `computeWrcPlus` solo como respaldo.

### RF-06: Leyendas y Tooltips en Interfaz (`src/components/stats/`, `src/components/matchup/`, `src/lib/matchup-card-canvas.ts`)
- **Sin nuevas columnas en tablas:** Actualizar únicamente encabezados (`title`), leyendas, tooltips de celdas y textos de pie/guía en:
  - `src/components/stats/batting-table.tsx`
  - `src/components/stats/pitching-table.tsx`
  - `src/components/stats/stathead-individual-search.tsx`
  - `src/components/stats/awards-view.tsx`
  - `src/components/stats/splits/player-general-stats-card.tsx`
  - `src/components/matchup/matchup-view.tsx`
  - `src/lib/matchup-card-canvas.ts`
- Cuando `player.parkFactor` sea un número finito positivo, los badges/celdas de `OPS+`, `wRC+`, `ERA+` y `FIP+` muestran `Ajustado por parque • PF efectivo: ${Math.round(pf * 100)}` en su atributo `title`.

---

## 4. Invariantes y Guardrails

1. **Idioma 100% español:** Todos los tooltips, leyendas y guías metodológicas en español.
2. **Lenguaje deportivo directo:** Cero ocurrencias de jerga académica prohibida en `src/` y documentación.
3. **Sin nuevas columnas ni regresiones de esquema:** Ninguna migración de Supabase ni columnas nuevas en tablas UI.
4. **Cero dependencias circulares estáticas:** `stadiums-service.ts` es hoja pura; `supabase.ts` importa `park-factors-service.ts` de forma dinámica (`await import(...)`).

---

## 5. Criterios de Aceptación

1. **CA-01:** `getCanonicalRunParkFactorMap("multi")` devuelve factores estabilizados (`k=30`) para los estadios LVBP con media ponderada cercana a `1.000` y rango razonable `[0.80, 1.25]`.
2. **CA-02:** `getBattingStats(2025, "R")` y `getBattingStats(2026, "R")` pueblan `parkFactor`, producen media ponderada por `AP` de `wRC+` cercana a `100` (`[98, 102]`) y desplazan `wRC+`/`OPS+` inversamente respecto a `PF`.
3. **CA-03:** `getPitchingStats(2025, "R")` y `getPitchingStats(2026, "R")` pueblan `parkFactor` y desplazan `ERA+`/`FIP+` directamente con `PF`.
4. **CA-04:** `getBattingStats(2026, "R", 695)` produce exactamente el mismo `wRC+` y `OPS+` para un bateador de Leones que `getBattingStats(2026, "R", "all")`.
5. **CA-05:** Todas las suites de prueba (`Vitest` y tests `.mjs`), `npm run lint`, `npm run build` y la verificación de copy deportivo pasan con `0` errores.
