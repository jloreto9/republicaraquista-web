# Plan Técnico: `046-playball-inspired-native-ux`

- **Especificación:** [spec.md](./spec.md)
- **Rama Git:** `pruebas`

## Topología del Swarm (3 Workers en Paralelo en Gemini Helium High + Verificador)

| Worker | Propiedad Exclusiva | Entregables |
|---|---|---|
| `@design-shell` | `globals.css`, `layout.tsx`, `src/app/mas/page.tsx`, `src/components/layout/{mas-hub-view,nav-data,top-navbar,mobile-nav,bottom-nav,live-ticker,footer,header}.tsx` | Tokens `#080D1A`/`#11192E`, `.no-scrollbar`, rail `max-w-[1440px]`, eliminar `<SeasonStrip />` y drawer móvil, `TopNavbar` directo sin dropdowns, `BottomNav` con `/mas` y Hub `/mas` a pantalla completa. |
| `@home-core` | `src/app/page.tsx`, `src/components/dashboard/{home-context-rail,home-player-search-bar,dashboard-tabs,kpi-summary,scoreboard}.tsx`, `src/components/dashboard/tabs/leones-stats-tab.tsx`, `src/components/standings/standings-table.tsx` | Placeholder corto móvil, `HomeContextRail` (4 destacados con fotos + Posiciones compactas con corte), Home 2-col sin `<Header />`, estética `rounded-xl` `border-white/[0.07]`, líneas de corte de playoffs y microcopy móvil en `StandingsTable`. |
| `@savant-engine` | `src/lib/player-league-ranks.ts`, `src/lib/__tests__/player-league-ranks.test.ts`, `src/components/stats/{stats-hub-hero,individuales-view,batting-table,pitching-table,fielding-table,jugadores-hub}.tsx`, `src/components/stats/splits/player-splits-view.tsx`, `src/components/savant/percentile-sliders.tsx`, `src/app/{individuales,jugadores}/page.tsx` | Motor de rankings LVBP + tests, `StatsHubHero` con fotos y 4 accesos rápidos, toggle `Básico / Avanzado` en tablas, bloque `Explora más`, ficha de jugador con gradiente/marca de agua de equipo + rankings `#N` + layout 2-col con `PercentileSliders`. |
| `@verifier` | Solo lectura + pruebas + navegador | 24/24 tests, `tsc`, `eslint`, `npm run build` y QA en `1440×900`, `1920×1080` y `390×844` con capturas. |

## Rollback
Rama aislada `pruebas`; `main` intacta en `a954d9b`.
