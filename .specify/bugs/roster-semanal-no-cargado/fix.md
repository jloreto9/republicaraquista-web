# Bug Fix: Roster semanal (Semana 8) no cargado en Vercel

- **Slug**: `roster-semanal-no-cargado`
- **Fixed**: 2026-12-05T19:16:35-04:00
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

Se amplió la programación `cron` de `.github/workflows/weekly_roster_ingest.yml` para cubrir publicaciones de mitad y fin de semana (miércoles a domingo), se hizo idempotente la escritura de `public/data/roster_latest.json` en `scripts/ingest_weekly_roster.py` ignorando campos volátiles (`updatedAt` y firmas temporales de `remotePdfUrl`), y se ejecutó la ingesta oficial incorporando el boletín de la **Semana 8 (`Leones_20261202.pdf`)**.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `.github/workflows/weekly_roster_ingest.yml` | modified | Agregados crons de miércoles (`14,18,21,23 UTC`) y respaldo diario jueves–domingo (`18 UTC`) |
| `scripts/ingest_weekly_roster.py` | modified | Añadidos `_normalize_snapshot_for_diff()` y `has_semantic_snapshot_changes()` para evitar reescrituras sin cambios reales |
| `scripts/test_ingest_weekly_roster.py` | added test | Pruebas unitarias de idempotencia ante rotación de firmas/`updatedAt` y cálculo de Semana 8 |
| `public/documents/Leones_20261202.pdf` | added | Boletín oficial LVBP Semana 8 (`02/12/2026`, 116,827 bytes) |
| `public/data/roster_latest.json` | modified | Actualizado a 8 semanas (`Semana 8 · 02 Dic - 08 Dic 2026`, 34 jugadores activos) |

## Diff Highlights (optional)

```yaml
    # Miércoles en la mañana, tarde y noche (absorbe publicaciones de mitad de semana como 02/12/2026)
    - cron: '0 14,18,21,23 * * 3'
    # Jueves a Domingo respaldo diario vespertino (18:00 UTC = 02:00 PM VET)
    - cron: '0 18 * * 0,4,5,6'
```

```python
    if not has_semantic_snapshot_changes(SNAPSHOT_FILE, snapshot):
        logger.info(
            "Sin cambios reales en el roster semanal respecto al snapshot actual; "
            "se omite reescritura de roster_latest.json."
        )
        return
```

## Tests Added or Updated

- `scripts/test_ingest_weekly_roster.py::TestIngestWeeklyRoster.test_ignores_volatile_timestamp_and_signed_url_params` — verifica que la rotación de `updatedAt` y de `?expires=...&signature=...` no dispare reescrituras ni commits falsos, mientras que cambios reales en semanas/jugadores sí actualizan el snapshot.
- `scripts/test_ingest_weekly_roster.py::TestIngestWeeklyRoster.test_calculate_week_and_range_for_week_8` — verifica el cálculo de `weekNumber=8` y rango `"02 Dic - 08 Dic 2026"` para `Leones_20261202.pdf`.

## Local Verification

- Commands run: `python scripts/test_ingest_weekly_roster.py` → 2/2 pruebas OK (`0.023s`).
- Commands run: `python scripts/ingest_weekly_roster.py` (corrida 1 + corrida 2) → descargó `Leones_20261202.pdf`, generó Semana 8 con 34 jugadores, y la segunda corrida omitió reescritura manteniendo hash SHA-256 idéntico (`17AA85A9F8FA8E3A8F45FAAE7AB0B1FB5E4A67B920061428036298CBF91F9FE2`).
- Commands run: `npm run build` → compilación y generación estática exitosas (`exit 0`).

## Deviations from Assessment

- Se agregó `scripts/test_ingest_weekly_roster.py` (no listado explícitamente como ruta en `Files likely to change` del assessment, aunque sí pedido en `Tests to add or update`) para fijar las pruebas de idempotencia y rango de Semana 8.

## Follow-ups

- Hacer `git commit` y `git push origin main` para disparar el despliegue automático en Vercel con la Semana 8.
- (Opcional, ticket separado) Actualizar los contadores estáticos de los filtros en `src/components/roster/weekly-roster-tab.tsx` y el atributo `download`/enlace externo en `src/components/roster/pdf-viewer-modal.tsx` para reflejar dinámicamente los totales y el PDF de la semana seleccionada.
