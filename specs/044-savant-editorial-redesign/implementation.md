# Informe de Implementación: Rediseño Editorial Savant Oscuro (`044-savant-editorial-redesign`)

- **Rama Git:** `pruebas` (`main` intacta en `a954d9b`)
- **Fecha:** 2026-12-26
- **Estado:** Verificado en verde — listo para inspección en **Vercel Preview URL** antes de merge a `main`

---

## 1. Resumen Ejecutivo
Se ejecutó el rediseño editorial **Oscuro Navy + Lenguaje Visual Baseball Savant** en toda `republicaraquista-web` mediante un `/swarm` coordinado de 5 agentes de construcción + 1 verificador independiente, preservando el 100% de la arquitectura Next.js 16 + React 19 + Tailwind CSS v4 + Supabase, el Archivo Histórico LVBP (1946–2026), Game Center en vivo, RadioPlayer, Web Push y los exportadores Canvas 2400×2400.

---

## 2. Entregables Clave
1. **Sistema de Diseño y Navegación Savant (`design-shell`):**
   - `src/app/globals.css` y `src/app/layout.tsx`: tokens Dark Navy Editorial (`--surface-*`, `--ink-*`, `--border-*`, `--accent-gold`, `--pct-0`..`--pct-100`), 2 familias tipográficas (`Barlow Condensed` 600/700 + `Geist` con `.tabular-data`), `color-scheme: dark`, `accent-color`, `::selection`, `scrollbar-color` con `scrollbar-width: auto`, `.season-select` con `appearance: base-select`, `.below-fold-section` con `content-visibility: auto`.
   - Nuevos componentes de shell sin sidebar permanente: `top-navbar.tsx` (sticky 56px, 5 grupos limpios para las 16 rutas, selector contextual de temporada spec 043), `global-player-search.tsx` (`<dialog>` nativo con `Cmd+K`/`/` para jugadores activos e históricos), `season-strip.tsx` (franja 36px con récord, posición, diferencial y racha).
   - `src/middleware.ts`: redirección `308` de `*.vercel.app` → `republicaraquistapp.com` acotada a `process.env.VERCEL_ENV === "production"` y `isAllowedReferer` habilitado para `*.vercel.app` en `VERCEL_ENV === "preview"` para que la Vercel Preview URL de `pruebas` funcione sin redirigir a producción.
2. **Motor de Percentiles LVBP y Perfiles Savant (`savant-engine`):**
   - `src/lib/percentile-colors.ts`: escala continua azul–gris–rojo calibrada para fondo oscuro con contraste WCAG AA ($\ge 4.5:1$) verificado en los 101 valores `0..100`.
   - `src/lib/percentiles-engine.ts` + `src/lib/__tests__/percentiles-engine.test.ts`: percentiles dinámicos sobre el universo calificado de toda la LVBP con inversión automática (`K%`, `O-Swing%`, `Whiff%`, `ERA`, `FIP`, `WHIP`, `BB%`, `HR/9`), sanitización `NaN`/`Infinity` y cero métricas Statcast/Hawk-Eye.
   - `src/components/savant/percentile-sliders.tsx` integrado en `jugadores-hub.tsx` (más paneles perezosos de Spray Chart BIS y Zona de Strike PBP, preservando Archivo Histórico 1946–2026) y heatmaps de percentiles + **Exportar CSV** en `/individuales`.
3. **Centro de Mando, Posiciones y Game Center (`home-core`):**
   - Eliminado banner promocional degradado de `src/app/page.tsx`; agregado `savant-mini-leaderboards.tsx` (Top 5 OPS, wOBA/SLG y Pitcheo ERA/WHIP con barras de percentiles LVBP).
   - `live-hero-game-card.tsx` aplanado a 1 hoja plana con `@container` y 3 columnas separadas por divisores `1px`; `kpi-summary.tsx` unificado en tira de 5 columnas; `dashboard-tabs.tsx` con `role="tablist"`, `::after` 3px y `hidden="until-found"` + `beforematch`; `standings-table.tsx` sticky con `tabIndex={0}` y `role="region"`.
4. **Barrido Uniforme Anti-AI Slop (`sweep-analytics` + `sweep-coverage`):**
   - 52+ componentes y páginas actualizados en `spray`, `situacional`, `bullpen`, `pitching`, `colectivas`, `wpa`, `matchup`, `park-factors`, `calendar`, `roster`, `noticueva`, `probabilidades` y `radio`.

---

## 3. Resultados de Verificación (`verifier`)
- **Pruebas unitarias (`src/lib/__tests__/*.ts`):** **22/22 suites PASARON al 100%** (incluyendo `percentiles-engine.test.ts`, `season-scope.test.ts`, `awards-engine.test.ts`, `plus-stats.test.ts`, `matchup-platoon.test.ts`, `magic-numbers.test.ts`).
- **Build de producción (`npm run build`):** **PASS (exit 0)**, 20/20 páginas generadas limpias tras el fix de `middleware.ts`.
- **TypeScript (`npx tsc --noEmit`):** 0 errores en archivos creados o modificados en `pruebas`.
- **Reducción cuantitativa Anti-AI Slop en `src/`:**
  - `text-slate-400/500`: `1,234 → 91` (`-92.6%`; `0` en las 18 vistas rediseñadas)
  - `font-mono`: `1,028 → 110` (`-89.3%`)
  - `rounded-2xl/3xl`: `131 → 16` (`-87.8%`; `0` en las 18 vistas rediseñadas)
  - `shadow-[0_0_*]`: `190 → 1` (`-99.5%`)
  - `glass-panel-glow`: `0` (`-100%`)
- **QA Visual en Navegador (`1440×900` y `390×844`):** 8/8 rutas clave HTTP `200`, 0 errores de consola de app, **0px de overflow horizontal** en Desktop y Móvil (tras corregir drawer móvil y auto-scroll en `DashboardTabs`), `GlobalPlayerSearch` (`Ctrl+K` / `Escape`) verificado, `ELO` estrictamente limitado a la columna `ELO` de `simulator-card.tsx`, cero Statcast en LVBP.

---

## 4. Dictamen de Convergencia
**CONVERGIDO** en rama `pruebas`. Publicado a `origin/pruebas` para revisión del usuario en Vercel Preview; `main` permanece sin cambios.
