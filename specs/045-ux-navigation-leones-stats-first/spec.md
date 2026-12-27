# Especificación: UX Intuitiva, Navegación 1-Clic y Protagonismo de Leones Stats

- **Slug:** `045-ux-navigation-leones-stats-first`
- **Rama Git:** `pruebas` (`main` permanece intacta en `a954d9b`)
- **Estado:** En Implementación
- **Fecha:** 2026-12-27

## 1. Propósito y Motivación
Responder directamente al feedback de usuarios reales sobre la Preview de `pruebas`:
1. **`Leones Stats` queda enterrado abajo** (5ta pestaña) y buscar a un jugador (ej. *"¿qué está haciendo Leal?"*) cuesta demasiado trabajo.
2. **Duplicación del Juego en Vivo:** `LiveHeroGameCard` ocupa todo el primer pantallazo del Home cuando ya existen `LiveTicker` arriba y `/game-center`.
3. **Navegación confusa y sobre-escondida:** las vistas esenciales estaban guardadas dentro de dropdowns en desktop y el `BottomNav` móvil no incluía `Jugadores`.
4. **Tipografía demasiado pesada:** `Barlow Condensed` bold genera sensación de bloque tipo *Impact* y dificulta la lectura rápida en móvil.

## 2. Requerimientos Funcionales
- **RF1 — Tipografía única y suave (`Geist`):** Retirar `Barlow Condensed` de `layout.tsx` y mapear `--font-display` y `.font-display` a `Geist` (`font-weight: 600`, `letter-spacing: -0.015em`) manteniendo `.tabular-data` en cifras.
- **RF2 — Navegación 1-clic en Desktop y Móvil:**
  - `TopNavbar`: 5 enlaces directos (`Leones Stats` `/`, `Jugadores` `/jugadores`, `Líderes` `/individuales`, `En Vivo` `/game-center`, `Posiciones` `/standings`) + 2 dropdowns claros (`Temporada` y `Analítica Avanzada`).
  - `BottomNav` móvil: `Leones` (`/`), `Jugadores` (`/jugadores`), `En Vivo` (`/game-center`), `Posiciones` (`/standings`), `Más` (drawer agrupado en *Lo más buscado* + *Analítica Avanzada*).
  - Mantener selector contextual de temporada (spec 043: históricas `1946–2026` en `/standings`, `/individuales`, `/colectivas`, `/jugadores` vs modernas `2025–2026` en módulos PBP).
- **RF3 — Buscador visible en el Home conectado al `<dialog>` unificado:**
  - Nuevo `HomePlayerSearchBar` visible al inicio de `/` que despacha `open-player-search` hacia `GlobalPlayerSearch` (con guardia `matchMedia("(min-width: 1024px)")` para abrir **un solo `<dialog>`** según viewport) y ofrece enlaces limpios a `/individuales` y `/jugadores?mode=historical`.
- **RF4 — Portada `/` directa a `Leones Stats` (sin `LiveHeroGameCard`):**
  - Retirar `LiveHeroGameCard` y el fetch `getGameCenterData` de `src/app/page.tsx`.
  - Orden vertical: `HomePlayerSearchBar` → `DashboardTabs` (`defaultTab="leones-stats"`, `Leones Stats` primera pestaña) → `KPISummary` → Posiciones (`below-fold-section`) → `SavantMiniLeaderboards` (`below-fold-section`) → `Scoreboard` (`below-fold-section`).
- **RF5 — Presentación visual potenciada de `LeonesStatsTab`:**
  - Franja de pulso rápido (`Juego N°`, récord, racha, Últ. 10).
  - Splits situacionales en 3 grupos con barras de `%` de victoria (*Localía y horario*, *Drama y cierres*, *Pitcheo y factor Rondón*).
  - Ritmo por mes (`OCT / NOV / DEC`) y día de la semana (`Lunes–Domingo`) con barras y resalte del mejor día.
  - Sub-pestañas internas (`role="tablist"`) para *Series particulares*, *Canales de TV* y *Semana a semana*.

## 3. Invariantes y Restricciones
- 100% español, cero Statcast/Hawk-Eye, cero jerga "sabermétrico/a".
- `ELO` visible únicamente en la columna `ELO` de `simulator-card.tsx`.
- `0px` overflow horizontal en `390×844`, `window.scrollY === 0` al cargar `/`, `main` intacta en `a954d9b`.
- Cero pérdidas de datos o tooltips existentes en `LeonesStatsTab` (incluyendo Con/Sin Rondón, Pechofriadas, Terreneadas, nota de BeisbolPlay).

## 4. Criterios de Aceptación
1. `leones-stats-visual.test.ts` y toda la suite `src/lib/__tests__/*.ts` pasando al 100%.
2. `npx tsc --noEmit` (0 errores nuevos), `eslint` limpio y `npm run build` exitoso (`20/20` páginas).
3. Verificación en navegador (`1440×900` y `390×844`) confirmando fuente `Geist`, Home abriendo en Buscador + `Leones Stats` sin `LiveHeroGameCard`, búsqueda abriendo un único `<dialog>` con resultados reales y navegación 1-clic.
