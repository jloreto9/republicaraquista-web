# Tareas Ejecutables: Rediseño Editorial Savant Oscuro (`044-savant-editorial-redesign`)

## Oleada 1 — Fundaciones y Motor Savant (Paralelo: `design-shell` + `savant-engine`)

- [x] **T001 (`design-shell`)**: Reescribir `src/app/globals.css` con tokens semánticos dark navy (`--surface-*`, `--ink-*`, `--border-*`, `--accent-gold`, `--pct-*`), theming nativo (`color-scheme`, `accent-color`, `::selection`, `caret-color`, `:focus-visible`, `scrollbar-color` con `scrollbar-width: auto`), clases utilitarias (`.tabular-data`, `.season-select` con `appearance: base-select`, `.below-fold-section` con `content-visibility: auto`) y remoción de `.glass-panel-glow`.
- [x] **T002 (`design-shell`)**: Actualizar `src/app/layout.tsx` cargando únicamente **2 familias** (`Barlow_Condensed` 600/700 + `Geist`), retirando `Righteous`, `Jura` y `Geist_Mono` del layout, reemplazando `Sidebar` por `TopNavbar` + `SeasonStrip` y preservando `LiveTicker`, `MobileNav`, `BottomNav`, `RadioPlayer`, `PWARegister` y `Footer`.
- [x] **T003 (`design-shell`)**: Reorganizar `src/components/layout/nav-data.ts` en 5 grupos limpios para `TopNavbar` (sin badges decorativos `NUEVO`/`34` ni índices `01/02/03`, manteniendo el 100% de las 16 rutas y el nombre `Analítica Avanzada`).
- [x] **T004 (`design-shell`)**: Crear `src/components/layout/top-navbar.tsx`, `src/components/layout/global-player-search.tsx` (atajo `/` y `Cmd+K` en `<dialog>` nativo consultando jugadores activos + históricos) y `src/components/layout/season-strip.tsx` (récord, posición, diferencial y racha de Leones en 1 línea).
- [x] **T005 (`design-shell`)**: Actualizar `header.tsx`, `live-ticker.tsx`, `mobile-nav.tsx`, `bottom-nav.tsx` y `footer.tsx` con la nueva paleta entintada, sin `font-mono` decorativo, sin `animate-pulse` estático y sin badge `CAR` redundante.
- [x] **T006 (`savant-engine`)**: Implementar `src/lib/percentile-colors.ts` (interpolación azul–gris–rojo calibrada para dark navy + contraste WCAG AA) y `src/lib/percentiles-engine.ts` (percentiles LVBP 0–100 con calificación por PA/IP, inversión `lowerIsBetter`, sanitización `NaN`/`Infinity`, cero Statcast).
- [x] **T007 (`savant-engine`)**: Crear `src/lib/__tests__/percentiles-engine.test.ts` cubriendo cálculo normal, inversión (`ERA`, `WHIP`, `K%`, `O-Swing%`), empates, muestras pequeñas y validación de ausencia de `NaN`/`Infinity`.
- [x] **T008 (`savant-engine`)**: Crear `src/components/savant/percentile-sliders.tsx` (barras 0–100 con línea punteada en 50, círculo coloreado, valor bruto en `tabular-nums`, sin emojis ni texto `< 12px`, respetando `prefers-reduced-motion`).
- [x] **T009 (`savant-engine`)**: Integrar `PercentileSliders` en `src/components/stats/jugadores-hub.tsx` (respetando modo moderno + Archivo Histórico `1946–2026`, integrando pestañas de Zona de Strike y Spray Chart) y agregar celdas heatmap de percentiles + estilos Savant densos en las tablas de `/individuales`.

## Oleada 2 — Centro de Mando y Barrido Uniforme (Paralelo: `home-core` + `views-sweep`)

- [x] **T010 (`home-core`)**: Rediseñar `src/app/page.tsx` eliminando el banner promocional degradado, agregando bloque compacto de mini-leaderboards con barras de percentiles LVBP y aplicando `content-visibility: auto` a secciones *below the fold*.
- [x] **T011 (`home-core`)**: Aplanar `src/components/dashboard/live-hero-game-card.tsx` (1 superficie plana de 3 columnas con `@container` queries y divisores `1px`), unificar `kpi-summary.tsx` en tira horizontal de 5 columnas, actualizar `dashboard-tabs.tsx` (`role="tablist"`, `::after` underline, `hidden="until-found"`, scroll fade) y limpiar `scoreboard.tsx`.
- [x] **T012 (`home-core`)**: Aplicar tokens editoriales y `responsive-table` (sticky header + sticky team column + `tabindex="0"`) en `src/components/standings/*` (preservando regla estricta de visibilidad de `ELO` y números mágicos móviles) y limpiar `src/components/game-center/*` (preservando franja de platoon).
- [x] **T013 (`views-sweep`)**: Barrido visual uniforme Anti-AI Slop (tokens `--surface-*`/`--ink-*`, sin `rounded-2xl/3xl`, sin glows, sin `text-slate-400/500`, `tabular-nums`) en `spray`, `situacional`, `bullpen`, `pitching`, `colectivas` y `wpa`.
- [x] **T014 (`views-sweep`)**: Barrido visual uniforme Anti-AI Slop en `matchup`, `park-factors`, `calendar`, `roster`, `noticueva`, `probabilidades` y `radio` (sin tocar exportadores Canvas 2400×2400 ni reglas de dominio).

## Oleada 3 — Verificación Integral, Cierre y Vercel Preview (`verifier` + Coordinador)

- [x] **T015 (`verifier`)**: Ejecutar suite de tests (existentes + `percentiles-engine.test.ts`), `npx tsc --noEmit`, `npm run lint`, `npm run build` y script de conteo anti-AI Slop (antes vs. después).
- [x] **T016 (`verifier`)**: Levantar servidor local y verificar en navegador Desktop (`1440px`) y Móvil (`390px`) las rutas clave (`/`, `/individuales`, `/jugadores`, `/standings`, `/game-center`, `/spray-charts`, `/situacional`, `/bullpen`): 0 errores en consola, 0 respuestas 404, 0 desbordes horizontales, sliders y tablas alineados.
- [x] **T017 (Coordinador)**: Generar `specs/044-savant-editorial-redesign/implementation.md`, actualizar `DESIGN.md`, hacer commit convencional en español en `pruebas` y `git push -u origin pruebas` para disparar la **Vercel Preview URL**.
