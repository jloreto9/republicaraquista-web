# Bug Assessment: Roster semanal (Semana 8) no cargado en Vercel

- **Slug**: `roster-semanal-no-cargado`
- **Created**: 2026-12-05T19:12:40-04:00
- **Source**: Reporte directo del usuario ("revisa por que no se cargo el roster esta semana en RepubliCaraquistApp en Vercel?")
- **Verdict**: valid
- **Severity**: medium

## Report (verbatim or summarized)

> "Hola, revisa por que no se cargo el roster esta semana en RepubliCaraquistApp en Vercel?"

## Symptom

La página `/roster` en producción (`republicaraquistapp.vercel.app` / `republicaraquistapp.com`) continúa mostrando la **Semana 7 (`24/11/2026`, `24 Nov - 30 Nov 2026`)** con el boletín `Leones_20261124.pdf`, a pesar de que la LVBP ya publicó el boletín oficial de la **Semana 8 (`02/12/2026`, `Leones_20261202.pdf`, `02 Dic - 08 Dic 2026`)** en `https://stats.lvbp.com/resources/views/roster.php`.

## Reproduction

1. Consultar `POST https://stats.lvbp.com/resources/views/roster.php` con `team_id=695`: el tab `week-tab-pane` contiene **8 boletines**, siendo el último `02/12/2026` (`Leones_20261202.pdf`).
2. Revisar `public/documents/` y `public/data/roster_latest.json` en `republicaraquista-web`: solo existen 7 PDFs hasta `Leones_20261124.pdf` y `roster_latest.json` marca `weekNumber: 7`, `officialDate: "24/11/2026"`.
3. Revisar las ejecuciones de `.github/workflows/weekly_roster_ingest.yml` (`gh run list --workflow=weekly_roster_ingest.yml`): la última corrida (`46880408877`, del cron del martes `23:00 UTC` retrasado al **miércoles `2026-12-02T12:22:17Z`**) detectó únicamente 7 boletines remotos porque `Leones_20261202.pdf` fue publicado después de las 12:22 UTC del miércoles 2 de diciembre.
4. Al no existir ejecuciones programadas para miércoles (tarde/noche) ni días posteriores de la semana, el workflow nunca volvió a correr para ingerir el nuevo PDF.

## Suspected Code Paths

- `.github/workflows/weekly_roster_ingest.yml:4-8` — El `cron` solo programa ejecuciones los **lunes (`* * 1`: 18, 21, 23 UTC)** y **martes (`* * 2`: 14, 18, 20, 21, 22, 23 UTC)**. Si la LVBP publica el boletín el miércoles (como ocurrió el `02/12/2026` después de las 12:22 UTC), el workflow no vuelve a ejecutarse sino hasta el lunes siguiente.
- `scripts/ingest_weekly_roster.py:418-436` — Problema secundario de ruido en Git: `snapshot["meta"]["updatedAt"]` se sobrescribe con `datetime.now(timezone.utc).isoformat()` y `remotePdfUrl` guarda las URLs firmadas temporales de `sapven.com` en cada ejecución, por lo que el workflow hace commits vacíos de cambios reales de roster (ej. `701de47`, `4358a78`, `1aec88d`, `8003eec`) cada vez que corre aunque no haya ningún boletín nuevo.
- `public/data/roster_latest.json` y `public/documents/` — Faltan el PDF `Leones_20261202.pdf` y la entrada de la Semana 8 (`weekNumber: 8`, `02 Dic - 08 Dic 2026`) generada por `scripts/ingest_weekly_roster.py`.

## Root Cause Hypothesis

