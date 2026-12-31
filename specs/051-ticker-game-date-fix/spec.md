# Especificación — Corrección de Etiqueta de Fecha y Fallback en Cinta Superior (Ticker)

**Slug:** `051-ticker-game-date-fix`  
**Track:** Track 3 — Bug Triage & Fix (`speckit-master`)  
**Fecha:** 2026-12-31  
**Estado:** Aprobado

---

## 1. Problema Reportado (Síntoma)

En la cinta superior (`LiveTicker` / `/api/ticker`) de `republicaraquista-web` en Vercel, todo último juego finalizado que no sea del día actual aparece etiquetado como `"AYER"`, incluso si ocurrió hace varios días (por ejemplo, el domingo 27 de diciembre) o hace meses.

## 2. Causa Raíz

En [`src/lib/ticker-service.ts`](../../src/lib/ticker-service.ts):
1. La etiqueta de juegos finalizados estaba definida como:
   ```ts
   statusLabel = isToday ? "FINAL" : "AYER";
   ```
   sin comparar `gameDate` contra `yesterdayStr`.
2. Cuando no hay partidos entre ayer y hoy, el fallback tomaba `validDates.slice(-2)` del calendario completo sin distinguir si existen próximas jornadas (`date > todayStr`) o si solo quedan fechas ya disputadas (`date <= todayStr`).

## 3. Requerimientos Funcionales

- **RF-01 — Etiqueta exacta para juegos `Final`:**
  - Si `gameDate === todayStr`: `"FINAL"`.
  - Si `gameDate === yesterdayStr`: `"AYER"`.
  - Si `gameDate` es cualquier otra fecha anterior (o distinta): fecha corta real del juego en español y mayúsculas, usando día y mes abreviado (ej. `"27 DIC"`, `"15 NOV"`, `"2 ENE"`).
- **RF-02 — Etiqueta exacta para juegos `Preview` (programados):**
  - Si `gameDate === todayStr`: hora en `America/Caracas` (ej. `"7:00 PM"`).
  - Si `gameDate !== todayStr`: fecha corta + hora en `America/Caracas` (ej. `"2 ENE 7:00 PM"`). Si `g.gameDate` no es parseable, devolver solo la fecha corta (ej. `"2 ENE"`).
- **RF-03 — Fallback inteligente cuando no hay juegos entre ayer y hoy:**
  - Consultar la temporada en MLB Stats API y filtrar fechas con al menos un partido (`games.length > 0`).
  - Si existen fechas futuras (`date > todayStr`), priorizar la **próxima jornada** (la primera fecha futura ordenada cronológicamente: `futureDates.slice(0, 1)`).
  - Si no existen fechas futuras, tomar las últimas 2 fechas jugadas (`date <= todayStr`, `pastDates.slice(-2)`).
- **RF-04 — Compatibilidad y no regresión:**
  - No cambiar el esquema de `TickerGame` ni `TickerResponse`.
  - No cambiar el contrato de `/api/ticker?season=...&v=2` ni el rate-limiting/kill-switch existente.
  - Todo en español, sin Statcast en LVBP, sin cambios a `live-ticker.tsx` si no son estrictamente necesarios.

## 4. Criterios de Aceptación

1. Un juego finalizado de hoy muestra `"FINAL"`.
2. Un juego finalizado de ayer (`todayStr - 1 día`) muestra `"AYER"`.
3. Un juego finalizado de hace 4 días o hace meses muestra su fecha real corta (ej. `"27 DIC"`, `"12 OCT"`), nunca `"AYER"`.
4. Un juego futuro en una fecha `> todayStr` muestra fecha corta + hora en `America/Caracas`.
5. Cuando no hay juegos ni ayer ni hoy:
   - Si hay fechas `> todayStr`, se devuelve la próxima jornada.
   - Si no hay fechas `> todayStr`, se devuelven hasta las últimas 2 fechas con `date <= todayStr`.
6. Los tests automatizados y el build/typecheck de Next.js pasan sin errores.
