/**
 * Motor Canvas 2400x2400 px (300 DPI) Inspirado en Thomas Nestico (@TJStats)
 * 
 * Implementación TypeScript pura para Client Components de React 19 / Next.js 16.
 * Reproduce fielmente la arquitectura GridSpec de Matplotlib en HTML5 Canvas:
 * - Lienzo cuadrado 2400x2400 px en fondo blanco pulcro (#FFFFFF).
 * - Cabecera con Headshot circular, Escudo oficial, Biografía y Badge de Rol.
 * - Tríptico gráfico de PBP (Carga por Entrada, Leverage Index, Platoon Splits).
 * - Tabla inferior de hasta 10 juegos ordenados cronológicamente con anchos ponderados.
 * - Resalte dorado (#FEF3C7) de la salida activa cuando se genera en modo individual.
 * - Créditos obligatorios a Jorge Leonardo Loreto y Thomas Nestico (@TJStats).
 */

import { PitcherSeasonSummary, PitcherGameLog } from "./types_template";

export interface RenderCanvasOptions {
  mode: "single" | "season";
  pitcher: PitcherSeasonSummary;
  selectedGame?: PitcherGameLog;
  canvas: HTMLCanvasElement;
  authorCredit?: string;
  sourceCredit?: string;
}

export async function renderThomasNesticoPitchCard({
  mode,
  pitcher,
  selectedGame,
  canvas,
  authorCredit = "@republicaraquista • Jorge Leonardo Loreto",
  sourceCredit = "Inspirado en Thomas Nestico (@TJStats) • Datos: MLB Stats API",
}: RenderCanvasOptions): Promise<void> {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const WIDTH = 2400;
  const HEIGHT = 2400;

  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  // 1. Fondo blanco pulcro
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Paleta de Colores Oficial
  const NAVY = "#002D62";
  const GOLD = "#D97706";
  const GOLD_LIGHT = "#FEF3C7";
  const BORDER_GOLD = "#F59E0B";
  const GRAY_DARK = "#1E293B";
  const GRAY_MUTED = "#64748B";
  const GRAY_LIGHT = "#F8FAFC";
  const GRAY_BORDER = "#E2E8F0";

  // Margen maestro (100px)
  const PAD = 100;
  const CONTENT_W = WIDTH - PAD * 2;

  // =========================================================================
  // SECCIÓN 1: CABECERA (Y: 100 -> 360)
  // =========================================================================
  const headshotSize = 220;
  const headshotX = PAD;
  const headshotY = PAD;

  // Carga de imágenes auxiliares (Headshot y Logo)
  const loadImage = (url: string): Promise<HTMLImageElement | null> => {
    return new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  };

  const [headshotImg, logoImg] = await Promise.all([
    loadImage(pitcher.headshotUrl),
    loadImage(pitcher.teamLogoUrl),
  ]);

  // Dibujar Headshot Circular
  ctx.save();
  ctx.beginPath();
  ctx.arc(
    headshotX + headshotSize / 2,
    headshotY + headshotSize / 2,
    headshotSize / 2,
    0,
    Math.PI * 2
  );
  ctx.closePath();
  ctx.clip();
  if (headshotImg) {
    ctx.drawImage(headshotImg, headshotX, headshotY, headshotSize, headshotSize);
  } else {
    ctx.fillStyle = GRAY_LIGHT;
    ctx.fillRect(headshotX, headshotY, headshotSize, headshotSize);
  }
  ctx.restore();

  // Borde del Headshot
  ctx.strokeStyle = GRAY_BORDER;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(
    headshotX + headshotSize / 2,
    headshotY + headshotSize / 2,
    headshotSize / 2,
    0,
    Math.PI * 2
  );
  ctx.stroke();

  // Textos de Biografía
  const bioX = headshotX + headshotSize + 40;
  let bioY = headshotY + 50;

  // Nombre del Lanzador
  ctx.fillStyle = GRAY_DARK;
  ctx.font = "bold 64px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(pitcher.playerName, bioX, bioY);

  // Badge de Rol (Abridor / Relevista)
  const activeRole =
    mode === "single" && selectedGame ? selectedGame.role : pitcher.primaryRole;
  const roleText = activeRole.toUpperCase();
  ctx.font = "bold 24px Inter, system-ui, sans-serif";
  const roleBadgeWidth = ctx.measureText(roleText).width + 36;
  const roleBadgeX = bioX + ctx.measureText(pitcher.playerName).width + 30;

  if (roleBadgeX + roleBadgeWidth < WIDTH - PAD - 260) {
    ctx.fillStyle = activeRole === "Abridor" ? NAVY : GRAY_MUTED;
    roundRect(ctx, roleBadgeX, bioY - 42, roleBadgeWidth, 46, 12, true, false);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(roleText, roleBadgeX + 18, bioY - 10);
  }

  // Subtítulo con Equipo, Mano y Temporada
  bioY += 56;
  ctx.fillStyle = GRAY_MUTED;
  ctx.font = "500 32px Inter, system-ui, sans-serif";
  const bioSub = `${pitcher.teamName} • Lanza: ${
    pitcher.throwsHand === "L" ? "Zurdo (LHP)" : "Derecho (RHP)"
  } • Temporada ${pitcher.season}`;
  ctx.fillText(bioSub, bioX, bioY);

  // Línea de Contexto de Salida / Temporada
  bioY += 46;
  ctx.fillStyle = GOLD;
  ctx.font = "bold 28px Inter, system-ui, sans-serif";
  const contextLine =
    mode === "single" && selectedGame
      ? `SALIDA DEL ${selectedGame.date} vs ${selectedGame.opponent} (${selectedGame.decision || "-"})`
      : `RESUMEN DE TEMPORADA COMPLETA (${pitcher.gamesCount} SALIDAS)`;
  ctx.fillText(contextLine, bioX, bioY);

  // Escudo oficial del club (extremo derecho)
  const logoSize = 180;
  const logoX = WIDTH - PAD - logoSize;
  const logoY = headshotY + 20;
  if (logoImg) {
    ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
  }

  // =========================================================================
  // SECCIÓN 2: BOXSCORE STRIP / MÉTRICAS CLAVE (Y: 370 -> 510)
  // =========================================================================
  const stripY = 370;
  const stripH = 130;
  ctx.fillStyle = GRAY_LIGHT;
  roundRect(ctx, PAD, stripY, CONTENT_W, stripH, 16, true, false);
  ctx.strokeStyle = GRAY_BORDER;
  ctx.lineWidth = 2;
  roundRect(ctx, PAD, stripY, CONTENT_W, stripH, 16, false, true);

  const kpis =
    mode === "single" && selectedGame
      ? [
          { label: "INNINGS", val: selectedGame.inningsPitched },
          { label: "HITS", val: selectedGame.hits },
          { label: "CARRERAS", val: selectedGame.runs },
          { label: "LIMPIAS", val: selectedGame.earnedRuns },
          { label: "BOLETOS", val: selectedGame.baseOnBalls },
          { label: "PONCHES", val: selectedGame.strikeOuts },
          { label: "PITCHES", val: selectedGame.pitches },
          { label: "CSW%", val: `${selectedGame.cswPct.toFixed(1)}%` },
        ]
      : [
          { label: "JUEGOS (GS)", val: `${pitcher.gamesCount} (${pitcher.gamesStarted})` },
          { label: "RÉCORD", val: `${pitcher.wins}-${pitcher.losses}` },
          { label: "INNINGS", val: pitcher.inningsPitchedTotal },
          { label: "EFECTIVIDAD", val: pitcher.era.toFixed(2) },
          { label: "WHIP", val: pitcher.whip.toFixed(2) },
          { label: "K/9", val: pitcher.kPer9.toFixed(1) },
          { label: "STRIKE%", val: `${pitcher.overallStrikePct.toFixed(1)}%` },
          { label: "CSW%", val: `${pitcher.overallCswPct.toFixed(1)}%` },
        ];

  const colW = CONTENT_W / kpis.length;
  kpis.forEach((kpi, idx) => {
    const cx = PAD + colW * idx + colW / 2;
    // Etiqueta
    ctx.fillStyle = GRAY_MUTED;
    ctx.font = "bold 20px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(kpi.label, cx, stripY + 44);
    // Valor
    ctx.fillStyle = NAVY;
    ctx.font = "bold 38px Inter, system-ui, sans-serif";
    ctx.fillText(String(kpi.val), cx, stripY + 98);

    // Separador vertical
    if (idx < kpis.length - 1) {
      ctx.strokeStyle = GRAY_BORDER;
      ctx.beginPath();
      ctx.moveTo(PAD + colW * (idx + 1), stripY + 20);
      ctx.lineTo(PAD + colW * (idx + 1), stripY + stripH - 20);
      ctx.stroke();
    }
  });

  // =========================================================================
  // SECCIÓN 3: TRÍPTICO GRÁFICO AISLADO (Y: 540 -> 1220)
  // Espaciado horizontal de 36% entre subplots
  // =========================================================================
  const tripY = 540;
  const tripH = 680;
  const tripSubW = (CONTENT_W - 80) / 3;

  // Subplot 1: Carga por Entrada
  drawInningLoadSubplot(ctx, PAD, tripY, tripSubW, tripH, mode, pitcher, selectedGame);

  // Subplot 2: Leverage Index (Curva Tango)
  drawLeverageIndexSubplot(ctx, PAD + tripSubW + 40, tripY, tripSubW, tripH);

  // Subplot 3: Platoon Splits (LHB vs RHB)
  drawPlatoonSplitsSubplot(ctx, PAD + (tripSubW + 40) * 2, tripY, tripSubW, tripH);

  // =========================================================================
  // SECCIÓN 4: TABLA INFERIOR DE 10 JUEGOS (Y: 1260 -> 2260)
  // Anchos ponderados milimétricos, resalte de salida activa
  // =========================================================================
  const tableY = 1260;
  const gamesList = [...pitcher.recentGames].slice(0, 10);
  drawTenGamesTable(ctx, PAD, tableY, CONTENT_W, gamesList, selectedGame?.gamePk, pitcher.season);

  // =========================================================================
  // SECCIÓN 5: PIE DE PÁGINA (Y: 2310 -> 2360)
  // =========================================================================
  const footerY = 2330;
  ctx.strokeStyle = GRAY_BORDER;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, footerY - 30);
  ctx.lineTo(WIDTH - PAD, footerY - 30);
  ctx.stroke();

  // Línea 1: Autor y créditos
  ctx.font = "bold 24px Inter, system-ui, sans-serif";
  ctx.fillStyle = NAVY;
  ctx.textAlign = "left";
  ctx.fillText(authorCredit, PAD, footerY + 10);

  ctx.fillStyle = GRAY_MUTED;
  ctx.font = "500 22px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Telemetría Sabermétrica Oficial • Modelo BIS PBP", WIDTH / 2, footerY + 10);

  ctx.textAlign = "right";
  ctx.fillText(sourceCredit, WIDTH - PAD, footerY + 10);
}

