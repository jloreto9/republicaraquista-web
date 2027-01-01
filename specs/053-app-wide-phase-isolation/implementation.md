# Implementación 053 — Aislamiento de Fases en Toda la App (3 Olas)

- **Fecha:** 2027-01-01
- **Proyecto:** `republicaraquista-web`
- **Estado:** ✅ Convergencia completa

## 1. Infraestructura Compartida
- **`src/lib/phase-service.ts`:** Helpers canónicos `normalizePhaseParam`, `phaseToMlbGameType`, `getPhaseLabel`, `getAvailablePhases(season, teamId?)` y `resolveActivePhase(availablePhases, requestedPhase?)`.
- **`src/components/ui/phase-switch.tsx`:** Switch condicional reutilizable (`Temporada Regular`, `Play-In`, `Round Robin`, `Final`), visible solo cuando hay ≥ 2 fases con juegos finalizados.

## 2. Cambios por Ola
- **Ola 1 — Posiciones, Bullpen y Pitching:**
  - `src/app/standings/page.tsx` y `src/components/standings/standings-view.tsx`: switch condicional SSR (`?phase=`) con selección automática; en postemporada muestra la tabla oficial limpia de la fase sin mezclar números mágicos/simulador de ronda regular.
  - `src/app/api/bullpen/route.ts` y `src/app/bullpen/page.tsx`: soporte y propagación de `phase` a `getDynamicBullpenAndLineups` y `PhaseSwitch` condicional por equipo.
  - `src/app/pitching/page.tsx` y `src/components/pitching/pitching-view.tsx`: default automático a la fase activa en vez de `"all"`.
- **Ola 2 — Analítica Avanzada:**
  - `src/lib/game-feed-service.ts`: parámetro opcional `phase = "all"` en `getTeamPlayedGames`, `getLeonesPlayedGames`, `getSeasonLiveFeeds`, `getDynamicBullpenAndLineups` (incluyendo `getBattingStats`), `getDynamicSituationalData`, `getDynamicSprayData` y `getDynamicSeasonWpaLeaders`.
  - `src/lib/wpa-engine.ts`: propagación de `phase` en `fetchLeonesGamesList` y `fetchSeasonWpaLeaders`.
  - `src/app/api/situacional/route.ts`, `src/app/api/wpa/route.ts`, `src/app/api/spray/route.ts`: soporte de `?phase=`.
  - `src/app/situacional/page.tsx`, `src/app/wpa/page.tsx`, `src/app/spray-charts/page.tsx`: `PhaseSwitch` condicional + fase activa automática.
  - `/park-factors`: confirmado que `park-factors-service.ts` ya aísla estrictamente `gameType=R`.
- **Ola 3 — Defaults automáticos en vistas con selector + Lineups:**
  - `src/app/individuales/page.tsx` y `src/components/stats/individuales-view.tsx`: `initialPhase` automático desde SSR (respetando `?phase=`).
  - `src/app/colectivas/page.tsx`: `initialPhase` automático desde SSR (respetando `?phase=`).
  - `src/app/matchup/page.tsx` y `src/components/matchup/matchup-view.tsx`: `initialPhase` automático en `phase1` y `phase2` (respetando `?phase=`).

## 3. Verificación
| Check | Resultado |
|---|---|
| `npx eslint` (16 archivos nuevos/modificados) | ✅ 0 errores, 0 warnings |
| `npx tsc --noEmit` | ✅ 0 errores en archivos tocados (5 errores preexistentes no relacionados en `scorecard-base-outs.test.ts` y `x-insights.test.ts`) |
| `npm run build` | ✅ Compilación de producción exitosa (código 0) |
