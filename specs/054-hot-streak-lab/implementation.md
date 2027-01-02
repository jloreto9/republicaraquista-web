# Informe de Implementación 054 — Termómetro de Rachas (`/rachas`)

- **Fecha:** 2027-01-02
- **Proyecto:** `republicaraquista-web`
- **Estado:** **Convergida y verificada**

## Resumen de Ejecución
Se implementó la vista **Termómetro de Rachas** (`/rachas`) bajo arquitectura híbrida cacheada (Enfoque A), manteniendo el esquema de Supabase intacto, cero dependencias nuevas y cumplimiento estricto de las invariantes LVBP y del sistema editorial broadcast (`DESIGN.md`).

Durante la verificación se detectó y corrigió un error `TS2367` en `src/lib/hot-streak-engine.ts:525` (comparación redundante `&& metricId !== "sb"` eliminada), tras lo cual se re-ejecutaron las pruebas unitarias, ESLint, `tsc --noEmit` y build de producción con resultado exitoso.

## Archivos Creados y Modificados

### Core, Datos, API y Pruebas
- `[NEW]` `src/lib/woba-constants.ts` — Módulo puro client-safe (`LVBP_WOBA_WEIGHTS`, `DEFAULT_LVBP_BATTING_ENV`, `CanonicalWrcPlusParams`, `computeCanonicalWrcPlus`).
- `[MODIFY]` `src/lib/supabase.ts` — Diff mínimo (`+7/-54`): importa y re-exporta los símbolos desde `./woba-constants` sin regresiones.
- `[NEW]` `src/types/hot-streak.ts` — Contratos tipados para dataset, motor, matriz, premios contextuales G/P y medias móviles.
- `[NEW]` `src/lib/hot-streak-engine.ts` — Motor 100% puro client-safe (sin imports de `supabase.ts`): catálogos `BATTING_METRICS`/`PITCHING_METRICS`, `filterSpanGames`, `defaultMinSample`, `computeHeatIntensity`, `computeContextAwards`, `computeRollingSeries`, `computeHotStreakView`. Pitcheo calculado siempre desde `outs` enteros (`outsToIp`).
- `[NEW]` `src/lib/hot-streak-service.ts` — `getHotStreakDataset({ teamId, season, phase })` usando `getCanonicalPlayedGames`, `getCanonicalGameBoxscoreRows` (sin filtrar por `teamId` para resolver abridor rival y mano `D`/`Z`), `getCanonicalRunParkFactorMap("multi")` + fallback 50/50 y entorno de liga.
- `[NEW]` `src/app/api/hot-streak/route.ts` — `GET /api/hot-streak?teamId=&season=&phase=` con validación estricta en español (`400`/`500`) y `Cache-Control: public, max-age=60, s-maxage=120, stale-while-revalidate=300`.
- `[NEW]` `src/lib/__tests__/hot-streak-engine.test.ts` — Suite assert-based de 5 bloques verificando `wOBA`/`wRC+`, outs enteros, métricas invertidas, 4 premios G/P, ventanas móviles 5/7/10 y rango de fechas personalizado.

