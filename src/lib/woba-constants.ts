/**
 * Pesos lineales canónicos LVBP (temporada base 2025-2026),
 * fuente única de verdad para cálculo de wOBA y wRC+ en toda la aplicación.
 * Módulo puro y seguro para cliente (sin dependencias de Supabase ni servidor).
 */
export const LVBP_WOBA_WEIGHTS = {
  bb: 0.69,
  hbp: 0.72,
  single: 0.888,
  double: 1.271,
  triple: 1.616,
  hr: 2.101,
  scale: 1.15,
} as const;

export const DEFAULT_LVBP_BATTING_ENV = {
  lgWoba: 0.325,
  lgRunsPerPa: 0.125,
} as const;

export interface CanonicalWrcPlusParams {
  wobaRaw: number;
  lgWoba: number;
  lgRunsPerPa: number;
  parkFactor?: number;
  wobaScale?: number;
}

/**
 * Fórmula canónica de wRC+ ajustada por parque (escala FanGraphs aditiva).
 * `100` representa el promedio de la liga; `parkFactor > 1` reduce el wRC+ en parques ofensivos.
 */
export function computeCanonicalWrcPlus({
  wobaRaw,
  lgWoba,
  lgRunsPerPa,
  parkFactor = 1,
  wobaScale = LVBP_WOBA_WEIGHTS.scale,
}: CanonicalWrcPlusParams): number {
  if (!Number.isFinite(lgRunsPerPa) || lgRunsPerPa <= 0) {
    return 0;
  }
  const pf =
    typeof parkFactor === "number" && Number.isFinite(parkFactor) && parkFactor > 0
      ? parkFactor
      : 1;
  const scale =
    typeof wobaScale === "number" && Number.isFinite(wobaScale) && wobaScale > 0
      ? wobaScale
      : LVBP_WOBA_WEIGHTS.scale;
  return Math.max(
    0,
    Math.round(
      100 *
        (((wobaRaw - lgWoba) / scale + lgRunsPerPa + (1 - pf) * lgRunsPerPa) /
          lgRunsPerPa)
    )
  );
}
