# Tasks 047: Remediación de Fotos de Peloteros y Staff

- [x] T001 Crear especificación Spec-Kit (`spec.md`, `plan.md`, `tasks.md`) en `specs/047-fix-missing-player-photos/`.
- [x] T002 Verificar hashes de posibles placeholders en `LVBP_HISTORY_API` (`romelev001`/`gonzalf001` = MD5 `17e8674b46d1b7cdf4eb109cd58a3970`) y disponibilidad de `pypdf` (v6.16.2).
- [x] T003 Crear `scripts/sync_player_photos.py` con cascada de 4 fuentes, validación anti-placeholder y soporte de staff.
- [x] T004 Ejecutar `scripts/sync_player_photos.py`, reemplazar 12 placeholders / eliminar 1 sin reemplazo, descargar retratos faltantes y regenerar `src/lib/player-photos-data.ts` (918 retratos válidos).
- [x] T005 Actualizar `scripts/ingest_weekly_roster.py` con `normalize_player_key()`, los 6 IDs corregidos y aliases de PDFs; regenerar `public/data/roster_latest.json` (11 semanas incluyendo Semana 11 `Leones_20261222.pdf`, 0 `mlbId: 0`).
- [x] T006 Actualizar `src/data/roster-data.ts` (fotos reales de staff sin `no_picture.png`) y `src/components/roster/staff-tab.tsx` (`StaffAvatar` en Mánager, Coaches y Directiva/Apoyo).
- [x] T007 Actualizar `src/lib/lvbp-history-api.ts` (URL real de foto histórica), `src/app/api/history/players/[id]/photo/route.ts` (guardia MD5 anti-lockout) y `src/lib/tango-lineup-engine.ts` (`getPlayerHeadshotUrl`).
- [x] T008 Actualizar `scripts/test_ingest_weekly_roster.py` y crear `test/player-photos-integrity.test.mjs`.
- [x] T009 Ejecutar tests Python (3/3), test Node (6/6), ESLint (0 errores/warnings) y `npm run build` (OK en 6.6s); redactar `implementation.md`.
- [ ] T010 Commit y push en `pruebas`, cherry-pick quirúrgico en `main` con verificación y push a `origin/main`, y retorno a `pruebas`.
