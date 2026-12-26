# Especificación: Rediseño Editorial Savant Oscuro — RepubliCaraquistApp

- **Slug:** `044-savant-editorial-redesign`
- **Rama Git:** `pruebas` (despliegue en Vercel Preview antes de merge a `main`)
- **Estado:** Pendiente de aprobación para ejecución con Swarm
- **Fecha:** 2026-12-26

---

## 1. Propósito y Motivación
Erradicar la estética genérica de plantilla SaaS oscura ("AI Slop": glassmorphism, glows dorados artificiales, tarjetas anidadas en 3 niveles, 1,028 usos de `font-mono`, 1,234 grises neutros `slate-400/500`, micro-badges decorativos y sidebar fijo de 256px) y evolucionar **RepubliCaraquistApp** hacia una plataforma editorial y de broadcast deportivo inspirada en la densidad, velocidad y claridad visual de **Baseball Savant**, preservando la identidad histórica **Oscuro Navy + Oro Caraquista** de Leones del Caracas y el 100% de la arquitectura viva actual (Next.js 16 + React 19 + Supabase + 48 servicios en `src/lib/*`).

---

## 2. Decisiones Cerradas de Diseño (Alineadas con el Usuario)
1. **Arquitectura Base:** Trabajar directamente sobre el repo `republicaraquista-web` (Next.js 16 + Tailwind v4 + Supabase + API Routes) en rama separada. **No** crear carpetas separadas `/data-pipeline` ni migrar a JSONs estáticos (mantiene Game Center en vivo, LiveTicker, RadioPlayer, Web Push, Archivo Histórico 1946–2026 y exportadores Canvas HD 2400×2400).
2. **Paleta y Tema:** **Oscuro Navy Editorial** (`#070B19` canvas, `#0D152B` raised, `#121D3A` elevated, `#101C38` fila Leones), tinta azulada calibrada para WCAG AA (`#F4F7FC` / `#9BAAD0` / `#7F91BD`), oro `#FDB827` solo como señal deliberada, y **escala universal de percentiles Savant (0–100, azul–gris–rojo)** calibrada para fondo oscuro.
3. **Navegación Global:** **Top Navbar sticky (`56px`) estilo Baseball Savant** sin sidebar permanente en desktop, agrupando las 16 vistas en 5 grupos con menús desplegables + **Buscador Global de Jugadores (`Cmd+K` / `/`)** + selector de temporada contextual (`appearance: base-select`, respetando temporadas históricas 1946–2026 en `/standings`, `/individuales`, `/colectivas`, `/jugadores` y 2025–2026 en módulos PBP) + **Season Strip** compacto (`36px`) debajo del navbar + `MobileNav` / `BottomNav` limpios en móvil.
4. **Percentiles LVBP (0–100):** Calculados dinámicamente sobre el universo de **jugadores calificados de toda la LVBP** en la temporada activa, con **inversión automática** donde menor es mejor (`K%`, `O-Swing%`, `Whiff%` en bateo; `ERA`, `FIP`, `WHIP`, `BB%`, `FIP` en pitcheo).
5. **Alcance de la Rama:** Núcleo editorial + componentes Savant (`TopNavbar`, `GlobalPlayerSearch`, `SeasonStrip`, Home Editorial, `percentiles-engine`, `PercentileSliders`, upgrade de `/jugadores` e `/individuales`) **más** barrido visual uniforme de tokens y limpieza AI Slop en las 18 vistas activas para una Vercel Preview coherente de punta a punta.

---

## 3. Requerimientos Funcionales y Estándares Técnicos

