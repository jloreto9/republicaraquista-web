# Informe de Implementación: `045-ux-navigation-leones-stats-first`

- **Rama Git:** `pruebas` (`main` intacta en `a954d9b`)
- **Fecha:** 2026-12-27
- **Estado:** CONVERGIDO — verificado en verde (tests, TypeScript, ESLint, build y QA visual Desktop/Móvil)

## 1. Resumen de Cambios
1. **Tipografía única y suave (`@design-shell`):**
   - `src/app/layout.tsx`: eliminada `Barlow_Condensed`; queda únicamente `Geist` (`--font-geist-sans`).
   - `src/app/globals.css`: `--font-display` apunta a `var(--font-sans)` y `.font-display` usa `font-weight: 600` y `letter-spacing: -0.015em`.
   - `src/components/layout/header.tsx`: título suavizado en `Geist`.
2. **Navegación intuitiva 1-clic (`@design-shell`):**
   - `src/components/layout/nav-data.ts`: nuevos `primaryNavLinks` (5 directos: `Leones Stats`, `Jugadores`, `Líderes`, `En Vivo`, `Posiciones`), `dropdownNavGroups` (`Temporada`, `Analítica Avanzada`) y `mobileDrawerGroups` (`Lo más buscado`, `Analítica Avanzada`).
   - `src/components/layout/top-navbar.tsx`: 5 enlaces directos de 1 clic + 2 dropdowns limpios, conservando selector contextual de temporada (spec 043).
   - `src/components/layout/bottom-nav.tsx`: `Leones | Jugadores | En Vivo | Posiciones | Más`.
   - `src/components/layout/mobile-nav.tsx`: drawer agrupado en `Lo más buscado` y `Analítica Avanzada` con montaje condicional (`0px` overflow móvil).
   - `src/components/layout/global-player-search.tsx`: listener `open-player-search` con guardia `matchMedia("(min-width: 1024px)")` para abrir exactamente 1 `<dialog>` visible por viewport y cierre con `Escape`.
3. **Home directo a Buscador + `Leones Stats` potenciado (`@home-core`):**
   - `src/lib/leones-stats-visual.ts` + `src/lib/__tests__/leones-stats-visual.test.ts`: utilidades defensivas (`parseRecordString`, `getRecordTone`, `getRecordToneColor`, `formatWinPct`, `findBestAndWorstDay`).
   - `src/components/dashboard/home-player-search-bar.tsx`: barra visible de búsqueda conectada a `open-player-search` + enlaces a `/individuales` y `/jugadores?mode=historical`.
   - `src/components/dashboard/dashboard-tabs.tsx`: `Leones Stats` movido a primera posición (`defaultTab="leones-stats"`), conservando `hasMountedRef` (`window.scrollY === 0` en móvil).
   - `src/components/dashboard/tabs/leones-stats-tab.tsx`: franja de pulso rápido, 3 grupos situacionales con barras proporcionales de `%` de victoria, ritmo por mes y día de la semana, y sub-tabs internos (`Series particulares`, `Canales de TV`, `Semana a semana`).
   - `src/app/page.tsx`: retirados `LiveHeroGameCard` y `getGameCenterData`; nuevo orden: `HomePlayerSearchBar` → `DashboardTabs` (`Leones Stats`) → `KPISummary` → Posiciones → `SavantMiniLeaderboards` → `Scoreboard`.

## 2. Resultados de Verificación (`@verifier`)
- **Pruebas unitarias (`src/lib/__tests__/*.ts`):** **23/23 suites PASARON** (`leones-stats-visual.test.ts` + 21/21 en batch + `magic-numbers.test.ts` standalone en `192.1ms`).
- **TypeScript (`npx tsc --noEmit`):** **0 errores nuevos** (solo 5 pre-existentes en `scorecard-base-outs.test.ts` y `x-insights.test.ts`).
- **ESLint:** **0 errores, 0 warnings** en los 14 archivos de `045`.
- **Build (`npm run build`):** **PASS** (`EXIT 0`, `20/20` páginas estáticas generadas).
- **QA Visual (`1440×900` y `390×844`):**
  - 5/5 rutas clave (`/`, `/jugadores`, `/individuales`, `/game-center`, `/standings`) HTTP `200`, `0` `pageErrs`, `0` respuestas 4xx/5xx.
  - `getComputedStyle(h1).fontFamily` confirma `Geist` (0 referencias a `Barlow_Condensed`).
  - Home `/` abre en `window.scrollY === 0` con `0px` overflow real, sin `LiveHeroGameCard`, mostrando `HomePlayerSearchBar` + `Leones Stats`.
  - Buscador unificado abre **exactamente 1 `<dialog>`** en Desktop y Móvil (`"Leal"` → 14 resultados, `Escape` cierra, click en `"Bericoto"` navega a `/jugadores?player=682674&type=batter&season=2026`).
  - Sub-tabs de `Leones Stats` alternan sin errores ni salto vertical.
  - Invariantes LVBP: `0` `ELO`, `0` Statcast, `0` `sabermetr` en los 14 archivos de `045`.

## 3. Notas Menores Pre-Existentes (No Bloqueantes)
- En `Canales de TV` existen conteos pre-existentes del servicio de datos (`ByM Sport`: 16 juegos / 8G-7P; `1Baseball`: 14 juegos / 9G-6P).
- En móvil `390px`, el placeholder de `HomePlayerSearchBar` se trunca ligeramente al final (`...histórico`).

## 4. Dictamen
**CONVERGIDO** en rama `pruebas`. Publicado a `origin/pruebas`; `main` permanece sin cambios (`a954d9b`).
