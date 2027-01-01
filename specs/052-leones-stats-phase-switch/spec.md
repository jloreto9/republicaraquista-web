# Spec 052 — Eliminación de Splits de Rondón y Switch Condicional de Fase en Leones Stats

- **Fecha:** 2027-01-01
- **Proyecto:** `republicaraquista-web`
- **Rama:** `main`
- **Estado:** Aprobada para implementación

## 1. Problema y Contexto

1. **José Rondón ya no pertenece a Leones del Caracas.** Sin embargo, el Centro de Mando mantiene el cálculo y visualización de `Con Rondón` y `Sin Rondón` en `LeonesAdvancedStats`, además de una consulta adicional de boxscore en cada carga de temporada y referencias residuales en `x-insights` y `nav-assistant-catalog`.
2. **Inicia el Round Robin LVBP 2026–2027.** Actualmente `leones-stats-service.ts` y `streaks-service.ts` fijan `phase: "regular"` y `gameType: "R"`, y `Ritmo por mes` solo contabiliza `OCT`, `NOV` y `DEC`. Sin selector de fase, no es posible consultar ni aislar estadísticas por `Temporada Regular`, `Play-In`, `Round Robin` y `Final` sin mezclar fases.

## 2. Requerimientos Funcionales

### RF-1 — Retiro completo de Con Rondón / Sin Rondón
- Eliminar `withRondon` y `withoutRondon` de:
  - `src/types/leones-stats.ts`
  - `src/lib/leones-stats-service.ts` (incluyendo la consulta extra de `getCanonicalGameBoxscoreRows` dedicada a Rondón y el cálculo en `fetchGameLiveFeed`)
  - `src/lib/x-insights-core.ts` y `src/lib/x-insights-service.ts`
  - `src/lib/nav-assistant-catalog.ts` (quitar términos `con/sin Rondón`, `"con rondon"`, `"sin rondon"`)
  - `src/lib/constants.ts` (retirar `JOSE_RONDON_ID`, sin otros consumidores)
- En `src/components/dashboard/tabs/leones-stats-tab.tsx`, renombrar la 3.ª tarjeta a **"Pitcheo y decisiones"** y mantener únicamente **Abridores**, **Relevistas** y **Salvados**.
- **No regresión:** No modificar los buscadores de jugadores históricos ni los datos históricos de temporadas pasadas.

### RF-2 — Switch condicional de fase en el Centro de Mando
- Fases soportadas (reutilizando `MLB_GAME_TYPE_TO_PHASE` en `src/lib/supabase.ts`):
  - `regular` (`R`) → etiqueta **"Temporada Regular"**
  - `wildcard_playin` (`D`) → etiqueta **"Play-In"**
  - `round_robin` (`L`) → etiqueta **"Round Robin"**
  - `final` (`F`) → etiqueta **"Final"**
- **Condicionalidad estricta:** `Play-In`, `Round Robin` y `Final` aparecen **únicamente** cuando Leones del Caracas (`teamId = 695`) tenga **≥ 1 juego finalizado** en esa fase. Si solo existe `regular`, no se renderiza el switch.
- **Selección por defecto automática:** Si el usuario no pasa `?phase=...` (o pasa una fase no disponible), se selecciona automáticamente la fase más avanzada con juegos finalizados de Leones (`final` > `round_robin` > `wildcard_playin` > `regular`).
- **Navegación vía URL:** Query param `?phase=<phase>` en `src/app/page.tsx`, preservando `?tab=<tab>` al cambiar de fase (enlaces compartibles, SSR de solo la fase activa, sin nueva API route).

### RF-3 — Aislamiento estricto de datos por fase en las 5 pestañas
- Todas las pestañas del Centro de Mando (`Último juego`, `Leones Stats`, `Líderes del equipo`, `Tendencias`, `Rachas`) reciben datos filtrados estrictamente por la fase activa (`phase`):
  - `getLeonesAdvancedStats(season, phase)`
  - `getWeeklyRecords(season, phase)`
  - `getLastGameDetail(season, phase)`
  - `getRecentTrends(10, season, phase)`
  - `getCaracasTeamLeaders(season, phase)` (mapea `regular`→`"R"`, `wildcard_playin`→`"D"`, `round_robin`→`"L"`, `final`→`"F"`)
  - `getBroadcastChannelRecords(season, phase)`
  - `getHeadToHeadRecords(season, phase)` (en fases distintas a `regular`, no forzar `scheduledGames: 8` de ronda regular; mostrar `scheduledGames: stats.played` y `remainingGames: 0` cuando aplica a postemporada)
  - `getStreaksData(season, phase)`
- **Baseline 2025:** Los baselines estáticos de `season === 2025` se devuelven **solo** cuando `phase === "regular"`; para otras fases se calculan dinámicamente con los juegos de esa fase.

### RF-4 — Ritmo por mes dinámico con Enero (`ENE`)
- Agregar campo opcional/estándar `jan: string` a `LeonesAdvancedStats` (y conteo de `m === 1` en `getLeonesAdvancedStats`).
- En `LeonesStatsTab`, mostrar en **Ritmo por mes** únicamente los meses (`OCT`, `NOV`, `DEC`, `ENE`) que tengan ≥ 1 juego en la fase activa (o mensaje vacío limpio si `totalGames === 0`).

## 3. Criterios de Aceptación
1. No quedan referencias activas a `withRondon`, `withoutRondon` ni `JOSE_RONDON_ID` en `src/`.
2. La tarjeta de pitcheo en `Leones Stats` muestra **"Pitcheo y decisiones"** con **Abridores**, **Relevistas** y **Salvados**.
3. `src/app/page.tsx` detecta las fases disponibles de Leones (`teamId = 695`), elige automáticamente la más avanzada y solo muestra el switch cuando hay ≥ 2 fases disponibles.
4. Al alternar entre fases, las 5 pestañas reflejan exclusivamente juegos/estadísticas de esa fase sin mezclar datos.
5. `Ritmo por mes` incluye Enero (`ENE`) cuando existen juegos en enero y oculta meses en `0G-0P` en la fase activa.
6. `npx tsc --noEmit`, `npm run lint` (sin errores nuevos) y `npm run build` pasan correctamente.
