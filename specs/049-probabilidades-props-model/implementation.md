# Implementación 049 — `/probabilidades` en Modo Props (100% Probabilidades)

> **Estado:** Converged / Verificado  
> **Fecha:** 2026-12-28

## 1. Resumen de Cambios
- **Contratos (`src/types/probabilidades.ts`):** Eliminados tipos de casas, cuotas, EV y Kelly. Agregados `HitRate`, `LineProbability`, `GameTeamProps`, `FirstFiveProps`, `FirstInningProps`, `BatterPropProjection`, `StarterPropProjection`, `TopPropHighlight`, `TeamPropBaseline`, `LeaguePropAverages`, `DataSourceMeta` y `SimulatorBaselines`.
- **Motor puro (`src/lib/probabilidades-engine.ts`):**
  - Matriz Poisson bivariada (`0..20`) para Victoria, Margen `±1.5`, Totales alternos (`6.5–12.5`) y Totales por equipo (`2.5–6.5`).
  - Mezcla híbrida interna **88% Poisson / 12% rating interno** (`getStandings(season).eloRating`) únicamente en `homeWinProb`/`awayWinProb`, sin exponer jamás la sigla `ELO`.
  - `F5` (primeras 5 entradas con empate y líneas `3.5–6.5`) ponderado hacia el abridor probable.
  - `NRFI / YRFI` (1er inning con prima de parte alta `0.125`).
  - Bateadores (`projectBatterProps`): Bayes Empírico (`prior=40 PA`, `80 PA` para HR), compuesto exacto para `2+ Bases Totales`, acierto histórico real (`hits/games`).
  - Abridores (`projectStarterProps`): Bayes Empírico (`prior=12 IP`, `3 salidas`) para `Ponches` (`2.5–5.5`), `Carreras Limpias` (`1.5–3.5`) y `Outs` (`12.5–17.5`) con acierto histórico real.
  - `extractTopProps`: selección balanceada por categoría con filtro de muestra mínima (`games >= 3`).
- **Hidratación y Datos Reales:**
  - `src/lib/lvbp-probable-starters.ts`: una sola llamada por fecha a `schedule?sportId=17&leagueId=135&date={date}&hydrate=probablePitcher,lineups` con protección para dobles jornadas ambiguas.
  - `src/lib/probabilidades-service.ts`: lectura paginada de `games`, `batting_stats`, `pitching_stats` en Supabase, `getStandings(season)`, `getCanonicalRunParkFactorMap("multi")`, reconstrucción de lineup reciente y caché en memoria TTL 5 min.
- **UI y Herramientas:**
  - `TopPropsBanner` clicable con scroll suave al partido.
  - `GameProbabilityCard` con 4 pestañas internas (`Resumen` / `Juego & Equipo` / `Bateadores` / `Abridores`) y selectores interactivos de línea.
  - `FreeSimulatorModal` conectado a `simulatorBaselines` reales con F5, NRFI/YRFI y selector de total.
  - `ExportCardModal` + `probabilidades-card-canvas.ts` con modos **Jornada Completa** y **Top Props del Día** en `1:1 (2400×2400)` y `9:16 (1080×1920)`.
- **Limpieza:**
  - Eliminados `src/components/probabilidades/top-picks-banner.tsx` y `src/app/api/odds/route.ts`.
  - Actualizado `src/lib/nav-assistant-catalog.ts` a `"Probabilidades y Props"`.
  - **Nota operativa:** Se conservó `public/data/lvbp_odds_latest.json` porque `.github/workflows/daily_ingest_odds.yml` todavía lo actualiza automáticamente.

## 2. Verificación Ejecutada
- `npx tsx --test src/lib/__tests__/probabilidades-props.test.ts` → **7/7 PASS**
- `npx tsx --test src/lib/__tests__/nav-assistant-catalog.test.ts` → **ALL PASSED**
- `npx eslint` sobre los 13 archivos modificados/creados → **0 errores, 0 warnings**
- `npm run build` (Next.js 16.3.6 Turbopack) → **OK** (`/probabilidades` compilada; `/api/odds` ya no existe)
- `npx tsc --noEmit` → **0 errores** en todos los archivos del cambio (solo 2 tests ajenos preexistentes reportaban errores: `scorecard-base-outs.test.ts` y `x-insights.test.ts`).
