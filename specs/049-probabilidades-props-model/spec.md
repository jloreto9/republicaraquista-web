# Especificación 049 — `/probabilidades` en Modo Props (100% Probabilidades)

> **Estado:** Aprobada  
> **Ruta afectada:** `/probabilidades`  
> **Dominio:** LVBP (`season = 2026` para temporada 2026–2027)

## 1. Propósito
Rediseñar el tab `/probabilidades` para presentar **probabilidades accionables a modo de prop** (juego, equipo, bateadores y abridores) sin cuotas de apuestas ni referencias a casas, alimentado con datos reales de la temporada activa en Supabase, factores de parque canónicos, abridores probables/lineups desde MLB Stats API y una mezcla híbrida ligera interna (`88%` modelo de carreras Poisson / `12%` rating de fuerza del calendario) únicamente en la probabilidad final de victoria.

## 2. Historias de Usuario
- **US1 — Top Props del Día:** Como usuario, quiero ver al entrar los hasta 6 props de mayor probabilidad del día (equilibrados entre juego, equipo, bateadores y abridores) con su acierto histórico de la temporada y poder saltar directo al partido correspondiente.
- **US2 — Props de Juego y Equipo:** Como usuario, quiero explorar Ganador, Margen ±1.5, Total alterno (`6.5–12.5`), Total por equipo (`2.5–6.5`), Primeras 5 Entradas (`F5`) y 1er Inning (`NRFI/YRFI`) cambiando líneas de forma interactiva.
- **US3 — Player Props (Bateadores):** Como usuario, quiero ver el lineup confirmado (o más reciente) de cada equipo con probabilidades para `1+ Hit`, `2+ Hits`, `2+ Bases Totales`, `1+ Carrera`, `1+ Impulsada` y `1+ Jonrón`, junto al acierto real de la temporada (`H/J`).
- **US4 — Player Props (Abridores):** Como usuario, quiero ver para cada abridor probable publicado sus métricas de temporada y probabilidades Over/Under interactivas de `Ponches` (`2.5–5.5`), `Carreras Limpias` (`1.5–3.5`) y `Outs` (`12.5–17.5`), o un aviso transparente si no tiene muestra suficiente.
- **US5 — Simulador y Tarjeta HD:** Como usuario, quiero simular enfrentamientos con promedios reales y todos los props de juego/equipo, y exportar tarjetas HD (`1:1` y `9:16`) en modo **Jornada Completa** o **Top Props del Día**.
- **US6 — Limpieza Total de Cuotas:** Como mantenedor, quiero eliminar archivos, rutas y helpers sin uso de casas de apuestas, cuotas, EV y Kelly para mantener una única fuente de verdad limpia.

## 3. Requerimientos Funcionales e Invariantes
- **RF-01:** Cero cuotas decimales/americanas, cero casas, cero cálculo de EV/Kelly en UI, API, motor y catálogo de navegación.
- **RF-02:** Esquema Supabase intacto (solo lectura sobre `games`, `batting_stats`, `pitching_stats`).
- **RF-03:** Usar `getStandings(season)` como fuente única de verdad para el rating interno (`eloRating`) con peso fijo `0.12` exclusivamente en `homeWinProb`/`awayWinProb`, sin exponer jamás la sigla `ELO` en la UI, tooltips, catálogo ni tarjetas PNG.
- **RF-04:** Usar `getCanonicalRunParkFactorMap("multi")` con fallback a `resolveParkFactor`.
- **RF-05:** Una sola llamada a `schedule?sportId=17&leagueId=135&date={date}&hydrate=probablePitcher,lineups` por fecha.
- **RF-06:** Degradación segura si Supabase o MLB Stats API fallan o no hay juegos (pretemporada/descanso), sin `NaN`, `Infinity` ni porcentajes artificiales extremos.
- **RF-07:** Idioma 100% español; prohibidas métricas Statcast/Hawk-Eye (`Exit Velocity`, `Launch Angle`, `Barrels`, `Sprint Speed`).
- **RF-08:** Estética editorial oscura acorde a `DESIGN.md` (`#070B19`/`#0D152B`/`#121D3A`, `#1D2B4E`, `#FDB827`, `.tabular-data`, sin glows ni micro-texto `< 11px`).

## 4. Criterios de Aceptación
1. Pruebas unitarias en `src/lib/__tests__/probabilidades-props.test.ts` pasando al 100%.
2. `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
3. Ausencia verificada de `ELO`, `cuotas`, `odds`, `tipster` y métricas Statcast en `/probabilidades` y `nav-assistant-catalog.ts`.
4. Archivos legados eliminados (`top-picks-banner.tsx`, `src/app/api/odds/route.ts`, `public/data/lvbp_odds_latest.json`).
