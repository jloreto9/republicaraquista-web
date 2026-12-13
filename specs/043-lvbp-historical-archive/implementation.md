# Informe de Implementación — `043-lvbp-historical-archive`

- **Fecha:** 2026-12-13
- **Estado:** Completado y verificado (`npm run build` exitoso)

## 1. Cambios Realizados
- **Cliente Servidor y Proxies (`src/lib/lvbp-history-api.ts`, `src/app/api/history/*`):**
  - Consumo seguro vía `LVBP_HISTORY_API_URL` y `LVBP_HISTORY_API_KEY` (solo servidor, con caché `revalidate: 86400`).
  - Rutas `/api/history/seasons`, `/api/history/players` y `/api/history/players/[id]`.
- **Enrutamiento Híbrido (`season <= 2024`):**
  - `/api/standings`, `/api/stats/batting`, `/api/stats/pitching`, `/api/stats/fielding` y `/api/stats/collective` delegan en el archivo histórico cuando `season <= 2024`, manteniendo Supabase intacto para `2025` y `2026`.
- **Selector Contextual de Temporadas:**
  - `constants.ts`, `season-context.tsx`, `header.tsx`, `individuales-view.tsx` y `colectivas-view.tsx` exponen las temporadas `1946`–`2026` en las vistas compatibles (`/standings`, `/individuales`, `/colectivas`, `/jugadores`) y conservan `[2026, 2025]` en módulos exclusivos de play-by-play.
- **Buscador de Jugadores Históricos (`/jugadores`):**
  - `jugadores-hub.tsx` + `historical-players-view.tsx` añaden la pestaña **Jugadores Históricos (1946–2026)** con búsqueda por nombre/temporada y ficha completa (bio, bateo/pitcheo/fildeo LVBP, MLB, bitácora y splits/vs).

## 2. Verificación
- `npx tsc --noEmit`: 0 errores en los archivos nuevos y modificados de esta spec.
- `npm run build`: compilación limpia (`20/20` páginas estáticas generadas, exit code `0`).
