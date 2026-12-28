---
name: baseball-web-architect
description: >-
  Arquitecto y Guía de Ingeniería para la Construcción y Replicación de Plataformas Sabermétricas Web Modernas (Next.js 16, React 19, Recharts, Canvas Thomas Nestico 2400x2400, Supabase y MLB Stats API) para cualquier liga (LVBP, LIDOM, LBPRC Puerto Rico, LMP, Serie del Caribe, WBC, LMB México, AFL, DSL, MLB).
---

# `baseball-web-architect` — Plataformas Sabermétricas Web de Alto Rendimiento

`baseball-web-architect` es la habilidad canónica y el manual de ingeniería para concebir, construir y replicar plataformas web de béisbol sabermétricas modernas de grado de producción.

Sintetiza la arquitectura, modelos matemáticos, telemetría y decisiones visuales probadas en **República Caraquista** (`republicaraquista-web`, `caraquista-reflex`, `RepubliCaraquistApp`) y **LIDOM Analytics** (`lidom-analytics`), permitiendo desplegar una plataforma idéntica para cualquier franquicia o liga de béisbol profesional (**LVBP, LIDOM, LBPRC Puerto Rico, LMP México Pacífico, Serie del Caribe, Clásico Mundial WBC, Arizona Fall League, Dominican Summer League, LMB y MLB**).

---

## 1. Cuándo Invocar esta Skill

Invoca `baseball-web-architect` cuando necesites:
1. **Crear o replicar una nueva aplicación web de béisbol** desde cero con stack moderno (Next.js 16 App Router + Turbopack + React 19 + Tailwind CSS + Recharts).
2. **Implementar o auditar la Suite Canónica de 9 Vistas Sabermétricas**:
   - `/` Centro de Mando / Dashboard
   - `/standings` Posiciones, Expectativa Pitagórica, ELO y Monte Carlo (5,000 iteraciones)
   - `/individuales` Líderes individuales de bateo, pitcheo y fildeo con filtro por fases
   - `/matchup` Matchup 360 Head-to-Head con radar polar de 8 ejes
   - `/colectivas` Comparativas colectivas entre equipos de la liga
   - `/wpa` Probabilidad de victoria por juego y jugadas de alto apalancamiento (RE24 y LI)
   - `/situacional` Splits Situacionales (RISP, bases llenas, platoon) y LOB Tracker
   - `/spray-charts` Spray charts de bateo determinísticos BIS y Strike Zone 3x3
   - `/pitching` Pitching Summary universal con exportación de Tarjeta Gráfica HD Canvas 2400x2400 px inspirada en Thomas Nestico (@TJStats)
3. **Consumir o estructurar pipelines de la MLB Stats API** con tolerancia a fallas, timeouts mandatorios, soporte multi-fase (`R`, `L`, `F`, `all`) y asignación canónica de franquicias contra reforzamiento.
4. **Implementar el motor de Tarjetas HD de Thomas Nestico** en Canvas HTML5 con cuadrícula 20x20, trípticos gráficos, tabla completa de 10 juegos y exportación nítida a 300 DPI.
5. **Configurar el Fallback Inteligente de Temporadas** (`[2025, 2024, 2023, 2022]`) para prevenir errores HTTP 404 cuando un lanzador o bateador no tenga salidas en el año seleccionado.

---

## 2. Los 7 Pilares Innegociables de Dominio

Toda plataforma sabermétrica construida bajo esta skill debe cumplir estrictamente estas 7 leyes:

1. **Convención de Temporada Invernal (`season`)**:
   - En las ligas invernales (LVBP, LIDOM, LBPRC, LMP), la temporada 2025–2026 se almacena y consulta como `season=2025`. Nunca usar el año de cierre (2026).
2. **Prohibición Terminante de Statcast en Ligas Invernales**:
   - La LVBP, LIDOM, LBPRC, LMP y Serie del Caribe **no cuentan con infraestructura Hawk-Eye**. Queda estrictamente prohibido alucinar o mostrar métricas de Statcast óptico (Exit Velocity en mph, Launch Angle en grados, Barrels, HardHit% Statcast, Spin Rate o movimientos inducidos IVB/HB) para juegos invernales.
   - En su lugar se utiliza el **modelo determinístico BIS (Baseball Info Solutions)**: dureza de contacto clasificada en *Hard*, *Medium* y *Soft* según el resultado del batazo y telemetría PBP.
