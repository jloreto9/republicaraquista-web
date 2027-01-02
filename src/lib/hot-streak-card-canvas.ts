import { computeHeatIntensity } from "@/lib/hot-streak-engine";
import type {
  HotStreakAwardItem,
  HotStreakComputedView,
  HotStreakDataset,
  HotStreakMatrixRow,
  HotStreakMetricDef,
  HotStreakMetricId,
  HotStreakMode,
  HotStreakRollingSeries,
} from "@/types/hot-streak";

/**
 * Motor Gráfico Editorial HTML5 Canvas 2400×2400 (1:1 HD) para
 * Termómetro de Rachas (República Caraquista).
 */

export const HOT_STREAK_CARD_SIZE = 2400;

const BRAND_LOGO_SRC = "/assets/logo.png";

const PALETTE = {
  outerBg: "#070B19",
  cardBg: "#0D152B",
  panelBg: "#0A1124",
  tileBg: "#121D3A",
  teamRowBg: "#111C38",
  border: "#1D2B4E",
  gridLine: "#1A2644",
  gold: "#FDB827",
  goldDark: "#2E2510",
  emerald: "#34D399",
  emeraldBg: "#0A2B22",
  emeraldBorder: "#145340",
  crimson: "#F87171",
  crimsonBg: "#31121B",
  crimsonBorder: "#642031",
  sky: "#38BDF8",
  textPrimary: "#F4F7FC",
  textSecondary: "#B8C5E2",
  textMuted: "#9BAAD0",
  textDnp: "#4F6086",
  neutralCell: "#16223E",
} as const;

const SERIES_COLORS = [PALETTE.gold, PALETTE.emerald, PALETTE.sky] as const;

const SANS_FALLBACK =
  'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const MONO_FALLBACK =
  '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

let cachedBrandLogo: HTMLImageElement | null = null;
let brandLogoPromise: Promise<HTMLImageElement | null> | null = null;

export interface RenderHotStreakCardParams {
  dataset: HotStreakDataset;
  computed: HotStreakComputedView;
  mode: HotStreakMode;
  metricId: HotStreakMetricId;
  spanLabel: string;
  rollingWindow: 5 | 7 | 10;
}

function resolveFontFamily(cssVarName: string, fallback: string): string {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return fallback;
  }
  const value = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(cssVarName)
    .trim();
  return value ? `${value}, ${fallback}` : fallback;
}

function isSameOriginUrl(url: string): boolean {
  return url.startsWith("/") || url.startsWith("data:") || url.startsWith("blob:");
}

async function loadBrandLogo(): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined") return null;
  if (cachedBrandLogo && cachedBrandLogo.complete && cachedBrandLogo.naturalWidth > 0) {
    return cachedBrandLogo;
  }
  if (brandLogoPromise) {
    return brandLogoPromise;
  }

  brandLogoPromise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new window.Image();
    if (!isSameOriginUrl(BRAND_LOGO_SRC)) {
      img.crossOrigin = "anonymous";
    }
    const timer = window.setTimeout(() => {
      brandLogoPromise = null;
      resolve(null);
    }, 5000);

    img.onload = () => {
      window.clearTimeout(timer);
      brandLogoPromise = null;
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        cachedBrandLogo = img;
        resolve(img);
      } else {
        resolve(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      brandLogoPromise = null;
      resolve(null);
    };

    img.src = BRAND_LOGO_SRC;
  });

  return brandLogoPromise;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function setTabularNums(ctx: CanvasRenderingContext2D, enabled: boolean): void {
  const canvasCtx = ctx as CanvasRenderingContext2D & {
    fontVariantNumeric?: string;
  };
  if ("fontVariantNumeric" in canvasCtx) {
    canvasCtx.fontVariantNumeric = enabled ? "tabular-nums" : "normal";
  }
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  if (ctx.measureText(cleaned).width <= maxWidth) return cleaned;
  let slice = cleaned;
  while (slice.length > 1 && ctx.measureText(`${slice}…`).width > maxWidth) {
    slice = slice.slice(0, -1);
  }
  return `${slice.trimEnd()}…`;
}

function formatSeasonLabel(season: number): string {
  return `${season}-${String((season + 1) % 100).padStart(2, "0")}`;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function lerpRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): string {
  const clamped = Math.max(0, Math.min(1, t));
  return `rgb(${lerpChannel(c1[0], c2[0], clamped)}, ${lerpChannel(c1[1], c2[1], clamped)}, ${lerpChannel(c1[2], c2[2], clamped)})`;
}

