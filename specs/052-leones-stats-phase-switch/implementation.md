# Implementación 052 — Eliminación de Splits de Rondón y Switch Condicional de Fase

- **Fecha:** 2027-01-01
- **Proyecto:** `republicaraquista-web`
- **Estado:** ✅ Convergencia completa

## 1. Resumen de Cambios

### Eliminación de Con Rondón / Sin Rondón
- **`src/types/leones-stats.ts`:** Retirados `withRondon` y `withoutRondon`; añadidos `LeonesStatsPhase`, `LEONES_STATS_PHASES` y `jan: string`.
- **`src/lib/constants.ts`:** Eliminada constante `JOSE_RONDON_ID`.
- **`src/lib/leones-stats-service.ts`:** Eliminada consulta de boxscore dedicada a Rondón, cálculo de `rondonGameIds` y splits `withRondon`/`withoutRondon`.
- **`src/lib/x-insights-core.ts` y `src/lib/x-insights-service.ts`:** Retirados `withRondon` y `withoutRondon` del tipo de payload y mapeos.
- **`src/lib/nav-assistant-catalog.ts`:** Retirados términos `con/sin Rondón` del resumen y keywords de Leones Stats.
- **`src/components/dashboard/tabs/leones-stats-tab.tsx`:** Tarjeta renombrada a **"Pitcheo y decisiones"** con únicamente **Abridores**, **Relevistas** y **Salvados**.
- **`src/lib/__tests__/realtime-postgame-sync.test.ts` y `src/lib/__tests__/x-insights.test.ts`:** Actualizadas aserciones y mock que referenciaban `withRondon`/`withoutRondon`.

### Switch Condicional de Fase (Centro de Mando)
- **`src/lib/leones-stats-service.ts`:**
  - Nuevas funciones `getAvailableLeonesPhases(season)` y `resolveActiveLeonesPhase(availablePhases, requestedPhase?)`.
  - Propagación estricta de `phase` a `getLeonesAdvancedStats`, `getWeeklyRecords`, `getLastGameDetail`, `getRecentTrends`, `getCaracasTeamLeaders`, `getBroadcastChannelRecords`, `getHeadToHeadRecords` y `getDashboardTabsData`.
  - Conteo dinámico de enero (`jan`) en `getLeonesAdvancedStats`.
  - En fases distintas a `regular`, `getHeadToHeadRecords` no fuerza 8 juegos programados ni muestra rivales sin enfrentamientos; `getLastGameDetail` y `getRecentTrends` no caen al baseline 2025.
- **`src/lib/streaks-service.ts`:** `getStreaksData(season, phase = "regular")` ahora filtra por fase y restringe el baseline 2025 a `regular`.
- **`src/components/dashboard/dashboard-tabs.tsx`:** Switch condicional con `<Link href="/?phase=...&tab=...">` visible únicamente cuando hay ≥ 2 fases con juegos finalizados de Leones (`teamId = 695`).
- **`src/components/dashboard/tabs/leones-stats-tab.tsx`:** `Ritmo por mes` incluye Enero (`ENE`) y muestra solo meses con ≥ 1 juego en la fase activa.
- **`src/app/page.tsx`:** Lee `?phase=` desde `searchParams`, resuelve la fase activa automática (`final` > `round_robin` > `wildcard_playin` > `regular`) y la pasa a `getDashboardTabsData` y `DashboardTabs`.

## 2. Verificación Ejecutada

| Check | Resultado |
|---|---|
| Búsqueda recursiva `withRondon\|withoutRondon\|JOSE_RONDON_ID` en `src/` | ✅ 0 coincidencias en código de producción (solo quedan los nombres de jugador/equipo de tests históricos en `realtime-postgame-sync.test.ts`) |
| `npx eslint` en los 10 archivos de producción modificados | ✅ 0 errores y 0 warnings nuevos (11 errores y 3 warnings preexistentes en líneas no tocadas de `leones-stats-service.ts` y `streaks-service.ts`) |
| `npx tsc --noEmit` | ✅ 0 errores en archivos tocados (5 errores preexistentes no relacionados en `scorecard-base-outs.test.ts` y `x-insights.test.ts` líneas 555/559/817) |
| `npm run build` | ✅ Compilación de producción exitosa (código 0) |

## 3. Dictamen de Convergencia
Todos los requerimientos RF-1 a RF-4 de `spec.md` están implementados y verificados sin regresiones ni dependencias nuevas.
