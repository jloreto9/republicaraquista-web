# Spec 054 — Termómetro de Rachas (`/rachas`)

- **Fecha:** 2027-01-02
- **Proyecto:** `republicaraquista-web`
- **Estado:** Especificada — Lista para implementación

## Objetivo
Construir la vista **Termómetro de Rachas** en `/rachas` para visualizar en tiempo real el rendimiento reciente de bateadores y lanzadores por juego dentro de una fase aislada de la temporada **2026–2027** (`season=2026`), incluyendo matriz térmica interactiva, premios contextuales G/P, medias móviles y tarjeta exportable HD **2400×2400**.

## Invariantes del Dominio LVBP
- **Convención de temporada:** La temporada 2026–2027 se almacena y consulta como `season=2026`.
- **Aislamiento de fases:** Reutilizar `src/lib/phase-service.ts` y `src/components/ui/phase-switch.tsx` para nunca mezclar estadísticas entre `Temporada Regular`, `Play-In`, `Round Robin` y `Final`.
- **Prohibición estricta de Statcast:** Cero métricas, columnas o etiquetas de `xwOBA`, `xBA`, `xSLG`, `Exit Velocity`, `Launch Angle`, `Barrels` o `Sprint Speed`.
- **Idioma y tono:** Interfaz, filtros, tooltips, errores y tarjeta exportable 100% en **español** nativo deportivo. Cero menciones a jerga corporativa prohibida ("sabermétrico/a") ni a la sigla "ELO" en UI o gráficos.
- **Esquema fijo en Supabase:** Sin migraciones ni alteraciones de tablas (`games`, `boxscores`, estadísticas canónicas).
- **Aritmética de pitcheo con outs enteros:** Toda acumulación de innings lanzados parte de `outs` enteros (nunca sumar `ip_decimal` en punto flotante); la representación visual usa `outsToIp(outs)` y las fórmulas usan `ip = outs / 3`.

## Requerimientos Funcionales
1. **Ruta y endpoint híbrido:**
   - Nueva ruta `/rachas` con resolución inicial de fase activa (`resolveActivePhase`) y carga híbrida vía `GET /api/hot-streak?teamId&season&phase`.
   - Validación estricta de parámetros en el API (`400` en español para `teamId`/`season` inválidos; `500` en español ante errores inesperados).
2. **Modos, defaults y controles:**
   - Modos: **Bateo** (`batting`) y **Pitcheo** (`pitching`).
   - Ventana por defecto: **Últimos 10 juegos** (`last_10`). Opciones: `last_7`, `last_10`, `last_15`, `full_phase`, `custom` (rango de fechas inclusivo `from`..`to`). Si hay menos juegos que `N`, muestra todos sin error.
   - Métrica por defecto: **`wRC+`** en bateo y **`FIP`** en pitcheo.
   - Catálogo de bateo: `wrc_plus`, `woba`, `ops`, `avg`, `obp`, `slg`, `iso`, `bb_pct`, `k_pct`, `hr`, `h`, `rbi`, `r`.
   - Catálogo de pitcheo: `fip`, `era`, `whip`, `gsv2`, `k_pct`, `bb_pct`, `k_bb_pct`, `ip`, `so`, `er`.
   - Selector de roster: `top9` (default por PA o outs/apariciones dentro de la ventana), `all` (todos) y `custom` (selección manual de jugadores).
3. **Matriz térmica y fila agregada del equipo:**
   - Cada celda muestra la métrica seleccionada y una intensidad térmica normalizada en `[-1, +1]` (frío → neutro → caliente), respetando `higherIsBetter` (invertida para `k_pct` en bateo; invertida para `fip`, `era`, `whip`, `bb_pct` y `er` en pitcheo).
   - Incluye fila agregada del equipo (`teamRow`) por juego y resumen acumulado de la ventana (factor de parque ponderado por PA para `wRC+` de bateo).
4. **Tooltip enriquecido por celda:**
   - Fecha, rival (abreviatura y logo), condición local/visita, marcador, resultado (G/P), estadio y factor de parque.
   - **Abridor rival** con su mano de lanzamiento (`D` para derecho, `Z` para zurdo) cuando esté disponible en el boxscore y catálogo de manos.
