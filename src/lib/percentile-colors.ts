export interface PercentileColorStop {
  pct: number;
  hex: string;
  rgb: readonly [number, number, number];
}

export interface HeatmapCellStyle {
  backgroundColor: string;
  color: string;
  borderColor: string;
}

export const DARK_NAVY_SURFACE_HEX = "#0D152B";
export const DARK_NAVY_CANVAS_HEX = "#070B19";
export const DEEP_BADGE_INK_HEX = "#020610";
export const LIGHT_INK_HEX = "#F4F7FC";
export const MUTED_INK_HEX = "#9BAAD0";

/**
 * Escala continua Baseball Savant calibrada para superficie Dark Navy (#0D152B).
 * 0 (frío/bajo) -> 50 (neutro/promedio) -> 100 (caliente/élite).
 */
export const PERCENTILE_COLOR_STOPS: readonly PercentileColorStop[] = [
  { pct: 0, hex: "#2B6CB0", rgb: [43, 108, 176] },
  { pct: 25, hex: "#5A98D4", rgb: [90, 152, 212] },
  { pct: 50, hex: "#6E7D96", rgb: [110, 125, 150] },
  { pct: 75, hex: "#E06B6B", rgb: [224, 107, 107] },
  { pct: 100, hex: "#DC2626", rgb: [220, 38, 38] },
] as const;

export function clampPercentile(pct: number): number {
  if (typeof pct !== "number" || !Number.isFinite(pct)) {
    return 50;
  }
  return Math.max(0, Math.min(100, pct));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, "").trim();
  const normalized =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = Number.parseInt(normalized, 16);
  if (!Number.isFinite(num)) return [110, 125, 150];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function channelToLinear(channel8Bit: number): number {
  const s = channel8Bit / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  );
}

/**
 * Razón de contraste WCAG 2.1 entre dos colores hexadecimales (rango 1..21).
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Compone un color con transparencia sobre un fondo sólido (por defecto Dark Navy #0D152B).
 */
export function compositeHexOverSurface(
  foregroundHex: string,
  alpha: number,
  surfaceHex: string = DARK_NAVY_SURFACE_HEX
): string {
  const a = Math.max(0, Math.min(1, alpha));
  const [fr, fg, fb] = hexToRgb(foregroundHex);
  const [sr, sg, sb] = hexToRgb(surfaceHex);
  return rgbToHex(
    fr * a + sr * (1 - a),
    fg * a + sg * (1 - a),
    fb * a + sb * (1 - a)
  );
}

/**
 * Interpola suavemente el color de percentil (0..100) sobre la escala Savant Dark Navy.
 */
export function getPercentileColor(pct: number): string {
  const clamped = clampPercentile(pct);

  for (let i = 0; i < PERCENTILE_COLOR_STOPS.length - 1; i++) {
    const start = PERCENTILE_COLOR_STOPS[i];
    const end = PERCENTILE_COLOR_STOPS[i + 1];
    if (clamped >= start.pct && clamped <= end.pct) {
      if (clamped === start.pct) return start.hex;
      if (clamped === end.pct) return end.hex;
      const t = (clamped - start.pct) / (end.pct - start.pct);
      const r = start.rgb[0] + (end.rgb[0] - start.rgb[0]) * t;
      const g = start.rgb[1] + (end.rgb[1] - start.rgb[1]) * t;
      const b = start.rgb[2] + (end.rgb[2] - start.rgb[2]) * t;
      return rgbToHex(r, g, b);
    }
  }

  return PERCENTILE_COLOR_STOPS[PERCENTILE_COLOR_STOPS.length - 1].hex;
}

/**
 * Elige color de texto para el círculo relleno de percentil garantizando contraste WCAG AA (>= 4.5:1).
 */
export function getPercentileBadgeTextColor(pct: number): string {
  const bg = getPercentileColor(pct);
  const contrastWhite = getContrastRatio(bg, "#FFFFFF");
  const contrastDark = getContrastRatio(bg, DEEP_BADGE_INK_HEX);
  return contrastWhite >= contrastDark ? "#FFFFFF" : DEEP_BADGE_INK_HEX;
}

export function getPercentileTierLabel(pct: number): "Bajo" | "Promedio" | "Élite" {
  const clamped = clampPercentile(pct);
  if (clamped >= 70) return "Élite";
  if (clamped <= 30) return "Bajo";
  return "Promedio";
}

/**
 * Estilo inline de celda heatmap para tablas densas sobre fondo Dark Navy (#0D152B).
 * Mantiene contraste WCAG AA (> 7:1) con texto #F4F7FC en todo el rango 0–100.
 */
export function getHeatmapCellStyle(pct: number | null): HeatmapCellStyle {
  if (pct === null || typeof pct !== "number" || !Number.isFinite(pct)) {
    return {
      backgroundColor: "transparent",
      color: MUTED_INK_HEX,
      borderColor: "transparent",
    };
  }

  const clamped = clampPercentile(pct);
  const baseHex = getPercentileColor(clamped);
  const [r, g, b] = hexToRgb(baseHex);
  const distanceFromMid = Math.abs(clamped - 50) / 50; // 0 en centro, 1 en extremos

  // Opacidad calibrada: sutil cerca del promedio (50), definida en extremos (0 y 100)
  const bgAlpha = Number((0.12 + distanceFromMid * 0.24).toFixed(3));
  const borderAlpha = Number((0.2 + distanceFromMid * 0.28).toFixed(3));

  return {
    backgroundColor: `rgba(${r}, ${g}, ${b}, ${bgAlpha})`,
    color: LIGHT_INK_HEX,
    borderColor: `rgba(${r}, ${g}, ${b}, ${borderAlpha})`,
  };
}