### RF1 — Sistema de Diseño, Tipografía y Superficies Nativas (`globals.css`, `layout.tsx`)
- **Máximo 2 familias tipográficas:** `Barlow Condensed` (pesos 600, 700 — Display: títulos, marcadores, nombres de jugador) + `Geist` (UI y datos numéricos con `font-variant-numeric: tabular-nums`). Eliminar `Righteous`, `Jura` y el uso decorativo de `font-mono`.
- **Escala estricta:** Ningún texto `< 13px` (`0.8125rem`) *above the fold*; etiquetas en *sentence case* (sin `uppercase tracking-widest` abusivo).
- **Superficies planas:** Bordes `1px` (`--border-subtle`, `--border-strong`), esquinas máximo `rounded-md` (`6px`), cero `.glass-panel-glow`, cero `shadow-[0_0_*]`, cero `transition-all` (siempre propiedades explícitas + `prefers-reduced-motion`).
- **Browser UI Theming (`modern-web-guidance`):** `color-scheme: dark`, `accent-color: #FDB827`, `::selection`, `caret-color`, `:focus-visible`, `scrollbar-color` con `scrollbar-width: auto`.

### RF2 — Shell Global estilo Savant (Sin Sidebar)
- **`LiveTicker` plano:** Franja superior scannable de la jornada LVBP sin ruido ni `animate-ping` fuera de estado `LIVE`.
- **`TopNavbar` sticky (`56px`):**
  - Izquierda: Wordmark **República Caraquista** (logo + tipografía `Barlow Condensed`).
  - Centro: 5 menús limpios (*En Vivo*, *Temporada*, *Líderes*, *Analítica Avanzada*, *Más*) cubriendo las 16 rutas activas de `nav-data.ts` sin badges decorativos (`NUEVO`, `34`, índices `01/02/03`).
  - Derecha: **`GlobalPlayerSearch`** (atajo `/` o `Cmd+K`, modal `<dialog>` nativo o popover accesible con búsqueda instantánea de jugadores activos e históricos navegando a `/jugadores?player=...` o `/jugadores?mode=historical&hid=...`), selector de temporada contextual (`appearance: base-select`), `NotificationBell` y `ShareButton`.
- **`SeasonStrip` (`36px`):** Franja compacta bajo el header con temporada activa, récord de Leones (`G-P`), posición, diferencial (`CA/CP`), racha y última actualización.
- **`Header` por vista:** Reestructurado como cabecera editorial compacta (título `Barlow Condensed` + subtítulo, sin duplicar el selector de temporada ni el badge `CAR`).

### RF3 — Motor de Percentiles LVBP y Componentes Savant
- **`src/lib/percentile-colors.ts`:** Función `getPercentileColor(pct: number)` con interpolación suave calibrada para fondo oscuro (`0: #2B6CB0` → `25: #5A98D4` → `50: #6E7D96` → `75: #E06B6B` → `100: #DC2626`) y helper de estilo para celdas heatmap garantizando contraste WCAG AA ($\ge 4.5:1$).
- **`src/lib/percentiles-engine.ts`:**
  - Calcula percentiles `0–100` sobre el universo de jugadores calificados de toda la LVBP (`minPA` / `minIP` ajustado proporcionalmente a los juegos disputados).
  - Soporta inversión explícita (`lowerIsBetter: true`) para métricas donde menor es mejor (`K%`, `O-Swing%`, `Whiff%` bateo; `ERA`, `FIP`, `WHIP`, `BB%` pitcheo).
  - Convierte cualquier `NaN` / `Infinity` en `null` de forma segura.
  - **Cero métricas Statcast/Hawk-Eye** (ninguna mención a Exit Velocity, Launch Angle, Barrels o Sprint Speed).
- **`src/components/savant/percentile-sliders.tsx`:** Componente SVG/HTML puro con marca vertical punteada en percentil 50, círculo con el número de percentil coloreado, valor bruto alineado en `tabular-nums`, leyenda *Bajo / Promedio / Élite* y soporte `prefers-reduced-motion`.

