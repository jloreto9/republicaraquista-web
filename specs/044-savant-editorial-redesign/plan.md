# Plan Técnico: Rediseño Editorial Savant Oscuro (`044-savant-editorial-redesign`)

- **Especificación:** [spec.md](./spec.md)
- **Rama:** `pruebas`
- **Estrategia de Ejecución:** Swarm paralelo de agentes con propiedad exclusiva de archivos (cero colisiones) + Verificador independiente.

---

## 1. Arquitectura y Escalera de Simplicidad (Ponytail + Modern Web)
1. **Reutilización total del backend existente:** Cero pipelines paralelos ni duplicación de servicios. Los 48 módulos de `src/lib/*` y las API Routes `/api/*` siguen siendo la única fuente de verdad.
2. **Dependencias:** **0 nuevas dependencias npm innecesarias.** Evaluamos `@tanstack/react-table` vs. la tabla ya implementada en `/individuales`: reutilizamos y mejoramos la lógica tipada existente de ordenamiento/filtros/CSV con estilos Savant + heatmaps (evitando bloat y manteniendo compatibilidad total con las columnas históricas y modernas ya construidas).
3. **CSS Nativo Moderno (`modern-web-guidance`):**
   - `appearance: base-select` para el selector contextual de temporada (degradación nativa en Firefox sin polyfills).
   - `@container` (`container-type: inline-size`) en `LiveHeroGameCard`, `KPISummary` y contenedores de tablas.
   - `role="tablist"` + `::after` (`border-block-end: 3px solid`) + `hidden="until-found"` + `beforematch` + scroll-driven fade edges en `DashboardTabs`.
   - `content-visibility: auto` + `contain-intrinsic-size` exclusivamente en secciones *below the fold*.
   - `browser-ui-theming` (`color-scheme: dark`, `accent-color`, `::selection`, `scrollbar-color` con `scrollbar-width: auto`).

---

## 2. Mapa de Archivos Nuevos vs. Modificados

### Archivos Nuevos (parte permanente de la arquitectura)
| Archivo | Responsabilidad |
|---|---|
| `src/lib/percentile-colors.ts` | Escala continua azul–gris–rojo calibrada para dark navy + contraste WCAG AA para sliders y heatmaps. |
| `src/lib/percentiles-engine.ts` | Motor puro de percentiles LVBP (0–100) con calificación por PA/IP, inversión automática (`lowerIsBetter`) y sanitización de `NaN`/`Infinity`. |
| `src/lib/__tests__/percentiles-engine.test.ts` | Suite unitaria: límites 0/50/100, inversión de ERA/WHIP/K%/O-Swing%, empates, nulos y ausencia de `NaN`. |
| `src/components/savant/percentile-sliders.tsx` | Componente SVG/HTML de barras de percentiles estilo Baseball Savant (línea en 50, círculo coloreado, valor en `tabular-nums`). |
| `src/components/layout/top-navbar.tsx` | Barra superior sticky (`56px`) sin sidebar: wordmark, 5 menús desplegables cubriendo las 16 rutas, selector contextual de temporada y disparador de `GlobalPlayerSearch`. |
| `src/components/layout/global-player-search.tsx` | Buscador global (`Cmd+K` / `/`) con `<dialog>` nativo, búsqueda instantánea de jugadores activos e históricos y navegación a `/jugadores`. |
| `src/components/layout/season-strip.tsx` | Franja editorial compacta (`36px`) bajo el navbar con récord, posición, diferencial y racha de Leones. |