### Interfaz, Exportador Canvas HD y Navegación
- `[NEW]` `src/app/rachas/page.tsx` — Server Component (`force-dynamic`), metadata en español y precarga SSR de `getHotStreakDataset`.
- `[NEW]` `src/components/hot-streak/hot-streak-view.tsx` — Estado cliente con sincronización de URL (`window.history.replaceState`), fetch protegido por `loadedKeyRef`, recálculo instantáneo con `useMemo` y pestañas (`Matriz Juego a Juego` / `Gráfico Tendencia Móvil`).
- `[NEW]` `src/components/hot-streak/hot-streak-controls.tsx` — Controles de equipos LVBP, temporada, fase, modo, ventana (`Últ. 7`, `Últ. 10`, `Últ. 15`, `Toda la fase`, `Fechas`), métrica, hasta 2 estadísticas apiladas, roster (`Top 9`, `Todos`, `Personalizado`), ajuste `minSample` y CTA `Descargar PNG HD`.
- `[NEW]` `src/components/hot-streak/hot-streak-awards.tsx` — 4 tarjetas editoriales planas (`Cargando al Equipo`, `Eslabón Débil`, `Termómetro G-P`, `El Metrónomo`) con degradación elegante ante muestra insuficiente o 0 derrotas.
- `[NEW]` `src/components/hot-streak/hot-streak-matrix.tsx` — Tabla con columnas fijas (`JUGADOR` + `LAPSO`), fila `EQUIPO · {abbr}` con borde oro, ordenamiento por columna, mapa térmico divergente y tooltip enriquecido (hover/tap/Escape) con boxscore, estadio y abridor rival `(D)`/`(Z)`.
- `[NEW]` `src/components/hot-streak/hot-streak-rolling-chart.tsx` — Gráfico Recharts con ventanas `5 / 7 / 10 Juegos`, hasta 5 jugadores con paleta apta para daltonismo, línea agregada del equipo, referencia de liga y eje X con fecha + `G`/`P`.
- `[NEW]` `src/lib/hot-streak-card-canvas.ts` — Generador PNG HD **2400×2400** con diseño editorial plano (`#070B19`/`#0D152B`/`#1D2B4E`/`#FDB827`), `/assets/logo.png`, 4 premios, matriz, mini-gráfico de tendencia y firma `Jorge Leonardo Loreto • @JorgeLoreto • @RepubCaraquista`.
- `[NEW]` `src/components/hot-streak/hot-streak-export-modal.tsx` — Modal accesible con previsualización escalada 2400×2400, estados de carga/error y descarga PNG.
- `[MODIFY]` `src/components/layout/nav-data.ts` — Enlace `Termómetro de Rachas` (`/rachas`) bajo `analiticaAvanzadaItems`.
- `[MODIFY]` `src/lib/nav-assistant-catalog.ts` — Entrada `id: "hot-streak"` (`/rachas`).
- `[MODIFY]` `src/app/sitemap.ts` — Ruta `/rachas`.
- `[MODIFY]` `src/components/dashboard/tabs/rachas-tab.tsx` — Acceso directo `Termómetro de Rachas →` en cabecera.

## Resultados de Verificación
- **Pruebas unitarias (4/4 PASSED, exit 0):**
  - `npx tsx src/lib/__tests__/hot-streak-engine.test.ts` → `PASS: hot-streak-engine.test.ts (5 bloques verificados)` (re-ejecutada tras el fix de TS2367).
  - `npx tsx src/lib/__tests__/streaks-service.test.ts` → `=== TODAS LAS PRUEBAS DE RACHAS ACTIVAS PASARON EXITOSAMENTE ===`
  - `npx tsx src/lib/__tests__/nav-assistant-catalog.test.ts` → `nav-assistant-catalog.test.ts: ALL PASSED`
  - `npx tsx src/lib/__tests__/season-scope.test.ts` → exit 0
- **ESLint (archivos de Spec 054):** **0 errores, 0 advertencias** en los 19 archivos de Spec 054 (incluyendo `src/lib/hot-streak-engine.ts` tras el fix).
  - *Nota:* `npm run lint` global reporta 124 errores / 86 advertencias **preexistentes** fuera del alcance de Spec 054.
- **TypeScript (`npx tsc --noEmit`):** **0 errores** en archivos de Spec 054.
  - *Nota:* Persisten únicamente 5 errores **preexistentes** fuera de Spec 054 (`scorecard-base-outs.test.ts` ×2, `x-insights.test.ts` ×3).
- **Build de producción (`npm run build`):** **exit 0** — rutas dinámicas `/rachas` y `/api/hot-streak` compiladas correctamente.
- **Auditoría de invariantes y diseño (18 archivos de Spec 054):**
  - **0** métricas Statcast (`xwOBA`, `xBA`, `xSLG`, `Exit Velocity`, `Launch Angle`, `Barrels`, `Sprint Speed`).
  - **0** ocurrencias de `sabermétric*`/`sabermetría`.
  - **0** ocurrencias de `\bELO\b` en UI o Canvas.
  - **0** clases prohibidas (`glass-panel`, `shadow-[0_0_*`, `text-slate-400/500`, `animate-pulse` en controles estáticos).
  - Branding Canvas confirmado: `/assets/logo.png` + `Jorge Leonardo Loreto • @JorgeLoreto • @RepubCaraquista`.

## Dictamen de Convergencia
**CONVERGIDO.** Todos los criterios funcionales, contratos de datos, invariantes LVBP, tokens editoriales y pruebas definidas en `spec.md` y `plan.md` están implementados y verificados.
