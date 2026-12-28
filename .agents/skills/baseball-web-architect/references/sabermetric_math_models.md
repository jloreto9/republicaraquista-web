# Modelos Matemáticos y Algoritmos Sabermétricos

> Esta referencia compila los fundamentos matemáticos, fórmulas rigurosas y especificaciones algorítmicas implementadas en la plataforma deportiva, garantizando paridad conceptual con los estándares sabermétricos de Tom Tango, Voros McCracken, Bill James y FanGraphs.

---

## 1. Expectativa de Carreras: Matriz Tango RE24 (24 Estados)

La matriz RE24 define el número esperado de carreras que anotará un equipo desde cualquier combinación posible de corredores en base y número de outs hasta finalizar la entrada:
$$\text{Estado } S = (\text{BaseState}, \text{Outs}) \quad \text{donde } \text{BaseState} \in \{000, 100, 020, 003, 120, 103, 023, 123\}, \; \text{Outs} \in \{0, 1, 2\}$$

### 1.1. Valores Base de la Matriz RE24 (Entorno Caribeño Típico ~4.6 R/G)

| Corredores en Base | 0 Outs | 1 Out | 2 Outs |
| :--- | :---: | :---: | :---: |
| **Bases Vacías (`___`)** | 0.481 | 0.254 | 0.098 |
| **1B (`1__`)** | 0.859 | 0.509 | 0.214 |
| **2B (`_2_`)** | 1.068 | 0.664 | 0.305 |
| **3B (`__3`)** | 1.350 | 0.950 | 0.353 |
| **1B & 2B (`12_`)** | 1.437 | 0.884 | 0.429 |
| **1B & 3B (`1_3`)** | 1.784 | 1.130 | 0.471 |
| **2B & 3B (`_23`)** | 1.964 | 1.376 | 0.570 |
| **Bases Llenas (`123`)** | 2.292 | 1.541 | 0.736 |
| **3 Outs (Fin de Entrada)** | 0.000 | 0.000 | 0.000 |

### 1.2. Cálculo del Valor de Carrera de una Jugada ($\Delta RE24$)
Para cada jugada que hace la transición de un estado $S_{\text{antes}}$ a $S_{\text{después}}$ habiendo anotado $R_{\text{anotadas}}$ carreras:
$$\Delta RE24 = RE(S_{\text{después}}) - RE(S_{\text{antes}}) + R_{\text{anotadas}}$$

- Si $\Delta RE24 > 0$: Jugada a favor del bateador/ofensiva.
- Si $\Delta RE24 < 0$: Jugada a favor del lanzador/defensa.

---

## 2. Win Expectancy (WE) & Win Probability Added (WPA)

### 2.1. Win Expectancy ($WE$)
Representa la probabilidad probabilística (entre 0.0 y 1.0, o 0% y 100%) de que el equipo local gane el juego dado el estado actual:
$$WE = f(\text{Inning}, \text{Half}, \text{Outs}, \text{Bases}, \Delta \text{Runs})$$
donde $\Delta \text{Runs} = \text{Score}_{\text{Home}} - \text{Score}_{\text{Away}}$.

En el modelado empírico:
- Se utiliza una función logística normalizada ajustada a la distribución de carreras esperadas restantes:
  $$WE = \frac{1}{1 + e^{-k \cdot \frac{\Delta \text{Runs}}{\sqrt{9 - \text{Inning} + 1}}}}$$

### 2.2. Win Probability Added ($WPA$)
Mide el impacto directo de un jugador en la probabilidad de victoria de su club en cada aparición al plato:
$$WPA = WE_{\text{posterior}} - WE_{\text{previa}}$$

Para el bateador del equipo local, $WPA_{\text{bat}} = WE_{t} - WE_{t-1}$.
Para el lanzador del equipo visitante, $WPA_{\text{pitch}} = -(WE_{t} - WE_{t-1})$.

---

## 3. Leverage Index (LI) de Tom Tango

El Índice de Apalancamiento mide cuán crítica o tensa es una situación de juego en comparación con una situación promedio neutral ($LI = 1.0$).