/**
 * Escala divergente de alto contraste:
 *   Frío (-1.0): #1D4ED8 → (-0.5): #1E40AF → Neutral (0): #16223E
 *   → (+0.5): #C2410C → Encendido (+1.0): #DC2626
 */
function heatToCellColor(heat: number): string {
  const h = Math.max(-1, Math.min(1, Number.isFinite(heat) ? heat : 0));
  const coldMax: [number, number, number] = [29, 78, 216]; // #1D4ED8
  const coldMid: [number, number, number] = [30, 64, 175]; // #1E40AF
  const neutral: [number, number, number] = [22, 34, 62]; // #16223E
  const hotMid: [number, number, number] = [194, 65, 12]; // #C2410C
  const hotMax: [number, number, number] = [220, 38, 38]; // #DC2626

  if (h <= -0.5) {
    return lerpRgb(coldMax, coldMid, (h + 1) / 0.5);
  }
  if (h < 0) {
    return lerpRgb(coldMid, neutral, (h + 0.5) / 0.5);
  }
  if (h <= 0.5) {
    return lerpRgb(neutral, hotMid, h / 0.5);
  }
  return lerpRgb(hotMid, hotMax, (h - 0.5) / 0.5);
}

function drawMasthead(
  ctx: CanvasRenderingContext2D,
  cardX: number,
  cardY: number,
  cardW: number,
  padX: number,
  params: RenderHotStreakCardParams,
  brandLogo: HTMLImageElement | null,
  sansFont: string,
  monoFont: string
): number {
  const headerTop = cardY + 12;
  const headerH = 236;
  const leftX = cardX + padX;
  const rightX = cardX + cardW - padX;
  const { dataset, computed, mode, spanLabel } = params;
  const metricShort = computed.metric.shortLabel;
  const seasonLabel = formatSeasonLabel(dataset.season);
  const phaseLabel = (dataset.phase || "Temporada Regular").toUpperCase();

  // Fondo cabecera
  ctx.fillStyle = PALETTE.cardBg;
  ctx.fillRect(cardX + 1, headerTop, cardW - 2, headerH);

  // Lado derecho: logo oficial + badge plano
  const rightBlockW = 360;
  if (brandLogo) {
    const ratio = (brandLogo.naturalWidth || 1) / (brandLogo.naturalHeight || 1);
    const maxH = 114;
    const maxW = 240;
    let drawH = maxH;
    let drawW = drawH * ratio;
    if (drawW > maxW) {
      drawW = maxW;
      drawH = drawW / ratio;
    }
    ctx.drawImage(brandLogo, rightX - drawW, headerTop + 32, drawW, drawH);
  } else {
    ctx.fillStyle = PALETTE.tileBg;
    drawRoundedRectPath(ctx, rightX - 108, headerTop + 34, 108, 108, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 42px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("LC", rightX - 54, headerTop + 88);
  }

  const badgeText = `${mode === "batting" ? "BATEO" : "PITCHEO"} · ${metricShort.toUpperCase()}`;
  ctx.font = `800 22px ${monoFont}`;
  const badgeW = Math.min(340, Math.max(210, ctx.measureText(badgeText).width + 44));
  const badgeH = 48;
  const badgeX = rightX - badgeW;
  const badgeY = headerTop + 162;

  ctx.fillStyle = PALETTE.tileBg;
  drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1, badgeW - 20);

  // Lado izquierdo: título, subtítulo dorado y línea de metadata
  const textMaxW = cardW - padX * 2 - rightBlockW - 36;

  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = `900 72px ${sansFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(truncateText(ctx, "TERMÓMETRO DE RACHAS", textMaxW), leftX, headerTop + 98);

  const subtitle = `${dataset.teamName.toUpperCase()} · LVBP ${seasonLabel} · ${phaseLabel}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 28px ${monoFont}`;
  ctx.fillText(truncateText(ctx, subtitle, textMaxW), leftX, headerTop + 148);

  const teamVal = computed.teamRow.summaryFormatted || "—";
  const metaLine = `${spanLabel}  |  Récord ${computed.wins}G - ${computed.losses}P  |  ${metricShort} Colectivo: ${teamVal}`;
  setTabularNums(ctx, true);
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = `600 25px ${sansFont}`;
  ctx.fillText(truncateText(ctx, metaLine, textMaxW), leftX, headerTop + 198);
  setTabularNums(ctx, false);

  // Divisor inferior de la cabecera
  const bottomY = headerTop + headerH;
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX, bottomY);
  ctx.lineTo(cardX + cardW, bottomY);
  ctx.stroke();

  return bottomY;
}

function drawAwardTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accentColor: string,
  title: string,
  award: HotStreakAwardItem | null,
  valueText: string,
  sublabelText: string,
  sansFont: string,
  monoFont: string
): void {
  // Cuerpo de tarjeta
  ctx.fillStyle = PALETTE.tileBg;
  drawRoundedRectPath(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Barra superior semántica de 6px
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = accentColor;
  ctx.fillRect(x, y, w, 6);
  ctx.restore();

  const innerX = x + 28;
  const maxW = w - 56;

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = accentColor;
  ctx.font = `800 20px ${monoFont}`;
  ctx.fillText(truncateText(ctx, title, maxW), innerX, y + 48);

  const playerName = award ? award.playerName : "—";
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = `800 28px ${sansFont}`;
  ctx.fillText(truncateText(ctx, playerName, maxW), innerX, y + 96);

  setTabularNums(ctx, true);
  ctx.fillStyle = award ? accentColor : PALETTE.textDnp;
  ctx.font = `900 56px ${monoFont}`;
  ctx.fillText(truncateText(ctx, award ? valueText : "—", maxW), innerX, y + 168);
  setTabularNums(ctx, false);

  const sub = award ? sublabelText : "Sin muestra suficiente";
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `600 21px ${sansFont}`;
  ctx.fillText(truncateText(ctx, sub, maxW), innerX, y + 210);
}

function drawAwardsStrip(
  ctx: CanvasRenderingContext2D,
  cardX: number,
  topY: number,
  cardW: number,
  padX: number,
  computed: HotStreakComputedView,
  sansFont: string,
  monoFont: string
): number {
  const gap = 24;
  const tileH = 236;
  const contentW = cardW - padX * 2;
  const tileW = (contentW - gap * 3) / 4;
  const startX = cardX + padX;
  const { awards } = computed;

  const thermometerSub = (() => {
    const t = awards.thermometer;
    if (!t) return "Sin muestra suficiente";
    const row = computed.rows.find((r) => r.playerId === t.playerId);
    if (row && row.winsFormatted !== "—" && row.lossesFormatted !== "—") {
      return `${row.winsFormatted} en G · ${row.lossesFormatted} en P`;
    }
    if (t.secondaryFormatted) {
      return t.secondaryFormatted.replace(" / ", " en G · ") + " en P";
    }
    return t.sampleLabel || "Diferencia G-P";
  })();

  drawAwardTile(
    ctx,
    startX,
    topY,
    tileW,
    tileH,
    PALETTE.emerald,
    "CARGANDO AL EQUIPO",
    awards.carrying,
    awards.carrying?.formatted ?? "—",
    "Mejor marca en victorias",
    sansFont,
    monoFont
  );

  drawAwardTile(
    ctx,
    startX + tileW + gap,
    topY,
    tileW,
    tileH,
    PALETTE.crimson,
    "ESLABÓN DÉBIL",
    awards.weakLink,
    awards.weakLink?.formatted ?? "—",
    "Menor marca en derrotas",
    sansFont,
    monoFont
  );

  drawAwardTile(
    ctx,
    startX + (tileW + gap) * 2,
    topY,
    tileW,
    tileH,
    PALETTE.gold,
    "TERMÓMETRO G-P",
    awards.thermometer,
    awards.thermometer?.formatted ?? "—",
    thermometerSub,
    sansFont,
    monoFont
  );

  drawAwardTile(
    ctx,
    startX + (tileW + gap) * 3,
    topY,
    tileW,
    tileH,
    PALETTE.sky,
    "EL METRÓNOMO",
    awards.metronome,
    awards.metronome ? `σ ${awards.metronome.formatted}` : "—",
    "Más consistente",
    sansFont,
    monoFont
  );

  return topY + tileH;
}

function drawHeatLegend(
  ctx: CanvasRenderingContext2D,
  rightX: number,
  centerY: number,
  monoFont: string
): void {
  const barW = 220;
  const barH = 16;
  const barX = rightX - 140 - barW;
  const barY = centerY - barH / 2;

  ctx.textBaseline = "middle";
  ctx.font = `700 18px ${monoFont}`;

  ctx.fillStyle = "#60A5FA";
  ctx.textAlign = "right";
  ctx.fillText("FRÍO", barX - 14, centerY + 1);

  const grad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  grad.addColorStop(0, "#1D4ED8");
  grad.addColorStop(0.25, "#1E40AF");
  grad.addColorStop(0.5, "#16223E");
  grad.addColorStop(0.75, "#C2410C");
  grad.addColorStop(1, "#DC2626");

  ctx.fillStyle = grad;
  drawRoundedRectPath(ctx, barX, barY, barW, barH, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#F87171";
  ctx.textAlign = "left";
  ctx.fillText("ENCENDIDO", barX + barW + 14, centerY + 1);
}

function drawHeatmapMatrix(
  ctx: CanvasRenderingContext2D,
  cardX: number,
  topY: number,
  cardW: number,
  padX: number,
  params: RenderHotStreakCardParams,
  sansFont: string,
  monoFont: string
): number {
  const { dataset, computed, mode } = params;
  const metric: HotStreakMetricDef = computed.metric;
  const contentX = cardX + padX;
  const contentW = cardW - padX * 2;
  const headerH = 54;
  const matrixTop = topY + headerH;
  const matrixH = 1016;

  // Encabezado de sección
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = `800 26px ${sansFont}`;
  ctx.fillText(
    `MATRIZ JUEGO A JUEGO · ${metric.shortLabel.toUpperCase()} POR PARTIDO`,
    contentX,
    topY + headerH / 2 - 4
  );

  drawHeatLegend(ctx, contentX + contentW, topY + headerH / 2 - 4, monoFont);

  // Marco de la matriz
  ctx.fillStyle = PALETTE.panelBg;
  drawRoundedRectPath(ctx, contentX, matrixTop, contentW, matrixH, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  const totalSpan = computed.spanGames.length;
  const displayGames = totalSpan > 10 ? computed.spanGames.slice(-10) : computed.spanGames;
  const gameOffset = Math.max(0, totalSpan - displayGames.length);
  const numGames = displayGames.length;

  const colHeaderH = 100;
  const nameColW = 360;
  const lapsoColW = 136;
  const cellsPadRight = 14;
  const gamesAreaW = contentW - nameColW - lapsoColW - cellsPadRight;
  const cellGap = 8;
  const cellW = numGames > 0 ? (gamesAreaW - cellGap * (numGames - 1)) / numGames : gamesAreaW;

  // Fondo de encabezados de columna
  ctx.save();
  drawRoundedRectPath(ctx, contentX, matrixTop, contentW, matrixH, 14);
  ctx.clip();
  ctx.fillStyle = PALETTE.cardBg;
  ctx.fillRect(contentX, matrixTop, contentW, colHeaderH);
  ctx.restore();

  // Títulos columnas fijas
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `800 20px ${monoFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(
    mode === "batting" ? "BATEADOR" : "LANZADOR",
    contentX + 24,
    matrixTop + colHeaderH / 2
  );

  ctx.textAlign = "center";
  ctx.fillText("LAPSO", contentX + nameColW + lapsoColW / 2, matrixTop + colHeaderH / 2);

  // Encabezados de juego
  if (numGames === 0) {
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = `600 26px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.fillText(
      "Sin juegos disponibles en el lapso seleccionado",
      contentX + contentW / 2,
      matrixTop + matrixH / 2
    );
    return matrixTop + matrixH;
  }

  for (let i = 0; i < numGames; i += 1) {
    const g = displayGames[i];
    const gx = contentX + nameColW + lapsoColW + i * (cellW + cellGap);
    const centerX = gx + cellW / 2;

    const rivalTag = `${g.isHome ? "vs" : "@"}${g.rivalAbbr}`;
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = `800 22px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(truncateText(ctx, rivalTag, cellW - 8), centerX, matrixTop + 33);

    const pillText = `${g.won ? "G" : "P"} ${g.teamScore}-${g.rivalScore}`;
    const pillW = Math.min(cellW - 10, 118);
    const pillH = 34;
    const pillX = centerX - pillW / 2;
    const pillY = matrixTop + 54;

    ctx.fillStyle = g.won ? PALETTE.emeraldBg : PALETTE.crimsonBg;
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 8);
    ctx.fill();
    ctx.strokeStyle = g.won ? PALETTE.emeraldBorder : PALETTE.crimsonBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    setTabularNums(ctx, true);
    ctx.fillStyle = g.won ? PALETTE.emerald : PALETTE.crimson;
    ctx.font = `800 18px ${monoFont}`;
    ctx.fillText(pillText, centerX, pillY + pillH / 2 + 1, pillW - 10);
    setTabularNums(ctx, false);
  }

  // Línea horizontal bajo encabezado
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, matrixTop + colHeaderH);
  ctx.lineTo(contentX + contentW, matrixTop + colHeaderH);
  ctx.stroke();

  const teamRowH = 98;
  const playerRows = computed.rows.slice(0, 8);
  const availablePlayersH = matrixH - colHeaderH - teamRowH - 12;
  const playerRowH = Math.min(102, Math.floor(availablePlayersH / 8));

  const renderRow = (
    row: HotStreakMatrixRow,
    rowY: number,
    rowH: number,
    isTeamRow: boolean,
    isLast: boolean
  ) => {
    if (isTeamRow) {
      ctx.fillStyle = PALETTE.teamRowBg;
      ctx.fillRect(contentX + 2, rowY, contentW - 4, rowH);
      // Barra dorada izquierda 6px
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(contentX + 2, rowY, 6, rowH);
    }

    const rowCenterY = rowY + rowH / 2;

    // Nombre
    const displayName = isTeamRow
      ? `EQUIPO ${dataset.teamAbbr.toUpperCase()}`
      : row.playerName;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isTeamRow ? PALETTE.gold : PALETTE.textPrimary;
    ctx.font = `${isTeamRow ? "900" : "700"} ${isTeamRow ? 26 : 25}px ${sansFont}`;
    ctx.fillText(
      truncateText(ctx, displayName, nameColW - 42),
      contentX + 24,
      isTeamRow ? rowCenterY : rowCenterY - 12
    );

    if (!isTeamRow) {
      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = `600 18px ${monoFont}`;
      ctx.fillText(
        `${row.gamesPlayed}J · ${row.totalSampleLabel}`,
        contentX + 24,
        rowCenterY + 18,
        nameColW - 42
      );
    }

    // Columna LAPSO (resumen)
    const lapsoX = contentX + nameColW + 8;
    const lapsoW = lapsoColW - 22;
    const cellH = rowH - 16;
    const cellY = rowY + 8;
    const summaryHeat = computeHeatIntensity(row.summaryValue, metric, dataset.leagueEnv);

    ctx.fillStyle = row.summaryValue !== null ? heatToCellColor(summaryHeat) : "#0F182F";
    drawRoundedRectPath(ctx, lapsoX, cellY, lapsoW, cellH, 8);
    ctx.fill();
    ctx.strokeStyle = isTeamRow ? PALETTE.gold : "rgba(255,255,255,0.12)";
    ctx.lineWidth = isTeamRow ? 2 : 1;
    ctx.stroke();

    setTabularNums(ctx, true);
    ctx.fillStyle = row.summaryValue !== null ? PALETTE.textPrimary : PALETTE.textDnp;
    ctx.font = `900 26px ${monoFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      row.summaryFormatted || "—",
      lapsoX + lapsoW / 2,
      rowCenterY + 1,
      lapsoW - 10
    );
    setTabularNums(ctx, false);

    // Celdas juego a juego
    for (let i = 0; i < numGames; i += 1) {
      const cell = row.cells[gameOffset + i];
      const gx = contentX + nameColW + lapsoColW + i * (cellW + cellGap);
      const cellCenterX = gx + cellW / 2;

      if (!cell || !cell.played || cell.value === null) {
        ctx.fillStyle = "#0F182F";
        drawRoundedRectPath(ctx, gx, cellY, cellW, cellH, 8);
        ctx.fill();

        ctx.fillStyle = PALETTE.textDnp;
        ctx.font = `700 26px ${monoFont}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("—", cellCenterX, rowCenterY + 1);
        continue;
      }

      const heat = computeHeatIntensity(cell.value, metric, dataset.leagueEnv);
      ctx.fillStyle = heatToCellColor(heat);
      drawRoundedRectPath(ctx, gx, cellY, cellW, cellH, 8);
      ctx.fill();

      setTabularNums(ctx, true);
      ctx.fillStyle = PALETTE.textPrimary;
      ctx.font = `800 28px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (cell.secondaryLabel && cellW >= 120) {
        ctx.fillText(cell.formatted, cellCenterX, rowCenterY - 10, cellW - 12);
        ctx.fillStyle = "rgba(244, 247, 252, 0.78)";
        ctx.font = `600 16px ${monoFont}`;
        ctx.fillText(
          truncateText(ctx, cell.secondaryLabel, cellW - 12),
          cellCenterX,
          rowCenterY + 20
        );
      } else {
        ctx.fillText(cell.formatted, cellCenterX, rowCenterY + 1, cellW - 12);
      }
      setTabularNums(ctx, false);
    }

    if (!isLast) {
      ctx.strokeStyle = PALETTE.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(contentX + 2, rowY + rowH);
      ctx.lineTo(contentX + contentW - 2, rowY + rowH);
      ctx.stroke();
    }
  };

  let cursorY = matrixTop + colHeaderH;
  renderRow(computed.teamRow, cursorY, teamRowH, true, playerRows.length === 0);
  cursorY += teamRowH;

  for (let i = 0; i < playerRows.length; i += 1) {
    renderRow(playerRows[i], cursorY, playerRowH, false, i === playerRows.length - 1);
    cursorY += playerRowH;
  }

  return matrixTop + matrixH;
}

function drawSmoothCurve(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>,
  color: string,
  lineWidth: number
): void {
  if (points.length === 0) return;

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  if (points.length === 1) {
    ctx.lineTo(points[0].x + 0.1, points[0].y);
    ctx.stroke();
    return;
  }

  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    ctx.bezierCurveTo(midX, p0.y, midX, p1.y, p1.x, p1.y);
  }
  ctx.stroke();

  // Puntos limpios sobre cada juego
  for (const p of points) {
    ctx.fillStyle = PALETTE.panelBg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRollingChart(
  ctx: CanvasRenderingContext2D,
  cardX: number,
  topY: number,
  cardW: number,
  padX: number,
  params: RenderHotStreakCardParams,
  sansFont: string,
  monoFont: string
): number {
  const { computed, rollingWindow } = params;
  const metric = computed.metric;
  const contentX = cardX + padX;
  const contentW = cardW - padX * 2;
  const headerH = 54;
  const chartTop = topY + headerH;
  const chartH = 406;

  // Seleccionar hasta 3 jugadores (sin contar la fila colectiva si hay jugadores)
  const playerSeries: HotStreakRollingSeries[] = computed.rollingSeries
    .filter((s) => !s.isTeam)
    .slice(0, 3);
  const activeSeries =
    playerSeries.length > 0 ? playerSeries : computed.rollingSeries.slice(0, 1);

  // Título
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = `800 26px ${sansFont}`;
  ctx.fillText(`TENDENCIA MÓVIL (${rollingWindow} JUEGOS)`, contentX, topY + headerH / 2 - 4);

  // Leyenda inline alineada a la derecha
  let legendRightX = contentX + contentW;
  ctx.font = `700 20px ${sansFont}`;
  for (let i = activeSeries.length - 1; i >= 0; i -= 1) {
    const s = activeSeries[i];
    const color = SERIES_COLORS[i % SERIES_COLORS.length];
    const label = truncateText(ctx, s.label, 240);
    const labelW = ctx.measureText(label).width;

    ctx.fillStyle = PALETTE.textSecondary;
    ctx.textAlign = "right";
    ctx.fillText(label, legendRightX, topY + headerH / 2 - 4);

    const swatchX = legendRightX - labelW - 28;
    ctx.fillStyle = color;
    drawRoundedRectPath(ctx, swatchX, topY + headerH / 2 - 8, 20, 8, 4);
    ctx.fill();

    legendRightX = swatchX - 28;
  }

  // Contenedor del gráfico
  ctx.fillStyle = PALETTE.panelBg;
  drawRoundedRectPath(ctx, contentX, chartTop, contentW, chartH, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  const plotLeft = contentX + 104;
  const plotRight = contentX + contentW - 44;
  const plotTop = chartTop + 42;
  const plotBottom = chartTop + chartH - 58;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const spanGames = computed.spanGames;
  const gameCount = spanGames.length;
  const values: number[] = [];

  for (const s of activeSeries) {
    for (const pt of s.points) {
      if (pt.value !== null && Number.isFinite(pt.value)) {
        values.push(pt.value);
      }
    }
  }
  if (computed.leagueRef !== null && Number.isFinite(computed.leagueRef)) {
    values.push(computed.leagueRef);
  }

  if (gameCount === 0 || values.length === 0) {
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = `600 24px ${sansFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "Sin datos suficientes para graficar la tendencia móvil",
      contentX + contentW / 2,
      chartTop + chartH / 2
    );
    return chartTop + chartH;
  }

  let minVal = Math.min(...values);
  let maxVal = Math.max(...values);
  if (Math.abs(maxVal - minVal) < 0.001) {
    const pad = Math.max(0.5, Math.abs(maxVal) * 0.2);
    minVal -= pad;
    maxVal += pad;
  } else {
    const pad = (maxVal - minVal) * 0.16;
    minVal -= pad;
    maxVal += pad;
  }

  const yForValue = (val: number) =>
    plotBottom - ((val - minVal) / (maxVal - minVal)) * plotH;
  const xForIndex = (idx: number) =>
    gameCount <= 1 ? plotLeft + plotW / 2 : plotLeft + (idx / (gameCount - 1)) * plotW;

  // Líneas de cuadrícula horizontales y etiquetas Y
  const ticks = 4;
  setTabularNums(ctx, true);
  ctx.font = `600 18px ${monoFont}`;
  for (let i = 0; i <= ticks; i += 1) {
    const ratio = i / ticks;
    const val = minVal + (maxVal - minVal) * ratio;
    const y = yForValue(val);

    ctx.strokeStyle = PALETTE.gridLine;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(plotLeft, y);
    ctx.lineTo(plotRight, y);
    ctx.stroke();

    ctx.fillStyle = PALETTE.textMuted;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(metric.format(val), plotLeft - 16, y);
  }
  setTabularNums(ctx, false);

  // Línea de referencia de liga (punteada)
  if (computed.leagueRef !== null && Number.isFinite(computed.leagueRef)) {
    const refY = yForValue(computed.leagueRef);
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = "rgba(155, 170, 208, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plotLeft, refY);
    ctx.lineTo(plotRight, refY);
    ctx.stroke();
    ctx.restore();

    const refLabel = `LVBP ${metric.format(computed.leagueRef)}`;
    ctx.font = `700 16px ${monoFont}`;
    const refW = ctx.measureText(refLabel).width + 20;
    ctx.fillStyle = PALETTE.cardBg;
    drawRoundedRectPath(ctx, plotRight - refW, refY - 14, refW, 26, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    setTabularNums(ctx, true);
    ctx.fillStyle = PALETTE.textSecondary;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(refLabel, plotRight - refW / 2, refY);
    setTabularNums(ctx, false);
  }

  // Etiquetas eje X
  const maxXLabels = Math.min(gameCount, 12);
  const labelStep = Math.max(1, Math.ceil(gameCount / maxXLabels));
  ctx.font = `700 18px ${monoFont}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let i = 0; i < gameCount; i += 1) {
    if (i % labelStep !== 0 && i !== gameCount - 1) continue;
    const g = spanGames[i];
    const x = xForIndex(i);
    ctx.fillStyle = g.won ? PALETTE.textSecondary : PALETTE.textMuted;
    ctx.fillText(`${g.isHome ? "vs" : "@"}${g.rivalAbbr}`, x, plotBottom + 16);
  }

  // Curvas Bézier suaves por serie (segmentando si hay null)
  for (let sIdx = 0; sIdx < activeSeries.length; sIdx += 1) {
    const series = activeSeries[sIdx];
    const color = SERIES_COLORS[sIdx % SERIES_COLORS.length];
    let segment: Array<{ x: number; y: number }> = [];

    for (let i = 0; i < series.points.length; i += 1) {
      const pt = series.points[i];
      if (pt.value !== null && Number.isFinite(pt.value)) {
        segment.push({ x: xForIndex(i), y: yForValue(pt.value) });
      } else if (segment.length > 0) {
        drawSmoothCurve(ctx, segment, color, 4.5);
        segment = [];
      }
    }
    if (segment.length > 0) {
      drawSmoothCurve(ctx, segment, color, 4.5);
    }
  }

  return chartTop + chartH;
}

function drawFooterBar(
  ctx: CanvasRenderingContext2D,
  cardX: number,
  cardY: number,
  cardW: number,
  cardH: number,
  padX: number,
  sansFont: string,
  monoFont: string
): void {
  const footerH = 88;
  const footerY = cardY + cardH - footerH;
  const centerY = footerY + footerH / 2;

  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX, footerY);
  ctx.lineTo(cardX + cardW, footerY);
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `600 22px ${monoFont}`;
  ctx.fillText(
    "REPUBLICARAQUISTAPP · Datos: MLB Stats API · Escala LVBP",
    cardX + padX,
    centerY
  );

  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 23px ${sansFont}`;
  ctx.fillText(
    "Jorge Leonardo Loreto • @JorgeLoreto • @RepubCaraquista",
    cardX + cardW - padX,
    centerY
  );
}

