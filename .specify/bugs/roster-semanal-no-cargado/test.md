# Bug Verification: Roster semanal (Semana 8) no cargado en Vercel

- **Slug**: `roster-semanal-no-cargado`
- **Tested**: 2026-12-05T19:16:35-04:00
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

La ingesta incorporó correctamente el boletín oficial `Leones_20261202.pdf` (Semana 8, 34 jugadores) en `public/data/roster_latest.json`, las pruebas unitarias e idempotencia pasaron al 100%, y el build de producción de Next.js compiló sin errores.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | `python scripts/ingest_weekly_roster.py` | pass | Detectó 8 boletines en LVBP, descargó `Leones_20261202.pdf` (116,827 bytes) y actualizó `roster_latest.json` a Semana 8 (`02 Dic - 08 Dic 2026`, 34 jugadores) |
| Idempotency check | Segunda corrida consecutiva de `python scripts/ingest_weekly_roster.py` + `Get-FileHash` | pass | Omitió reescritura; SHA-256 idéntico (`17AA85A9F8FA8E3A8F45FAAE7AB0B1FB5E4A67B920061428036298CBF91F9FE2`) |
| New / updated tests | `python scripts/test_ingest_weekly_roster.py` | pass | `Ran 2 tests in 0.023s` — `OK` |
| Production build | `npm run build` | pass | Next.js 16.3.6 Turbopack compiló y generó las 19 páginas estáticas (incluyendo `/roster`) sin errores |
| Repo-wide lint | `npm run lint` | fail (preexistente) | 119 errores / 111 warnings preexistentes en archivos no tocados (`scorecard-engine.ts`, `streaks-service.ts`, `ticker-service.ts`, etc.) |

## Output Excerpts

```text
Ran 2 tests in 0.023s
OK
...
2026-12-05 19:14:25 [INFO] ✅ Snapshot actualizado exitosamente en C:\Users\Administrator\Projets\republicaraquista-web\public\data\roster_latest.json con 8 semanas registradas. Semana activa: Semana 8 (02 Dic - 08 Dic 2026) con 34 jugadores.
...
2026-12-05 19:14:28 [INFO] Sin cambios reales en el roster semanal respecto al snapshot actual; se omite reescritura de roster_latest.json.
Hash1=17AA85A9F8FA8E3A8F45FAAE7AB0B1FB5E4A67B920061428036298CBF91F9FE2 Hash2=17AA85A9F8FA8E3A8F45FAAE7AB0B1FB5E4A67B920061428036298CBF91F9FE2 Equal=True
```

```text
✓ Compiled successfully in 8.4s
✓ Generating static pages using 7 workers (19/19) in 3.4s
```

## Residual Risks

- La ejecución automática del nuevo `cron` de miércoles–domingo en GitHub Actions quedará validada en producción durante las próximas ejecuciones programadas en GitHub.
- El despliegue en Vercel depende de completar el `git push origin main` (se ejecuta al cierre de la entrega).

## Recommendation

Close the bug after `git push origin main` and confirming the resulting Vercel Production deployment reaches `READY`.
