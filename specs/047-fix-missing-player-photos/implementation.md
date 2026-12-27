# Implementation 047: Remediación de Fotos de Peloteros y Staff

## 1. Resumen de Cambios Aplicados

- **`scripts/sync_player_photos.py` (nuevo, permanente):**
  - Sincronización multi-fuente con validación estricta de integridad (PIL, tamaño >= 3,500B, rechazo de `X-Image-Modified: 1` y lista MD5 de placeholders MLB lockout, siluetas genéricas, TuJonrón `no_picture.png` y placeholder histórico `17e8674b46d1b7cdf4eb109cd58a3970`).
  - Cascada: (1) MLB 67/current → (2) MLB milb/current → (3) `LVBP_HISTORY_API_URL` (match normalizado) → (4) ESPN Search + `a.espncdn.com`.
  - Normaliza a PNG optimizado (`max 213×320`) y regenera `src/lib/player-photos-data.ts`.
- **`public/assets/players/` y `src/lib/player-photos-data.ts`:**
  - Fuentes resueltas en corrida sobre 315 jugadores: `mlb-milb: 231`, `lvbp-history: 21`, `mlb-67: 9`, `espn: 9`, `none: 45`.
  - 12/13 placeholders locales de lockout (11,820B) reemplazados con retratos reales verificados visualmente; 1 eliminado (`801276`, Juan Matheus) al no existir retrato real aún.
  - Total local válido: **648 → 918 retratos PNG** (0 duplicados MD5).
- **`public/assets/staff/`, `src/data/roster-data.ts`, `src/components/roster/staff-tab.tsx`:**
  - 6 retratos reales nuevos en `public/assets/staff/` (`lipso-nava`, `ramon-castro`, `willie-romero`, `roger-cedeno`, `alfredo-gonzalez`, `robinson-chirinos`).
  - Cobertura de staff: **2/11 → 8/11** con foto real; 0 referencias a `no_picture.png`.
  - `StaffAvatar` con fallback limpio a ícono en Mánager, Coaches y Directiva/Apoyo.
- **`scripts/ingest_weekly_roster.py` y `public/data/roster_latest.json`:**
  - Incorporada `normalize_player_key()` (NFKD ASCII), corregidos 6 IDs erróneos (`516148`, `660788`, `703941`, `682897`, `682790`, `665859`) y agregados todos los aliases/typos de PDFs oficiales.
  - Regenerado `public/data/roster_latest.json` con **11 semanas** (incluyendo Semana 11 `Leones_20261222.pdf`, 34 jugadores) y **0** jugadores con `mlbId === 0` en todo el historial.
- **`src/lib/lvbp-history-api.ts` y `src/app/api/history/players/[id]/photo/route.ts`:**
  - Avatares históricos mapeados a `/api/history/players/{id}/photo`.
  - Guardia MD5 en el route handler para responder `404` ante el gráfico lockout `11,820B`, la silueta genérica `5,318B` o el placeholder histórico `6,684B`.
- **`src/lib/tango-lineup-engine.ts`:**
  - Eliminadas las 25 referencias hardcodeadas a `https://midfield.mlbstatic.com/v1/people/<id>/spots/120`, reemplazadas por `getPlayerHeadshotUrl()`.

## 2. Métricas Antes vs. Después

| Indicador | Antes | Después |
|---|---|---|
| Retratos locales válidos en `public/assets/players/` | 648 (+13 placeholders) | **918** (0 placeholders) |
| Cobertura activos LVBP 2026 | 417 / 513 (81.3%) | **497 / 513 (96.9%)** |
| Cobertura Leones 2026 | 48 / 65 (73.8%) | **63 / 65 (96.9%)** |
| Roster semanal actual con `mlbId: 0` | 18 / 34 | **0 / 34** (en 11 semanas) |
| Coaching Staff con foto real | 2 / 11 | **8 / 11** |
| Referencias a `no_picture.png` en `roster-data.ts` | 7 | **0** |
| Hardcoded `midfield.mlbstatic.com/v1/people/` | 25 | **0** |

## 3. Verificación Ejecutada

- `python scripts/test_ingest_weekly_roster.py` → `Ran 3 tests in 0.014s — OK`
- `node --test test/player-photos-integrity.test.mjs` → `tests 6, pass 6, fail 0`
- `npx eslint <archivos modificados>` → `exit 0` (0 errores, 0 warnings)
- `npm run build` (Next.js 16.3.6 Turbopack) → compilación exitosa en 6.6s (21/21 páginas estáticas).

## 4. Dictamen de Convergencia

**CONVERGED.** Todos los requerimientos (RF-01 a RF-06) e invariantes fueron satisfechos. Pendientes naturales sin fuente pública verificada: `Juan Matheus` (`801276`) y `José Leandro` (`805769`) en Leones 2026, más 3 integrantes del staff (`Franklin Font`, `Levi Romero`, `Ligmer Morales`) que conservan fallback limpio.
