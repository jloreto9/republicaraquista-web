# Tareas: `046-playball-inspired-native-ux`

- [x] **T001 (`@design-shell`)**: Actualizar tokens (`#080D1A`/`#11192E`/`border-white/[0.07]`) y `.no-scrollbar` en `globals.css`; retirar `SeasonStrip` y alinear rail `max-w-[1440px]` en `layout.tsx`, `live-ticker.tsx`, `header.tsx` y `footer.tsx`.
- [x] **T002 (`@design-shell`)**: Actualizar `nav-data.ts` (`primaryNavLinks` 6 directos + `masHubSections`), `top-navbar.tsx` (6 links + `Más` sin dropdowns), `mobile-nav.tsx` (compacta sin hamburguesa/drawer) y `bottom-nav.tsx` (`Leones | En Vivo | Posiciones | Stats | Más`).
- [x] **T003 (`@design-shell`)**: Crear `src/app/mas/page.tsx` y `src/components/layout/mas-hub-view.tsx` (hub a pantalla completa con selector de temporada, búsqueda rápida y tarjetas por sección).
- [x] **T004 (`@home-core`)**: Acortar placeholder en `home-player-search-bar.tsx` (sin truncado `390px`) y crear `src/components/dashboard/home-context-rail.tsx` (4 destacados de Leones con fotos circulares + Posiciones compactas con línea de corte).
- [x] **T005 (`@home-core`)**: Actualizar `src/app/page.tsx` (retirar `<Header />`, layout 2-col `lg:grid-cols-[minmax(0,1fr)_320px]`, rail derecho sticky y bloque móvil `Destacados de Leones`).
- [x] **T006 (`@home-core`)**: Suavizar `dashboard-tabs.tsx`, `leones-stats-tab.tsx`, `kpi-summary.tsx`, `scoreboard.tsx` y `standings-table.tsx` (`rounded-xl`, `border-white/[0.07]`, `.no-scrollbar`, líneas de corte de playoffs tras #4 y #6, microcopy móvil).
- [x] **T007 (`@savant-engine`)**: Crear `src/lib/player-league-ranks.ts` + `src/lib/__tests__/player-league-ranks.test.ts` y pasar tests unitarios.
- [x] **T008 (`@savant-engine`)**: Crear `src/components/stats/stats-hub-hero.tsx` e integrarlo en `individuales-view.tsx` con toggle `Básico / Avanzado` (default `Básico`) en `batting-table.tsx`/`pitching-table.tsx` y bloque `Explora más`.
- [x] **T009 (`@savant-engine`)**: Rediseñar cabecera de ficha de jugador en `player-splits-view.tsx` (gradiente color equipo + escudo marca de agua + foto circular + 4 KPIs con rankings `#N` + 2 columnas desktop junto a `PercentileSliders`) y alinear `jugadores-hub.tsx`, `fielding-table.tsx`, `percentile-sliders.tsx` y `app/{individuales,jugadores}/page.tsx`.
- [x] **T010 (`@verifier`)**: Tests (`24/24`), `tsc`, `eslint`, `npm run build` y QA visual en `1440×900`, `1920×1080` y `390×844` con capturas.
- [x] **T011 (Coordinador)**: `implementation.md`, marcar `[x]` en `tasks.md`, actualizar `walkthrough.md`, commit y `git push origin pruebas`.
