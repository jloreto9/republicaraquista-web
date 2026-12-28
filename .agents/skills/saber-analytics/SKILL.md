---
name: saber-analytics
description: Suite Especializada de Sabermetría y Analítica Deportiva (LVBP, LIDOM, MLB) para cálculo de métricas avanzadas (wOBA, FIP, xERA, BABIP, wRC+), matrices Tango RE24 de 24 estados, Win Expectancy, Leverage Index y consumo de MLB Stats API.
---

# `saber-analytics` — Sabermetría y Analítica Deportiva

`saber-analytics` es la habilidad central para el análisis estadístico avanzado de béisbol, cubriendo la Liga Venezolana de Béisbol Profesional (LVBP), la Liga de Béisbol Profesional de la República Dominicana (LIDOM) y Major League Baseball (MLB).

---

## 1. Cuándo Invocar este Skill

Invoca `saber-analytics` cuando necesites:
- Calcular o validar métricas sabermétricas avanzadas:
  - **Bateo**: wOBA, wRAA, wRC, wRC+, BABIP, ISO, BB%, K%, Hard Hit% (BIS determinístico).
  - **Pitcheo**: FIP, xFIP, xERA, WHIP, K/9, BB/9, K/BB, HR/9, BABIP en contra.
  - **Probabilidad & Contexto**: Win Expectancy (WE), Win Probability Added (WPA), Leverage Index (LI), Matriz Tango RE24 de 24 estados, LOB Tracker (Dejados en Base al 3er out y RISP LOB).
  - **Modelado Competitivo**: Ratings ELO dinámicos (factor base 400), Expectativa Pitagórica ($xW$) y simulaciones Monte Carlo (5,000 iteraciones).
- Consultar o estructurar ingestas desde la **MLB Stats API** (`sportId=17`, `leagueId=135` para LVBP, `leagueId=131` para LIDOM, `sportId=1` para MLB).
- Validar constantes de temporada y convenciones de año (ej. temporada 2025-2026 = `season=2025`).

---

## 2. Convenciones Innegociables de Dominio

1. **Convención de Temporada Invernal**: La temporada 2025–2026 se almacena y referencia siempre como `season=2025`. No confundir con el año calendario.
2. **Constantes de Temporada**: Las constantes para el cálculo de wOBA ($\text{wBB}, \text{wHBP}, \text{w1B}, \text{w2B}, \text{w3B}, \text{wHR}$, wOBA Scale) y FIP Constant ($cFIP$) varían según el entorno y la temporada. Documentar siempre el año base de las constantes.
3. **Fórmula Oficial de OBP**:
   $$\text{OBP} = \frac{H + BB + HBP}{AB + BB + HBP + SF}$$
4. **Matriz Tango RE24**: 24 estados discretos basados en ocupación de bases (`---`, `1--`, `-2-`, `--3`, `12-`, `1-3`, `-23`, `123`) y número de outs (`0`, `1`, `2`).
5. **Idioma**: Toda la salida analítica, glosarios, etiquetas de visualización y reportes en **Español**.

---

## 3. Uso del Script CLI `calculate_metrics.py`

```bash
# Ver ayuda del motor sabermétrico
python .agents/skills/saber-analytics/scripts/calculate_metrics.py --help

# Modo demo con verificación de fórmulas
python .agents/skills/saber-analytics/scripts/calculate_metrics.py --demo

# Cálculo interactivo de wOBA y FIP
python .agents/skills/saber-analytics/scripts/calculate_metrics.py --calc-batting --ab 180 --h 60 --bb 20 --hbp 3 --sf 2 --d 12 --t 2 --hr 8
```

---

## 4. Referencias y Herramientas

- **Fórmulas Sabermétricas**: [`references/sabermetric_formulas.md`](references/sabermetric_formulas.md)
- **Guía de MLB Stats API**: [`references/mlb_stats_api_guide.md`](references/mlb_stats_api_guide.md)
- **Script Calculador Python**: [`scripts/calculate_metrics.py`](scripts/calculate_metrics.py)
