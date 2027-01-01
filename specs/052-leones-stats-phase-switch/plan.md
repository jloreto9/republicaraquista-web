# Plan Técnico 052 — Eliminación de Rondón y Switch de Fase

## 1. Enfoque Mínimo (Escalera Ponytail)
- **Reutilizar** `getCanonicalPlayedGames(season, { phase, teamId })` y `MLB_GAME_TYPE_TO_PHASE` ya existentes en `src/lib/supabase.ts`.
- **Reutilizar** `searchParams` de `src/app/page.tsx` (`?phase=...&tab=...`) en lugar de crear una API route nueva o precargar todas las fases en SSR.
- **Sin nuevas dependencias** y **sin cambios de esquema en Supabase**.

## 2. Archivos a Modificar

| Archivo | Cambio |
|---|---|
| `src/types/leones-stats.ts` | Definir `LeonesStatsPhase`, `AVAILABLE_PHASE_ORDER` y metadatos; quitar `withRondon`/`withoutRondon`; agregar `jan: string`. |
| `src/lib/constants.ts` | Eliminar `JOSE_RONDON_ID`. |
| `src/lib/leones-stats-service.ts` | Eliminar toda lógica de Rondón; agregar `getAvailableLeonesPhases(season)` y `resolveDefaultPhase`; propagar `phase` a todas las funciones de dashboard; agregar conteo de enero (`jan`). |
| `src/lib/streaks-service.ts` | Aceptar `phase: string = "regular"` en `getStreaksData(season, phase)` y usar baseline 2025 solo para `regular`. |
| `src/lib/x-insights-core.ts` | Quitar `withRondon`/`withoutRondon` del tipo de payload. |
| `src/lib/x-insights-service.ts` | Quitar `withRondon`/`withoutRondon` del objeto default y mapper. |
| `src/lib/nav-assistant-catalog.ts` | Quitar menciones a `con/sin Rondón` en summary y keywords. |
| `src/components/dashboard/dashboard-tabs.tsx` | Aceptar `activePhase`, `availablePhases` y renderizar el switch condicional de fase con `<Link>` preservando `?tab=...` (solo si `availablePhases.length > 1`). |
| `src/components/dashboard/tabs/leones-stats-tab.tsx` | Renombrar 3.ª tarjeta a `"Pitcheo y decisiones"` sin filas de Rondón; filtrar `monthRows` (incluyendo `ENE`) a meses con juegos jugados. |
| `src/app/page.tsx` | Leer `?phase=` desde `searchParams`, resolver fases disponibles y fase activa automática, pasar `activePhase` y `availablePhases` a `getDashboardTabsData` y `DashboardTabs`. |

## 3. Guardrails y Rollback
- **Idioma:** Todo texto visible en español deportivo nativo (`Temporada Regular`, `Play-In`, `Round Robin`, `Final`).
- **Baseline 2025:** Preservar comportamiento idéntico para `season === 2025 && phase === "regular"`.
- **Fallback seguro:** `getLastGameDetail` y `getRecentTrends` no deben devolver el baseline 2025 si la fase consultada no es `regular` y no hay juegos (devolver `null` / `[]`).
- **Rollback:** `git revert` sobre el commit único de esta feature en `main`.

## 4. Plan de Verificación
1. `Select-String` confirmando 0 referencias residuales a `withRondon`, `withoutRondon`, `JOSE_RONDON_ID`.
2. `npx tsc --noEmit` en `republicaraquista-web`.
3. `npm run lint` (verificar archivos tocados).
4. `npm run build` en `republicaraquista-web`.
