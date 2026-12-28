# Blueprint de Arquitectura Web Sabermétrica (Next.js 16 + Turbopack + React 19)

Este documento especifica la estructura técnica, árbol de componentes y patrones de rendimiento para desplegar una plataforma sabermétrica web idéntica a `republicaraquista-web`.

---

## 1. Stack Tecnológico Estándar

| Capa | Tecnología | Justificación de Elección |
|---|---|---|
| **Framework** | Next.js 16.3+ (App Router) | Renderizado híbrido (SSR + SSG + Edge), Turbopack para compilación sub-segundo. |
| **Runtime / UI** | React 19.2+ | React Server Components, hooks reactivos concurrentes (`useTransition`, `useOptimistic`). |
| **Estilos** | Tailwind CSS v4 | CSS moderno sin runtime, variables nativas, tema Dark Navy de alto contraste. |
| **Gráficos Web** | Recharts 3.10+ | SVG interactivo reactivo para curvas de Win Expectancy, dispersión y barras. |
| **Tarjetas Gráficas** | HTML5 Canvas API | Renderizado canónico 2400x2400 px a 300 DPI descargable en PNG puro sin dependencias nativas pesadas. |
| **Base de Datos** | Supabase (PostgreSQL 15) | Persistencia relacional, RLS para seguridad, caché TTL en memoria. |
| **Fuente Primaria** | MLB Stats API | Endpoints oficiales de Gameday PBP (`statsapi.mlb.com`). |

---

## 2. Árbol de Directorios Estándar

```text
my-baseball-app/
├── public/
│   ├── assets/
│   │   ├── logo.png               # Logo oficial de la plataforma (transparente)
│   │   └── teams/                 # Escudos transparentes de los equipos (ej: 695.png, 686.png)
│   ├── manifest.webmanifest       # PWA Manifest para instalación en móvil y escritorio
│   ├── icon.png                   # Icono 512x512
│   └── apple-icon.png             # Icono iOS 180x180
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Shell global, fuentes Inter/Geist, Navbar, Footer
│   │   ├── page.tsx               # / (Centro de Mando)
│   │   ├── standings/page.tsx     # /standings (Posiciones, ELO, Monte Carlo)
│   │   ├── individuales/page.tsx  # /individuales (Líderes Bateo, Pitcheo, Fildeo)
│   │   ├── matchup/page.tsx       # /matchup (Matchup 360 Radar Polar H2H)
│   │   ├── colectivas/page.tsx    # /colectivas (Stats Colectivas)
│   │   ├── wpa/page.tsx           # /wpa (Win Expectancy & Tango RE24)
│   │   ├── situacional/page.tsx   # /situacional (Splits RISP & LOB Tracker)
│   │   ├── spray-charts/page.tsx  # /spray-charts (Spray BIS & Strike Zone 3x3)
│   │   ├── pitching/page.tsx      # /pitching (Pitching Summary & Telemetría)
│   │   └── api/
│   │       ├── games/route.ts
│   │       ├── standings/route.ts
│   │       ├── stats/
│   │       │   ├── batting/route.ts
│   │       │   ├── pitching/route.ts
│   │       │   └── collective/route.ts
│   │       ├── wpa/route.ts
│   │       ├── situacional/route.ts
│   │       ├── spray/route.ts
│   │       └── pitching/
│   │           ├── game-logs/route.ts
│   │           ├── game-data/route.ts
│   │           ├── season-data/route.ts
│   │           └── search/route.ts
│   ├── components/
│   │   ├── navigation/
│   │   │   ├── navbar.tsx         # Navegación SPA reactiva con links a las 9 vistas
│   │   │   └── footer.tsx         # Créditos oficiales @republicaraquista • Jorge Leonardo Loreto
│   │   ├── pitching/
│   │   │   ├── pitching-view.tsx
│   │   │   ├── pitching-header.tsx
│   │   │   ├── pitching-search.tsx
│   │   │   ├── pitching-card-viewer.tsx
│   │   │   ├── pitching-game-logs-table.tsx
│   │   │   ├── pbp-panel.tsx
│   │   │   └── statcast-panel.tsx
│   │   ├── matchup/
│   │   │   ├── matchup-radar.tsx
│   │   │   └── matchup-card.tsx
│   │   ├── spray/
│   │   │   ├── baseball-diamond.tsx
│   │   │   └── strike-zone-heatmap.tsx
│   │   └── ui/
│   │       ├── card.tsx
│   │       ├── badge.tsx
│   │       └── table.tsx
│   ├── lib/
│   │   ├── pitch-card-canvas.ts   # Generador Canvas 2400x2400 px Thomas Nestico
│   │   ├── pitch-parser.ts        # Parser Live Feed PBP de MLB Stats API
│   │   ├── pitching-constants.ts  # Colores Statcast, Featured Pitchers
│   │   ├── spray-engine.ts        # Modelo determinístico BIS de batazos
│   │   ├── elo-montecarlo.ts      # Simulador Monte Carlo (5,000 iteraciones)
│   │   ├── supabase.ts            # Cliente Supabase con TTL
│   │   └── teams.ts               # Constantes de franquicias, siglas y logos
│   └── types/
│       ├── pitching.ts
│       ├── baseball.ts
│       └── stats.ts
```

---

## 3. Identidad Visual Deportiva (Tokens de Diseño)

Toda la aplicación utiliza un tema de alto contraste deportivo inspirado en las cabinas de mando y tableros oficiales:

```css
/* Paleta Canónica */
--bg-main: #070B19;       /* Deep Dark Navy - Fondo principal */
--bg-card: #0D152B;       /* Navy Glassmorphism - Fondo de tarjetas y paneles */
--bg-table-header: #0F172A; /* Slate Navy - Encabezados de tablas */
--accent-gold: #FDB827;   /* Dorado Oficial Caraquista - Acentos, bordes activos, KPIs */
--accent-blue: #002D62;   /* Azul Marino Oficial - Badges de abridor, selección */
--border-subtle: #1E2B4D; /* Bordes de paneles y separadores */
--text-primary: #F8FAFC;  /* Blanco nítido para titulares y valores */
--text-secondary: #94A3B8;/* Gris pizarra para subtítulos y notas */
--text-mono: #E2E8F0;     /* Monospace para números de boxscore y conteos */
```

---

## 4. Política de Red y Resiliencia en Next.js

1. **Timeouts Obligatorios en `fetch`**:
   Toda petición externa a la MLB Stats API debe estar protegida con `AbortSignal.timeout(9000)` para evitar colgar rutas API o compilaciones de Turbopack.
2. **Revalidación Estratégica (`next: { revalidate: 3600 }`)**:
   - `games`, `game-logs`, `season-data`: Cache de 1 hora en servidor para evitar rate-limiting de MLB.
   - `standings`, `live`: Cache de 300 segundos (5 minutos) en días de juego activo.
3. **Manejo de Errores Defensivo**:
   Si un endpoint upstream falla o devuelve vacío, retornar siempre estructuras válidas con conteos en cero, nunca excepciones 500 no controladas.