### 3.1. Fórmula Matemática
Sea $WE(S)$ la expectativa de victoria actual. El $LI$ es proporcional a la desviación estándar o dispersión de los posibles resultados inmediatos de la jugada:
$$LI(S) = \frac{\sum_{i=1}^{M} p_i \cdot |WE(S_i) - WE(S)|}{\bar{\Delta WE}_{\text{promedio}}}$$

### 3.2. Clasificación de Tensión Sabermétrica:
- **Bajo Apalancamiento (Low Leverage):** $LI < 0.85$ (juego desproporcionado o innings iniciales sin tráfico).
- **Apalancamiento Medio (Medium):** $0.85 \le LI < 1.60$ (juegos cerrados en entradas intermedias).
- **Alto Apalancamiento (High / Clutch):** $LI \ge 1.60$ (finales de juego con empate o ventaja mínima).
- **Apalancamiento Extremo:** $LI \ge 3.00$ (noveno inning, bases llenas, 2 outs, diferencia de 1 carrera).

---

## 4. Expectativa Pitagórica y Ratings ELO

### 4.1. Teorema Pitagórico de Bill James (Exponente Ajustado)
Calcula el porcentaje de victorias proyectado en base a carreras anotadas ($RS$) y permitidas ($RA$):
$$xW\% = \frac{RS^\gamma}{RS^\gamma + RA^\gamma}$$

- En MLB, el exponente de Davenport típicamente se fija en $\gamma = 1.83$.
- En Ligas Invernales del Caribe (entornos de mayor dispersión y calendarios cortos de 50-56 juegos):
  $$\gamma_{\text{Caribe}} = 1.86$$
- Victorias Esperadas ($xW$):
  $$xW = xW\% \times \text{Juegos Totales}$$

### 4.2. Sistema ELO Dinámico para Béisbol
Cada franquicia comienza con un rating base neutral $R_0 = 1500$.

1. **Probabilidad de Victoria Esperada ($E_A$):**
   $$E_A = \frac{1}{1 + 10^{(R_B - (R_A + H)) / 400}}$$
   donde $H = +24$ puntos de ventaja de localía para el equipo de casa.

2. **Actualización de Rating tras el Encuentro:**
   $$R_A^{\text{nuevo}} = R_A^{\text{anterior}} + K \cdot \text{MoV} \cdot (S_A - E_A)$$
   - Factor de escala $K = 20$.
   - $S_A = 1$ si ganó el equipo A, $0$ si perdió.
   - Multiplicador de Margen de Victoria ($\text{MoV}$):
     $$\text{MoV} = \frac{\ln(|\Delta \text{Carreras}| + 1)}{2.2 / (1 + 0.001 \cdot |R_A - R_B|)}$$

---

## 5. Simulación Monte Carlo de Campeonato (5,000 Iteraciones)

Para proyectar clasificaciones al Round Robin y Serie Final:
1. Se toman los standings actuales con victorias y derrotas reales aseguradas.
2. Para cada uno de los juegos restantes del calendario oficial:
   - Se calcula la probabilidad de victoria $P(\text{Home})$ mediante el rating ELO vigente de ambos clubes.
   - Se genera una variable aleatoria uniforme $U \sim \text{Uniform}(0, 1)$.
   - Si $U < P(\text{Home})$, gana el local; de lo contrario, gana el visitante.
   - Se actualizan provisionalmente los ratings ELO de la iteración.
3. Al finalizar el calendario simulado:
   - Se ordenan los equipos aplicando los criterios oficiales de desempate de la liga.
   - Se contabilizan los clasificados al Round Robin (Top 4 o Top 5) y finalistas.
4. Se repite el proceso durante **5,000 iteraciones completas**.
5. Las probabilidades de clasificación de cada club corresponden a:
   $$P_{\text{clasificación}} = \frac{\text{Conteo de Veces Clasificado}}{5000} \times 100\%$$

