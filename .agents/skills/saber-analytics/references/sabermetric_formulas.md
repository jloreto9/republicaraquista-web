# Compendio Enciclopédico de Sabermetría y Modelado Estadístico

> **Referencia Maestra de Analítica Avanzada de Béisbol (LVBP, LIDOM, MLB)**  
> Basado en la librería oficial de **FanGraphs**, **Baseball Savant (Statcast)**, **Baseball-Reference**, **The Book (Tom Tango)** y literatura sabermétrica de vanguardia.

---

## Tabla de Contenidos

1. [Métricas Ofensivas y de Bateo (Offense & Hitting)](#1-métricas-ofensivas-y-de-bateo)
2. [Corrido de Bases y Valor de Baserunning (BsR)](#2-corrido-de-bases-y-baserunning)
3. [Métricas de Pitcheo y Modelos DIPS (Pitching Analytics)](#3-métricas-de-pitcheo)
4. [Tipo de Contacto, Calidad de Bateo y Statcast](#4-tipo-de-contacto-y-statcast)
5. [Disciplina en el Plato y Pitch Tracking (PITCHf/x)](#5-disciplina-en-el-plato)
6. [Fildeo, Defensa y Posicionamiento (Fielding & Defensive Runs)](#6-fildeo-y-defensa)
7. [Probabilidad de Victoria, Contexto y Clutchness (WPA, RE24 & LI)](#7-probabilidad-de-victoria-y-contexto)
8. [Valor Global, WAR y Ajustes de Entorno (WAR, Park Factors & Pythagenpat)](#8-valor-global-y-war)

---

## 1. Métricas Ofensivas y de Bateo

### 1.1. Estadísticas Básicas y de Conteo
* **$PA$ (Plate Appearances - Apariciones al Plato)**: $PA = AB + BB + HBP + SF + SH$
* **$AB$ (At-Bats - Turnos Oficiales al Bate)**: Turnos concluidos que no resultaron en base por bolas, golpeado, sacrificio o interferencia.
* **$H$ (Hits - Imparables)**: $H = 1B + 2B + 3B + HR$
* **$TB$ (Total Bases - Bases Totales)**: $TB = 1B + 2 \cdot 2B + 3 \cdot 3B + 4 \cdot HR$
* **$BB$ (Bases on Balls - Boletos)**: Incluye boletos no intencionales ($uBB$) y boletos intencionales ($IBB$).
* **$SO / K$ (Strikeouts - Ponches)**: Turnos finalizados por 3 strikes.
* **$HBP$ (Hit By Pitch - Golpeado)**, **$SF$ (Sacrifice Fly - Elevado de Sacrificio)**, **$SH$ (Sacrifice Hit - Toque de Sacrificio)**.
* **$GIDP / GDP$ (Ground Into Double Play)**: Rodados que provocan doble matanza.

---

### 1.2. Promedios Tradicionales y Tasas Disciplinarias

#### Batting Average (Promedio de Bateo - $AVG$)
$$\text{AVG} = \frac{H}{AB}$$

#### On-Base Percentage (Porcentaje de Embasado - $OBP$)
$$\text{OBP} = \frac{H + BB + HBP}{AB + BB + HBP + SF}$$
*Nota:* Los toques de sacrificio ($SH$) no se incluyen en el denominador oficial.

#### Slugging Percentage (Porcentaje de Slugging - $SLG$)
$$\text{SLG} = \frac{TB}{AB} = \frac{1B + 2\cdot 2B + 3\cdot 3B + 4\cdot HR}{AB}$$

#### On-Base Plus Slugging ($OPS$)
$$\text{OPS} = \text{OBP} + \text{SLG}$$

#### Isolated Power (Poder Aislado - $ISO$)
Mide la capacidad de conectar extrabases por turno al bate:
$$\text{ISO} = \text{SLG} - \text{AVG} = \frac{2B + 2\cdot 3B + 3\cdot HR}{AB}$$
*Escala:* Excelente $\ge .200$, Promedio $\approx .145$, Débil $\le .100$.

#### Batting Average on Balls in Play ($BABIP$)
Porcentaje de pelotas puestas en juego (excluyendo jonrones) que caen de hit:
$$\text{BABIP} = \frac{H - HR}{AB - K - HR + SF}$$
*Escala:* Promedio histórico MLB/LVBP $\approx .300$. Desviaciones sostenidas indican calidad de contacto, velocidad de piernas o regresión a la media.

#### Ratios de Disciplina y Control de Zona
$$\text{BB\%} = \frac{BB}{PA} \quad (\text{Promedio: } 8.5\%)$$
$$\text{K\%} = \frac{SO}{PA} \quad (\text{Promedio: } 22.0\%)$$
$$\text{BB/K} = \frac{BB}{SO} \quad (\text{Excelente: } \ge 0.70)$$

---

### 1.3. Métricas Ponderadas y Valor de Carreras (Linear Weights)

#### Weighted On-Base Average ($wOBA$)
Métrica ofensiva de referencia que asigna a cada evento su valor exacto en carreras empíricas:
$$\text{wOBA} = \frac{w_{\text{BB}}\cdot uBB + w_{\text{HBP}}\cdot HBP + w_{\text{1B}}\cdot 1B + w_{\text{2B}}\cdot 2B + w_{\text{3B}}\cdot 3B + w_{\text{HR}}\cdot HR}{AB + BB - IBB + SF + HBP}$$

*Constantes Típicas por Entorno:*
| Coeficiente | MLB Típico | Ligas Invernales (LVBP/LIDOM) |
|---|:---:|:---:|
| $w_{\text{BB}}$ | 0.690 | 0.692 |
| $w_{\text{HBP}}$ | 0.720 | 0.722 |
| $w_{\text{1B}}$ | 0.880 | 0.885 |
| $w_{\text{2B}}$ | 1.240 | 1.255 |
| $w_{\text{3B}}$ | 1.560 | 1.580 |
| $w_{\text{HR}}$ | 2.070 | 2.040 |
| $wOBA\text{ Scale}$ | 1.15 – 1.25 | 1.18 – 1.22 |

*Escala:* Élite $\ge .400$, Excelente $.370$, Promedio $.320$, Pobre $\le .290$.

#### Weighted Runs Above Average ($wRAA$)
Carreras generadas por el bateador por encima del promedio de la liga:
$$\text{wRAA} = \left( \frac{\text{wOBA} - \text{wOBA}_{\text{Liga}}}{\text{wOBA Scale}} \right) \times PA$$

#### Weighted Runs Created ($wRC$)
$$\text{wRC} = \left( \frac{\text{wOBA} - \text{wOBA}_{\text{Liga}}}{\text{wOBA Scale}} + \frac{R_{\text{Liga}}}{PA_{\text{Liga}}} \right) \times PA$$

#### Weighted Runs Created Plus ($wRC+$)
Normaliza la producción ofensiva ajustando por el factor de parque ($PF$) y el promedio de la liga. **100 es el promedio exacto de la liga**:
$$\text{wRC+} = 100 \times \left( \frac{\frac{\text{wRAA}}{PA} + \frac{R_{\text{Liga}}}{PA_{\text{Liga}}}}{\frac{R_{\text{Liga}}}{PA_{\text{Liga}}}} \times \frac{1}{PF} \right)$$
*Interpretación:* Un $wRC+ = 145$ indica que el bateador produjo $45\%$ más carreras que el promedio de la liga en igualdad de condiciones de parque.

#### Base Runs ($BsR / BSR$ de David Smyth)
Modelo no lineal fundamental que reproduce la dinámica estocástica de anotación de carreras:
$$\text{Base Runs} = \frac{A \cdot B}{B + C} + D$$
Donde:
* **$A$ (Corredores en Base)**: $A = H + BB + HBP - HR - 0.5 \cdot IBB$
* **$B$ (Avance de Corredores)**: $B = 0.78 \cdot 1B + 1.15 \cdot 2B + 1.80 \cdot 3B + 2.05 \cdot HR + 0.04 \cdot (BB - IBB + HBP) + 0.24 \cdot SB - 0.48 \cdot CS$
* **$C$ (Outs)**: $C = 3 \cdot (PA - H - BB - HBP)$
* **$D$ (Carreras Seguras)**: $D = HR$

#### Runs Created ($RC$ de Bill James)
* **Versión Básica**: $RC = \frac{(H + BB) \cdot TB}{AB + BB}$
* **Versión Técnica (24 Factores)**: $RC = \frac{(H + BB - CS + HBP - GIDP) \cdot (TB + 0.26(BB - IBB + HBP) + 0.52(SH + SF + SB))}{AB + BB + HBP + SH + SF}$

---

## 2. Corrido de Bases y Baserunning

### 2.1. Base Running Runs Above Average ($BsR$)
Suma integral del valor en carreras aportado en las almohadillas:
$$\text{BsR} = \text{wSB} + \text{UBR} + \text{wGDP}$$

### 2.2. Weighted Stolen Bases ($wSB$)
Carreras generadas a través del intento de robo de bases respecto al promedio:
$$\text{wSB} = SB \cdot \text{runSB} + CS \cdot \text{runCS} - \text{lgwSB} \cdot (1B + BB + HBP - IBB)$$
*Valores empíricos típicos:* $\text{runSB} \approx +0.20$ carreras, $\text{runCS} \approx -0.42$ carreras.  
*Punto de equilibrio:* Un corredor debe tener éxito al menos en el **$67.7\% - 70\%$** de sus intentos para que el robo sea rentable en términos netos de carreras.

### 2.3. Ultimate Base Running ($UBR$)
Cuantifica las carreras salvadas o ganadas en jugadas no atribuibles a robos:
* Avance de 1ra a 3ra en un sencillo.
* Avance de 1ra al plato en un doblete.
* Avance de 2da al plato en un sencillo.
* Toma de base extra en elevados de out (*tag-up*).
* Prevención de outs en las bases al correr agresivo.

### 2.4. Weighted Ground Into Double Play ($wGDP$)
Evalúa la habilidad del bateador de evitar rodados para doble matanza en situaciones con corredor en 1ra base y menos de 2 outs:
$$\text{wGDP} = \text{runGDP} \cdot \left( GDP - \frac{\text{lgGDP}}{\text{lgGDP Opportunities}} \cdot \text{GDP Opportunities} \right)$$
*Donde:* $\text{runGDP} \approx -0.47$ carreras por DP evitado/sufrido.

---

## 3. Métricas de Pitcheo

### 3.1. Estadísticas Tradicionales y de Dominio

#### Earned Run Average (Promedio de Carreras Limpias - $ERA$)
$$\text{ERA} = \frac{ER \times 9}{IP}$$

#### WHIP (Walks plus Hits per Inning Pitched)
$$\text{WHIP} = \frac{BB + H}{IP}$$

#### Left On-Base Percentage (Porcentaje de Corredores Dejados en Base - $LOB\%$)
Porcentaje real de corredores en circulación que el lanzador logra dejar varados:
$$\text{LOB\%} = \frac{H + BB + HBP - R}{H + BB + HBP - (1.4 \cdot HR)}$$
*Escala:* Promedio de liga $\approx 72\%$. Lanzadores con $LOB\% > 80\%$ suelen experimentar regresión negativa; valores $< 65\%$ sugieren mala fortuna en secuencias de hits.

#### Ratios de Ponches y Boletos
$$\text{K/9} = \frac{SO \times 9}{IP}, \quad \text{BB/9} = \frac{BB \times 9}{IP}, \quad \text{HR/9} = \frac{HR \times 9}{IP}$$
$$\text{K/BB} = \frac{SO}{BB}, \quad \text{K-BB\%} = \frac{SO - BB}{TBF}$$
*Nota:* $\text{K-BB\%}$ es uno de los indicadores predictivos más robustos y estables de dominio de un lanzador.

---

### 3.2. Métricas Independientes de Fildeo (DIPS)

#### Fielding Independent Pitching ($FIP$)
Aísla el rendimiento del lanzador evaluando exclusivamente los eventos bajo su control directo (Jonrones, Boletos, Golpeados y Ponches):
$$\text{FIP} = \frac{13 \cdot HR + 3 \cdot (BB + HBP) - 2 \cdot SO}{IP} + c_{\text{FIP}}$$
Donde la constante $c_{\text{FIP}}$ calibra el FIP para que coincida exactamente con el ERA promedio de la liga:
$$c_{\text{FIP}} = \text{lgERA} - \left( \frac{13 \cdot \text{lgHR} + 3 \cdot (\text{lgBB} + \text{lgHBP}) - 2 \cdot \text{lgSO}}{\text{lgIP}} \right) \approx 3.10 - 3.20$$

#### Expected FIP ($xFIP$)
Regula la volatilidad de los cuadrangulares sustituyendo los HR reales permitidos por la tasa esperada de cuadrangulares por elevado ($\text{lgHR/FB\%} \approx 10.5\% - 11\%$):
$$\text{xFIP} = \frac{13 \cdot (FB \cdot \text{lgHR/FB\%}) + 3 \cdot (BB + HBP) - 2 \cdot SO}{IP} + c_{\text{FIP}}$$

#### Skill-Interactive Earned Run Average ($SIERA$)
Modelo econométrico no lineal que incorpora la interacción entre ponches, boletos y la distribución de rodados, elevados y pop-ups:
$$\text{SIERA} = 6.145 - 16.986 \left(\frac{SO}{PA}\right) + 11.434 \left(\frac{BB}{PA}\right) - 1.858 \left(\frac{GB - FB - PU}{PA}\right) + 7.653 \left(\frac{SO}{PA}\right)^2 \pm \dots$$
*Ventaja:* Explica la no-linealidad de los ponches (a mayor K%, menor impacto tienen las pelotas en juego sobre el daño permitido).

#### ERA Minus ($ERA-$) y FIP Minus ($FIP-$)
Métricas indexadas donde **100 es el promedio de la liga** y **valores menores representan mejor efectividad**:
$$\text{ERA-} = 100 \times \left( \frac{\text{ERA}}{\text{lgERA}} \right) \times \frac{1}{PF}$$
$$\text{FIP-} = 100 \times \left( \frac{\text{FIP}}{\text{lgFIP}} \right) \times \frac{1}{PF}$$
*Escala:* Élite $\le 70$, Excelente $80$, Promedio $100$, Pobre $\ge 120$.

---

### 3.3. Rendimiento en el Relevo y Game Score

#### Control de Corredores Heredados
* **$IR$ (Inherited Runners)**: Corredores en base al momento en que el relevista entra al juego.
* **$IRS$ (Inherited Runners Scored)**: Corredores heredados que terminan anotando carrera.
* **$IRS\%$**: $\text{IRS\%} = \frac{IRS}{IR} \times 100 \quad (\text{Promedio de liga: } \sim 30\% - 32\%)$

#### Shutdowns ($SD$) y Meltdowns ($MD$)
* **Shutdown ($SD$)**: Aparición de relevo que incrementa la probabilidad de victoria del equipo en al menos $+0.06$ WPA ($\text{WPA} \ge +0.06$).
* **Meltdown ($MD$)**: Aparición de relevo que disminuye la probabilidad de victoria del equipo en $-0.06$ WPA o más ($\text{WPA} \le -0.06$).
* **Ratio $SD/MD$**: Excelente $\ge 3.0$, Pobre $\le 1.5$.

#### Game Score Version 2.0 ($GSv2$ de Tom Tango)
Califica la dominancia de una apertura para lanzadores abridores:
$$\text{GSv2} = 40 + 2\cdot \text{Outs} + 1\cdot SO - 2\cdot BB - 2\cdot H - 3\cdot ER - 6\cdot HR$$
*Escala:* 50 = Apertura promedio, 70 = Salida de calidad superior, $\ge 90$ = Joya de pitcheo histórica.

---

## 4. Tipo de Contacto y Statcast

### 4.1. Distribución de Contacto (Batted Ball Profile - BIS)
* **$GB\%$ (Ground Ball Rate)**: $\text{GB\%} = \frac{GB}{BIP}$ (Promedio: $\sim 44\%$).
* **$FB\%$ (Fly Ball Rate)**: $\text{FB\%} = \frac{FB}{BIP}$ (Promedio: $\sim 35\%$).
* **$LD\%$ (Line Drive Rate)**: $\text{LD\%} = \frac{LD}{BIP}$ (Promedio: $\sim 21\%$).
* **$IFFB\%$ (Infield Fly Ball Rate / Pop-up)**: $\text{IFFB\%} = \frac{IFFB}{FB}$ (Outs automáticos).
* **$HR/FB\%$**: $\text{HR/FB\%} = \frac{HR}{FB}$ (Promedio MLB: $\sim 11\% - 13\%$).
* **Dirección de Contacto**: $\text{Pull\%}$ (Hacia su banda), $\text{Cent\%}$ (Centro), $\text{Oppo\%}$ (Banda contraria).

#### Dureza de Contacto (Modelo BIS Determinístico)
* **Soft%**: Contacto suave ($\le 75\text{ mph}$ de velocidad de salida estimada).
* **Medium%**: Contacto medio ($75 - 94\text{ mph}$).
* **Hard%**: Contacto duro ($\ge 95\text{ mph}$).

---

### 4.2. Métricas Ópticas Statcast

#### Exit Velocity ($EV$) y Launch Angle ($LA$)
* **Exit Velocity ($EV$)**: Velocidad con la que sale la pelota del bate en mph.
* **Launch Angle ($LA$)**: Ángulo vertical de elevación del contacto:
  * Rodado ($GB$): $< 10^\circ$
  * Línea ($LD$): $10^\circ - 25^\circ$
  * Elevado ($FB$): $25^\circ - 50^\circ$
  * Pop-up ($PU$): $> 50^\circ$

#### Barrels (Barriles de Statcast)
Pelotas bateadas con la combinación de velocidad de salida y ángulo de lanzamiento que producen un promedio mínimo de $.500\text{ AVG}$ y $1.500\text{ SLG}$:
* Velocidad mínima: $98\text{ mph}$ con ángulo entre $26^\circ - 30^\circ$.
* Por cada mph adicional por encima de 98 mph, el rango de ángulo de elevación se expande.
* **$\text{Barrel\%}$ por PA**: $\text{Barrel\%} = \frac{\text{Barrels}}{PA}$ (Élite: $\ge 12\%$).
* **$\text{Barrel\%}$ por BBE**: $\text{Barrel\%} = \frac{\text{Barrels}}{\text{Batted Ball Events}}$ (Élite: $\ge 18\%$).

#### Hard Hit Rate (Statcast)
$$\text{Hard Hit\%} = \frac{\text{Contactos con } EV \ge 95\text{ mph}}{\text{BBE}}$$

#### Métricas Esperadas de Regresión (Expected Metrics)
Modeladas mediante algoritmos de Machine Learning sobre cientos de miles de batted balls históricos:
* **$xBA$ (Expected Batting Average)**: Probabilidad de hit asignada al EV, LA y sprint speed.
* **$xSLG$ (Expected Slugging)**: Total de bases esperadas por contacto.
* **$xwOBA$ (Expected wOBA)**: Asigna valores de carreras esperadas a las pelotas en juego más el valor lineal real de boletos, golpeados y ponches.
* **Diferenciales de Rendimiento**:
  $$\text{diff\_BA} = \text{AVG} - xBA, \quad \text{diff\_wOBA} = \text{wOBA} - xwOBA$$
  *Valores negativos:* Indican mala suerte o bajo rendimiento respecto a la calidad del contacto (candidato a *Buy-Low*).  
  *Valores positivos:* Sobre-rendimiento o fortuna en la colocación (candidato a *Sell-High*).

---

### 4.3. Modelos de Lanzamiento (Pitch Modeling)

#### Stuff+
Evalúa el potencial físico intrínseco de un lanzamiento (velocidad, movimiento horizontal, movimiento vertical inducido $IVB$, punto de soltada $release\_point$ y extensión) respecto al promedio de lanzamientos de su mismo tipo. **100 es el promedio de la liga**:
* $\text{Stuff+} \ge 120$: Repertorio élite / imbateable.
* $\text{Stuff+} \le 80$: Arsenal sin vida o velocidad por debajo de la media.

#### Location+ y Pitching+
* **Location+**: Mide la precisión del lanzador para colocar cada pitcheo en la zona óptima según el conteo y tipo de pitcheo.
* **Pitching+**: Combinación ponderada de Stuff+ y Location+ para predecir rendimiento futuro.

---

## 5. Disciplina en el Plato

### 5.1. Métricas de Zona de PITCHf/x y TrackMan

```text
               |  Outside Zone  |  Inside Zone  |
---------------+----------------+---------------+
Swings         |   O-Swing%     |   Z-Swing%    |  --> Total Swing%
No Swings      |   1 - O-Swing% |   1 - Z-Swing%|
---------------+----------------+---------------+
Contact Made   |   O-Contact%   |   Z-Contact%  |  --> Total Contact%
Whiffs / Miss  |   1 - O-Cont%  |   1 - Z-Cont% |
```

* **$\text{Zone\%}$**: $\frac{\text{Pitches en Zona}}{\text{Pitches Totales}}$ (Promedio: $\sim 48\% - 50\%$).
* **$\text{O-Swing\%}$ (Chase Rate)**: $\frac{\text{Swings Fuera de Zona}}{\text{Pitches Fuera de Zona}}$ (Promedio: $\sim 30\%$, Élite de disciplina: $< 22\%$).
* **$\text{Z-Swing\%}$**: $\frac{\text{Swings en Zona}}{\text{Pitches en Zona}}$ (Promedio: $\sim 68\%$).
* **$\text{O-Contact\%}$**: $\frac{\text{Contactos Fuera de Zona}}{\text{Swings Fuera de Zona}}$ (Promedio: $\sim 63\%$).
* **$\text{Z-Contact\%}$**: $\frac{\text{Contactos en Zona}}{\text{Swings en Zona}}$ (Promedio: $\sim 85\%$).
* **$\text{Contact\%}$**: $\frac{\text{Contactos Totales}}{\text{Swings Totales}}$ (Promedio: $\sim 78\%$).
* **$\text{SwStr\%}$ (Swinging Strike Rate)**: $\frac{\text{Strikes Abanicados}}{\text{Pitches Totales}}$ (Promedio: $\sim 11\%$, Élite de ponches: $\ge 15\%$).
* **$\text{Whiff\%}$ (Statcast)**: $\frac{\text{Strikes Abanicados}}{\text{Swings Totales}}$ (Promedio: $\sim 24\%$).
* **$\text{CSW\%}$ (Called Strikes + Whiffs)**:
  $$\text{CSW\%} = \frac{\text{Strikes Cantados} + \text{Strikes Abanicados}}{\text{Pitches Totales}}$$
  *Escala:* Élite $\ge 32\%$, Promedio $\sim 28\%$, Débil $\le 24\%$.

---

## 6. Fildeo y Defensa

### 6.1. Métricas Tradicionales
* **$\text{Fielding Percentage (FPCT)}$**: $\text{FPCT} = \frac{PO + A}{PO + A + E}$
* **$\text{Range Factor per 9 Innings (RF/9)}$**: $\text{RF/9} = \frac{(PO + A) \times 9}{Inn}$
* **$\text{Range Factor per Game (RF/G)}$**: $\text{RF/G} = \frac{PO + A}{G}$

---

### 6.2. Sistemas Avanzados de Carreras Defensivas

#### Defensive Runs Saved ($DRS$ de Baseball Info Solutions)
Calcula las carreras salvadas por encima del promedio desglosadas en componentes:
$$\text{DRS} = \text{rPM} + \text{rSZ} + \text{rARM} + \text{rGFP} + \text{rGDP} + \text{rCERA}$$
* **$\text{rPM}$ (Plus/Minus Runs)**: Alcance espacial de fildeo según coordenadas de la bola.
* **$\text{rSZ}$ (Strike Zone Framing)**: Carreras salvadas por receptores en strikes cantados.
* **$\text{rARM}$ (Outfield Arm Runs)**: Prevención de avances y outs en las bases con tiros.
* **$\text{rGFP}$ (Good Fielding Plays / Errors)**: Jugadas extraordinarias menos errores.

#### Ultimate Zone Rating ($UZR$ de Mitchel Lichtman)
Asigna responsabilidad de área al terreno de juego y compara con el fildeador promedio:
$$\text{UZR} = \text{RngR} + \text{ARM} + \text{DPR} + \text{ErrR}$$
* **$\text{RngR}$ (Range Runs)**: Carreras salvadas por alcance en su zona.
* **$\text{ARM}$ (Outfield Arm)**: Control de avances de corredores.
* **$\text{DPR}$ (Double Play Runs)**: Eficiencia en completar doble matanzas para infielders.
* **$\text{ErrR}$ (Error Runs)**: Carreras salvadas al no cometer errores respecto a la media.
* **$\text{UZR/150}$**: UZR escalado a 150 partidos completos en la posición.

#### Outs Above Average ($OAA$) y Fielding Run Value ($FRV$) de Statcast
Basado en visión computacional y tracking de cámaras de alta frecuencia:
* Evalúa la distancia que el fildeador debe recorrer, el tiempo disponible, la dirección del desplazamiento y la cercanía al muro.
* **$\text{OAA}$**: Número neto de outs conseguidos por encima del fildeador promedio.
* **$\text{FRV}$ (Fielding Run Value)**: Convierte los $OAA$ en carreras salvadas multiplicando cada out prevenido por el valor lineal del hit evitado según la posición del campo.

#### Defensive Value de FanGraphs ($Def$)
$$\text{Def} = \text{Fielding Metric (UZR o DRS)} + \text{Positional Adjustment}$$

---

## 7. Probabilidad de Victoria y Contexto

### 7.1. Matriz Tango RE24 (Run Expectancy de 24 Estados)

La matriz define el número esperado de carreras que anotará el equipo ofensivo hasta el final de la media entrada según la ocupación de bases y la cantidad de outs:

| Ocupación de Bases | 0 Outs | 1 Out | 2 Outs |
|---|:---:|:---:|:---:|
| `---` (Bases Limpias) | 0.481 | 0.254 | 0.098 |
| `1--` (Hombre en 1B) | 0.859 | 0.509 | 0.214 |
| `-2-` (Hombre en 2B) | 1.100 | 0.664 | 0.305 |
| `--3` (Hombre en 3B) | 1.350 | 0.950 | 0.353 |
| `12-` (Hombres en 1B y 2B) | 1.437 | 0.884 | 0.429 |
| `1-3` (Hombres en 1B y 3B) | 1.790 | 1.130 | 0.478 |
| `-23` (Hombres en 2B y 3B) | 1.964 | 1.376 | 0.580 |
| `123` (Bases Llenas) | 2.292 | 1.520 | 0.736 |

#### Run Expectancy 24 ($RE24$)
Calcula el cambio en la expectativa de carreras producido por cada jugada:
$$\Delta \text{RE} = \text{RE}_{\text{post-play}} - \text{RE}_{\text{pre-play}} + R_{\text{anotadas en la jugada}}$$

---

### 7.2. Win Expectancy ($WE$) y Win Probability Added ($WPA$)
* **$\text{Win Expectancy (WE)}$**: Probabilidad de que un equipo gane el partido en un instante dado, en función de: diferencial de carreras, entrada, mitad de entrada, outs y corredores en base.
* **$\text{Win Probability Added (WPA)}$**:
  $$\text{WPA} = \text{WE}_{\text{post-play}} - \text{WE}_{\text{pre-play}}$$
* **$\text{WPA/LI}$ (Context-Neutral Wins)**: Mide el rendimiento eliminando el peso del momento de apalancamiento situacional:
  $$\text{WPA/LI} = \sum \frac{\text{WPA}_i}{\text{LI}_i}$$

---

### 7.3. Leverage Index ($LI$) y Clutchness

#### Leverage Index ($LI$)
Cuantifica la importancia o dramatismo de una situación de juego respecto al promedio de todos los momentos ($1.0 = \text{Promedio}$):
$$\text{LI} = \frac{\text{Desviación Estándar de los posibles cambios en WE en este instante}}{\text{Desviación Estándar promedio de todos los eventos de juego}}$$
* **Categorías de Presión:**
  * High Leverage ($hLI \ge 2.0$): Momento crítico / bases llenas en entradas finales.
  * Medium Leverage ($0.85 < LI < 2.0$): Situación estándar de juego.
  * Low Leverage ($LI \le 0.85$): Pizarra abierta o entradas tempranas sin corredores.

#### Clutch
Mide si un jugador produce por encima de su nivel habitual en situaciones de alta tensión:
$$\text{Clutch} = \frac{\text{WPA}}{\text{LI}} - \text{WPA/LI}$$
*Valores positivos:* El jugador eleva su producción en situaciones de alto apalancamiento.

---

## 8. Valor Global y WAR

### 8.1. Wins Above Replacement ($WAR$)

#### fWAR para Jugadores de Posición (FanGraphs)
$$\text{fWAR} = \frac{\text{Batting Runs} + \text{BsR} + \text{Fielding Runs} + \text{Positional Adj} + \text{League Adj} + \text{Replacement Runs}}{\text{Runs Per Win}}$$

#### Ajustes Posicionales por 162 Partidos ($Positional\text{ }Adj$)
* **Catcher (C)**: $+12.5$ carreras
* **Shortstop (SS)**: $+7.5$ carreras
* **Second Base (2B)**: $+2.5$ carreras
* **Third Base (3B)**: $+2.5$ carreras
* **Center Field (CF)**: $+2.5$ carreras
* **Left Field (LF)**: $-7.5$ carreras
* **Right Field (RF)**: $-7.5$ carreras
* **First Base (1B)**: $-12.5$ carreras
* **Designated Hitter (DH)**: $-17.5$ carreras

#### Conversión de Carreras a Victorias ($Runs\text{ }Per\text{ }Win$)
$$\text{RPW} \approx 9 - 10 \text{ carreras por cada victoria adicional en la tabla de posiciones}$$

#### fWAR para Lanzadores (Basado en FIP)
$$\text{fWAR}_{\text{Pitcher}} = \left( \frac{\text{lgRA9} - \text{FIP}_{\text{Park-Adjusted}}}{\text{RPW}} \times \frac{IP}{9} \right) + \text{Replacement Level Value}$$

#### rWAR / bWAR para Lanzadores (Baseball-Reference)
Utiliza las **carreras reales permitidas ($RA9$)**, ajustando por el nivel de la defensa detrás del lanzador, el factor de parque y la calidad de los bateadores rivales enfrentados.

---

### 8.2. Modelos de Expectativa Pitagórica

#### Fórmula Clásica de Bill James
$$xW\% = \frac{R^2}{R^2 + RA^2}$$

#### Pythagenpat (Fórmula Canónica de David Smyth y Tom Tango)
Ajusta el exponente de forma dinámica según el entorno anotador de la liga:
$$xW\% = \frac{R^{\gamma}}{R^{\gamma} + RA^{\gamma}}$$
Donde el exponente $\gamma$ se calcula como:
$$\gamma = \left( \frac{R + RA}{G} \right)^{0.287}$$

---

### 8.3. Modelo de Ratings ELO
Calcula la probabilidad esperada de victoria entre dos equipos $A$ y $B$:
$$E_A = \frac{1}{1 + 10^{(R_B - R_A) / 400}}$$

Actualización de ratings tras el partido:
$$R'_A = R_A + K \cdot (S_A - E_A)$$
Donde $S_A \in \{1, 0\}$ (Victoria o Derrota), y $K = 20$ o $32$ según la fase del campeonato (Ronda Regular vs Postemporada / Round Robin).