3. **Tono Sabermétrico y Prohibición de Jerga Corporativa**:
   - Prohibido utilizar términos como *"Dashboard Ejecutivo"*, *"Executive KPIs"* o *"Métricas de Negocio"*.
   - Utilizar terminología beisbolera y sabermétrica pura: *"Centro de Mando"*, *"Resumen de Temporada"*, *"Líderes de Bateo"*, *"Laboratorio de Pitcheo"*, *"Posiciones & ELO"*.
4. **Inclusión de los 10 Juegos y Rol Destacado en Tarjetas de Pitcheo**:
   - La tarjeta gráfica descargable de Thomas Nestico (2400x2400 px) **debe contener siempre la tabla completa de los últimos 10 juegos** (`displayLogs.slice(0, 10)`), nunca recortada a 8.
   - Debe exhibir explícitamente el **Rol** (`Abridor` en azul marino / `Relevista` en gris), la Decisión (`W`/`L`/`SV`), pitcheos `Tot (S-B)`, y los porcentajes reales de `CSW%` y `Whiff%`.
5. **Cálculo Realista de CSW% y Whiff% para PBP**:
   - Como la MLB Stats API no entrega `csw_pct` en los boxscores simples de game logs, debe calcularse a partir de pitcheos, strikes y ponches:
     $$\text{CSW\%} = \frac{\text{Called Strikes} + \text{Whiffs}}{\text{P}} \times 100$$
   - Nunca permitir que un lanzador con lanzamientos reales despliegue `0.0%` o `"—"`.
6. **Fallback Inteligente de Temporadas (Cero Errores 404)**:
   - Si un jugador seleccionado no tiene apariciones en la temporada activa, el backend debe evaluar automáticamente las temporadas candidatas `[2025, 2024, 2023, 2022]` y consolidar la última temporada con actividad.
   - Si no hay datos, devolver **HTTP 200 con `gamesCount: 0`** y estado vacío limpio, jamás romper con HTTP 404.
7. **Pertenencia Canónica de Franquicia contra Refuerzos**:
   - En postemporada (Round Robin y Serie Final), los jugadores tomados como refuerzo (ej. Leandro Cedeño reforzando a Magallanes) no deben cambiar su franquicia original en las vistas acumuladas o de temporada regular. El equipo canónico se extrae modalmente priorizando `game_type == 'R'`.

---

## 3. Matriz de Adaptadores por Liga

Para replicar la plataforma en cualquier liga, configura los identificadores canónicos de la **MLB Stats API**:

