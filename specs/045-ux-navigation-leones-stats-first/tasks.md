# Tareas: `045-ux-navigation-leones-stats-first`

- [x] **T001 (`@design-shell`)**: Retirar `Barlow_Condensed` de `src/app/layout.tsx` y mapear `--font-display` / `.font-display` a `Geist` (`font-weight: 600`, `letter-spacing: -0.015em`) en `src/app/globals.css`.
- [x] **T002 (`@design-shell`)**: Actualizar `src/components/layout/nav-data.ts` exportando `primaryNavLinks` (5 directos), `dropdownNavGroups` (`Temporada`, `Analítica Avanzada`) y `mobileDrawerGroups` (`Lo más buscado`, `Analítica Avanzada`), manteniendo `navigationGroups`.
- [x] **T003 (`@design-shell`)**: Actualizar `top-navbar.tsx`, `bottom-nav.tsx`, `mobile-nav.tsx`, `header.tsx` y `global-player-search.tsx` (evento `open-player-search` con guardia `matchMedia("(min-width: 1024px)")`, `Escape` limpio y montaje condicional del drawer).
- [x] **T004 (`@home-core`)**: Crear `src/lib/leones-stats-visual.ts` (`parseRecordString`, `getRecordTone`, `findBestAndWorstDay`) y `src/lib/__tests__/leones-stats-visual.test.ts` y pasar tests.
- [x] **T005 (`@home-core`)**: Crear `src/components/dashboard/home-player-search-bar.tsx` conectado a `open-player-search` con enlaces a `/individuales` y `/jugadores?mode=historical`.
- [x] **T006 (`@home-core`)**: Reordenar `src/components/dashboard/dashboard-tabs.tsx` (`Leones Stats` primero y `defaultTab="leones-stats"`) y rediseñar `src/components/dashboard/tabs/leones-stats-tab.tsx` (pulso rápido, 3 grupos con barras `%`, ritmo mes/día y sub-tabs internos para Series particulares, Canales de TV y Semana a semana).
- [x] **T007 (`@home-core`)**: Actualizar `src/app/page.tsx` retirando `LiveHeroGameCard` y `getGameCenterData`, dejando `HomePlayerSearchBar` → `DashboardTabs` (`Leones Stats`) → `KPISummary` → Posiciones → `SavantMiniLeaderboards` → `Scoreboard`.
- [x] **T008 (`@verifier`)**: Ejecutar suites unitarias (`src/lib/__tests__/*.ts`), `tsc --noEmit`, `eslint` en archivos modificados y `npm run build`.
- [x] **T009 (`@verifier`)**: Auditoría visual en navegador (`1440×900` y `390×844`) verificando `Geist`, `scrollY === 0`, `0px` overflow, único `<dialog>` de búsqueda, navegación 1-clic, `BottomNav` y sub-tabs de `Leones Stats`.
- [x] **T010 (Coordinador)**: Crear `implementation.md`, marcar `[x]` en `tasks.md`, crear `walkthrough.md`, commit y `git push origin pruebas`.
