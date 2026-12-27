# Plan Técnico: UX Intuitiva, Navegación 1-Clic y Leones Stats Primero

- **Especificación:** [spec.md](./spec.md)
- **Rama Git:** `pruebas`

## 1. Arquitectura de Cambios (Swarm en Paralelo)
Dos frentes independientes sin colisión de archivos + verificación independiente:

| Worker | Propiedad Exclusiva | Cambios |
|---|---|---|
| `@design-shell` | `src/app/layout.tsx`, `src/app/globals.css`, `src/components/layout/{nav-data,top-navbar,bottom-nav,mobile-nav,global-player-search,header}.tsx` | Retirar `Barlow Condensed` → `Geist` única; `primaryNavLinks` (5 links directos) + 2 dropdowns (`Temporada`, `Analítica Avanzada`); `BottomNav` móvil con `Jugadores`; `mobileDrawerGroups`; listener `open-player-search` con guardia `matchMedia`. |
| `@home-core` | `src/app/page.tsx`, `src/components/dashboard/home-player-search-bar.tsx`, `src/components/dashboard/dashboard-tabs.tsx`, `src/components/dashboard/tabs/leones-stats-tab.tsx`, `src/lib/leones-stats-visual.ts`, `src/lib/__tests__/leones-stats-visual.test.ts` | Utilidades defensivas de parseo/tonos de récords `"G-P"` + tests; barra visible de búsqueda en Home; reordenar `DashboardTabs` con `Leones Stats` primero; rediseñar `LeonesStatsTab` con pulso, barras `%`, meses/días y sub-tabs internos; retirar `LiveHeroGameCard` y `getGameCenterData` de `page.tsx`. |
| `@verifier` | Solo lectura + pruebas + navegador | Tests unitarios, `tsc`, `eslint`, `npm run build` y QA visual `1440×900` / `390×844` (tipografía `Geist`, `scrollY === 0`, único `<dialog>` de búsqueda, 5 links directos, `BottomNav`, sub-tabs de `Leones Stats`). |

## 2. Riesgos y Mitigaciones
- **Doble `<dialog>` al disparar `open-player-search`:** `GlobalPlayerSearch` está montado en `TopNavbar` (`!compact`) y en `MobileNav` (`compact`). Mitigación: cada instancia verifica `window.matchMedia("(min-width: 1024px)").matches` antes de reaccionar al evento (`!compact` solo en `>= 1024px`, `compact` solo en `< 1024px`).
- **Auto-scroll vertical en móvil:** Conservar `hasMountedRef` y `tablist.scrollTo(...)` únicamente horizontal en `DashboardTabs`.
- **Overflow móvil:** Conservar montaje condicional `{isOpen && ...}` en `MobileNav` y `overflow-x: clip` en `html` y `body`.

## 3. Rollback
Todos los cambios viven exclusivamente en `pruebas`; `main` permanece intacta en `a954d9b`.
