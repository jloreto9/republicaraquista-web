# Tareas 049 — `/probabilidades` en Modo Props

- [x] `T001` Crear documentación base Spec-Kit (`spec.md`, `plan.md`, `tasks.md`).
- [x] `T002` Actualizar `src/types/probabilidades.ts` (remover tipos de cuotas/casas, definir contratos de props y baselines).
- [x] `T003` Eliminar legado sin uso (`top-picks-banner.tsx`, `src/app/api/odds/route.ts`) y actualizar `src/lib/nav-assistant-catalog.ts`. *(Nota: `public/data/lvbp_odds_latest.json` se conservó porque `.github/workflows/daily_ingest_odds.yml` aún lo actualiza.)*
- [x] `T004` Reescribir motor puro `src/lib/probabilidades-engine.ts` (Poisson bivariado, F5, NRFI/YRFI, totales alternos/equipo, Bayes Empírico para bateadores y abridores, TB compuesto exacto, mezcla interna 88/12 en Moneyline, `extractTopProps`).
- [x] `T005` Extender `src/lib/lvbp-probable-starters.ts` para hidratar `probablePitcher` (id + nombre) y `lineups` en una sola petición.
- [x] `T006` Crear `src/lib/probabilidades-service.ts` conectado a Supabase (`games`, `batting_stats`, `pitching_stats`, `getStandings`), `getCanonicalRunParkFactorMap` y caché TTL 5 min.
- [x] `T007` Crear `src/components/probabilidades/top-props-banner.tsx` y rediseñar `game-probability-card.tsx`, `probabilidades-view.tsx`, `free-simulator-modal.tsx`, `export-card-modal.tsx`, `probabilidades-card-canvas.ts` y `src/app/probabilidades/page.tsx`.
- [x] `T008` Crear `src/lib/__tests__/probabilidades-props.test.ts` y ejecutar suite de tests, `eslint`, `tsc --noEmit` y `npm run build`.
- [x] `T009` Documentar `specs/049-probabilidades-props-model/implementation.md`, walkthrough, commit y push.
