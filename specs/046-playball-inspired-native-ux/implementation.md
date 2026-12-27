# Informe de Implementación: `046-playball-inspired-native-ux`

- **Rama Git:** `pruebas` (`main` intacta en `a954d9b`)
- **Fecha:** 2026-12-27
- **Estado:** CONVERGIDO — verificado en verde (26/26 suites, build 21/21 páginas, Playwright headless en `1440×900`, `1920×1080` y `390×844`)

## 1. Resumen de Entregables
1. **Shell limpio, encuadre sólido y `/mas` a pantalla completa (`@design-shell`):**
   - Tokens deportivos `#080D1A` / `#11192E` / `#17223B` / `border-white/[0.07]` y utilidad `.no-scrollbar` en `src/app/globals.css`.
   - Eliminado `<SeasonStrip />` del layout global; rail unificado `max-w-[1440px] mx-auto w-full` compartido por `LiveTicker`, `TopNavbar`, contenido y `Footer`.
   - `TopNavbar`: 6 enlaces directos (`Leones`, `En Vivo`, `Posiciones`, `Stats`, `Calendario`, `NotiCueva`) + `Más` (`/mas`), **cero dropdowns**.
   - `MobileNav` compacta sin hamburguesa ni drawer estrecho; `BottomNav` con 5 `<Link>` directos (`Leones | En Vivo | Posiciones | Stats | Más`).
   - Nueva pantalla completa `/mas` (`src/app/mas/page.tsx`, `src/components/layout/mas-hub-view.tsx`) con selector de temporada, buscador rápido (placeholder corto) y 3 bloques de tarjetas.
   - **Radio colapsable al Header (`RadioHeaderButton`):** `<audio>` siempre montado en `RadioPlayer`; panel flotante oculto cuando está inactivo/cerrado (cero barra tapando contenido) y accesible en 1 toque desde `TopNavbar` y `MobileNav`.
2. **Home `/` 2-Columnas en Desktop con Rail Contextual (`@home-core`):**
   - Eliminado `<Header />` redundante en `/` y placeholder corto en `HomePlayerSearchBar`.
   - Nuevo `HomeContextRail` (`src/components/dashboard/home-context-rail.tsx`): *Destacados de Leones* (4 líderes con fotos circulares reales) y *Posiciones* compactas con líneas de corte tras #4 (Round Robin) y #6 (Comodín).
   - Superficies `rounded-xl border-white/[0.07]` y `.no-scrollbar` en `DashboardTabs`, `LeonesStatsTab`, `KPISummary`, `Scoreboard` y `StandingsTable` (con líneas de corte y microcopy móvil).
3. **Hub `Stats` Unificado + `Básico / Avanzado` + Ficha de Jugador (`@savant-engine`):**
   - `src/lib/player-league-ranks.ts` + `src/lib/__tests__/player-league-ranks.test.ts` (ranking real `#N` de competencia con empates `1-1-3`, inversión `ERA`/`WHIP`).
   - `StatsHubHero` compactado (`Temporada | Historia LVBP` + buscador en 1 fila desktop, 4 accesos rápidos, 4 líderes destacados con fotos) e integrado en `/individuales` sin `<Header />` ni selector de temporada duplicado (**tabla de bateo visible *above the fold* en `1440×900`**).
   - **Toggle `Básico / Avanzado`** (default `Básico`) en `BattingTable` y `PitchingTable` + bloque `Explora más` al pie.
   - Ficha `/jugadores` compactada sin `<Header />` redundante: cabecera inmersiva en color del equipo con marca de agua de escudo, foto circular, 4 KPIs con rankings `#N`, layout Desktop 2 columnas junto a `PercentileSliders`, y `.no-scrollbar` en `SplitSummaryCard`.

## 2. Resultados de Verificación (`@verifier`, Playwright `headless: true`)
- **Pruebas unitarias (`src/lib/__tests__/*.ts`):** **26/26 suites PASARON** (`player-league-ranks.test.ts`, `leones-stats-visual.test.ts`, `percentiles-engine.test.ts`, `magic-numbers.test.ts`).
- **TypeScript (`npx tsc --noEmit`):** **0 errores nuevos** (solo 5 pre-existentes en `scorecard-base-outs.test.ts` y `x-insights.test.ts`).
- **ESLint:** **0 errores, 0 warnings** en todos los archivos creados/modificados de `046`.
- **Build (`npm run build`):** **PASS** (`EXIT 0`, `21/21` páginas estáticas generadas incluyendo `/mas`).
- **QA Visual Headless (`1440×900`, `1920×1080`, `390×844`):**
  - `radioHiddenByDefault: true` en `/`, `/individuales`, `/jugadores` y `/mas`; al tocar `RadioHeaderButton` abre limpio (`rounded-xl`).
  - `/individuales` (`1440×900`): `tableTopPx: 547 < 900` (8 filas visibles *above the fold*), sin selector de temporada duplicado.
  - `/jugadores?player=682674` (`1440×900`): `sliderAboveFold: true` (8 barras visibles), `splitTabsHasNoScrollbar: true`.
  - `/mas` y `/individuales` (`390×844`): **0px overflow horizontal** (`docSW === docCW === bodySW === 390`), `scrollY: 0`, placeholders completos sin truncado.
  - `1920×1080` ultrawide: rail `max-w-[1440px]` centrado sobre `#080D1A` continuo.
  - `0` `pageErrs`, `0` respuestas 4xx/5xx de la app, `0` violaciones de invariantes LVBP.

## 3. Dictamen
**CONVERGIDO** en rama `pruebas`. Listo para commit y push a `origin/pruebas`; `main` permanece sin cambios (`a954d9b`).
