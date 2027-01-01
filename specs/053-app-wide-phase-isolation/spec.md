# Spec 053 — Aislamiento de Fases en Toda la App (3 Olas)

- **Fecha:** 2027-01-01
- **Proyecto:** `republicaraquista-web`
- **Estado:** En implementación

## Objetivo
Asegurar que **ninguna vista activa de la temporada 2026–2027 mezcle estadísticas de distintas fases** (`Temporada Regular`, `Play-In`, `Round Robin`, `Final`), reutilizando helpers y un switch condicional único (`PhaseSwitch`).

## Alcance por Olas
1. **Ola 1 — Posiciones, Bullpen y Pitching Summary:**
   - `/standings`: switch condicional SSR (`?phase=`) con default automático (`final` > `round_robin` > `wildcard_playin` > `regular`). Números mágicos y simulador permanecen solo para `regular` (en otras fases se oculta o muestra la tabla oficial limpia de la fase).
   - `/api/bullpen` + `getDynamicBullpenAndLineups`: aceptar `?phase=` (default `"all"` → en UI usa fase activa automática para no mezclar).
   - `/pitching`: pasar `initialPhase` (fase activa automática en vez de `"all"`) a `PitchingView`.
2. **Ola 2 — Analítica Avanzada:**
   - `game-feed-service.ts`: agregar parámetro opcional `phase = "all"` a `getTeamPlayedGames`, `getLeonesPlayedGames`, `getSeasonLiveFeeds`, `getDynamicSituationalData`, `getDynamicSprayData` y `getDynamicSeasonWpaLeaders`.
   - `wpa-engine.ts`: propagar `phase` a `fetchLeonesGamesList` y `fetchSeasonWpaLeaders`.
   - `/api/situacional`, `/api/wpa`, `/api/spray`: aceptar y propagar `?phase=`.
   - **Nota sobre `/park-factors`:** `park-factors-service.ts` ya aísla estrictamente `gameType=R` (física de estadios); se mantiene intacto para no contaminar factores con muestras pequeñas de postemporada.
3. **Ola 3 — Defaults automáticos en vistas que ya tienen selector + Lineups:**
   - `/individuales`, `/colectivas`, `/matchup`: calcular fase activa automática en SSR (`getAvailablePhases` → `resolveActivePhase`) y pasarla como `initialPhase` (respetando `?phase=` si viene en URL).
   - `game-feed-service.ts`: propagar `phase` a `getBattingStats` dentro de `getDynamicBullpenAndLineups` en lugar de `"R"` fijo.

## Criterios de Aceptación
- Helpers canónicos en `src/lib/phase-service.ts` y componente único `src/components/ui/phase-switch.tsx`.
- Cero mezcla silenciosa de fases al entrar a Posiciones, Bullpen, Pitching, Individuales, Colectivas o Matchup.
- `npm run build` y `npx eslint` sin errores nuevos en los archivos modificados.
