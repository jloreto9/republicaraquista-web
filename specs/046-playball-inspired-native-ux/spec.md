# Especificación: UX Nativa de App Deportiva Inspirada en PlayballRD

- **Slug:** `046-playball-inspired-native-ux`
- **Rama Git:** `pruebas` (`main` intacta en `a954d9b`)
- **Estado:** En Implementación
- **Fecha:** 2026-12-27

## 1. Propósito y Motivación
Adoptar los mejores principios de usabilidad e inspiración visual de `app.playballrd.com` (sin copiar publicidad, videos, Fantasy, minijuegos ni modal bloqueante) para llevar **RepubliCaraquistApp** a una experiencia limpia, nativa y fácil de navegar tanto en móvil como en web, preservando nuestros diferenciadores únicos (`Leones Stats`, Percentiles LVBP 0–100, RadioPlayer, Spray/Zonas BIS y Archivo Histórico 1946–2026).

## 2. Requerimientos Funcionales
- **RF1 — Shell limpio sin barras apiladas y encuadre sólido (zoom-out safe):**
  - Paleta moderna deportiva: `#080D1A` (canvas), `#11192E` (raised, `rounded-xl`, `border-white/[0.07]`), `#17223B` (elevated), `#15213F` (fila Leones), `Geist` + `tabular-nums`.
  - Rail contenedor unificado `max-w-[1440px] mx-auto w-full` compartido por `LiveTicker`, `TopNavbar`, contenido principal y `Footer`.
  - Eliminar `<SeasonStrip />` del layout global y eliminar `<Header />` redundante en `/`.
  - Utilidad `.no-scrollbar` en tiras horizontales táctiles (`LiveTicker`, barras de tabs), manteniendo `scrollbar-width: auto` en `html`.
- **RF2 — Navegación directa sin dropdowns y `/mas` a pantalla completa:**
  - `TopNavbar`: 6 enlaces directos (`Leones`, `En Vivo`, `Posiciones`, `Stats`, `Calendario`, `NotiCueva`) + enlace directo `Más` (`/mas`), sin menús desplegables escondidos.
  - `MobileNav`: cabecera compacta sin botón hamburguesa ni drawer estrecho.
  - `BottomNav`: 5 tabs directos (`Leones | En Vivo | Posiciones | Stats | Más`).
  - Nueva ruta `/mas`: pantalla completa tipo hub con selector de temporada, búsqueda rápida y tarjetas por sección (*Jugadores e Historia*, *Temporada y Equipo*, *Analítica Avanzada*).
- **RF3 — Home `/` 2-columnas en Desktop con Rail Contextual:**
  - Columna principal: `HomePlayerSearchBar` (placeholder corto sin truncado en `390px`) → `DashboardTabs` (`Leones Stats` primero) → `KPISummary` → bloque móvil *Destacados de Leones* (`lg:hidden`) → Posiciones con línea de corte → `Scoreboard`.
  - Rail derecho sticky en Desktop (`HomeContextRail`): *Destacados de Leones* (4 líderes con fotos circulares reales) y *Posiciones* compactas (`Equipo | G-P | DIF`) con línea divisoria de corte a Round Robin tras #4 y Comodín tras #6.
  - `StandingsTable`: línea visual de corte de playoffs y microcopy móvil (*"Desliza de lado para ver todo · toca un encabezado para ordenar"*).
- **RF4 — Hub `Stats` Unificado (`/individuales`) con Toggle `Básico / Avanzado`:**
  - Nuevo `StatsHubHero`: switch `Temporada | Historia LVBP`, buscador grande, 4 accesos rápidos (`Duelo H2H`, `Spray/Zonas`, `Bullpen`, `Colectivas`) y líderes destacados con fotos circulares.
  - Toggle `Básico / Avanzado` (default **`Básico`**) en `BattingTable` y `PitchingTable`, manteniendo heatmaps de percentiles LVBP en modo Avanzado y Exportar CSV.
  - Bloque **`Explora más`** al pie hacia `WPA`, `Situacional`, `Pitcheo`, `Parques` y `Probabilidades`.
- **RF5 — Ficha de Jugador (`/jugadores`) con Personalidad y Rankings LVBP:**
  - Helper puro `src/lib/player-league-ranks.ts` (+ tests unitarios) para calcular ranking real `#N` en la liga de 4 KPIs (`AVG/OPS/HR/RBI` y `ERA/WHIP/SO/IP`).
  - Cabecera inmersiva en color del equipo (`LVBP_TEAMS[teamId]`) con escudo en marca de agua sutil, foto circular, bio compacta y tira de 4 KPIs con ranking `#N`.
  - Layout Desktop de 2 columnas aprovechando el ancho completo junto a `PercentileSliders` LVBP 0–100.

## 3. Invariantes y Restricciones
- 100% español, cero Statcast/Hawk-Eye, cero "sabermétrico/a", `ELO` solo en la columna `ELO` de `simulator-card.tsx`, selector contextual de temporada (spec 043).
- `0px` overflow horizontal en `390px`, `window.scrollY === 0` al cargar `/`, `main` intacta en `a954d9b`.
- Verificar antes de eliminar el drawer que ningún archivo huérfano dispare `toggle-mobile-drawer`.

## 4. Criterios de Aceptación
1. `24/24` suites unitarias pasando (`player-league-ranks.test.ts` incluida).
2. `npx tsc --noEmit` (0 errores nuevos), `eslint` limpio y `npm run build` exitoso (`EXIT 0`).
3. QA visual en Desktop `1440×900`, Ultrawide `1920×1080` y Móvil `390×844` validando todos los RF.