Causa raíz confirmada (confianza: **alta**):
La LVBP publicó el boletín semanal de los Leones del Caracas (`Leones_20261202.pdf`) el **miércoles 02/12/2026** después de las `12:22 UTC` (08:22 AM VET). La última ejecución programada de `.github/workflows/weekly_roster_ingest.yml` (run `46880408877`, disparada con retraso de cola de GitHub Actions desde el cron del martes `23:00 UTC`) terminó a las `2026-12-02T12:22:26Z` detectando solo 7 boletines. Como el bloque `schedule` del workflow únicamente contempla lunes (`* * 1`) y martes (`* * 2`), no hubo ninguna corrida posterior durante el resto de la semana para detectar e ingerir `Leones_20261202.pdf`.

*(Nota verificada: Se comprobó en el historial de deployments de GitHub/Vercel que los commits con `[skip ci]` como `701de47` sí disparan despliegue en Vercel Production; además se probó localmente el parser `parse_players_from_pdf()` de `scripts/ingest_weekly_roster.py` sobre `Leones_20261202.pdf` y extrae los **34 jugadores** completos sin errores para la Semana 8).*

## Proposed Remediation

**Preferred**:
1. Ampliar el `cron` en `.github/workflows/weekly_roster_ingest.yml` para cubrir también **miércoles** (ej. `14, 18, 21, 23 UTC`) y un respaldo diario **jueves a domingo** (ej. `18 UTC`) para absorber publicaciones tardías de la LVBP o retrasos de cola de GitHub Actions.
2. En `scripts/ingest_weekly_roster.py`, evitar reescribir `roster_latest.json` (o preservar `updatedAt` y omitir/normalizar firmas efímeras cuando el conjunto de semanas y jugadores no haya cambiado respecto al snapshot previo) para no generar commits innecesarios cuando no hay boletín nuevo.
3. Ejecutar `python scripts/ingest_weekly_roster.py` (o `gh workflow run weekly_roster_ingest.yml`) para incorporar `public/documents/Leones_20261202.pdf` y actualizar `public/data/roster_latest.json` a la Semana 8, y hacer commit/push a `main` para disparar el despliegue en Vercel.

**Alternatives**:
- Disparar únicamente `gh workflow run weekly_roster_ingest.yml` manualmente sin ampliar el `cron`: resuelve esta semana, pero volverá a fallar cada vez que la LVBP publique un miércoles o después del último cron del martes.

**Files likely to change**:
- `.github/workflows/weekly_roster_ingest.yml`
- `scripts/ingest_weekly_roster.py`
- `public/data/roster_latest.json`
- `public/documents/Leones_20261202.pdf`

**Tests to add or update**:
- Ejecutar `python scripts/ingest_weekly_roster.py` y verificar que `public/data/roster_latest.json` incluya `weekNumber: 8`, `officialDate: "02/12/2026"`, `totalActive: 34` y 8 semanas en `weeks`.
- Verificar idempotencia: correr el script una segunda vez consecutiva sin nuevos PDFs y comprobar que no produce diff en `public/data/roster_latest.json`.
- Ejecutar `npm run lint` y `npm run build` en `republicaraquista-web`.

## Risks & Considerations

- El repo local de `republicaraquista-web` está detrás de `origin/main` por commits automáticos de `chore(odds): actualización automática de cuotas LVBP [skip ci]` (último remoto: `242c211`); hacer `git pull --rebase origin main` antes de commitear/pushear.
- Hallazgos UI menores observados durante la inspección (fuera del bloqueo de ingesta, opcionales para otro ticket): `src/components/roster/weekly-roster-tab.tsx` (L76-80, L105-106) muestra contadores fijos de la Semana 1 en los botones de filtro (`(21)`, `(2)`, `(6)`, `(5)`, `(26)`, `(8)`) en lugar de calcularlos sobre `players`, y `src/components/roster/pdf-viewer-modal.tsx` (L47, L77) tiene fijo `Leones_20261013.pdf` en el atributo `download` y en el enlace externo de Sapven.

## Open Questions

- Ninguna para el diagnóstico; queda pendiente confirmación del usuario para ejecutar `/speckit-bug-fix slug=roster-semanal-no-cargado`.
