# Plan Técnico 049 — `/probabilidades` en Modo Props

## 1. Enfoque y Escalera Ponytail
- **Reutilizar fuentes de verdad existentes:** `supabase` + `fetchAllSupabasePages` (`src/lib/supabase.ts`), `getStandings` (`src/lib/supabase.ts`), `getCanonicalRunParkFactorMap` (`src/lib/park-factors-service.ts`), `computeFIP` + `parseIpToOuts` (`src/lib/pitching-constants.ts`), `resolveCanonicalVenueId` (`src/lib/stadiums-service.ts`), `getLivePostseasonGames` / `getResolvedLeagueGamesForDate` (`src/lib/lvbp-postseason-service.ts`).
- **Separación estricta:** `probabilidades-engine.ts` permanece **puro y testeable** (sin I/O); `probabilidades-service.ts` concentra todas las consultas con caché TTL de 5 min; los componentes UI reciben datos tipados desde el servidor.
- **Sin nuevas dependencias.**

## 2. Archivos Afectados
- `[NEW]` `src/lib/probabilidades-service.ts`
- `[NEW]` `src/components/probabilidades/top-props-banner.tsx`
- `[NEW]` `src/lib/__tests__/probabilidades-props.test.ts`
- `[MODIFY]` `src/types/probabilidades.ts`
- `[MODIFY]` `src/lib/probabilidades-engine.ts`
- `[MODIFY]` `src/lib/lvbp-probable-starters.ts`
- `[MODIFY]` `src/lib/probabilidades-card-canvas.ts`
- `[MODIFY]` `src/lib/nav-assistant-catalog.ts`
- `[MODIFY]` `src/app/probabilidades/page.tsx`
- `[MODIFY]` `src/components/probabilidades/probabilidades-view.tsx`
- `[MODIFY]` `src/components/probabilidades/game-probability-card.tsx`
- `[MODIFY]` `src/components/probabilidades/free-simulator-modal.tsx`
- `[MODIFY]` `src/components/probabilidades/export-card-modal.tsx`
- `[DELETE]` `src/components/probabilidades/top-picks-banner.tsx`
- `[DELETE]` `src/app/api/odds/route.ts`
- `[DELETE]` `public/data/lvbp_odds_latest.json`

## 3. Rollback
Todos los cambios quedan aislados al dominio `/probabilidades` y `nav-assistant-catalog.ts`; un único `git revert` revierte limpiamente la entrega si se detecta cualquier regresión.