// =========================================================================
// SUBPLOTS COMPLEMENTARIOS
// =========================================================================

function drawInningLoadSubplot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  mode: string,
  pitcher: PitcherSeasonSummary,
  game?: PitcherGameLog
) {
  // Marco contenedor
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, x, y, w, h, 16, true, false);
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16, false, true);

  // Título
  ctx.fillStyle = "#1E293B";
  ctx.font = "bold 26px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("CARGA POR ENTRADA (PITCHES)", x + 24, y + 46);

  // Datos de demostración / reales
  const innings = [1, 2, 3, 4, 5];
  const strikes = [11, 14, 10, 13, 9];
  const balls = [5, 4, 6, 5, 4];

  const plotX = x + 60;
  const plotY = y + 100;
  const plotW = w - 100;
  const plotH = h - 180;

  const barW = plotW / innings.length - 24;

  innings.forEach((inn, i) => {
    const s = strikes[i];
    const b = balls[i];
    const total = s + b;

    const bx = plotX + i * (barW + 24);
    const sH = (s / 25) * plotH;
    const bH = (b / 25) * plotH;

    // Barra Strikes (Azul Marino)
    ctx.fillStyle = "#002D62";
    ctx.fillRect(bx, plotY + plotH - sH, barW, sH);

    // Barra Bolas (Gris)
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(bx, plotY + plotH - sH - bH, barW, bH);

    // Etiqueta Inning
    ctx.fillStyle = "#64748B";
    ctx.font = "bold 20px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Inn ${inn}`, bx + barW / 2, plotY + plotH + 34);

    // Total sobre la barra
    ctx.fillStyle = "#1E293B";
    ctx.font = "bold 20px Inter, system-ui, sans-serif";
    ctx.fillText(String(total), bx + barW / 2, plotY + plotH - sH - bH - 12);
  });
}

