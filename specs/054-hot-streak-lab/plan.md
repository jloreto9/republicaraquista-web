# Plan Técnico 054 — Termómetro de Rachas (`/rachas`)

## Arquitectura Elegida (Enfoque A — Híbrida Cacheada)
Separación estricta entre obtención de datos en servidor y cálculo interactivo en cliente:

1. **Constantes compartidas puras (`src/lib/woba-constants.ts`):**
   - Extrae `LVBP_WOBA_WEIGHTS`, `CanonicalWrcPlusParams` y `computeCanonicalWrcPlus` desde `src/lib/supabase.ts` + `DEFAULT_LVBP_BATTING_ENV`.
   - `src/lib/supabase.ts` importa y re-exporta los mismos símbolos con diff mínimo para garantizar 100% retrocompatibilidad.
2. **Motor puro client-safe (`src/lib/hot-streak-engine.ts`):**
   - Cero imports de `supabase.ts` ni dependencias pesadas de servidor.
   - Calcula métricas por celda, resúmenes de ventana, fila del equipo, intensidad térmica `[-1, +1]`, 4 premios contextuales G/P con muestra mínima dinámica y medias móviles (5/7/10 juegos).
   - Recalcula instantáneamente en cliente al cambiar modo, ventana, fechas, métrica, roster o `minSample` sin volver a golpear Supabase.
3. **Servicio de servidor + API cacheada (`src/lib/hot-streak-service.ts` y `src/app/api/hot-streak/route.ts`):**
   - `GET /api/hot-streak?teamId&season&phase` valida entradas y entrega `HotStreakDataset` con `Cache-Control: public, max-age=60, s-maxage=120, stale-while-revalidate=300`.
   - Consulta boxscores sin filtrar por `teamId` para resolver también el abridor rival y su mano de lanzamiento (`D`/`Z`).
4. **UI Editorial Broadcast + Exportador Canvas 2400×2400:**
   - Página `/rachas` consumiendo `PhaseSwitch`, controles de racha, matriz térmica con tooltips enriquecidos, tarjetas de premios G/P, gráfico de media móvil y exportador PNG HD.

## Justificación — Escalera Ponytail
1. **YAGNI:** Se construye solo lo especificado (matriz, 4 premios G/P, medias móviles, exportador HD), sin filtros especulativos ni backends extra.
2. **Reuso interno:** Reutiliza `phase-service.ts`, `PhaseSwitch`, `pitching-constants.ts` (`computeFIP`, `computeGSv2`, `outsToIp`, `parseIpToOuts`), `pitcher-hand-service.ts`, `constants.ts` (`LVBP_TEAM_IDS`, `ACTIVE_SEASON`, `getTeam`, `getPlayerHeadshotUrl`) y `getCanonicalPlayedGames` / `getCanonicalGameBoxscoreRows`.
3. **Cero nuevas dependencias:** Usa TypeScript/React/Recharts y Canvas 2D nativo del navegador.
4. **Fuente única de verdad:** `woba-constants.ts` evita duplicar constantes `wOBA`/`wRC+` entre servidor y cliente.
5. **Diff mínimo:** En `src/lib/supabase.ts` solo se reemplaza la definición inline por re-exportación desde `./woba-constants`.

## Lista Exacta de Archivos
### Core, Datos y Pruebas
- `[NEW]` `src/lib/woba-constants.ts`
- `[MODIFY]` `src/lib/supabase.ts` (solo import + re-export de constantes y `computeCanonicalWrcPlus`)
- `[NEW]` `src/types/hot-streak.ts`
- `[NEW]` `src/lib/hot-streak-engine.ts`
- `[NEW]` `src/lib/hot-streak-service.ts`
- `[NEW]` `src/app/api/hot-streak/route.ts`
- `[NEW]` `src/lib/__tests__/hot-streak-engine.test.ts`

### Interfaz, Exportador y Navegación
- `[NEW]` `src/app/rachas/page.tsx`
- `[NEW]` `src/components/rachas/hot-streak-view.tsx` (vista principal y controles)
- `[NEW]` `src/components/rachas/hot-streak-matrix.tsx` (matriz térmica y tooltip enriquecido con mano `D`/`Z`)
- `[NEW]` `src/components/rachas/hot-streak-awards.tsx` (4 premios contextuales G/P)
- `[NEW]` `src/components/rachas/hot-streak-rolling-chart.tsx` (medias móviles 5/7/10 juegos)
- `[NEW]` `src/lib/hot-streak-canvas.ts` (exportador Canvas PNG 2400×2400)
- `[MODIFY]` Navegación principal (enlace a `/rachas` bajo **Analítica Avanzada** / sección correspondiente)

### Documentación Spec-Kit
- `[NEW]` `specs/054-hot-streak-lab/spec.md`
- `[NEW]` `specs/054-hot-streak-lab/plan.md`
- `[NEW]` `specs/054-hot-streak-lab/tasks.md`
- `[NEW]` `specs/054-hot-streak-lab/implementation.md` (al cierre tras verificación)

## Tokens de Diseño Editorial Broadcast (`DESIGN.md`)
- **Superficies y fondos:**
  - Lienzo base: `#070B19`
  - Contenedores primarios: `#0D152B`
  - Superficies elevadas / hover: `#121D3A`
  - Bordes estructurales: `#1D2B4E`
- **Tipografía y acentos:**
  - Texto primario: `#F4F7FC`
  - Texto secundario / labels: `#9BAAD0`
  - Acento editorial oro: `#FDB827`
- **Reglas estrictas:** `font-variant-numeric: tabular-nums` en todas las celdas y KPIs; **cero glassmorphism** (`backdrop-blur`), **cero glows artificiales**, contraste mínimo WCAG AA.

## Especificación Canvas 2400×2400
- Resolución fija: **2400 × 2400 px** (`image/png`, fondo sólido `#070B19`).
- Encabezado con logo oficial **`/assets/logo.png`**, escudo del equipo, título **"Termómetro de Rachas"**, fase activa, ventana seleccionada y métrica.
- Cuerpo con resumen de récord G-P, fila de equipo, matriz térmica compacta con `tabular-nums` y los 4 premios contextuales G/P.
- Pie editorial obligatorio: **`Jorge Leonardo Loreto • @JorgeLoreto • @RepubCaraquista`** + nota de fuente/fecha sin métricas Statcast ni siglas prohibidas.

## Plan de Verificación
1. `npx tsx src/lib/__tests__/hot-streak-engine.test.ts` (verifica `wOBA`/`wRC+`, outs enteros, métricas invertidas, 4 premios G/P, medias móviles y rango personalizado).
2. `npx tsx src/lib/__tests__/streaks-service.test.ts` (verifica no regresión).
3. `npx eslint` sobre los archivos creados y modificados.
4. `npx tsc --noEmit` sin errores de tipos.
5. `npm run build` exitoso y validación visual de `/rachas` y descarga de tarjeta PNG 2400×2400.

## Plan de Rollback
- No se modifica el esquema de Supabase ni se agregan dependencias en `package.json`.
- Punto de retorno claro vía Git: revertir el commit de la feature (`git revert <sha>`) o restaurar `src/lib/supabase.ts` y archivos de navegación eliminando las rutas nuevas de `/rachas` y `/api/hot-streak`.
