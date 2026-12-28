# Especificación del Motor Canvas HD de Thomas Nestico (@TJStats)

Este documento detalla la geometría, distribución espacial, cálculo tipográfico y protocolo de renderizado de la **Tarjeta Gráfica Oficial de Pitcheo (2400x2400 px a 300 DPI)** adaptada para ligas profesionales en HTML5 Canvas API.

---

## 1. Fundamentos de Diseño y Grilla Espacial

La tarjeta está diseñada para ser descargada y compartida en redes sociales (Twitter/X, Instagram, broadcast de TV) manteniendo legibilidad cristalina tanto en pantallas móviles como en monitores 4K.

- **Dimensiones de Salida**: 2400 x 2400 píxeles exactos (relación de aspecto 1:1 cuadrada).
- **Fondo**: Blanco pulcro `#FFFFFF` (estilo Matplotlib/Seaborn editorial).
- **Márgenes**: Izquierdo `80 px`, Derecho `80 px`.
- **Ancho Útil (`tblW`)**: `2400 - 160 = 2240 px`.
- **Eje Central (`centerX`)**: `1200 px`.

```text
┌──────────────────────────────────────────────────────────────┐ y = 0
│ Margen superior: 48 px                                       │
│ ┌─────────┐  Nombre del Lanzador (68px font)    ┌─────────┐ │ y = 48 a 380
│ │ Headshot│  Bio Física con Rol Destacado       │  Logo   │ │ Cabecera
│ │ 310x340 │  Subtítulo 1 (Dorado bold)          │  Club   │ │
│ └─────────┘  Subtítulo 2 (Gris cursiva)         └─────────┘ │
│──────────────────────────────────────────────────────────────│
│ Tabla Superior de Métricas (8 o 9 cols, Fondo Navy/Blanco)   │ y = 415 a 565
│──────────────────────────────────────────────────────────────│
│ [ Tríptico Gráfico: 3 Subplots de 680x680 px, Gap 100 px ]   │ y = 660 a 1350
│  Plot 1: Carga / Strikes   Plot 2: Whiff%    Plot 3: CSW%   │
│──────────────────────────────────────────────────────────────│
│ Título: HISTORIAL DE SALIDAS (ÚLTIMOS 10 JUEGOS) • RE24 CARGA│ y = 1420
│ Tabla Inferior de 10 Salidas (12 Columnas Ponderadas, 46px/f) │ y = 1440 a 1950
│──────────────────────────────────────────────────────────────│
│ Footer Oficial de 2 Líneas (Atribuciones e Identidad)        │ y = 2240 a 2320
└──────────────────────────────────────────────────────────────┘ y = 2400
```

---

## 2. Geometría y Zonas de Renderizado

### Zona 1: Cabecera (`y: 48` a `380 px`)
1. **Headshot MLB Rectangular (`x: 80, y: 48, w: 310, h: 340`)**:
   - Carga con `crossOrigin = "anonymous"`.
   - Si la foto falla o tarda, dibujar marco con fondo slate suave `#F1F5F9` y borde `#CBD5E1`.
   - La imagen se escala manteniendo aspect-ratio (`object-fit: cover` centrado).
2. **Textos Biográficos Centrados (`x: 1200 px`)**:
   - **Nombre**: `font: 900 68px Inter`, color `#070B19`, `y = 115`.
   - **Bio Física con Rol Destacado**:
     - *Modo Temporada*: `${throws}HP • Edad: ${age} • ${height} / ${weight} lbs`, `y = 175`, `font: bold 25px Inter`, color `#475569`.
     - *Modo Salida Individual*: `${throws}HP • Rol: ${roleLabel} • Edad: ${age} • ${height} / ${weight} lbs`.
   - **Subtítulo 1 (Liga, Franquicia, Rival)**: `font: bold 29px Inter`, color dorado `#D97706`, `y = 248`.
   - **Subtítulo 2 (Fecha, Fase, Temporada)**: `font: italic 23px Inter`, color gris `#64748B`, `y = 312`.
3. **Escudo Oficial de Franquicia (`x: 2170, y: 160`)**:
   - Avatar circular de `radio = 72 px`.
   - Texto inferior: `REPUBLICA CARAQUISTA` (o nombre de la plataforma) en `bold 16px Inter`, color `#C27803`.

---

### Zona 2: Tabla Superior de Métricas (`y: 415` a `565 px`)
- **Altura Total**: `headerH (65 px) + valH (78 px) = 143 px`.
- **Modo Temporada (9 Columnas)**:
  `["IP", "JUEGOS", "WHIP", "ERA", "SO (K)", "BB", "PITCHES", "CSW%", "Whiff%"]`
- **Modo Salida Individual (8 Columnas)**:
  `["IP", "H", "R", "ER", "BB", "SO", "PITCHES", "CSW%"]`