/**
 * Renderiza la infografía 2400×2400 HD de Termómetro de Rachas en un <canvas>.
 */
export async function renderHotStreakCard(
  canvas: HTMLCanvasElement,
  params: RenderHotStreakCardParams
): Promise<void> {
  if (canvas.width !== HOT_STREAK_CARD_SIZE) {
    canvas.width = HOT_STREAK_CARD_SIZE;
  }
  if (canvas.height !== HOT_STREAK_CARD_SIZE) {
    canvas.height = HOT_STREAK_CARD_SIZE;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continuar con fuentes disponibles
    }
  }

  const sansFont = resolveFontFamily("--font-geist-sans", SANS_FALLBACK);
  const monoFont = resolveFontFamily("--font-geist-mono", MONO_FALLBACK);
  const brandLogo = await loadBrandLogo();

  // Fondo base plano
  ctx.fillStyle = PALETTE.outerBg;
  ctx.fillRect(0, 0, HOT_STREAK_CARD_SIZE, HOT_STREAK_CARD_SIZE);

  // Marco editorial principal
  const margin = 56;
  const cardX = margin;
  const cardY = margin;
  const cardW = HOT_STREAK_CARD_SIZE - margin * 2;
  const cardH = HOT_STREAK_CARD_SIZE - margin * 2;
  const padX = 56;

  ctx.fillStyle = PALETTE.cardBg;
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Franja superior sólida dorada (12px)
  ctx.save();
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.clip();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(cardX, cardY, cardW, 12);
  ctx.restore();

  const afterHeaderY = drawMasthead(
    ctx,
    cardX,
    cardY,
    cardW,
    padX,
    params,
    brandLogo,
    sansFont,
    monoFont
  );

  const afterAwardsY = drawAwardsStrip(
    ctx,
    cardX,
    afterHeaderY + 34,
    cardW,
    padX,
    params.computed,
    sansFont,
    monoFont
  );

  const afterMatrixY = drawHeatmapMatrix(
    ctx,
    cardX,
    afterAwardsY + 36,
    cardW,
    padX,
    params,
    sansFont,
    monoFont
  );

  drawRollingChart(
    ctx,
    cardX,
    afterMatrixY + 34,
    cardW,
    padX,
    params,
    sansFont,
    monoFont
  );

  drawFooterBar(ctx, cardX, cardY, cardW, cardH, padX, sansFont, monoFont);
}

/**
 * Descarga el contenido actual del canvas como archivo PNG de alta resolución.
 */
export function downloadHotStreakCardPng(
  canvas: HTMLCanvasElement,
  filename: string
): void {
  const safeName = filename.endsWith(".png") ? filename : `${filename}.png`;
  const triggerDownload = (href: string, revokeAfter: boolean) => {
    const link = document.createElement("a");
    link.download = safeName;
    link.href = href;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (revokeAfter) {
      window.setTimeout(() => URL.revokeObjectURL(href), 1500);
    }
  };

  if (typeof canvas.toBlob === "function") {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          triggerDownload(URL.createObjectURL(blob), true);
          return;
        }
        try {
          triggerDownload(canvas.toDataURL("image/png"), false);
        } catch {
          // Canvas no exportable
        }
      },
      "image/png"
    );
    return;
  }

  try {
    triggerDownload(canvas.toDataURL("image/png"), false);
  } catch {
    // Canvas no exportable
  }
}
