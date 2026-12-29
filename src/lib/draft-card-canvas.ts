import type { DraftPick, PlayInScenario } from "@/types/draft";

export interface DraftCardExportParams {
  scenario: PlayInScenario;
  leonesPicks: DraftPick[];
  totalLeonesRuns16G: number;
  topBlockedRival: string | null;
  season?: number;
  draftSlot?: number;
}

const LEONES_LOGO_URL = "https://midfield.mlbstatic.com/v1/team/695/spots/120";
const SIGNATURE_TEXT = "Jorge Leonardo Loreto • @JorgeLoreto • @RepubCaraquista";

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
      resolve(img);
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
  height: number
) {
  // Deep Caracas navy vertical gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, "#050A18");
  bgGrad.addColorStop(0.32, "#0B1B46");
  bgGrad.addColorStop(0.68, "#102359");
  bgGrad.addColorStop(1, "#060C1E");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Studio center glow
  const centerGlow = ctx.createRadialGradient(
    width / 2,
    height * 0.45,
    width * 0.04,
    width / 2,
    height * 0.45,
    width * 0.62
  );
  centerGlow.addColorStop(0, "rgba(72, 118, 224, 0.22)");
  centerGlow.addColorStop(0.55, "rgba(38, 72, 158, 0.10)");
  centerGlow.addColorStop(1, "rgba(5, 10, 24, 0)");
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, width, height);

  // Subtle gold top accent glow
  const topGold = ctx.createRadialGradient(
    width / 2,
    0,
    10,
    width / 2,
    0,
    width * 0.52
  );
  topGold.addColorStop(0, "rgba(253, 184, 39, 0.16)");
  topGold.addColorStop(1, "rgba(253, 184, 39, 0)");
  ctx.fillStyle = topGold;
  ctx.fillRect(0, 0, width, height * 0.4);

  // Stadium perspective grid horizon
  const horizonY = height * 0.62;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, width, height - horizonY);
  ctx.clip();

  const floorFade = ctx.createLinearGradient(0, horizonY, 0, height);
  floorFade.addColorStop(0, "rgba(255, 255, 255, 0)");
  floorFade.addColorStop(0.28, "rgba(180, 210, 255, 0.08)");
  floorFade.addColorStop(1, "rgba(180, 210, 255, 0.04)");
  ctx.strokeStyle = floorFade;
  ctx.lineWidth = 2;

  const vanishX = width / 2;
  const rays = 18;
  for (let i = -rays; i <= rays; i++) {
    const bottomX = vanishX + i * (width / 10);
    ctx.beginPath();
    ctx.moveTo(vanishX + i * (width / 46), horizonY);
    ctx.lineTo(bottomX, height + 20);
    ctx.stroke();
  }

  let y = horizonY + 36;
  let step = 42;
  while (y < height) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
    y += step;
    step *= 1.18;
  }
  ctx.restore();

  // Solid gold top bar
  ctx.fillStyle = "#FDB827";
  ctx.fillRect(0, 0, width, 12);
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
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  ctx.fillStyle = textColor;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 1, w - 24);
  ctx.textBaseline = "alphabetic";
}