- **Estilos**:
  - Encabezado: Fondo `#0F172A`, texto `#FDB827` en `bold 23px Inter`.
  - Celdas de valores: Fondo `#FFFFFF`, texto `#070B19` en `bold 33px Inter`.
  - Divisores verticales y horizontales: `#CCCCCC` con grosor `1.5 px`.

---

### Zona 3: Tríptico Gráfico Central (`y: 660` a `1350 px`)
Tres subplots adyacentes de `panelW = 680 px` y `panelH = 680 px`, con espaciado horizontal `gap = 100 px`:
- `Plot 1`: `x = 80`
- `Plot 2`: `x = 80 + 680 + 100 = 860`
- `Plot 3`: `x = 80 + (680 + 100) * 2 = 1640`

#### Modo Temporada (Los Últimos 10 Juegos Cronológicos):
1. **Plot 1: Bolas y Strikes por Salida**:
   - Barras apiladas: Base de Strikes en azul marino `#002D62`, superior de Bolas en dorado `#FDB827`.
   - Conteo total de pitcheos impreso encima de cada barra apilada en negrita (`#070B19`).
   - Eje X: Fechas de las salidas `MM/DD` rotadas a 45 grados.
   - Eje Y: Conteo de pitcheos con marcas punteadas cada 20 pitcheos.
2. **Plot 2: Whiff% por Salida**:
   - Línea azul `#2563EB` con grosor `3 px` y marcadores circulares (`r = 6 px`).
   - Etiquetas numéricas flotantes en cada punto: `${whiff.toFixed(1)}%`.
   - Línea horizontal gris discontinua indicando el promedio de la temporada (`Prom (X.X%)`).
3. **Plot 3: CSW% por Salida**:
   - Línea verde `#059669` con grosor `3 px` y marcadores cuadrados (`8x8 px`).
   - Etiquetas numéricas flotantes: `${csw.toFixed(1)}%`.
   - **Línea Roja Discontinua Élite al 30.0%** (`#DC2626`, `lineWidth: 1.8`, `dash: [3, 3]`).
   - Línea gris discontinua con el promedio de la temporada.

---

### Zona 4: Historial de Salidas del Período (`y: 1440` a `1950 px`)
Muestra la tabla completa de los **últimos 10 juegos** del lanzador:
- **Título de Sección (`y = 1422 px`)**:
  `HISTORIAL DE SALIDAS (ÚLTIMOS 10 JUEGOS) • RENDIMIENTO Y CARGA SABERMÉTRICA` en `bold 24px Inter`.
- **Estructura de Columnas Ponderadas (`totalWeight = 13.2`)**:
  | Columna | Peso | Ancho Real (`w = 2240`) | Alineación | Color / Formato |
  |---|---|---|---|---|
  | **Fecha** | `1.1` | `186 px` | Centro | `MM/DD` |
  | **Rival** | `2.3` | `390 px` | Centro | Nombre completo sin truncar |
  | **Rol** | `1.3` | `220 px` | Centro | `Abridor` (#002D62) / `Relevista` (#475569) |
  | **Dec.** | `0.8` | `135 px` | Centro | `W` (verde), `L` (rojo), `SV` (naranja) |
  | **IP** | `0.8` | `135 px` | Centro | Monospace |
  | **H** | `0.7` | `118 px` | Centro | Monospace |
  | **CL** | `0.7` | `118 px` | Centro | Carreras Limpias (ER) |
  | **BB** | `0.7` | `118 px` | Centro | Monospace |
  | **K** | `0.7` | `118 px` | Centro | Ponches (SO) |
  | **Pitcheos** | `1.9` | `322 px` | Centro | `Tot (Str-Bol)` (ej: `80 (58-22)`) |
  | **CSW%** | `1.1` | `186 px` | Centro | Porcentaje real calculado (ej: `33.8%`) |
  | **Whiff%** | `1.1` | `186 px` | Centro | Porcentaje real calculado (ej: `16.3%`) |
- **Resaltado de Salida Activa**:
  Si la tarjeta se genera en modo de salida individual, la fila de ese juego se resalta con fondo dorado suave `#FEF3C7` y borde ámbar `#F59E0B`.

---

### Zona 5: Pie de Página Oficial (`y: 2240` a `2320 px`)
- **Izquierda**: `@republicaraquista • Jorge Leonardo Loreto` (`bold 28px Inter`).
- **Centro**: `Play-by-Play Sabermétrico • Tango RE24 Leverage Index` (`italic 23px`, color `#64748B`).
- **Derecha**: `Diseño inspirado en Thomas Nestico (@TJStats) • Data: MLB Stats API` (`bold 23px Inter`).
- **Regla Estética**: Prohibido trazar una línea negra gruesa que cruce de lado a lado; el footer se apoya sobre el espacio en blanco natural.