### RF4 — Centro de Mando (`/`) Editorial Broadcast
- Abre directo al contenido vivo (cero banner promocional degradado de temporada).
- **`LiveHeroGameCard` aplanado:** 1 sola superficie plana dividida en 3 columnas con `@container` queries y divisores `1px` (equipos y marcador, linescore + curva WP, diamante SVG + conteo/duelo).
- **`KPISummary` unificado:** Tira horizontal de 5 columnas con divisores `1px` y acento izquierdo dorado de `3px` solo en *Récord global*.
- **Mini-Leaderboards estilo Savant:** Bloque compacto Top 5 con barras coloreadas por percentil LVBP (OPS, wOBA, WPA, Pitcheo ERA/WHIP/CSW%).
- **`DashboardTabs` accesibles:** `role="tablist"`, indicador `::after` con `border-block-end: 3px solid`, `hidden="until-found"` + `beforematch` y fade horizontal en móvil.
- **`StandingsTable` sticky:** `tabindex="0"`, `role="region"`, encabezado y columna de equipo *sticky*, `content-visibility: auto` + `contain-intrinsic-size` por estar *below the fold*.

### RF5 — Perfil de Jugador (`/jugadores`) y Líderes (`/individuales`)
- **`JugadoresHub` (`/jugadores`):** Integra `PercentileSliders` (bateadores y lanzadores) en el perfil activo de temporada junto con las pestañas existentes de splits, gamelogs, zona de strike (`StrikeZoneHeatmap`) y spray chart (`BaseballDiamond`), manteniendo intacto el modo Archivo Histórico (`1946–2026`).
- **Líderes (`/individuales`):** Tabla editorial densa (filas compactas, sticky header, ordenamiento instantáneo, exportación CSV, enlace directo al perfil `/jugadores?player=...`) con **celdas heatmap de percentiles LVBP** en columnas clave.

### RF6 — Barrido Visual Uniforme en las Restantes Vistas
- Propagar tokens semánticos (`--surface-*`, `--ink-*`, `--border-*`) y eliminar patrones AI Slop (`text-slate-400/500`, `rounded-2xl/3xl`, `shadow-[0_0_*]`, `glass-panel-glow`, `font-mono` en labels/botones, `animate-ping` estático) en `/standings`, `/game-center`, `/spray-charts`, `/situacional`, `/bullpen`, `/pitching`, `/colectivas`, `/wpa`, `/calendario`, `/roster`, `/matchup`, `/park-factors`, `/noticueva` y `/probabilidades`.

---

## 4. Invariantes y Restricciones No Negociables
- **Idioma 100% español** en toda la interfaz; prohibido usar "sabermétrico/a" o "sabermetría" en títulos o botones.
- **Cero Statcast/Hawk-Eye en LVBP** (usar BIS para dureza y PBP para disciplina/zonas).
- **Visibilidad estricta de `ELO`:** Prohibido en títulos, subtítulos, tarjetas (`Power Rankings`, nunca `Power Rankings ELO`); mostrar `ELO` únicamente en la columna correspondiente de *Probabilidades de Clasificación por Franquicia*.
- **Cero regresiones funcionales:** Supabase, endpoints `/api/*`, archivo histórico (`<= 2024`), RadioPlayer, Web Push, PWA y los exportadores Canvas 2400×2400 deben seguir funcionando exactamente igual.
- **No tocar `main`:** Todo el desarrollo, commits y push van exclusivamente a `pruebas`.

---

## 5. Criterios de Aceptación y Verificación
1. Tests unitarios existentes + nuevos tests de `percentiles-engine` y `percentile-colors` pasando al 100%.
2. `npx tsc --noEmit`, `npm run lint` y `npm run build` pasan con 0 errores.
3. Re-escaneo anti-AI Slop demuestra reducción masiva de `text-slate-400/500`, `font-mono`, `rounded-2xl/3xl`, `shadow-[0_0_*]` y `animate-ping` estáticos.
4. Inspección visual en navegador local (Desktop `1440px` y Móvil `390px`) en `/`, `/individuales`, `/jugadores`, `/standings`, `/game-center`, `/spray-charts`, `/situacional` y `/bullpen` con 0 errores de consola y 0 desbordes horizontales.
5. Push a `origin/pruebas` para habilitar Vercel Preview URL.
