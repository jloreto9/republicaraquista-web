# Plan Técnico 053 — Aislamiento de Fases en Toda la App

## Arquitectura Mínima
- **Fuente única de verdad:** `src/lib/phase-service.ts` (`normalizePhaseParam`, `phaseToMlbGameType`, `getPhaseLabel`, `getAvailablePhases`, `resolveActivePhase`).
- **UI compartida:** `src/components/ui/phase-switch.tsx`.
- **Retrocompatibilidad:** Todos los nuevos parámetros `phase` en servicios (`game-feed-service.ts`, `wpa-engine.ts`) y APIs (`/api/bullpen`, `/api/situacional`, `/api/wpa`, `/api/spray`) son opcionales con defaults seguros.
- **Sin cambios de esquema en Supabase** y **sin dependencias nuevas**.
- **Park Factors:** Confirmado que ya filtra `gameType=R` estrictamente (`park-factors-service.ts:213`); no requiere cambios.

## Archivos por Ola
- **Ola 1:** `src/app/standings/page.tsx`, `src/components/standings/standings-view.tsx`, `src/app/api/bullpen/route.ts`, `src/app/pitching/page.tsx`, `src/components/pitching/pitching-view.tsx`.
- **Ola 2:** `src/lib/game-feed-service.ts`, `src/lib/wpa-engine.ts`, `src/app/api/situacional/route.ts`, `src/app/api/wpa/route.ts`, `src/app/api/spray/route.ts`.
- **Ola 3:** `src/app/individuales/page.tsx`, `src/components/stats/individuales-view.tsx`, `src/app/colectivas/page.tsx`, `src/app/matchup/page.tsx`, `src/components/matchup/matchup-view.tsx`.
