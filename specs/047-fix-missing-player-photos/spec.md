# Spec 047: Remediación de Fotos de Peloteros y Staff Faltantes

## 1. Contexto y Diagnóstico de Causa Raíz

La auditoría integral sobre `https://republicaraquistapp.com/`, Supabase, `public/assets/players/`, `public/data/roster_latest.json` y el código fuente identificó 5 causas raíz:

1. **Bloqueo MLB Lockout (2 dic 2026) y assets locales faltantes:**
   - `img.mlbstatic.com/.../headshot/67/current` y `midfield.mlbstatic.com/v1/people/.../spots/120` devuelven un gráfico azul genérico de home-plate (11,820 bytes, MD5 `e8d4e61171c4724c1f8fce158c4e379b`) para jugadores en roster de 40 de MLBPA (`X-Image-Modified: 1`).
   - 13 archivos locales en `public/assets/players/*.png` corresponden a ese placeholder de 11,820 bytes.
   - 87 jugadores activos de la temporada 2026 (14 de Leones) y 302 filas de `players` en Supabase carecen de retrato local.
2. **Roster Semanal (`/roster`):**
   - 18/34 jugadores activos en Semana 10 (25 en las 10 semanas) tienen `mlbId: 0` y caen en `/assets/logo.png` debido a falta de normalización Unicode, typos en PDFs oficiales (`Gleybert Torres`, `Lenin Sosa`, `Connor Scoyoc`, `Dany Toussaint`, `Alberto Leandro`, `Tomohiro`) y mapeos faltantes en `KNOWN_MLB_IDS`.
   - 6 jugadores tienen `mlbId` erróneo en `scripts/ingest_weekly_roster.py` y `src/data/roster-data.ts` (`Eduardo Figueroa`: 543163→516148, `Jesús Vargas`: 672842→660788, `Melvin Pineda`: 687849→703941, `Steven Pérez`: 800408→682897, `Wikelman González`: 678824→682790, `Wilkel Hernández`: 678869→665859).
3. **Coaching Staff (`/roster` pestaña Staff):**
   - 9/11 miembros muestran placeholder o `no_picture.png`, y `staff-tab.tsx` no renderiza `photoUrl` para Mánager ni Directiva/Apoyo.
4. **Tablas Históricas (`/individuales` 1946–2024):**
   - `src/lib/lvbp-history-api.ts` asigna `getPlayerHeadshotUrl(0)` en lugar de `/api/history/players/{id}/photo`.
   - `src/app/api/history/players/[id]/photo/route.ts` reenvía el placeholder de 11,820 bytes si el origen lo entrega.
5. **URLs hardcodeadas en `src/lib/tango-lineup-engine.ts`:**
   - Referencias directas a `https://midfield.mlbstatic.com/v1/people/<id>/spots/120` omiten la cascada canónica `getPlayerHeadshotUrl(<id>)`.

## 2. Requerimientos Funcionales

- **RF-01:** Crear `scripts/sync_player_photos.py` para descargar y normalizar fotos reales (213×320 PNG optimizado) mediante cascada de 4 fuentes (MLB 67, MLB MiLB, LVBP History API, ESPN), rechazando estrictamente placeholders conocidos, respuestas con `X-Image-Modified: 1`, y archivos inválidos.
- **RF-02:** Eliminar cualquier placeholder local de 11,820B sin reemplazo real y regenerar `src/lib/player-photos-data.ts` con sincronización 1:1 contra `public/assets/players/*.png`.
- **RF-03:** Descargar retratos reales disponibles del Coaching Staff en `public/assets/staff/*.png`, eliminar referencias a `no_picture.png` en `src/data/roster-data.ts` y renderizar `photoUrl` con fallback seguro en `src/components/roster/staff-tab.tsx` para Mánager, Coaches y Directiva/Apoyo.
- **RF-04:** Incorporar `normalize_player_key()` y los IDs verificados/aliases en `scripts/ingest_weekly_roster.py`, regenerar `public/data/roster_latest.json` (10 semanas, 0 jugadores con `mlbId: 0`) y alinear `src/data/roster-data.ts`.
- **RF-05:** Usar `/api/history/players/{id}/photo` en `src/lib/lvbp-history-api.ts` y bloquear el placeholder de 11,820B en `src/app/api/history/players/[id]/photo/route.ts` devolviendo 404.
- **RF-06:** Reemplazar todas las URLs hardcodeadas de `midfield.mlbstatic.com/v1/people/` en `src/lib/tango-lineup-engine.ts` por `getPlayerHeadshotUrl()`.

## 3. Invariantes y Criterios de Aceptación

- Ningún archivo en `public/assets/players/` o `public/assets/staff/` tiene MD5 `e8d4e61171c4724c1f8fce158c4e379b` ni tamaño `< 2000` bytes.
- `LOCAL_PLAYER_IDS` en `src/lib/player-photos-data.ts` coincide 1:1 con los PNG numéricos en `public/assets/players/`.
- `public/data/roster_latest.json` conserva 10 semanas y 34 jugadores en semana actual con `0` jugadores en `mlbId === 0`.
- `src/data/roster-data.ts` tiene `0` referencias a `no_picture.png` y cada `photoUrl` local existe en `public/`.
- No se alteran esquemas de Supabase ni se exponen credenciales.
- Tests unitarios, test de integridad, lint y `npm run build` pasan tanto en `pruebas` como tras cherry-pick limpio en `main`.