function drawCircularPortrait(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  img: HTMLImageElement | null | undefined,
  fallbackName: string,
  borderColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#0D152B";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = borderColor;
  ctx.stroke();
  ctx.clip();

  if (img) {
    const scale = Math.max((radius * 2) / img.width, (radius * 2) / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2 + radius * 0.08, drawW, drawH);
  } else {
    const initials = fallbackName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
    ctx.fillStyle = "#9BAAD0";
    ctx.font = `700 ${Math.round(radius * 0.6)}px 'Barlow Condensed', 'Inter', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials || "—", cx, cy + 2);
  }
  ctx.restore();
}

function getRoundLabel(round: number): string {
  if (round === 1) return "RONDA 1 · ADICIÓN";
  return `RONDA ${round} · SUSTITUCIÓN ${round - 1}`;
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

/**
 * Genera la tarjeta gráfica 2400×2400 HD de los 4 picks de Leones del Caracas
 * en el Draft de Refuerzos LVBP 2026–2027.
 */
export async function generateDraftCardBlob(
  params: DraftCardExportParams
): Promise<Blob | null> {
  const width = 2400;
  const height = 2400;

  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continuar con fuentes disponibles
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  drawBroadcastBackground(ctx, width, height);

  const slots = [1, 2, 3, 4].map(
    (round) => params.leonesPicks.find((p) => p.round === round) ?? null
  );

  // Preload Leones logo + player headshots + source team logos in parallel
  const [leonesLogo, ...loadedMedia] = await Promise.all([
    loadImage(LEONES_LOGO_URL),
    ...slots.flatMap((pick) => [
      pick?.playerAvatar ? loadImage(pick.playerAvatar) : Promise.resolve(null),
      pick?.teamLogo ? loadImage(pick.teamLogo) : Promise.resolve(null),
    ]),
  ]);

  const titleFont = "'Barlow Condensed', 'Inter', 'Segoe UI', sans-serif";
  const bodyFont = "'Geist', 'Inter', 'Segoe UI', sans-serif";
  const marginX = 110;
  const contentW = width - marginX * 2;

  // ── 1. HEADER ──
  const headerCenterY = 178;
  const logoRadius = 64;
  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, headerCenterY, logoRadius, 0, Math.PI * 2);
  ctx.fillStyle = "#0D152B";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#FDB827";
  ctx.stroke();
  ctx.clip();
  if (leonesLogo) {
    const pad = 16;
    ctx.drawImage(
      leonesLogo,
      width / 2 - logoRadius + pad,
      headerCenterY - logoRadius + pad,
      (logoRadius - pad) * 2,
      (logoRadius - pad) * 2
    );
  } else {
    ctx.fillStyle = "#FDB827";
    ctx.font = `800 44px ${titleFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CAR", width / 2, headerCenterY + 2);
  }
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 112px ${titleFont}`;
  ctx.fillText("DRAFT DE REFUERZOS LVBP 2026–27", width / 2, 355);

  const scenarioLabel =
    params.scenario === "tiburones_advances"
      ? "Escenario: Si queda fuera Magallanes (Avanza Tiburones)"
      : "Escenario: Si queda fuera Tiburones (Avanza Magallanes)";
  const slotSuffix = params.draftSlot ? ` · Leones elige ${params.draftSlot}.°` : "";

  drawPill(
    ctx,
    width / 2,
    438,
    1140,
    66,
    "rgba(13, 21, 43, 0.88)",
    "#FDB827",
    `${scenarioLabel}${slotSuffix}`,
    `600 28px ${bodyFont}`,
    "rgba(253, 184, 39, 0.55)"
  );

  // ── 2. 4 SYMMETRIC PICK CARDS (2 × 2) ──
  const gridTopY = 530;
  const colGap = 52;
  const rowGap = 52;
  const cardW = (contentW - colGap) / 2;
  const cardH = 710;

  slots.forEach((pick, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = marginX + col * (cardW + colGap);
    const y = gridTopY + row * (cardH + rowGap);
    const round = idx + 1;
    const playerImg = loadedMedia[idx * 2] ?? null;

    // Flat broadcast card surface
    drawRoundedRect(ctx, x, y, cardW, cardH, 24);
    const cardGrad = ctx.createLinearGradient(x, y, x, y + cardH);
    cardGrad.addColorStop(0, "#121D3A");
    cardGrad.addColorStop(1, "#0D152B");
    ctx.fillStyle = cardGrad;
    ctx.fill();

    ctx.lineWidth = round === 1 ? 4 : 3;
    ctx.strokeStyle = round === 1 ? "#FDB827" : "#2A3D6B";
    ctx.stroke();

    // Top accent bar inside card
    drawRoundedRect(ctx, x + 2, y + 2, cardW - 4, 12, 12);
    ctx.fillStyle = round === 1 ? "#FDB827" : "#34D399";
    ctx.fill();

    // Round header
    ctx.textAlign = "left";
    ctx.fillStyle = round === 1 ? "#FDB827" : "#34D399";
    ctx.font = `800 32px ${titleFont}`;
    ctx.fillText(getRoundLabel(round), x + 48, y + 78);

    // Role badge on top right
    if (pick && !pick.passed && pick.playerRole) {
      drawPill(
        ctx,
        x + cardW - 106,
        y + 66,
        118,
        48,
        "rgba(253, 184, 39, 0.16)",
        "#FDB827",
        pick.playerRole,
        `700 26px ${bodyFont}`,
        "rgba(253, 184, 39, 0.45)"
      );
    } else if (pick?.passed) {
      drawPill(
        ctx,
        x + cardW - 120,
        y + 66,
        146,
        48,
        "rgba(112, 130, 173, 0.18)",
        "#9BAAD0",
        "PASE",
        `700 24px ${bodyFont}`,
        "#2A3D6B"
      );
    }

    // Divider line
    ctx.strokeStyle = "#1D2B4E";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 44, y + 114);
    ctx.lineTo(x + cardW - 44, y + 114);
    ctx.stroke();

    if (!pick || pick.passed || !pick.playerName) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#9BAAD0";
      ctx.font = `700 48px ${titleFont}`;
      ctx.fillText(
        pick?.passed ? "Turno cedido (Pase)" : "Pick pendiente",
        x + cardW / 2,
        y + cardH * 0.54
      );
      ctx.fillStyle = "#7082AD";
      ctx.font = `500 28px ${bodyFont}`;
      ctx.fillText(
        pick?.rationale || "Selecciona un candidato en el simulador",
        x + cardW / 2,
        y + cardH * 0.64,
        cardW - 96
      );
      return;
    }

    // Player portrait
    const portraitR = 112;
    const portraitX = x + 48 + portraitR;
    const portraitY = y + 278;
    drawCircularPortrait(
      ctx,
      portraitX,
      portraitY,
      portraitR,
      playerImg,
      pick.playerName,
      round === 1 ? "#FDB827" : "#2A3D6B"
    );

    // Text column next to portrait
    const textX = portraitX + portraitR + 40;
    const maxTextW = x + cardW - 44 - textX;

    ctx.textAlign = "left";
    ctx.fillStyle = "#F4F7FC";
    ctx.font = `800 58px ${titleFont}`;
    ctx.fillText(fitText(ctx, pick.playerName, maxTextW), textX, y + 258);

    ctx.fillStyle = "#9BAAD0";
    ctx.font = `600 30px ${bodyFont}`;
    ctx.fillText(
      `Origen: ${pick.teamAbbr} · Pick #${pick.pickNumber}`,
      textX,
      y + 312,
      maxTextW
    );

    if (pick.playerStatsSummary) {
      ctx.fillStyle = "#FDB827";
      ctx.font = `700 30px ${bodyFont}`;
      ctx.fillText(
        fitText(ctx, pick.playerStatsSummary, maxTextW),
        textX,
        y + 364
      );
    }

    // Bottom info panel inside card (hairline band, not nested card)
    ctx.strokeStyle = "#1D2B4E";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 44, y + 436);
    ctx.lineTo(x + cardW - 44, y + 436);
    ctx.stroke();

    // Substitution line if applicable
    if (round >= 2) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#F87171";
      ctx.font = `700 28px ${bodyFont}`;
      const saleText = pick.replacedPlayerName
        ? `Sale: ${pick.replacedPlayerName}`
        : "Sale: Por definir en roster";
      ctx.fillText(fitText(ctx, saleText, cardW - 96), x + 48, y + 492);
    } else {
      ctx.textAlign = "left";
      ctx.fillStyle = "#34D399";
      ctx.font = `700 28px ${bodyFont}`;
      ctx.fillText("Cupo adicional · No sustituye pelotero", x + 48, y + 492);
    }

    // Brief rationale
    ctx.textAlign = "left";
    ctx.fillStyle = "#C7D2EE";
    ctx.font = `500 26px ${bodyFont}`;
    ctx.fillText(
      fitText(ctx, pick.rationale || "Refuerzo estratégico para el Round Robin.", cardW - 96),
      x + 48,
      y + 548
    );

    // Rival blocked pill at bottom
    if (pick.topThreatTeamAbbr && (pick.denialValue ?? 0) >= 45) {
      drawPill(
        ctx,
        x + 48 + 225,
        y + 628,
        450,
        58,
        "rgba(253, 184, 39, 0.14)",
        "#FDB827",
        `Bloqueo rival: ${pick.topThreatTeamAbbr} (${Math.round(pick.denialValue ?? 0)}/100)`,
        `700 24px ${bodyFont}`,
        "rgba(253, 184, 39, 0.4)"
      );
    } else {
      drawPill(
        ctx,
        x + 48 + 200,
        y + 628,
        400,
        58,
        "rgba(52, 211, 153, 0.14)",
        "#34D399",
        "Impacto directo en roster",
        `700 24px ${bodyFont}`,
        "rgba(52, 211, 153, 0.35)"
      );
    }
  });

  // ── 3. SUMMARY STRIP ──
  const stripY = 2056;
  const stripH = 148;
  drawRoundedRect(ctx, marginX, stripY, contentW, stripH, 20);
  ctx.fillStyle = "#0D152B";
  ctx.fill();
  ctx.strokeStyle = "#2A3D6B";
  ctx.lineWidth = 3;
  ctx.stroke();

  const runsSign = params.totalLeonesRuns16G >= 0 ? "+" : "";
  const runsDisplay = `${runsSign}${params.totalLeonesRuns16G.toFixed(1)} car.`;

  // Left half: +Carreras / 16 juegos
  ctx.textAlign = "center";
  ctx.fillStyle = "#9BAAD0";
  ctx.font = `600 26px ${bodyFont}`;
  ctx.fillText("IMPACTO PROYECTADO (16 JUEGOS)", marginX + contentW * 0.25, stripY + 54);
  ctx.fillStyle = params.totalLeonesRuns16G >= 0 ? "#34D399" : "#F87171";
  ctx.font = `800 58px ${titleFont}`;
  ctx.fillText(runsDisplay, marginX + contentW * 0.25, stripY + 118);

  // Vertical divider
  ctx.strokeStyle = "#1D2B4E";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(width / 2, stripY + 26);
  ctx.lineTo(width / 2, stripY + stripH - 26);
  ctx.stroke();

  // Right half: Rival principal bloqueado
  ctx.fillStyle = "#9BAAD0";
  ctx.font = `600 26px ${bodyFont}`;
  ctx.fillText("RIVAL PRINCIPAL BLOQUEADO", marginX + contentW * 0.75, stripY + 54);
  ctx.fillStyle = "#FDB827";
  ctx.font = `800 58px ${titleFont}`;
  ctx.fillText(
    params.topBlockedRival || "Sin bloqueo directo",
    marginX + contentW * 0.75,
    stripY + 118
  );

  // ── 4. OFFICIAL FOOTER SIGNATURE ──
  ctx.textAlign = "center";
  ctx.fillStyle = "#F4F7FC";
  ctx.font = `700 32px ${bodyFont}`;
  ctx.fillText(SIGNATURE_TEXT, width / 2, 2292);

  ctx.fillStyle = "#7082AD";
  ctx.font = `500 24px ${bodyFont}`;
  ctx.fillText(
    "Round Robin LVBP · 1 Adición + 3 Sustituciones · Proyección estadística",
    width / 2,
    2340
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

/**
 * Genera y descarga el PNG 2400×2400 del Draft de Refuerzos de Leones.
 */
export async function exportDraftCardPng(
  params: DraftCardExportParams
): Promise<boolean> {
  if (typeof document === "undefined") return false;
  const blob = await generateDraftCardBlob(params);
  if (!blob) return false;

  const url = URL.createObjectURL(blob);
  const scenarioSlug =
    params.scenario === "tiburones_advances" ? "fuera-magallanes" : "fuera-tiburones";
  const filename = `draft-refuerzos-leones-${params.season ?? 2026}-${scenarioSlug}.png`;

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