| Liga / Torneo | `sportId` | `leagueId` | Temporada Canónica | Fases Soportadas | Formato / Franquicias Clave |
|---|---|---|---|---|---|
| **LVBP** (Venezuela) | `17` | `135` | Año de inicio (`2025`) | `R` (Regular), `L` (Round Robin), `F` (Final), `all` | 8 Franquicias (Caracas: `695`, Magallanes: `696`, La Guaira: `697`, Lara: `693`, Aragua: `692`, Zulia: `698`, Anzoátegui: `694`, Margarita: `699`) |
| **LIDOM** (Rep. Dominicana) | `17` | `131` | Año de inicio (`2025`) | `R` (Regular), `L` (Round Robin), `F` (Final), `all` | 6 Franquicias (Licey: `686`, Escogido: `687`, Águilas: `685`, Gigantes: `684`, Toros: `683`, Estrellas: `682`) |
| **LBPRC** (Puerto Rico - Roberto Clemente) | `17` | `133` | Año de inicio (`2025`) | `R` (Regular), `S` (Semifinales), `F` (Final), `all` | 6 Franquicias (Caguas: `686`, Santurce: `685`, Mayagüez: `688`, Ponce: `689`, Carolina: `687`, San Juan: `4087`) |
| **LMP** (México Pacífico) | `17` | `132` | Año de inicio (`2025`) | `R` (Regular), `P` (Playoffs), `F` (Final), `all` | 10 Franquicias (Culiacán: `678`, Hermosillo: `677`, Mazatlán: `679`, Obregón: `680`, Mexicali: `673`, Los Mochis: `675`, Jalisco: `674`, Navojoa: `676`, Guasave: `5482`, Monterrey: `5483`) |
| **Serie del Caribe** (CS) | `17` | `162` | Año calendario (`2026`) | `R` (Clasificatoria), `S` (Semifinal), `F` (Final), `all` | Países miembros (VEN: `1193`, DOM: `1191`, PUR: `690`, MEX: `1192`) más invitados (PAN, CUR, JPN, NCA, COL) |
| **WBC** (World Baseball Classic) | `51` | `160` (WBC), `159` (WBCQ) | Año del torneo (`2023`, `2026`) | `R` (Grupos), `D` (Cuartos), `L` (Semis), `F` (Final) | 20 Selecciones mundiales (DOM: `805`, VEN: `944`, PUR: `897`, USA: `940`, JPN: `843`, MEX: `867`, CUB: `798`, etc.) |
| **AFL** (Arizona Fall League) | `17` | `119` | Año calendario (`2025`) | `R` (Regular), `F` (Championship) | 6 Equipos de prospectos élite (`SCO: 544`, `GDD: 454`, `PEJ: 490`, `MSS: 555`, `SUR: 542`, `SRR: 527`) |
| **ABL** (Australian Baseball League) | `17` | `595` | Año de inicio (`2025`) | `R` (Regular), `P` (Playoffs), `F` (Championship) | 6 Franquicias oficiales (Adelaide: `4064`, Brisbane: `4065`, Canberra: `4066`, Melbourne: `4067`, Perth: `4068`, Sydney: `4069`) |
| **DSL** (Dominican Summer League - Rookie) | `16` | `130` | Año calendario (`2025`) | `R` (Regular), `P` (Playoffs), `F` (Final) | 51 Academias de novatos y prospectos internacionales MLB en República Dominicana |
| **FCL** (Florida Complex League - Rookie) | `16` | `124` | Año calendario (`2025`) | `R` (Regular), `P` (Playoffs), `F` (Final) | 15 Complejos de novatos MLB en Florida (Statcast activo en sedes de Spring Training) |
| **ACL** (Arizona Complex League - Rookie) | `16` | `121` | Año calendario (`2025`) | `R` (Regular), `P` (Playoffs), `F` (Final) | 15 Complejos de novatos MLB en Arizona (Cactus League) |
| **Triple-A** (MiLB) | `11` | `112` (IL), `113` (PCL) | Año calendario (`2025`) | `R` (Regular), `P` (Playoffs), `F` (Final) | 30 Filiales Triple-A (Telemetría Statcast completa en parques equipados con Hawk-Eye) |
| **Double-A** (MiLB) | `12` | `116` (Eastern), `115` (Southern), `109` (Texas) | Año calendario (`2025`) | `R` (Regular), `P` (Playoffs) | 30 Filiales Doble-A (Seguimiento clave de prospectos en desarrollo para el Caribe) |
| **High-A** (Clase A Fuerte - MiLB) | `13` | `116` (SAL), `118` (MID), `126` (NWL) | Año calendario (`2025`) | `R` (Regular), `P` (Playoffs) | 30 Filiales Clase A Avanzada (South Atlantic, Midwest y Northwest Leagues) |
| **Single-A** (Clase A Baja - MiLB) | `14` | `122` (CAR), `123` (FSL), `110` (CAL) | Año calendario (`2025`) | `R` (Regular), `P` (Playoffs) | 30 Filiales Clase A (Statcast disponible en estadios de Spring Training de Florida FSL) |
| **NPB** (Nippon Professional Baseball - Japón) | `31` | `545` (Central), `546` (Pacific) | Año calendario (`2025`) | `R` (Regular), `P` (Climax Series), `F` (Japan Series) | 12 Franquicias (Yomiuri Giants: `241`, Hanshin Tigers: `341`, SoftBank Hawks: `242`, etc.) |
| **KBO** (Korean Baseball Organization - Corea) | `32` | `161` | Año calendario (`2025`) | `R` (Regular), `P` (Postseason), `F` (Korean Series) | 10 Franquicias (LG Twins: `2913`, Doosan Bears: `2911`, Kia Tigers: `1190`, etc.) |
| **CPBL** (Chinese Professional Baseball - Taiwán) | `51` | `552` | Año calendario (`2025`) | `R` (Regular), `P` (Playoffs), `F` (Taiwan Series) | 6 Franquicias / Selección Chinese Taipei (`791`) en competiciones conjuntas |
| **LMB** (Liga Mexicana de Béisbol - Verano) | `17` | `125` | Año calendario (`2025`) | `R` (Regular), `P` (Playoffs / Zonas), `F` (Serie del Rey) | 20 Franquicias en 2 divisiones (Norte y Sur) |
| **MLB** (Grandes Ligas) | `1` | `103` (AL), `104` (NL) | Año calendario (`2025`) | `S` (Spring), `R` (Regular), `D` (DS), `L` (CS), `W` (World Series) | 30 Franquicias de Grandes Ligas (Statcast Hawk-Eye completo) |