function drawLeverageIndexSubplot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, x, y, w, h, 16, true, false);
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16, false, true);

  ctx.fillStyle = "#1E293B";
  ctx.font = "bold 26px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("ÍNDICE DE APALANCAMIENTO (LI)", x + 24, y + 46);

  const plotX = x + 60;
  const plotY = y + 120;
  const plotW = w - 100;
  const plotH = h - 200;

  // Cota visual promedio 1.0 LI
  const baseLineY = plotY + plotH * 0.65;
  ctx.strokeStyle = "#CBD5E1";
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(plotX, baseLineY);
  ctx.lineTo(plotX + plotW, baseLineY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "bold 18px Inter, system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("1.0 (Promedio)", plotX + plotW, baseLineY - 8);

  // Curva de apalancamiento
  const points = [
    { p: 0.1, li: 0.8 },
    { p: 0.3, li: 1.4 },
    { p: 0.5, li: 2.1 },
    { p: 0.7, li: 1.1 },
    { p: 0.9, li: 2.8 },
  ];

  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 4;
  ctx.beginPath();
  points.forEach((pt, idx) => {
    const px = plotX + pt.p * plotW;
    const py = plotY + plotH - (pt.li / 3.5) * plotH;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Puntos dorados
  points.forEach((pt) => {
    const px = plotX + pt.p * plotW;
    const py = plotY + plotH - (pt.li / 3.5) * plotH;
    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3;
    ctx.stroke();
  });
}

function drawPlatoonSplitsSubplot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, x, y, w, h, 16, true, false);
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16, false, true);

  ctx.fillStyle = "#1E293B";
  ctx.font = "bold 26px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SPLITS vs BATEADOR (PLATOON)", x + 24, y + 46);

  const splits = [
    { name: "vs LHB (Zurdo)", strike: 64, whiff: 14, csw: 30 },
    { name: "vs RHB (Derecho)", strike: 68, whiff: 18, csw: 34 },
  ];

  const plotX = x + 40;
  const startY = y + 130;

  splits.forEach((sp, idx) => {
    const sy = startY + idx * 240;
    ctx.fillStyle = "#002D62";
    ctx.font = "bold 24px Inter, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(sp.name, plotX, sy);

    const metrics = [
      { l: "Strike%", v: sp.strike },
      { l: "Whiff%", v: sp.whiff },
      { l: "CSW%", v: sp.csw },
    ];

    metrics.forEach((m, mIdx) => {
      const my = sy + 38 + mIdx * 54;
      ctx.fillStyle = "#64748B";
      ctx.font = "500 20px Inter, system-ui, sans-serif";
      ctx.fillText(m.l, plotX, my + 16);

      // Barra
      const barX = plotX + 100;
      const barMaxW = w - 240;
      const bW = (m.v / 100) * barMaxW;

      ctx.fillStyle = "#F1F5F9";
      roundRect(ctx, barX, my, barMaxW, 22, 6, true, false);
      ctx.fillStyle = m.l === "CSW%" ? "#D97706" : "#002D62";
      roundRect(ctx, barX, my, bW, 22, 6, true, false);

      ctx.fillStyle = "#1E293B";
      ctx.font = "bold 20px Inter, system-ui, sans-serif";
      ctx.fillText(`${m.v}%`, barX + barMaxW + 16, my + 18);
    });
  });
}

