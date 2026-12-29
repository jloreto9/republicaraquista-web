# Especificación 050 — Draft de Refuerzos LVBP 2026–2027 (`/draft`)

> **Estado:** Aprobada  
> **Ruta afectada:** `/draft`  
> **Dominio:** LVBP (`season = 2026` para temporada 2026–2027)  
> **Fuente normativa:** Condiciones de Campeonato LVBP — Capítulo VI (§§6.01–6.04.6)

## 1. Propósito
Construir un simulador y analizador interactivo del **Draft de Refuerzos (Adiciones y Sustituciones)** del Round Robin LVBP 2026–2027, orientado a evaluar el impacto real y el valor de bloqueo estratégico para **Leones del Caracas** sobre el grupo de jugadores disponibles de los equipos eliminados.

## 2. Reglas Oficiales LVBP 2026–2027 (Capítulo VI)
- **Formato de rondas:** 4 rondas por equipo clasificado (20 selecciones totales):
  - **Ronda 1:** 1 **Adición** (`addition`).
  - **Rondas 2–4:** 3 **Sustituciones** (`substitution`), aplicables a criollos o importados (computan dentro del cupo de importados, ampliable de 8 a 9 según reglamento).
- **Orden de selección (§6.02.2):** Ascendente `1° -> 2° -> 3° -> 4° -> 5°` en **todas** las rondas (no formato serpiente / snake). Determinado por la tabla final de ronda regular (`resolveFinalLvbpStandings`). Si el 6° lugar gana el Play-In, selecciona 5°.
- **Pase / Abstención (§6.02.5):** Cualquier equipo puede pasar su turno en cualquier ronda.
- **Pool de eliminados (§6.02.3):** 3 clubes:
  - Caribes de Anzoátegui (`694`, 24–32)
  - Bravos de Margarita (`697`, 21–35)
  - Perdedor del Play-In: Navegantes del Magallanes (`696`, 26–30) o Tiburones de La Guaira (`698`, 29–27).
- **Elegibilidad (§6.01, §6.04.3):**
  - Activo en las últimas 2 semanas (`>= 2026-12-14`) → `active_recent`.
  - Estadísticas de temporada sin actividad reciente → `uncertain_availability`.
  - Confirmado en lista oficial (publicada o pegada por el usuario) → `confirmed_official`.
  - Exclusión manual en cliente → `excluded_manual`.

## 3. Historias de Usuario
- **US1 — Escenario Condicional de Play-In:** Alternar al instante entre `tiburones_advances` y `magallanes_advances`, o usar auto-detección automática cuando MLB Stats API marque el Play-In como finalizado.
- **US2 — Ranking y Modelo Estratégico para Leones:** Visualizar candidatos con valor intrínseco, ajuste al Estadio Monumental, necesidad del equipo, probabilidad de disponibilidad en el turno de Leones, **valor de bloqueo rival** (`denialValue`), rival principal que se beneficiaría (`topThreatTeamAbbr`) y carreras proyectadas en 16 juegos.
- **US3 — Simulación Automática (Mock Draft):** Ejecutar las 4 rondas en orden ascendente mostrando el motivo de cada pick, el aporte total proyectado para Leones y el rival más bloqueado.
- **US4 — Draft Interactivo:** Controlar solo los picks de Leones (`leones_only`) o los de todos los equipos (`all_teams`), incluyendo la opción de pasar turno y seleccionar a quién sustituir en rondas 2–4.
- **US5 — Comparador de Sustituciones:** Evaluar el diferencial estimado de carreras en 16 juegos (`runsDelta16G`) al reemplazar un jugador del roster de Leones por un candidato disponible.
- **US6 — Lista Oficial y Exclusiones Manuales:** Permitir pegar la lista oficial publicada por la LVBP o excluir jugadores no disponibles sin requerir cambios de backend.

## 4. Requerimientos Funcionales e Invariantes
- **RF-01:** Escenario de Play-In 100% reactivo en cliente; nunca asumir un ganador antes de que la API lo confirme.
- **RF-02:** Orden ascendente estricto `1° -> 2° -> 3° -> 4° -> 5°` en las 4 rondas.
- **RF-03:** Esquema Supabase intacto (solo lectura).
- **RF-04:** Idioma 100% español en UI, etiquetas, tooltips y mensajes.
- **RF-05:** Prohibición estricta de métricas Statcast/Hawk-Eye (`Exit Velocity`, `Launch Angle`, `Barrels`, `Sprint Speed`).
- **RF-06:** Visibilidad estricta de `ELO`: prohibido exponer la sigla `ELO` en `/draft` o en enlaces de navegación.
- **RF-07:** Cumplimiento de `DESIGN.md`: capas planas (`#070B19`, `#0D152B`, `#121D3A`), bordes `1px` (`#1D2B4E`), acento `#FDB827`, tinta entintada en azul (`#F4F7FC`, `#9BAAD0`, `#7082AD`), cero `text-slate-400/500`, cero glows, cero kicker chips, cero `rounded-2xl/3xl`, `font-mono` exclusivamente para datos numéricos/tabulares.

## 5. Criterios de Aceptación
1. Tipos estrictos exportados desde `src/types/draft.ts` y utilidades de lista oficial desde `src/data/lvbp-draft-official-list.ts`.
2. Motor puro y tests unitarios validando orden ascendente, escenarios de Play-In, cálculo de bloqueo rival y sustituciones.
3. Navegación integrada en `/mas`, drawer móvil, asistente de navegación, `sitemap.xml`, portada y `/standings`.
4. `npx tsc --noEmit`, `npm run lint`, tests unitarios y `npm run build` pasando sin errores.
