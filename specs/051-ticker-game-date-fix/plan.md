# Plan Técnico — Corrección de Fecha y Fallback en Ticker

**Slug:** `051-ticker-game-date-fix`  
**Archivo fuente único:** [`src/lib/ticker-service.ts`](../../src/lib/ticker-service.ts)  
**Test de no-regresión:** [`src/lib/__tests__/ticker-service.test.ts`](../../src/lib/__tests__/ticker-service.test.ts)

---

## 1. Escalera Ponytail

1. ¿Se necesita construir algo nuevo? No, es una corrección en la función existente `getLeagueTickerGames`.
2. ¿Ya existe un helper reutilizable? Formatear `YYYY-MM-DD` a `"27 DIC"` con un arreglo estático de meses en español (`MESES_CORTOS`) es determinístico, 100% libre de diferencias de ICU/timezone entre Node/Vercel y una sola función pura de 6 líneas.
3. ¿Se necesita tocar la UI (`live-ticker.tsx`)? No; `live-ticker.tsx` ya renderiza `g.statusLabel` y `dateLabel` tal cual vienen de `/api/ticker`.
4. ¿Cambio mínimo? Extraer `formatTickerStatusLabel` y `selectFallbackDates` como funciones puras exportadas en `ticker-service.ts` para reutilizarlas y testearlas directamente sin red ni mocks complejos.

## 2. Diseño

1. **`formatShortGameDate(dateStr: string): string`**
   - Parsea `YYYY-MM-DD` directamente por string split (evita bugs de timezone UTC-4 al convertir a `Date`).
   - Devuelve `"DD MMM"` en mayúsculas en español (ej. `"2026-12-27"` → `"27 DIC"`, `"2027-01-02"` → `"2 ENE"`).
2. **`formatTickerStatusLabel({ isLive, isFinal, gameDate, todayStr, yesterdayStr, isoGameDate, linescore })`**
   - `isLive`: `"ALTA <ordinal>"` / `"BAJA <ordinal>"`.
   - `isFinal`:
     - `gameDate === todayStr` → `"FINAL"`
     - `gameDate === yesterdayStr` → `"AYER"`
     - otro → `formatShortGameDate(gameDate)`
   - `Preview`:
     - `gameDate === todayStr` → hora `es-VE` en `America/Caracas` (fallback `"HOY"`).
     - `gameDate !== todayStr` → `${shortDate} ${hora}` (fallback `shortDate`).
3. **`selectFallbackDates(allDates, todayStr)`**
   - Filtra `validDates` con `d.games && d.games.length > 0` y los ordena por `d.date` ascendente.
   - Si hay `futureDates` (`d.date > todayStr`), devuelve `[futureDates[0]]`.
   - Si no, toma `pastDates` (`d.date <= todayStr`) y devuelve `pastDates.slice(-2)`.
4. **Parámetro opcional `options?: { todayStr?: string; yesterdayStr?: string }`** en `getLeagueTickerGames`?
   - No es necesario si las funciones puras `formatShortGameDate`, `formatTickerStatusLabel` y `selectFallbackDates` están exportadas y usadas directamente por `getLeagueTickerGames`. Así no cambiamos la firma pública.

## 3. Riesgos y Rollback

- **Riesgo:** Bajo. Cambio acotado a `src/lib/ticker-service.ts` y un archivo de prueba nuevo.
- **Rollback:** `git revert <commit>` sobre el commit específico.

## 4. Validación

1. Test unitario `src/lib/__tests__/ticker-service.test.ts` cubriendo:
   - `formatShortGameDate` (diciembre, enero, mes de un dígito/dos dígitos, string inválido).
   - `formatTickerStatusLabel` (hoy `"FINAL"`, ayer `"AYER"`, domingo `"27 DIC"`, meses atrás `"15 OCT"`, preview hoy vs preview futuro).
   - `selectFallbackDates` (con juegos futuros prioriza la próxima jornada; sin juegos futuros toma últimas 2 fechas jugadas; array vacío).
2. `npx tsc --noEmit`
3. `npm run lint` (o eslint sobre los archivos tocados)
4. `npm run build` (si procede rápido) o verificación completa.