---

## 4. Arquitectura de las 9 Vistas Sabermétricas

```mermaid
flowchart TD
    API[MLB Stats API / Supabase] --> CACHE[Next.js Server Cache 5m/1h]
    CACHE --> ROOTS[App Router 9 Vistas]

    ROOTS --> V1["/ Centro de Mando (Live Scoreboard, Series)"]
    ROOTS --> V2["/standings (Posiciones, ELO, Monte Carlo 5k)"]
    ROOTS --> V3["/individuales (Líderes Bateo, Pitcheo, Fildeo)"]
    ROOTS --> V4["/matchup (Matchup 360 Radar 8 Ejes H2H)"]
    ROOTS --> V5["/colectivas (Stats Colectivas 8 Equipos)"]
    ROOTS --> V6["/wpa (Win Expectancy & Tango RE24)"]
    ROOTS --> V7["/situacional (Splits RISP & LOB Tracker)"]
    ROOTS --> V8["/spray-charts (Spray BIS & Strike Zone 3x3)"]
    ROOTS --> V9["/pitching (Pitching Summary & Canvas Nestico 2400x2400)"]

    V9 --> EXPORT["Exportación Tarjeta HD PNG (300 DPI)"]
```

---

## 5. El Generador Canvas de Thomas Nestico (@TJStats)

La joya visual de la plataforma es la tarjeta cuadrada **2400x2400 px a 300 DPI** sobre fondo blanco pulcro, modelada sobre la cuadrícula `GridSpec 20x20` de Matplotlib:

1. **Cabecera (`y: 48 a 380 px`)**:
   - Foto rectangular oficial de MLB (`310x340 px`) con marco delgado y avatar centrado.
   - Nombre en tipografía pesada Inter/Geist (`font: 900 68px`).
   - Bio física completa centrada con **Rol Destacado**: `RHP • Rol: Abridor • Edad: 31 • 6' 3" / 180 lbs`.
   - Subtítulos: Liga, equipo, rival, fecha, decisión y temporada.
   - Logo oficial transparente de la franquicia (`radio 72 px`) a la derecha.
2. **Tabla Superior de Métricas (`y: 415 a 565 px`)**:
   - Modo Temporada (9 columnas): `IP | JUEGOS | WHIP | ERA | SO (K) | BB | PITCHES | CSW% | Whiff%`.
   - Modo Salida Individual (8 columnas): `IP | H | R | ER | BB | SO | PITCHES | CSW%`.
   - Encabezados en azul marino `#0F172A` con texto dorado `#FDB827`. Valores en blanco con números en `#070B19`.
3. **Tríptico Gráfico Central (`y: 660 a 1350 px`)**:
   - **Modo Temporada**:
     - *Plot 1*: Barras apiladas Bolas (dorado) + Strikes (azul marino) con conteo total flotante sobre cada juego.
     - *Plot 2*: Línea de Whiff% con marcadores circulares y línea discontinua del promedio de temporada.
     - *Plot 3*: Línea de CSW% con marcadores cuadrados, línea discontinua roja de élite al 30% y promedio.
   - **Modo Individual**:
     - *Plot 1*: Carga por Entrada (Strikes en base + Bolas encima).
     - *Plot 2*: Índice de Apalancamiento (Leverage Index Tango RE24) con cota promedio 1.0.
     - *Plot 3*: Platoon Splits en tasas porcentuales (LHB vs RHB).