### Archivos Modificados por Frente
- **Frente 1 — Design System & Shell:** `src/app/globals.css`, `src/app/layout.tsx`, `src/components/layout/nav-data.ts`, `src/components/layout/header.tsx`, `src/components/layout/live-ticker.tsx`, `src/components/layout/mobile-nav.tsx`, `src/components/layout/bottom-nav.tsx`, `src/components/layout/footer.tsx`. *(Se desconecta `sidebar.tsx` del layout raíz).*
- **Frente 2 — Motor Percentiles + Componentes Savant + `/jugadores` e `/individuales`:** `src/lib/percentile-colors.ts`, `src/lib/percentiles-engine.ts`, `src/lib/__tests__/percentiles-engine.test.ts`, `src/components/savant/percentile-sliders.tsx`, `src/components/stats/jugadores-hub.tsx`, `src/components/stats/individuales-view.tsx` (o tabla de líderes correspondiente), `src/app/api/stats/route.ts` (si requiere exponer snapshot de percentiles o lookup ligero para `GlobalPlayerSearch`).
- **Frente 3 — Centro de Mando (`/`) + Posiciones + Game Center:** `src/app/page.tsx`, `src/components/dashboard/live-hero-game-card.tsx`, `src/components/dashboard/kpi-summary.tsx`, `src/components/dashboard/dashboard-tabs.tsx`, `src/components/dashboard/scoreboard.tsx`, `src/components/standings/*`, `src/components/game-center/*`.
- **Frente 4 — Barrido Uniforme en Vistas Analíticas y Cobertura:** `src/components/spray/*`, `src/components/situacional/*`, `src/components/bullpen/*`, `src/components/pitching/*`, `src/components/colectivas/*`, `src/components/wpa/*`, `src/components/matchup/*`, `src/components/park-factors/*`, `src/components/calendar/*`, `src/components/roster/*`, `src/components/noticueva/*`, `src/components/probabilidades/*`, `src/components/radio/*`.

---

## 3. Topología del `/swarm` (Ejecución en Paralelo sin Colisiones)

Para maximizar velocidad sin que dos workers toquen jamás el mismo archivo, el swarm se organiza en **2 oleadas coordinadas**:

| Worker | Rol | Propiedad Exclusiva de Archivos | Oleada |
|---|---|---|---|
| `design-shell` | Tokens, Tipografía y Top Navbar Savant | `globals.css`, `layout.tsx`, `src/components/layout/*` (TopNavbar, GlobalPlayerSearch, SeasonStrip, Header, LiveTicker, MobileNav, BottomNav, Footer) | Oleada 1 |
| `savant-engine` | Motor Percentiles LVBP + Sliders + `/jugadores` + `/individuales` | `src/lib/percentile-colors.ts`, `src/lib/percentiles-engine.ts`, `src/lib/__tests__/percentiles-engine.test.ts`, `src/components/savant/*`, `src/components/stats/*` | Oleada 1 |
| `home-core` | Centro de Mando, Standings y Game Center | `src/app/page.tsx`, `src/components/dashboard/*`, `src/components/standings/*`, `src/components/game-center/*` | Oleada 2 (tras tokens de Oleada 1) |
| `views-sweep` | Barrido Editorial Anti-AI Slop en vistas restantes | `src/components/{spray,situacional,bullpen,pitching,colectivas,wpa,matchup,park-factors,calendar,roster,noticueva,probabilidades,radio}/*` | Oleada 2 (tras tokens de Oleada 1) |
| `verifier` | QA Técnico, Build, Tests y Auditoría Visual | Solo lectura + ejecución de `tsc`, `eslint`, `vitest`/`node --test`, `npm run build`, re-escaneo anti-AI Slop y QA en navegador (`1440px` y `390px`) | Tras cada oleada |
| `monitor` | Monitor de bloqueos (`swarm_monitor`) | Vigilancia automática de inactividad del swarm | Todo el ciclo |

---

## 4. Plan de Rollback y Seguridad
- Todo el trabajo vive en la rama `pruebas`. `main` y la producción actual en Vercel no se tocan hasta revisión y aprobación explícita en la **Vercel Preview URL**.
- Rollback inmediato en cualquier momento: `git checkout main` o `git branch -D pruebas`.
- Ninguna tabla Supabase, migración ni variable de entorno se modifica.