5. **Cuatro premios contextuales G/P (muestra mínima dinámica):**
   - Muestra mínima por defecto:
     - Bateo: `Math.max(5, Math.round(spanGames * 1.5))` PA.
     - Pitcheo: `Math.max(6, Math.round(spanGames * 0.75))` outs.
   - Permite ajuste manual (`minSample`) desde la UI.
   - Premios:
     - **Cargando al Equipo:** mejor rendimiento en victorias.
     - **Eslabón Débil:** peor rendimiento en derrotas.
     - **Termómetro G-P:** mayor delta favorable entre victorias y derrotas.
     - **El Metrónomo:** menor desviación estándar poblacional ($\sigma$) en $\ge 3$ apariciones y muestra total $\ge$ `minSample`.
   - Si no existen victorias, derrotas o jugadores elegibles, devuelve `null` de forma controlada y muestra un estado vacío limpio en español.
6. **Medias móviles (5 / 7 / 10 juegos):**
   - Serie temporal por ventana configurable (`5`, `7` o `10` juegos) usando juegos previos de `dataset.games` cuando existan (o ventana creciente al inicio de la fase).
   - Incluye jugadores seleccionados, línea agregada del equipo y referencia de la liga (`leagueRef`).
7. **Tarjeta exportable PNG HD 2400×2400:**
   - Exportación client-side mediante Canvas HTML5 a **2400×2400 px** (PNG de alta densidad).
   - Incorpora el logo oficial **`/assets/logo.png`**, paleta editorial broadcast y la firma obligatoria:
     **`Jorge Leonardo Loreto • @JorgeLoreto • @RepubCaraquista`**.

## Contratos de Datos
- **Endpoint:** `GET /api/hot-streak?teamId=<id>&season=<year>&phase=<phase>`
  - Respuesta `200 OK` con `HotStreakDataset` y `Cache-Control: public, max-age=60, s-maxage=120, stale-while-revalidate=300`.
- **`HotStreakDataset`:**
  - `teamId`, `teamName`, `teamAbbr`, `teamLogo`, `season`, `phase`, `availablePhases`
  - `games: HotStreakGameEntry[]` (`gameId`, `date`, `rivalId`, `rivalAbbr`, `rivalName`, `rivalLogo`, `isHome`, `teamScore`, `rivalScore`, `won`, `venue`, `parkFactor`, `opposingStarter?: { playerId, name, hand: "D" | "Z" }`)
  - `batters: HotStreakBatterRecord[]` (`playerId`, `playerName`, `playerPhoto`, `gamesById: Record<number, BatterGameLine>`)
  - `pitchers: HotStreakPitcherRecord[]` (`playerId`, `playerName`, `playerPhoto`, `gamesById: Record<number, PitcherGameLine>`)
  - `leagueEnv: { lgWoba, lgRunsPerPa, lgEra, cFip }`
  - `updatedAt: string`
- **Salida del motor puro (`computeHotStreakView`):**
  - `spanGames`, `wins`, `losses`, `teamRow`, `rows`, `awards`, `rollingSeries`, `leagueRef`, `minSampleUsed`, `defaultMinSampleUsed`, `allPlayers`.

## Criterios de Aceptación
- El motor `src/lib/hot-streak-engine.ts` es 100% puro y client-safe (sin imports de `supabase.ts`).
- `LVBP_WOBA_WEIGHTS`, `CanonicalWrcPlusParams` y `computeCanonicalWrcPlus` se extraen a `src/lib/woba-constants.ts` y se re-exportan desde `src/lib/supabase.ts` sin regresiones.
- Pruebas assert-based pasan para `hot-streak-engine.test.ts` y `streaks-service.test.ts`.
- Cero métricas Statcast, cero "ELO" y cero "sabermétrico/a" en UI y módulos de `/rachas`.
- `npx eslint`, `npx tsc --noEmit` y `npm run build` completan sin errores nuevos.
