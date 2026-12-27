# Plan 047: Remediación de Fotos de Peloteros y Staff

## 1. Arquitectura de Solución

Cascada de sincronización local en `scripts/sync_player_photos.py`:
1. `img.mlbstatic.com/.../headshot/67/current` (rechazando `X-Image-Modified: 1` y placeholders MD5).
2. `img.mlbstatic.com/.../headshot/milb/current` (retratos MiLB/internacionales).
3. `LVBP_HISTORY_API_URL` (`/v1/players?q=<apellido>&limit=40` + `/v1/players/{hid}/photo` con match normalizado de nombre+apellido y filtro MD5).
4. ESPN Search API + `https://a.espncdn.com/i/headshots/mlb/players/full/{espnId}.png` (con fallback `combiner/i`).

Escalera Ponytail:
- Reutiliza `getPlayerHeadshotUrl`, `PIL` ya instalado, `node:crypto` stdlib y `unicodedata` stdlib.
- Cero dependencias npm nuevas.
- Script permanente `scripts/sync_player_photos.py` reusable para futuras incorporaciones de roster.

## 2. Archivos Afectados

- **Nuevos (permanentes):**
  - `scripts/sync_player_photos.py`
  - `public/assets/staff/*.png`
  - `test/player-photos-integrity.test.mjs`
  - `specs/047-fix-missing-player-photos/{spec,plan,tasks,implementation}.md`
- **Modificados:**
  - `public/assets/players/*.png` (reemplazo de 13 placeholders y alta de retratos faltantes)
  - `src/lib/player-photos-data.ts`
  - `scripts/ingest_weekly_roster.py`
  - `public/data/roster_latest.json`
  - `src/data/roster-data.ts`
  - `src/components/roster/staff-tab.tsx`
  - `src/lib/lvbp-history-api.ts`
  - `src/app/api/history/players/[id]/photo/route.ts`
  - `src/lib/tango-lineup-engine.ts`
  - `scripts/test_ingest_weekly_roster.py`

## 3. Estrategia de Despliegue y Rollback

- Implementar, probar y commitear en la rama activa `pruebas`, hacer `git push origin pruebas`.
- Ejecutar `git cherry-pick` quirúrgico del commit de fotos sobre `main` (sin mezclar los 6 commits de rediseño UX de `pruebas`), resolver cualquier conflicto menor de estilos en `staff-tab.tsx` manteniendo la estética de `main`, validar build/tests y ejecutar `git push origin main` para actualizar producción en Vercel.
- Retornar a `pruebas`.
- Rollback: `git revert <commit-sha>` en la rama afectada.