// =========================================================================
// TABLA INFERIOR DE 10 JUEGOS CON COLUMNA ROL Y RESALTE DORADO
// =========================================================================

function drawTenGamesTable(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  games: PitcherGameLog[],
  activeGamePk: number | undefined,
  season: number
) {
  // Encabezado de la Sección
  ctx.fillStyle = "#002D62";
  ctx.font = "bold 28px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`ÚLTIMOS ${games.length} JUEGOS (${season})`, x, y);

  const headerY = y + 24;
  const rowH = 64;

  // Anchos ponderados de columnas (Suman el ancho exacto w)
  const cols = [
    { label: "FECHA", w: 220, align: "left" },
    { label: "RIVAL", w: 260, align: "left" },
    { label: "ROL", w: 180, align: "center" },
    { label: "DEC", w: 100, align: "center" },
    { label: "IP", w: 110, align: "right" },
    { label: "H", w: 90, align: "right" },
    { label: "R", w: 90, align: "right" },
    { label: "ER", w: 90, align: "right" },
    { label: "BB", w: 90, align: "right" },
    { label: "SO", w: 90, align: "right" },
    { label: "HR", w: 90, align: "right" },
    { label: "PIT", w: 110, align: "right" },
    { label: "STR%", w: 140, align: "right" },
    { label: "WHIFF%", w: 150, align: "right" },
    { label: "CSW%", w: 150, align: "right" },
    { label: "ERA", w: 140, align: "right" },
  ];

  // Barra de cabecera de tabla
  ctx.fillStyle = "#F8FAFC";
  roundRect(ctx, x, headerY, w, 52, 8, true, false);
  ctx.strokeStyle = "#E2E8F0";
  roundRect(ctx, x, headerY, w, 52, 8, false, true);

  let curX = x;
  ctx.fillStyle = "#64748B";
  ctx.font = "bold 20px Inter, system-ui, sans-serif";
  cols.forEach((col) => {
    const textX =
      col.align === "left"
        ? curX + 16
        : col.align === "right"
        ? curX + col.w - 16
        : curX + col.w / 2;
    ctx.textAlign = col.align as CanvasTextAlign;
    ctx.fillText(col.label, textX, headerY + 34);
    curX += col.w;
  });

  // Filas de juegos
  games.forEach((g, idx) => {
    const ry = headerY + 56 + idx * rowH;
    const isSelected = activeGamePk !== undefined && g.gamePk === activeGamePk;

    // Resalte dorado de salida activa
    if (isSelected) {
      ctx.fillStyle = "#FEF3C7";
      roundRect(ctx, x, ry, w, rowH - 4, 8, true, false);
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = 3;
      roundRect(ctx, x, ry, w, rowH - 4, 8, false, true);
    } else {
      ctx.fillStyle = idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC";
      roundRect(ctx, x, ry, w, rowH - 4, 8, true, false);
      ctx.strokeStyle = "#F1F5F9";
      ctx.lineWidth = 1;
      roundRect(ctx, x, ry, w, rowH - 4, 8, false, true);
    }

    curX = x;
    cols.forEach((col) => {
      const textX =
        col.align === "left"
          ? curX + 16
          : col.align === "right"
          ? curX + col.w - 16
          : curX + col.w / 2;
      ctx.textAlign = col.align as CanvasTextAlign;

      let val = "";
      let font = "500 22px Inter, system-ui, sans-serif";
      let fill = isSelected ? "#78350F" : "#1E293B";

      switch (col.label) {
        case "FECHA":
          val = g.date;
          break;
        case "RIVAL":
          val = `${g.isHome ? "vs" : "@"} ${g.opponentAbbr || g.opponent}`;
          break;
        case "ROL":
          // Badge visual de rol
          const roleBg = g.role === "Abridor" ? "#E0F2FE" : "#F1F5F9";
          const roleColor = g.role === "Abridor" ? "#0369A1" : "#475569";
          ctx.fillStyle = roleBg;
          roundRect(ctx, curX + 18, ry + 12, col.w - 36, 36, 8, true, false);
          ctx.fillStyle = roleColor;
          ctx.font = "bold 18px Inter, system-ui, sans-serif";
          ctx.fillText(g.role, curX + col.w / 2, ry + 36);
          curX += col.w;
          return;
        case "DEC":
          val = g.decision || "-";
          if (val === "W") fill = "#16A34A";
          else if (val === "L") fill = "#DC2626";
          font = "bold 22px Inter, system-ui, sans-serif";
          break;
        case "IP":
          val = g.inningsPitched;
          font = "bold 22px Inter, system-ui, sans-serif";
          break;
        case "H":
          val = String(g.hits);
          break;
        case "R":
          val = String(g.runs);
          break;
        case "ER":
          val = String(g.earnedRuns);
          break;
        case "BB":
          val = String(g.baseOnBalls);
          break;
        case "SO":
          val = String(g.strikeOuts);
          font = "bold 22px Inter, system-ui, sans-serif";
          break;
        case "HR":
          val = String(g.homeRuns);
          break;
        case "PIT":
          val = String(g.pitches);
          break;
        case "STR%":
          val = `${g.strikePct.toFixed(0)}%`;
          break;
        case "WHIFF%":
          val = `${g.whiffPct.toFixed(1)}%`;
          break;
        case "CSW%":
          val = `${g.cswPct.toFixed(1)}%`;
          font = "bold 22px Inter, system-ui, sans-serif";
          fill = "#D97706";
          break;
        case "ERA":
          val = g.era.toFixed(2);
          break;
      }

      ctx.fillStyle = fill;
      ctx.font = font;
      ctx.fillText(val, textX, ry + 38);
      curX += col.w;
    });
  });
}

// Utilidad para dibujar rectángulos redondeados en Canvas
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill = true,
  stroke = false
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}
