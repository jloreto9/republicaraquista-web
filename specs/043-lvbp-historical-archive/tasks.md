# Tareas: `043-lvbp-historical-archive`

- [x] **T001** Configurar `LVBP_HISTORY_API_URL` y `LVBP_HISTORY_API_KEY` en `.env.local` (ignorado por Git).
- [x] **T002** Implementar `src/lib/lvbp-history-api.ts` con cliente HTTPS, mapeo de temporadas/fases/equipos y adaptadores para standings, bateo, pitcheo, fildeo y colectivas.
- [x] **T003** Crear rutas proxy seguras `/api/history/seasons`, `/api/history/players` y `/api/history/players/[id]`.
- [x] **T004** Añadir enrutamiento híbrido (`season <= 2024`) en `/api/standings`, `/api/stats/batting`, `/api/stats/pitching`, `/api/stats/fielding` y `/api/stats/collective`.
- [x] **T005** Actualizar `constants.ts`, `season-context.tsx`, `header.tsx` y selectores locales (`individuales-view.tsx`, `colectivas-view.tsx`) para mostrar temporadas `1946`–`2026` según el módulo.
- [x] **T006** Implementar apartado **Archivo Histórico (1946–2026)** en `/jugadores` (`jugadores-hub.tsx` + `historical-players-view.tsx`).
- [x] **T007** Verificar `npx tsc --noEmit` y `npm run build` sin errores, actualizar `implementation.md`, hacer commit y push.