4. **Tabla Inferior del Historial (`y: 1440 a 2060 px`)**:
   - **10 Salidas Completas** (`sortedDesc.slice(0, 10)`).
   - 12 columnas ponderadas para legibilidad impecable:
     `Fecha | Rival (ancho expandido) | Rol | Dec. | IP | H | CL | BB | K | Pitcheos (P-S) | CSW% | Whiff%`.
   - Si se descarga en modo individual, la fila de la salida activa se resalta con fondo dorado suave `#FEF3C7` y borde ámbar.
   - Rol destacado (`Abridor` en `#002D62`, `Relevista` en `#475569`).
   - Códigos de color en Decisión (`W` en verde, `L` en rojo, `SV` en naranja).
5. **Pie de Página Oficial (`y: 2240 a 2320 px`)**:
   - Izquierda: `@republicaraquista • Jorge Leonardo Loreto`.
   - Centro: `Play-by-Play Sabermétrico • Tango RE24 Leverage Index`.
   - Derecha: `Diseño inspirado en Thomas Nestico (@TJStats) • Data: MLB Stats API`.

---

## 6. Checklist de Replicación para una Nueva Liga o Franquicia

Al usar esta skill para clonar la plataforma a otra liga (ej. LIDOM, Serie del Caribe, o un nuevo club):

- [ ] **Configurar Identificadores de Liga**: Definir `sportId` y `leagueId` en el adaptador de API.
- [ ] **Registrar Franquicias y Colores**: Establecer los 8 (o 6) equipos con sus logos PNG transparentes, siglas y colores primarios/secundarios en `teams.ts`.
- [ ] **Configurar Lanzadores Destacados**: Establecer un lanzador activo con apariciones en la temporada actual en la posición `[0]` de `FEATURED_PITCHERS`.
- [ ] **Copiar Plantillas Core**:
  - `templates/pitch_card_canvas_template.ts` → `src/lib/pitch-card-canvas.ts`.
  - `templates/season_data_route_template.ts` → `src/app/api/pitching/season-data/route.ts`.
  - `templates/types_template.ts` → `src/types/pitching.ts`.
- [ ] **Instalar Dependencias Clave**:
  `npm install lucide-react recharts @supabase/supabase-js tailwindcss @tailwindcss/postcss`
- [ ] **Verificar Fallback de Temporadas**: Probar con un lanzador sin salidas en la temporada actual y comprobar que retorne la última temporada activa con HTTP 200.
- [ ] **Verificar Descarga Canvas**: Comprobar que el archivo PNG descargado sea exactamente de 2400x2400 px, contenga los 10 juegos y muestre las etiquetas porcentuales sin ceros.

---

## 7. Documentación y Plantillas de Referencia

- [**Blueprint de Arquitectura Next.js 16**](./references/architecture_blueprint.md): Guía de estructura, App Router, layouts y caching.
- [**Especificación del Motor Canvas Nestico 2400x2400**](./references/nestico_card_engine.md): Fórmulas milimétricas de renderizado de la tarjeta gráfica.
- [**Adaptadores de MLB Stats API**](./references/mlb_stats_api_adapters.md): Endpoints, headers, query params y parsing defensivo.
- [**Modelos Matemáticos Sabermétricos**](./references/sabermetric_math_models.md): Tango RE24, WPA, LI, ELO, Monte Carlo y BIS hardness.
- [**Plantilla Canvas TypeScript**](./templates/pitch_card_canvas_template.ts): Código base listo para compilar.
- [**Plantilla de Ruta Season Data con Fallback**](./templates/season_data_route_template.ts): Manejo resiliente de temporadas en API routes.
- [**Plantilla de Tipos TypeScript**](./templates/types_template.ts): Interfaces completas para modelos de béisbol.
