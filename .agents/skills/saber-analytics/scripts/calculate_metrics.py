#!/usr/bin/env python3
"""
calculate_metrics.py - Motor Sabermétrico de Cálculo Rápido (saber-analytics)
Soporta métricas tradicionales y avanzadas para LVBP, LIDOM y MLB.
"""

from __future__ import annotations

import argparse
import sys
from typing import Dict, Any

# Compatibilidad UTF-8 en consolas Windows
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")


def calculate_batting_metrics(
    ab: int,
    h: int,
    doubles: int = 0,
    triples: int = 0,
    hr: int = 0,
    bb: int = 0,
    hbp: int = 0,
    sf: int = 0,
    so: int = 0,
    woba_weights: Dict[str, float] | None = None,
) -> Dict[str, Any]:
    """Calcula el paquete completo de métricas sabermétricas de bateo."""
    if woba_weights is None:
        # Pesos estándar aproximados
        woba_weights = {
            "wBB": 0.690,
            "wHBP": 0.720,
            "w1B": 0.880,
            "w2B": 1.240,
            "w3B": 1.560,
            "wHR": 2.070,
        }

    singles = max(0, h - (doubles + triples + hr))
    pa = ab + bb + hbp + sf
    tb = singles + (2 * doubles) + (3 * triples) + (4 * hr)

    avg = h / ab if ab > 0 else 0.0
    obp_denom = ab + bb + hbp + sf
    obp = (h + bb + hbp) / obp_denom if obp_denom > 0 else 0.0
    slg = tb / ab if ab > 0 else 0.0
    ops = obp + slg
    iso = slg - avg

    babip_denom = ab - so - hr + sf
    babip = (h - hr) / babip_denom if babip_denom > 0 else 0.0

    woba_num = (
        (woba_weights["wBB"] * bb)
        + (woba_weights["wHBP"] * hbp)
        + (woba_weights["w1B"] * singles)
        + (woba_weights["w2B"] * doubles)
        + (woba_weights["w3B"] * triples)
        + (woba_weights["wHR"] * hr)
    )
    woba = woba_num / pa if pa > 0 else 0.0

    return {
        "PA": pa,
        "AB": ab,
        "H": h,
        "1B": singles,
        "2B": doubles,
        "3B": triples,
        "HR": hr,
        "BB": bb,
        "SO": so,
        "TB": tb,
        "AVG": round(avg, 3),
        "OBP": round(obp, 3),
        "SLG": round(slg, 3),
        "OPS": round(ops, 3),
        "ISO": round(iso, 3),
        "BABIP": round(babip, 3),
        "wOBA": round(woba, 3),
    }


def calculate_pitching_metrics(
    ip: float,
    er: int,
    h: int,
    bb: int,
    so: int,
    hr: int,
    hbp: int = 0,
    cfip: float = 3.15,
) -> Dict[str, Any]:
    """Calcula métricas clave de pitcheo."""
    era = (er * 9.0) / ip if ip > 0 else 0.0
    whip = (bb + h) / ip if ip > 0 else 0.0
    fip = ((13.0 * hr) + (3.0 * (bb + hbp)) - (2.0 * so)) / ip + cfip if ip > 0 else 0.0
    k9 = (so * 9.0) / ip if ip > 0 else 0.0
    bb9 = (bb * 9.0) / ip if ip > 0 else 0.0
    k_bb = so / bb if bb > 0 else float("inf")

    return {
        "IP": ip,
        "ER": er,
        "H": h,
        "BB": bb,
        "SO": so,
        "HR": hr,
        "ERA": round(era, 2),
        "WHIP": round(whip, 2),
        "FIP": round(fip, 2),
        "K/9": round(k9, 2),
        "BB/9": round(bb9, 2),
        "K/BB": round(k_bb, 2) if k_bb != float("inf") else "INF",
    }


def main():
    parser = argparse.ArgumentParser(description="Motor Sabermétrico (saber-analytics)")
    parser.add_argument("--demo", action="store_true", help="Ejecuta cálculos demostrativos")
    parser.add_argument("--calc-batting", action="store_true", help="Calcula métricas de bateo")
    parser.add_argument("--ab", type=int, default=100, help="At-Bats")
    parser.add_argument("--h", type=int, default=30, help="Hits")
    parser.add_argument("--d", type=int, default=5, help="Dobles")
    parser.add_argument("--t", type=int, default=1, help="Triples")
    parser.add_argument("--hr", type=int, default=4, help="Home Runs")
    parser.add_argument("--bb", type=int, default=10, help="Bases por bolas")
    parser.add_argument("--hbp", type=int, default=1, help="Golpeado por lanzamiento")
    parser.add_argument("--sf", type=int, default=2, help="Fly de sacrificio")
    parser.add_argument("--so", type=int, default=18, help="Ponches")

    args = parser.parse_args()

    if args.demo:
        print("[INFO] Ejecutando demo de métricas sabermétricas con Harold Castro (LVBP 2024-2025)...")
        batting = calculate_batting_metrics(
            ab=198, h=72, doubles=14, triples=2, hr=6, bb=18, hbp=2, sf=3, so=28
        )
        print("\n--- Métricas de Bateo ---")
        for k, v in batting.items():
            print(f"  {k:6}: {v}")

        print("\n--- Métricas de Pitcheo ---")
        pitching = calculate_pitching_metrics(
            ip=55.1, er=18, h=48, bb=14, so=52, hr=4, hbp=2
        )
        for k, v in pitching.items():
            print(f"  {k:6}: {v}")
    elif args.calc_batting:
        res = calculate_batting_metrics(
            ab=args.ab,
            h=args.h,
            doubles=args.d,
            triples=args.t,
            hr=args.hr,
            bb=args.bb,
            hbp=args.hbp,
            sf=args.sf,
            so=args.so,
        )
        print("\n--- Resultado de Bateo ---")
        for k, v in res.items():
            print(f"  {k:6}: {v}")
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
