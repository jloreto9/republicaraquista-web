---
trigger: always_on
description: Regla de excelencia de diseño frontend y eliminación de AI Slop (Impeccable Design System v4.8.0), orquestada centralmente por la skill maestra impeccable-master.
---

# Impeccable: Regla de Excelencia de Diseño Frontend y Eliminación de AI Slop

> Basado en la metodología y motor de **Impeccable v4.8.0** (Paul Bakaus).
> Aplica a Claude, Gemini, Cursor, Codex, Windsurf y cualquier agente que diseñe, modifique o audite interfaces de usuario en este repositorio.

---

## 1. Principio Fundamental: Artesanía Fuera de Distribución (*Out-of-Distribution Craft*)

El software frontend generado con asistencia de IA tiende a converger en un promedio insípido y homogéneo ("AI Slop"): fuentes Inter por defecto, degradados cliché de violeta a azul, tarjetas repetitivas dentro de tarjetas, sombras duras artificiales y widgets vacíos de contexto real.

En este repositorio, **todo desarrollo visual debe comportarse como si fuera dirigido por un Design Director de primer nivel**:
1. **Terminar el trabajo:** Cero placeholders (`// TODO: agregar estilos`), cero evasivas. La entrega debe ser completa, responsiva y con estados interactivos reales (hover, focus, active, disabled, loading, empty, error).
2. **Escalar la ambición al modo de la superficie:**
   - **Persuade / Experience** (Landing pages, marketing, onboardings, portafolios): Compromiso estético total, punto de vista audaz, tipografía con personalidad marcada y animaciones memorables.
   - **Operate / Read** (Dashboards financieros de Grupo Ramos, consolas analíticas de béisbol LVBP/LIDOM, settings): Ambición enfocada en precisión, ergonomía visual, jerarquía nítida, densidad informativa y respeto a los patrones funcionales establecidos.
3. **Verificación visual en lote:** Comprobar el renderizado real en múltiples viewports (móvil 390px, tablet 768px, desktop 1280px+), evaluando contraste, desbordes y ritmo vertical juntos.

---

## 2. Leyes Innegociables del Craft Floor (`reference/craft-floor.md`)

Antes de escribir o aprobar cualquier cambio visual (CSS, HTML, Tailwind, TSX, JSX, Vue, Svelte):

### 🚫 Prohibiciones Absolutas (Anti-Patterns Prohibidos)
1. **Prohibido el Kicker / Eyebrow Chip sobre títulos:** No colocar etiquetas flotantes tipo píldora arriba de los encabezados (`<span class="badge">NUEVO</span> <h1>...</h1>`). El título debe comunicar por sí mismo con peso y tamaño.
2. **Prohibido el texto en gradiente sin justificación de marca:** El énfasis se logra con jerarquía tipográfica, peso y espacio negativo, no con degradados saturados.
3. **Prohibidas las tarjetas anidadas (*cards in cards*):** Usar separación por espaciado, líneas de ritmo o contrastes sutiles de fondo.
4. **Prohibidas las sombras duras neo-brutalistas (`4px 4px 0`):** Salvo que el proyecto esté explícitamente definido como neo-brutalista en `DESIGN.md`. Las sombras deben tener desenfoque progresivo y natural.
5. **Prohibido el gris neutro sobre fondos de color:** En superficies coloreadas (ej. fondo azul oscuro o verde), el texto secundario o bordes deben ser un tinte del mismo matiz con opacidad, nunca gris desaturado (`#6b7280` sobre azul).
6. **Prohibido el uso de emojis como iconos:** Emplear librerías coherentes de SVG (Lucide, Heroicons) con grosor consistente.
7. **Prohibidas las ilustraciones en garabato / doodle SVG:** Restan rigor profesional. Usar fotografía nítida, capturas reales de producto o diagramas vectoriales limpios.
8. **Prohibida la fuente mono como mero "disfraz técnico":** `font-mono` es para código, datos tabulares y métricas, nunca para texto corrido general.

### ✅ Estándares Positivos Obligatorios
1. **Contraste accesible (WCAG AA):** Mínimo 4.5:1 para texto normal y 3:1 para texto grande o elementos gráficos clave.
2. **Superficies nativas personalizadas:** Estilar siempre `::selection`, `caret-color`, `scrollbar-color` y `:focus-visible` con la paleta de la marca.
3. **Medida tipográfica óptima:** Párrafos acotados entre **65 y 75 caracteres por línea** (`max-w-prose` o `65ch–75ch`) para evitar fatiga de lectura.
4. **Motion con easing exponencial:** Transiciones breves (150–300ms) usando curvas suaves como `cubic-bezier(0.16, 1, 0.3, 1)`.

---

## 3. Referencia Local: `impeccable-master`

Las leyes del *Craft Floor* anteriores aplican directamente en cualquier entorno (local y remoto). En entorno local de Windows, el motor extendido de `impeccable-master` (binario y scripts pesados) reside fuera de este repositorio; en **Remote Agents (Linux)** aplica directamente esta regla junto con `DESIGN.md`.
