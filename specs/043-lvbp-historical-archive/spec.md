# Especificación: Archivo Histórico LVBP (1946–2026) y Jugadores Históricos

- **Slug:** `043-lvbp-historical-archive`
- **Estado:** En Implementación
- **Fecha:** 2026-12-13

## 1. Propósito
Integrar la base histórica de la LVBP (temporadas 1946 a 2024-25, 7,800+ jugadores históricos, posiciones, líderes individuales, colectivos, premios y boxscores) en `republicaraquista-web` mediante un cliente servidor limpio (`LVBP_HISTORY_API_URL` / `LVBP_HISTORY_API_KEY`) sin exponer credenciales al cliente ni romper el flujo actual de Supabase + MLB Stats API para las temporadas `2025` y `2026`.

## 2. Requerimientos Funcionales
1. **Cliente Servidor y Proxy Seguro (`/api/history/*`):**
   - Toda petición al backend histórico del VPS se realiza desde el servidor Next.js usando `LVBP_HISTORY_API_URL` y cabecera `X-API-Key: LVBP_HISTORY_API_KEY`.
   - Rutas proxy:
     - `GET /api/history/seasons`
     - `GET /api/history/players?q=...&season=...&limit=...&offset=...`
     - `GET /api/history/players/[id]`
2. **Apartado de Jugadores Históricos en `/jugadores`:**
   - Selector de modo en `/jugadores`:
     - **Temporada Activa y Splits (2025–2026)**: comportamiento actual intacto.
     - **Archivo Histórico (1946–2026)**: búsqueda en tiempo real por nombre o ID histórico, filtros opcionales, y ficha completa con bio, trayectoria LVBP por temporada/fase (bateo, pitcheo, fildeo), trayectoria MLB, gamelogs, splits y duelos `vs`.
3. **Selector de Temporadas Contextual ("según sea lo que se necesite"):**
   - En páginas con soporte histórico (`/standings`, `/individuales`, `/colectivas`, `/jugadores`), el selector muestra **todas las temporadas (`2026-27` hasta `1946`)**.
   - En módulos exclusivos de play-by-play / analítica moderna (`/wpa`, `/spray-charts`, `/bullpen`, `/situacional`, `/matchup`, `/pitching`, `/park-factors`), el selector muestra solo `2026-27` y `2025-26` (con fallback seguro a `2026` si el contexto global estaba en `<= 2024`).
   - El selector de temporada se mantiene 100% en español y respeta las reglas de UI (sin jerga "sabermétrico/a", sin exponer "ELO" en títulos/tarjetas).
4. **Enrutamiento Híbrido Transparente en Endpoints Existentes:**
   - `season >= 2025` → Supabase (comportamiento actual sin regresiones).
   - `season <= 2024` → API Histórica del VPS adaptada a los tipos `TeamStanding`, `BattingStats`, `PitchingStats`, `FieldingStats` y `CollectiveStats` (con aritmética de pitcheo derivada de `outs` enteros exactos).

## 3. Criterios de Aceptación
- Cero menciones de la fuente externa en código, UI, rutas o variables de entorno.
- `npx tsc --noEmit` y `npm run build` pasan sin errores.
- Temporadas `2025` y `2026` siguen funcionando exactamente igual que antes.
- `/jugadores` permite alternar al modo **Archivo Histórico** y consultar jugadores históricos reales.
- `/standings`, `/individuales` y `/colectivas` cargan datos reales al elegir temporadas históricas (`<= 2024`).