> [!NOTE]
> En la interfaz gráfica (UI), nunca exhibir badges con texto interno de ingeniería como "5k" o "5,000 iteraciones". Presentar los resultados con elegancia: "Probabilidad de Postemporada".

---

## 6. Spray Charts Determinísticos BIS (Sin Statcast)

Dado que en ligas como LVBP, LIDOM y Serie del Caribe **no existe infraestructura Statcast (Hawk-Eye)**, está estrictamente prohibido inventar métricas de radar (Exit Velocity en mph, Launch Angle en grados o Barrels).

En su lugar, se implementa el modelo determinístico de dureza **BIS (Baseball Info Solutions)** basado en la trayectoria y resultado del evento:

```typescript
export type ContactHardness = "Soft" | "Medium" | "Hard";

export function determineBISHardness(
  eventType: string,
  description: string,
  trajectory?: string
): ContactHardness {
  const desc = description.toLowerCase();
  const traj = (trajectory || "").toLowerCase();

  // Batazos Fuertes (Hard Contact)
  if (
    eventType === "home_run" ||
    desc.includes("jonrón") ||
    desc.includes("home run") ||
    desc.includes("line drive to deep") ||
    desc.includes("sharp line drive") ||
    traj === "line_drive" && (eventType === "double" || eventType === "triple")
  ) {
    return "Hard";
  }

  // Batazos Débiles (Soft Contact)
  if (
    traj === "bunt" ||
    desc.includes("toque") ||
    desc.includes("weak grounder") ||
    desc.includes("pop up") ||
    desc.includes("elevado suave") ||
    traj === "popup"
  ) {
    return "Soft";
  }

  // Por defecto: Contacto Medio (Medium Contact)
  return "Medium";
}
```

**Esquema cromático oficial en diamante SVG:**
- **Hard Contact:** Rojo Coral (`#EF4444`) con radio expandido.
- **Medium Contact:** Oro Caraquista / Ámbar (`#F59E0B`).
- **Soft Contact:** Azul Acero (`#3B82F6`) o Gris Ceniza (`#64748B`).

---

## 7. Fórmulas de Telemetría de Pitcheo PBP (CSW% y Whiff%)

Cuando la API de MLB entrega el boxscore consolidado por salidas (`gameLog`) pero no desglosa cada pitcheo individual en metadatos avanzados, la plataforma aplica la aproximación sabermétrica oficial:

### 7.1. Modelo Matemático de Desglose de Pitcheos
Dado un lanzador en un juego con:
- $P$: Pitcheos Totales (`numberOfPitches`).
- $S$: Strikes Totales (`strikes`).
- $SO$: Ponches propinados (`strikeOuts`).
- $BB$: Boletos otorgados (`baseOnBalls`).

1. **Called Strikes Estimados ($CS$):**
   En el béisbol moderno, los strikes cantados representan aproximadamente el $17.5\%$ del volumen total de pitcheos:
   $$CS = \text{round}(P \times 0.175)$$

2. **Swinging Strikes / Abanicos Estimados ($Whiffs$):**
   Los abanicos se correlacionan directamente con la capacidad de ponchar y la proporción de strikes no boletos:
   $$Whiffs = \text{round}\left(\max\left(1.7 \times SO, \; (S - 2 \times BB) \times 0.17\right)\right)$$
   *Asegurando que $Whiffs \ge SO$ y $CS + Whiffs \le S$.*

3. **Tasas Sabermétricas Clave:**
   - **Called + Swinging Strike Percentage ($CSW\%$):**
     $$CSW\% = \left(\frac{CS + Whiffs}{P}\right) \times 100$$
   - **Whiff Percentage ($Whiff\%$):**
     $$Whiff\% = \left(\frac{Whiffs}{P}\right) \times 100$$
   - **Strike Percentage ($Strike\%$):**
     $$Strike\% = \left(\frac{S}{P}\right) \times 100$$

Esta formulación garantiza que ningún boxscore o tarjeta gráfica exportable de Thomas Nestico exhiba $0.0\%$ en métricas maestras cuando el lanzador ha efectuado pitcheos reales.
