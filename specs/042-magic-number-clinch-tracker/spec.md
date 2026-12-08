# Spec 042: Rastreador de Números Mágicos, Eliminación y Escenarios de Clasificación LVBP

**Slug:** `042-magic-number-clinch-tracker`  
**Autor:** Jorge Leonardo Loreto & Swarm  
**Fecha:** 2026-12-07  
**Estado:** Implementado y Verificado (Converged — Track 2: Spec-Driven Development)  
**Repositorio:** `republicaraquista-web` (Next.js 16 / React 19 / TypeScript)  
**Relacionados:** [`src/types/magic-numbers.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/types/magic-numbers.ts) · [`src/lib/magic-numbers-engine.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/magic-numbers-engine.ts) · [`src/lib/supabase.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/supabase.ts) · [`src/app/api/standings/route.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/app/api/standings/route.ts) · [`src/components/standings/magic-numbers-card.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/standings/magic-numbers-card.tsx) · [`src/components/standings/standings-table.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/standings/standings-table.tsx) · [`src/components/standings/standings-view.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/standings/standings-view.tsx) · [`src/app/standings/page.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/app/standings/page.tsx) · [`src/app/page.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/app/page.tsx)

---

## 1. Contexto y Problema

En la recta decisiva de la ronda eliminatoria de la LVBP (56 juegos por franquicia), los aficionados y analistas requieren visibilidad exacta e inmediata sobre qué necesita cada equipo para asegurar sus objetivos de clasificación o evitar la eliminación, sin depender únicamente de simulaciones globales ni de cálculos manuales propensos a error:

1. **Ausencia de Números Mágicos y de Eliminación por objetivo LVBP:** La tabla oficial de posiciones actual solo muestra `JJ`, `G`, `P`, `PCT`, `DIF` y métricas pitagóricas, sin indicar cuántos triunfos propios + derrotas del rival separan a cada club del `1° Lugar`, `Top 4 Directo` (Round Robin), `Top 5 Localía Comodín` (ventaja de casa en Serie de Comodín), `Top 6 Postemporada` o de su eliminación matemática (`E#`).
2. **Desconocimiento del impacto del desempate directo (H2H):** En la LVBP, ganar la serie particular contra el rival crítico reduce en 1 el umbral efectivo para superarlo en igualdad de récord, pero mostrar ese ajuste mutando el número mágico oficial (`56 + 1 - W - L_rival`) genera confusión frente a los reportes oficiales de prensa.
3. **Falta de contexto accionable por jornada:** No existe un resumen determinístico de ruta mínima (`minPathText`), rango de posiciones posibles (`bestPossibleRank` / `worstPossibleRank`), fecha mínima posible de clasificación, escenarios concretos de la jornada de hoy (`todayScenarios`) ni una ventana probable día a día de cuándo se concretará el pase.
4. **Riesgo de contaminación de UI y zona horaria:** Cualquier incorporación en la Tabla de Posiciones Oficial debe respetar estrictamente las reglas del repositorio: cero simulaciones Monte Carlo dentro de la tabla oficial, cero conteos de iteraciones en UI, cero menciones nuevas a `"ELO"` o jerga prohibida, y normalización estricta de fechas a hora venezolana (`VET / UTC-4`).

---

## 2. Escenarios de Usuario y Criterios de Aceptación

### Historia 1 — Números Mágicos y de Eliminación Determinísticos en Posiciones (P1)
Como usuario en `/` y `/standings`, quiero ver una columna `M#` determinística en la Tabla de Posiciones Oficial y un resumen para Leones del Caracas en el Centro de Mando, para saber al instante cuánto falta para asegurar el pase o si el equipo ya clasificó o quedó eliminado.

### Historia 2 — Vista Detallada por Objetivo LVBP, Desempate H2H y Escenarios de Hoy (P1)
Como analista o fanático en `/standings?tab=magic` (pestaña **Números Mágicos**), quiero consultar los 4 umbrales LVBP (`1° Lugar`, `Top 4 Directo`, `Top 5 Localía Comodín`, `Top 6 Postemporada`), el número de eliminación (`E#`), el indicador de desempate `-1 en empate directo`, la ruta mínima (`minPathText`), el rango posible de posición final y los escenarios de clasificación/eliminación que pueden definirse en la jornada de hoy.

### Historia 3 — Proyección Día a Día de Fecha Probable de Clasificación (P1)
Como usuario en la pestaña **Números Mágicos**, quiero conocer la fecha mínima posible de clasificación y una ventana probable (mediana `P50` y rango `P25–P75`) calculada de forma reproducible sobre el calendario oficial restante día a día, sin exponer detalles algorítmicos internos ni conteos de corridas en la interfaz.

---

## 3. Requerimientos Funcionales y Contrato Técnico

### RF-01: Contratos de Tipos (`src/types/magic-numbers.ts`)
- Definir los tipos canónicos para las 4 metas de clasificación LVBP (`MilestoneKey`: `"firstPlace"` -> `"1° Lugar"`, `"top4"` -> `"Top 4 Directo"`, `"top5"` -> `"Top 5 Localía Comodín"`, `"top6"` -> `"Top 6 Postemporada"`), `MilestoneStatus` (`"clinched" | "alive" | "eliminated"`), `H2HStatus` y `H2HRecord`.
- Definir `MilestoneMagicInfo` con `magicNumber`, `eliminationNumber`, `h2hAdjustedMagicNumber` (indicador `"-1 en empate directo"` cuando `ownsTiebreaker && status === "alive"` sin mutar `magicNumber`), `keyRival`, `earliestPossibleDate`/`earliestPossibleLabel`, `probableDate`/`probableDateLabel`, `probableWindowStart`/`probableWindowEnd`/`probableWindowLabel`, `clinchProbability`, `selfControlled`, `requiredWinsAlone`, `directGamesVsKeyRival` y `minPathText`.
- Definir `TodayScenarioAlert` (`todayScenarios`), `CompactMagicBadge` (`compactTop4`: `"✓" | "7" | "E3" | "COM" | "✗"`), `TeamMagicNumbers` (`bestPossibleRank`, `worstPossibleRank`, `homeRemaining`, `awayRemaining`, `milestones`) y `MagicNumbersReport` (estructura agregada devuelta en `/api/standings` bajo `magicNumbers`).

### RF-02: Motor Matemático Puro (`src/lib/magic-numbers-engine.ts`)
1. **Fórmula oficial LVBP (`TOTAL_LVBP_REGULAR_GAMES = 56`):**
   - Exponer `computeMagicNumbersReport(input: ComputeMagicNumbersInput): MagicNumbersReport` y helpers de formato en español (`formatShortSpanishDate`, `formatDateWindow`).
   - Para cada equipo y cada umbral objetivo $k \in \{1, 4, 5, 6\}$, calcular el número mágico oficial sin mutación respecto al rival crítico (`keyRival`):
     $$\text{M\#}_{\text{oficial}} = 56 + 1 - W_{\text{equipo}} - L_{\text{rival}}$$
   - Calcular el número de eliminación (`eliminationNumber` / `E#`) respecto al umbral de clasificación correspondiente:
     $$\text{E\#} = 56 + 1 - W_{\text{rival\_umbral}} - L_{\text{equipo}}$$
   - Manejar estados terminales claros: `status: "clinched"` (`magicNumber = 0`, `eliminationNumber = null`) y `status: "eliminated"` (`magicNumber = null`, `eliminationNumber = 0`).
2. **Indicador de Desempate Directo (H2H) sin Mutación:**
   - Evaluar la serie particular (`H2HRecord`) entre el equipo y el rival de corte usando `playedGames` y los enfrentamientos restantes (`directGamesVsKeyRival`).
   - Si el equipo posee ventaja H2H en empate directo (`ownsTiebreaker && status === "alive"`), calcular `h2hAdjustedMagicNumber = Math.max(1, magicNumber - 1)` y mostrar en UI el indicador `"-1 en empate directo"` **sin mutar** el `magicNumber` oficial (`56 + 1 - W - L_rival`).
3. **Rango de Posición Posible y Ruta Mínima (`minPathText`):**
   - Calcular `bestPossibleRank` y `worstPossibleRank` considerando victorias máximas alcanzables y victorias mínimas de los rivales sobre los juegos restantes.
   - Construir `minPathText` en español claro y deportivo directo (indicando si depende de sí mismo `selfControlled`, `requiredWinsAlone` y combinación mínima frente al rival de corte).
4. **Fecha Mínima Posible y Escenarios de Hoy (`todayScenarios`):**
   - Recorrer cronológicamente (en fecha local `VET / UTC-4` vía `getVenezuelanToday`) el calendario oficial restante para determinar `earliestPossibleDate` / `earliestPossibleLabel`.
   - Evaluar los partidos programados para `todayDate` (`VET`) y generar `todayScenarios: TodayScenarioAlert[]` indicando qué combinación exacta de resultados de hoy provoca clasificación (`"clinch"`) o eliminación (`"eliminate"`).
5. **Fecha Probable de Clasificación Día a Día (PRNG con Semilla Fija):**
   - Ejecutar una simulación día a día determinística sobre los juegos restantes del calendario usando un PRNG `mulberry32` con semilla fija (reproducible entre ejecuciones para un mismo estado de standings y calendario).
   - Calcular la mediana (`P50` -> `probableDate` / `probableDateLabel`) y la ventana intercuartil (`P25–P75` -> `probableWindowStart`, `probableWindowEnd`, `probableWindowLabel`), degradando con seguridad a `"Improbable"` o `null` cuando corresponda.

### RF-03: Contexto Canónico y Respaldo de Calendario (`src/lib/supabase.ts`)
- Exportar `getMagicNumbersContext(season?: number): Promise<MagicNumbersContext>` retornando `{ season, todayDate, standings, playedGames, scheduledGames, remainingPairs }`, reutilizando `getStandings` y `getCanonicalSeasonGames(season, "regular")` como fuente primaria de juegos finalizados, juegos de la jornada y matriz H2H.
- Normalizar todas las marcas temporales (`game_datetime` / `officialDate`) a fecha local venezolana **VET (`UTC-4`)** conforme a `tasks/lessons.md` #4.
- Usar [`src/data/lvbp_full_calendar_2026_27.json`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/data/lvbp_full_calendar_2026_27.json) como respaldo determinístico cuando `getCanonicalSeasonGames` no retorne el calendario completo futuro de la temporada activa, evitando duplicados con los juegos ya finalizados o reprogramados y manteniendo `getScheduledGames` intacto.

### RF-04: Endpoint `/api/standings` (`src/app/api/standings/route.ts`)
- Cuando `phase === "regular"`, calcular y adjuntar `magicNumbers` en el payload JSON devuelto por `GET /api/standings`, manteniendo intactos `success`, `season`, `phase`, `count` y `data` para garantizar compatibilidad total con consumidores previos.

### RF-05: Interfaz de Usuario y Deep-Link (`standings-table.tsx`, `magic-numbers-card.tsx`, `standings-view.tsx`, `standings/page.tsx`, `app/page.tsx`)
1. **`StandingsTable` (`src/components/standings/standings-table.tsx`):**
   - Aceptar `magicByTeamId?: Record<number, TeamMagicNumbers>` y renderizar la columna determinística `M#` (`compactTop4.display` — `"✓"`, `"N"`, `"E#"`, `"COM"`, `"✗"` — con su `tooltip`) tanto en escritorio como en móvil (grilla de 12 columnas y resumen determinístico en fila expandible).
   - Cero datos ni cálculos de Monte Carlo dentro de `StandingsTable`.
2. **`MagicNumbersCard` (`src/components/standings/magic-numbers-card.tsx`):**
   - Renderizar la vista dedicada de la pestaña **"Números Mágicos"** con:
     - Bloque **Escenarios de Hoy** (`todayScenarios`) destacando las definiciones posibles en la jornada actual.
     - Selector de las 8 franquicias (por defecto Leones del Caracas `695`), cabecera resumen (`Casa/Visita` restante, `Rango Posible`) y las 4 tarjetas por objetivo (`1° Lugar`, `Top 4 Directo`, `Top 5 Localía Comodín`, `Top 6 Postemporada`) con `M#`/`E#`, badge `-1 en empate directo`, `Fecha Probable` (o `"Improbable"`), `Más Temprana` y `minPathText`.
     - Tabla comparativa de los 8 equipos (escritorio y móvil) y leyenda de `M#`, `E#` y desempate H2H.
3. **`StandingsView` y `/standings` (`src/components/standings/standings-view.tsx`, `src/app/standings/page.tsx`):**
   - Incorporar la pestaña `"Números Mágicos"` y soportar `initialTab` leyendo `await searchParams` en `StandingsPage` para habilitar el deep-link `?tab=magic` (además de `standings`, `simulator` y `elo`), pasando `magicReport` / `magicByTeamId` a `StandingsView`.
4. **Centro de Mando (`src/app/page.tsx`):**
   - Realizar fetch único vía `getMagicNumbersContext(activeSeason)` + `computeMagicNumbersReport`, mostrar la franja resumen de Números Mágicos de **Leones del Caracas** (`695`) con enlace a `/standings?tab=magic`, y pasar `magicByTeamId` a `StandingsTable`.

---

## 4. Invariantes y Guardrails

1. **Cero Monte Carlo en Tabla de Posiciones Oficial (`tasks/lessons.md` #1):** La tabla oficial (`StandingsTable`) muestra exclusivamente valores determinísticos (`compactTop4`: `"✓"`, entero, `"E#"`, `"COM"`, `"✗"`).
2. **Cero conteos de iteraciones en UI (`tasks/lessons.md` #1):** Prohibido mostrar cantidades de corridas o simulaciones (ej. `"2,000"`, `"3,000"`, `"5,000"`, `"10k"`) o nombres internos de algoritmos en títulos, subtítulos, badges o tooltips.
3. **Cero palabra "sabermétrico/a" (`tasks/lessons.md` #3):** Lenguaje 100% español y deportivo directo en toda la interfaz, etiquetas y mensajes.
4. **Cero "ELO" en UI nueva (`tasks/lessons.md` #8):** Ninguna mención nueva a `"ELO"` en encabezados, tarjetas, badges o textos de Números Mágicos ni en la franja resumen de `/`.
5. **Fórmula oficial intacta:** Nunca mutar el cálculo oficial `56 + 1 - W - L_rival`; el desempate particular se comunica aparte con `"-1 en empate directo"` y `h2hAdjustedMagicNumber`.
6. **Normalización horaria VET (`UTC-4`) (`tasks/lessons.md` #4):** Toda comparación de fecha del día (`todayDate`, `todayScenarios`, `earliestPossibleDate`, ventana probable) usa hora de Venezuela (`America/Caracas`, `UTC-4`).

---

## 5. Criterios de Aceptación

1. **CA-01:** Para cualquier combinación válida de récord $(W, L)$ en temporada regular LVBP (56 juegos), el motor calcula `M# = 56 + 1 - W - L_rival` y `E# = 56 + 1 - W_umbral - L` con exactitud para `1° Lugar`, `Top 4 Directo`, `Top 5 Localía Comodín` y `Top 6 Postemporada`.
2. **CA-02:** Cuando un equipo posee ventaja H2H en serie particular sobre el rival de corte, el valor numérico `M#` oficial permanece sin cambios y se expone `h2hAdjustedMagicNumber` junto al indicador `"-1 en empate directo"`.
3. **CA-03:** `earliestPossibleDate`, `todayScenarios`, `bestPossibleRank`/`worstPossibleRank` y la ventana probable (`probableDateLabel` y `probableWindowLabel` con `P50` / `P25–P75`) producen resultados 100% determinísticos y reproducibles ante entradas idénticas, respetando fechas en `VET (UTC-4)`.
4. **CA-04:** `GET /api/standings` en fase regular incluye `magicNumbers` sin romper el contrato existente; `/standings?tab=magic` abre directamente la pestaña **"Números Mágicos"**; `/` muestra el resumen de Leones del Caracas y la columna `M#`.
5. **CA-05:** Auditoría de UI limpia (`0` ocurrencias de la palabra prohibida `sabermétric*`, `0` menciones nuevas a `ELO`, `0` conteos de iteraciones en UI) y todas las pruebas (`magic-numbers.test.ts` + suite completa), `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan sin errores en los archivos del cambio.
