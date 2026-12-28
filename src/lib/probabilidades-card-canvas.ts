import type { GameProjection, TopPropHighlight } from "@/types/probabilidades";

async function loadImage(url: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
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

function drawBroadcastBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  isSquare: boolean
) {
  // Base midnight → Caracas royal navy → deep navy
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, "#050A18");
  bgGrad.addColorStop(0.32, "#0B1B46");
  bgGrad.addColorStop(0.66, "#102359");
  bgGrad.addColorStop(1, "#060C1E");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Halo central suave detrás de las tarjetas (atmósfera de estudio)
  const centerGlow = ctx.createRadialGradient(
    width / 2,
    height * 0.46,
    width * 0.04,
    width / 2,
    height * 0.46,
    width * 0.62
  );
  centerGlow.addColorStop(0, "rgba(72, 118, 224, 0.28)");
  centerGlow.addColorStop(0.55, "rgba(38, 72, 158, 0.12)");
  centerGlow.addColorStop(1, "rgba(5, 10, 24, 0)");
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, width, height);

  // Acento cálido sutil dorado en el tope (identidad Leones)
  const topGold = ctx.createRadialGradient(
    width / 2,
    0,
    10,
    width / 2,
    0,
    width * 0.55
  );
  topGold.addColorStop(0, "rgba(253, 184, 39, 0.18)");
  topGold.addColorStop(1, "rgba(253, 184, 39, 0)");
  ctx.fillStyle = topGold;
  ctx.fillRect(0, 0, width, height * 0.45);

  // Cuadrícula de estadio en perspectiva (mitad inferior)
  const horizonY = height * 0.6;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, width, height - horizonY);
  ctx.clip();

  const floorFade = ctx.createLinearGradient(0, horizonY, 0, height);
  floorFade.addColorStop(0, "rgba(255, 255, 255, 0)");
  floorFade.addColorStop(0.25, "rgba(180, 210, 255, 0.08)");
  floorFade.addColorStop(1, "rgba(180, 210, 255, 0.04)");
  ctx.strokeStyle = floorFade;
  ctx.lineWidth = isSquare ? 2 : 1.5;

  // Líneas verticales fugadas hacia el horizonte
  const vanishX = width / 2;
  const rays = 18;
  for (let i = -rays; i <= rays; i++) {
    const bottomX = vanishX + i * (width / 10);
    ctx.beginPath();
    ctx.moveTo(vanishX + i * (width / 46), horizonY);
    ctx.lineTo(bottomX, height + 20);
    ctx.stroke();
  }

  // Líneas horizontales con separación progresiva
  let y = horizonY + (isSquare ? 36 : 24);
  let step = isSquare ? 42 : 28;
  while (y < height) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
    y += step;
    step *= 1.18;
  }
  ctx.restore();

  // Línea fina de acento dorado arriba
  ctx.fillStyle = "#FDB827";
  ctx.fillRect(0, 0, width, isSquare ? 10 : 6);
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  bgColor: string,
  textColor: string,
  text: string,
  font: string,
  borderColor?: string
) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  drawRoundedRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = bgColor;
  ctx.fill();
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.fillStyle = textColor;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 1, w - 20);
  ctx.textBaseline = "alphabetic";
}

function drawCircularLogoBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  img: HTMLImageElement | null | undefined,
  fallbackText: string,
  borderColor = "rgba(255,255,255,0.38)"
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#0B1633";
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = Math.max(2, radius * 0.08);
  ctx.stroke();
  ctx.clip();

  if (img) {
    const pad = radius * 0.24;
    const size = (radius - pad) * 2;
    ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
  } else {
    ctx.fillStyle = "#F4F7FC";
    ctx.font = `800 ${Math.round(radius * 0.62)}px 'Inter', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fallbackText.slice(0, 3), cx, cy + 1);
  }
  ctx.restore();
}

function drawGlassCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  accentHex?: string
) {
  ctx.save();
  // Sombra sutil de profundidad
  ctx.shadowColor = "rgba(3, 8, 22, 0.55)";
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, x, y, w, h, radius);
  const fill = ctx.createLinearGradient(x, y, x, y + h);
  fill.addColorStop(0, "rgba(30, 50, 102, 0.80)");
  fill.addColorStop(1, "rgba(13, 24, 56, 0.88)");
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();

  // Borde fino brillante estilo broadcast
  drawRoundedRect(ctx, x, y, w, h, radius);
  const borderGrad = ctx.createLinearGradient(x, y, x, y + h);
  borderGrad.addColorStop(0, accentHex || "rgba(196, 218, 255, 0.52)");
  borderGrad.addColorStop(1, "rgba(120, 152, 220, 0.18)");
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Brillo superior interior muy discreto
  ctx.save();
  drawRoundedRect(ctx, x + 2, y + 2, w - 4, h * 0.25, radius);
  const sheen = ctx.createLinearGradient(x, y, x, y + h * 0.25);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.09)");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sheen;
  ctx.fill();
  ctx.restore();
}

const CATEGORY_META: Record<
  TopPropHighlight["category"],
  { label: string; accent: string; pillBg: string; pillText: string }
> = {
  juego: {
    label: "JUEGO",
    accent: "#FDB827",
    pillBg: "rgba(253, 184, 39, 0.20)",
    pillText: "#FFD166",
  },
  equipo: {
    label: "TOTALES",
    accent: "#38BDF8",
    pillBg: "rgba(56, 189, 248, 0.20)",
    pillText: "#7DD3FC",
  },
  bateador: {
    label: "BATEADOR",
    accent: "#34D399",
    pillBg: "rgba(52, 211, 153, 0.20)",
    pillText: "#6EE7B7",
  },
  abridor: {
    label: "ABRIDOR",
    accent: "#FB923C",
    pillBg: "rgba(251, 146, 60, 0.22)",
    pillText: "#FDBA74",
  },
};

function formatSpanishDateLong(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return dateStr;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12));
  const raw = d.toLocaleDateString("es-VE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function getBalancedRows<T>(items: T[], isSquare: boolean): T[][] {
  const n = items.length;
  if (n === 0) return [];
  if (!isSquare) {
    // 9:16 vertical: 1..4 en columna única; 5..6 en 2 columnas
    if (n <= 4) return items.map((it) => [it]);
    const rows: T[][] = [];
    for (let i = 0; i < n; i += 2) rows.push(items.slice(i, i + 2));
    return rows;
  }
  // 1:1 cuadrado: layouts simétricos sin huecos huérfanos
  if (n === 1) return [items];
  if (n === 2) return [items];
  if (n === 3) return [items]; // 3 en una sola fila (estilo broadcast!)
  if (n === 4) return [items.slice(0, 2), items.slice(2, 4)];
  if (n === 5) return [items.slice(0, 3), items.slice(3, 5)];
  return [items.slice(0, 3), items.slice(3, 6)];
}

/**
 * Genera la Tarjeta Gráfica HD estilo broadcast en Canvas HTML5 para Probabilidades y Props.
 * - mode: 'jornada' (partidos con Win%, carreras, F5 y NRFI) | 'top_props' (hasta 6 destacados)
 * - format: 'square' (2400×2400) | 'story' (1080×1920)
 */
export async function generateProbabilidadesCardBlob(
  dateStr: string,
  projections: GameProjection[],
  format: "square" | "story" = "square",
  mode: "jornada" | "top_props" = "jornada",
  topProps: TopPropHighlight[] = []
): Promise<Blob | null> {
  const isSquare = format === "square";
  const width = isSquare ? 2400 : 1080;
  const height = isSquare ? 2400 : 1920;

  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continuar con fuentes del sistema si no están listas
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  drawBroadcastBackground(ctx, width, height, isSquare);

  // Pre-cargar logo de la app y logos de los equipos involucrados
  const logoById = new Map<number, HTMLImageElement | null>();
  const logoByAbbr = new Map<string, HTMLImageElement | null>();
  const uniqueLogos = new Map<string, { id: number; abbr: string; url: string }>();
  for (const p of projections) {
    if (p.awayTeamLogo) uniqueLogos.set(p.awayTeamAbbr, { id: p.awayTeamId, abbr: p.awayTeamAbbr, url: p.awayTeamLogo });
    if (p.homeTeamLogo) uniqueLogos.set(p.homeTeamAbbr, { id: p.homeTeamId, abbr: p.homeTeamAbbr, url: p.homeTeamLogo });
  }

  const [appLogo] = await Promise.all([
    loadImage("/assets/logo.png"),
    ...Array.from(uniqueLogos.values()).map((entry) =>
      loadImage(entry.url).then((img) => {
        logoById.set(entry.id, img);
        logoByAbbr.set(entry.abbr, img);
      })
    ),
  ]);

  const titleFont = "'Barlow Condensed', 'Inter', 'Segoe UI', sans-serif";
  const bodyFont = "'Geist', 'Inter', 'Segoe UI', sans-serif";
  const marginX = isSquare ? 110 : 56;
  const contentW = width - marginX * 2;
  const prettyDate = formatSpanishDateLong(dateStr);

  // ── 1. CABECERA CENTRADA ESTILO BROADCAST ──
  const topBrandY = isSquare ? 200 : 126;
  if (appLogo) {
    const lSize = isSquare ? 96 : 58;
    const brandText = "REPÚBLICA CARAQUISTA";
    ctx.font = `800 ${isSquare ? 36 : 20}px ${bodyFont}`;
    const textW = ctx.measureText(brandText).width;
    const totalW = lSize + (isSquare ? 22 : 14) + textW;
    const startX = (width - totalW) / 2;

    ctx.drawImage(appLogo, startX, topBrandY - lSize / 2, lSize, lSize);
    ctx.fillStyle = "#FDB827";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(brandText, startX + lSize + (isSquare ? 22 : 14), topBrandY + 2);
    ctx.textBaseline = "alphabetic";
  } else {
    ctx.fillStyle = "#FDB827";
    ctx.font = `800 ${isSquare ? 36 : 20}px ${bodyFont}`;
    ctx.textAlign = "center";
    ctx.fillText("REPÚBLICA CARAQUISTA", width / 2, topBrandY);
  }

  // Título principal gigante
  const mainTitle = mode === "top_props" ? "Top Props del Día" : "Probabilidades LVBP";
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.font = `800 ${isSquare ? 148 : 80}px ${titleFont}`;
  ctx.fillText(mainTitle, width / 2, isSquare ? 420 : 272);

  // Pill de fecha y contexto
  const badgeText =
    mode === "top_props"
      ? `LVBP · ${prettyDate} · Sin cuotas`
      : `LVBP · ${prettyDate} · ${projections.length} ${projections.length === 1 ? "partido" : "partidos"}`;
  drawPill(
    ctx,
    width / 2,
    isSquare ? 500 : 330,
    isSquare ? 780 : 500,
    isSquare ? 62 : 40,
    "rgba(12, 24, 58, 0.78)",
    "#C7D2EE",
    badgeText,
    `600 ${isSquare ? 28 : 16}px ${bodyFont}`,
    "rgba(253, 184, 39, 0.45)"
  );

  // Si es 1 solo partido en Top Props, mostrar franja de duelo elegante arriba de las tarjetas
  let contentTopY = isSquare ? 620 : 410;
  const contentBottomY = height - (isSquare ? 210 : 145);

  if (mode === "top_props" && projections.length === 1) {
    const g = projections[0];
    const bannerY = isSquare ? 615 : 405;
    const bannerH = isSquare ? 150 : 98;
    drawRoundedRect(ctx, width / 2 - (isSquare ? 560 : 360), bannerY, isSquare ? 1120 : 720, bannerH, bannerH / 2);
    ctx.fillStyle = "rgba(9, 19, 46, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(170, 200, 255, 0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const awayLogo = logoById.get(g.awayTeamId);
    const homeLogo = logoById.get(g.homeTeamId);
    const r = isSquare ? 48 : 30;
    const cy = bannerY + bannerH / 2;

    drawCircularLogoBadge(ctx, width / 2 - (isSquare ? 465 : 295), cy, r, awayLogo, g.awayTeamAbbr);
    drawCircularLogoBadge(ctx, width / 2 + (isSquare ? 465 : 295), cy, r, homeLogo, g.homeTeamAbbr);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 ${isSquare ? 44 : 26}px ${titleFont}`;
    ctx.fillText(`${g.awayTeamName}  vs.  ${g.homeTeamName}`, width / 2, cy - (isSquare ? 16 : 10), isSquare ? 780 : 520);
    ctx.fillStyle = "#9BAAD0";
    ctx.font = `500 ${isSquare ? 24 : 14}px ${bodyFont}`;
    ctx.fillText(
      `${g.stadium}${g.gameTime ? ` · ${g.gameTime}` : ""}`,
      width / 2,
      cy + (isSquare ? 28 : 16),
      isSquare ? 780 : 520
    );
    ctx.textBaseline = "alphabetic";

    contentTopY = bannerY + bannerH + (isSquare ? 90 : 50);
  }

  // ── 2. ÁREA DE TARJETAS BALANCEADAS ──
  const availH = contentBottomY - contentTopY;

  if (mode === "top_props") {
    const items = topProps.slice(0, 6);
    if (items.length === 0) {
      const boxH = isSquare ? 440 : 280;
      const boxY = contentTopY + (availH - boxH) / 2;
      drawGlassCard(ctx, marginX, boxY, contentW, boxH, 28);
      ctx.fillStyle = "#FDB827";
      ctx.textAlign = "center";
      ctx.font = `700 ${isSquare ? 52 : 30}px ${titleFont}`;
      ctx.fillText("Sin props destacados para esta jornada", width / 2, boxY + boxH * 0.45);
      ctx.fillStyle = "#9BAAD0";
      ctx.font = `500 ${isSquare ? 30 : 18}px ${bodyFont}`;
      ctx.fillText("Selecciona otra fecha con encuentros oficiales LVBP", width / 2, boxY + boxH * 0.62);
    } else {
      const rows = getBalancedRows(items, isSquare);
      const rowGap = isSquare ? 48 : 30;
      const colGap = isSquare ? 44 : 24;

      // Para una sola fila de tarjetas en 1:1 (ej. 3 props), centrar con altura estética compacta
      const targetRowH =
        isSquare && rows.length === 1
          ? Math.min(availH * 0.72, 920)
          : (availH - rowGap * (rows.length - 1)) / rows.length;
      const totalGridH = rows.length * targetRowH + rowGap * (rows.length - 1);
      const startY = contentTopY + (availH - totalGridH) / 2;

      rows.forEach((rowItems, rIdx) => {
        const cols = rowItems.length;
        const maxCardW =
          isSquare && cols === 1
            ? Math.min(contentW, 1180)
            : isSquare && cols === 2
            ? Math.min((contentW - colGap) / 2, 980)
            : (contentW - colGap * (cols - 1)) / cols;
        const rowTotalW = cols * maxCardW + colGap * (cols - 1);
        const rowStartX = (width - rowTotalW) / 2;
        const y = startY + rIdx * (targetRowH + rowGap);

        rowItems.forEach((item, cIdx) => {
          const x = rowStartX + cIdx * (maxCardW + colGap);
          const cx = x + maxCardW / 2;
          const meta = CATEGORY_META[item.category];
          const compact = !isSquare && rows.length >= 3;
          const tallCard = targetRowH >= (isSquare ? 640 : 280);

          drawGlassCard(ctx, x, y, maxCardW, targetRowH, isSquare ? 36 : 22);

          // Encabezado dentro de la tarjeta: Logo circular + categoría
          const logoR = isSquare ? (tallCard ? 46 : 36) : compact ? 24 : 30;
          const padX = isSquare ? 42 : 24;
          const headY = y + (isSquare ? (tallCard ? 88 : 66) : compact ? 48 : 58);

          const teamLogo = logoByAbbr.get(item.teamAbbr);
          if (item.category === "equipo" && projections.length > 0) {
            const g = projections.find((p) => p.gameId === item.gameId);
            const awayImg = g ? logoById.get(g.awayTeamId) : null;
            const homeImg = g ? logoById.get(g.homeTeamId) : null;
            drawCircularLogoBadge(ctx, x + padX + logoR * 0.85, headY, logoR * 0.82, awayImg, g?.awayTeamAbbr || "V");
            drawCircularLogoBadge(ctx, x + padX + logoR * 1.95, headY, logoR * 0.82, homeImg, g?.homeTeamAbbr || "L");
          } else {
            drawCircularLogoBadge(ctx, x + padX + logoR, headY, logoR, teamLogo, item.teamAbbr, meta.accent);
          }

          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          const labelX =
            item.category === "equipo"
              ? x + padX + logoR * 3.1
              : x + padX + logoR * 2.35;
          ctx.fillStyle = meta.pillText;
          ctx.font = `800 ${isSquare ? (tallCard ? 28 : 24) : compact ? 15 : 18}px ${bodyFont}`;
          ctx.fillText(meta.label, labelX, headY - (isSquare ? 14 : 9));

          ctx.fillStyle = "#9BAAD0";
          ctx.font = `600 ${isSquare ? (tallCard ? 24 : 20) : compact ? 13 : 15}px ${bodyFont}`;
          ctx.fillText(item.matchupLabel, labelX, headY + (isSquare ? 16 : 10));
          ctx.textBaseline = "alphabetic";

          // Nombre principal y prop
          const entityY = headY + (isSquare ? (tallCard ? 128 : 88) : compact ? 58 : 74);
          ctx.textAlign = "center";
          ctx.fillStyle = "#F4F7FC";
          ctx.font = `700 ${isSquare ? (tallCard ? 54 : 42) : compact ? 26 : 32}px ${titleFont}`;
          ctx.fillText(item.entityName, cx, entityY, maxCardW - padX * 2);

          ctx.fillStyle = "#C7D2EE";
          ctx.font = `500 ${isSquare ? (tallCard ? 36 : 28) : compact ? 18 : 22}px ${bodyFont}`;
          ctx.fillText(item.label, cx, entityY + (isSquare ? (tallCard ? 56 : 42) : compact ? 28 : 34), maxCardW - padX * 2);

          // Porcentaje protagonista gigante
          const pct = item.probability * 100;
          const pctColor = pct >= 70 ? "#5EEAD4" : pct >= 55 ? "#FDB827" : "#F4F7FC";
          const heroY = y + targetRowH * (tallCard ? 0.56 : 0.58);
          ctx.fillStyle = pctColor;
          ctx.font = `800 ${isSquare ? (tallCard ? 176 : 132) : compact ? 74 : 96}px ${titleFont}`;
          ctx.fillText(`${pct.toFixed(1)}%`, cx, heroY);

          // Barra horizontal de probabilidad
          const barW = maxCardW - padX * 2;
          const barH = isSquare ? 14 : 9;
          const barY = heroY + (isSquare ? (tallCard ? 46 : 32) : compact ? 18 : 24);
          drawRoundedRect(ctx, x + padX, barY, barW, barH, barH / 2);
          ctx.fillStyle = "rgba(7, 13, 30, 0.85)";
          ctx.fill();
          drawRoundedRect(ctx, x + padX, barY, Math.max(barH, (barW * Math.min(100, pct)) / 100), barH, barH / 2);
          ctx.fillStyle = pctColor;
          ctx.fill();

          // Pills inferiores duales (100% probabilidades, estilo Yahoo Sports sin cuotas)
          const pillY = y + targetRowH - (isSquare ? (tallCard ? 112 : 82) : compact ? 50 : 62);
          const pillGap = isSquare ? 20 : 12;
          const pillW = (maxCardW - padX * 2 - pillGap) / 2;
          const pillH = isSquare ? (tallCard ? 78 : 60) : compact ? 38 : 48;
          const pillFont = `700 ${isSquare ? (tallCard ? 28 : 22) : compact ? 14 : 18}px ${bodyFont}`;

          const leftPillText =
            item.hitRate && item.hitRate.games > 0
              ? `Acierto ${item.hitRate.hits}/${item.hitRate.games}`
              : `No ${(100 - pct).toFixed(1)}%`;
          const rightPillText =
            item.subtitle.length <= 22 ? item.subtitle : item.matchupLabel;

          drawPill(
            ctx,
            x + padX + pillW / 2,
            pillY,
            pillW,
            pillH,
            "rgba(103, 232, 249, 0.90)",
            "#061024",
            leftPillText,
            pillFont
          );
          drawPill(
            ctx,
            x + padX + pillW + pillGap + pillW / 2,
            pillY,
            pillW,
            pillH,
            "rgba(249, 168, 212, 0.92)",
            "#1A0826",
            rightPillText,
            pillFont
          );
        });
      });
    }
  } else if (projections.length === 0) {
    const boxH = isSquare ? 420 : 260;
    const boxY = contentTopY + (availH - boxH) / 2;
    drawGlassCard(ctx, marginX, boxY, contentW, boxH, 28);
    ctx.fillStyle = "#FDB827";
    ctx.textAlign = "center";
    ctx.font = `700 ${isSquare ? 52 : 30}px ${titleFont}`;
    ctx.fillText("Sin encuentros oficiales programados", width / 2, boxY + boxH * 0.45);
    ctx.fillStyle = "#9BAAD0";
    ctx.font = `500 ${isSquare ? 30 : 18}px ${bodyFont}`;
    ctx.fillText("Consulta otra fecha en el calendario oficial LVBP", width / 2, boxY + boxH * 0.62);
  } else {
    const games = projections.slice(0, 4);
    const gap = isSquare ? 40 : 24;
    // Evitar tarjetas excesivamente estiradas cuando solo hay 1 o 2 juegos
    const maxSingleH = isSquare ? (games.length === 1 ? 980 : 620) : games.length === 1 ? 660 : 420;
    const cardH = Math.min(maxSingleH, (availH - gap * (games.length - 1)) / games.length);
    const totalH = cardH * games.length + gap * (games.length - 1);
    const startY = contentTopY + (availH - totalH) / 2;

    games.forEach((game, idx) => {
      const cardY = startY + idx * (cardH + gap);
      const isHero = games.length === 1;
      drawGlassCard(ctx, marginX, cardY, contentW, cardH, isSquare ? 36 : 22);

      const padX = isSquare ? 56 : 30;
      const topY = cardY + (isSquare ? 56 : 36);

      // Meta superior (estadio + hora + fase)
      ctx.textAlign = "left";
      ctx.fillStyle = "#9BAAD0";
      ctx.font = `600 ${isSquare ? 26 : 14}px ${bodyFont}`;
      ctx.fillText(`${game.stadium} · ${game.city}`, marginX + padX, topY, contentW * 0.62);

      ctx.textAlign = "right";
      ctx.fillStyle = "#FDB827";
      ctx.font = `700 ${isSquare ? 26 : 14}px ${bodyFont}`;
      ctx.fillText(
        `${game.phaseLabel || "LVBP"}${game.gameTime ? ` · ${game.gameTime}` : ""}`,
        marginX + contentW - padX,
        topY
      );

      // Duelo central con logos circulares y proyección
      const centerY = cardY + cardH * (isHero ? 0.45 : 0.48);
      const logoR = isSquare ? (isHero ? 104 : 62) : isHero ? 58 : 38;
      const awayX = marginX + padX + logoR + (isSquare ? 40 : 12);
      const homeX = marginX + contentW - padX - logoR - (isSquare ? 40 : 12);

      drawCircularLogoBadge(ctx, awayX, centerY, logoR, logoById.get(game.awayTeamId), game.awayTeamAbbr, "rgba(103, 232, 249, 0.7)");
      drawCircularLogoBadge(ctx, homeX, centerY, logoR, logoById.get(game.homeTeamId), game.homeTeamAbbr, "rgba(253, 184, 39, 0.75)");

      // Marcador proyectado gigante en el centro
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 ${isSquare ? (isHero ? 148 : 88) : isHero ? 80 : 52}px ${titleFont}`;
      ctx.fillText(
        `${game.model.awayExpectedRuns.toFixed(1)}  –  ${game.model.homeExpectedRuns.toFixed(1)}`,
        width / 2,
        centerY + (isSquare ? (isHero ? 26 : 16) : isHero ? 14 : 10)
      );

      ctx.fillStyle = "#C7D2EE";
      ctx.font = `600 ${isSquare ? (isHero ? 30 : 22) : isHero ? 17 : 13}px ${bodyFont}`;
      ctx.fillText(
        `Carreras proyectadas · Total ${game.model.totalExpectedRuns.toFixed(1)}`,
        width / 2,
        centerY + (isSquare ? (isHero ? 80 : 54) : isHero ? 44 : 32)
      );

      // Nombres bajo los logos
      const nameY = centerY + logoR + (isSquare ? (isHero ? 48 : 32) : 24);
      ctx.fillStyle = "#F4F7FC";
      ctx.font = `700 ${isSquare ? (isHero ? 36 : 26) : isHero ? 20 : 15}px ${titleFont}`;
      ctx.fillText(game.awayTeamAbbr, awayX, nameY);
      ctx.fillText(game.homeTeamAbbr, homeX, nameY);

      if (isHero) {
        ctx.fillStyle = "#9BAAD0";
        ctx.font = `500 ${isSquare ? 26 : 14}px ${bodyFont}`;
        ctx.fillText(game.awayTeamName, awayX, nameY + (isSquare ? 36 : 20), isSquare ? 420 : 220);
        ctx.fillText(game.homeTeamName, homeX, nameY + (isSquare ? 36 : 20), isSquare ? 420 : 220);
      }

      // Pills inferiores: % Victoria Away | NRFI | % Victoria Home
      const pillY = cardY + cardH - (isSquare ? (isHero ? 105 : 64) : isHero ? 64 : 42);
      const pillGap = isSquare ? 28 : 14;
      const pillW = (contentW - padX * 2 - pillGap * 2) / 3;
      const pillH = isSquare ? (isHero ? 80 : 56) : isHero ? 48 : 36;
      const pillFont = `700 ${isSquare ? (isHero ? 32 : 24) : isHero ? 18 : 13}px ${bodyFont}`;

      drawPill(
        ctx,
        marginX + padX + pillW / 2,
        pillY,
        pillW,
        pillH,
        "rgba(103, 232, 249, 0.90)",
        "#061024",
        `${game.awayTeamAbbr} ${(game.model.awayWinProb * 100).toFixed(1)}%`,
        pillFont
      );
      drawPill(
        ctx,
        width / 2,
        pillY,
        pillW,
        pillH,
        "rgba(15, 29, 64, 0.85)",
        "#E2E8F0",
        `NRFI ${(game.model.props.firstInning.nrfiProb * 100).toFixed(0)}% · F5 ${Math.round(game.model.props.f5.tieProb * 100)}% emp.`,
        `600 ${isSquare ? (isHero ? 25 : 19) : isHero ? 14 : 11}px ${bodyFont}`,
        "rgba(180, 205, 255, 0.35)"
      );
      drawPill(
        ctx,
        marginX + contentW - padX - pillW / 2,
        pillY,
        pillW,
        pillH,
        "rgba(253, 184, 39, 0.95)",
        "#070B19",
        `${game.homeTeamAbbr} ${(game.model.homeWinProb * 100).toFixed(1)}%`,
        pillFont
      );
    });
  }

  // ── 3. PIE DE PÁGINA CENTRADO ──
  ctx.textAlign = "center";
  ctx.fillStyle = "#C7D2EE";
  ctx.font = `600 ${isSquare ? 26 : 15}px ${bodyFont}`;
  ctx.fillText(
    "REPÚBLICA CARAQUISTA  •  @republicaraquista  •  Jorge Leonardo Loreto",
    width / 2,
    height - (isSquare ? 94 : 62)
  );
  ctx.fillStyle = "#8B9EC7";
  ctx.font = `500 ${isSquare ? 22 : 12}px ${bodyFont}`;
  ctx.fillText(
    "Estimaciones estadísticas del modelo LVBP · Sin cuotas de apuestas",
    width / 2,
    height - (isSquare ? 54 : 34)
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
