import type { GameProjection, TopPropHighlight } from "@/types/probabilidades";

async function loadImage(url: string): Promise<HTMLImageElement | null> {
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
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

const CATEGORY_LABEL: Record<TopPropHighlight["category"], string> = {
  juego: "JUEGO",
  equipo: "TOTALES",
  bateador: "BATEADOR",
  abridor: "ABRIDOR",
};

/**
 * Genera la Tarjeta Gráfica HD en Canvas HTML5 para Probabilidades y Props.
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

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Fondo plano editorial Dark Navy (#070B19)
  ctx.fillStyle = "#070B19";
  ctx.fillRect(0, 0, width, height);

  // Franja superior dorada sutil
  ctx.fillStyle = "#FDB827";
  ctx.fillRect(0, 0, width, isSquare ? 14 : 8);

  const logoMap = new Map<number, HTMLImageElement | null>();
  const logoPromises =
    mode === "jornada"
      ? projections.flatMap((p) => [
          loadImage(p.homeTeamLogo).then((img) => logoMap.set(p.homeTeamId, img)),
          loadImage(p.awayTeamLogo).then((img) => logoMap.set(p.awayTeamId, img)),
        ])
      : [];
  const [appLogo] = await Promise.all([loadImage("/assets/logo.png"), ...logoPromises]);

  const marginX = isSquare ? 90 : 44;
  const headerY = isSquare ? 80 : 54;

  if (appLogo) {
    const lSize = isSquare ? 110 : 64;
    ctx.drawImage(appLogo, marginX, headerY, lSize, lSize);
  }

  const textStartX = marginX + (isSquare ? 135 : 80);

  ctx.fillStyle = "#FDB827";
  ctx.font = `bold ${isSquare ? 30 : 18}px 'Inter', sans-serif`;
  ctx.fillText("REPÚBLICA CARAQUISTA", textStartX, headerY + (isSquare ? 32 : 20));

  ctx.fillStyle = "#F4F7FC";
  ctx.font = `900 ${isSquare ? 54 : 30}px 'Inter', sans-serif`;
  ctx.fillText(
    mode === "top_props" ? "TOP PROPS DEL DÍA" : "PROBABILIDADES DE LA JORNADA",
    textStartX,
    headerY + (isSquare ? 84 : 50)
  );

  ctx.fillStyle = "#9BAAD0";
  ctx.font = `${isSquare ? 26 : 15}px 'Inter', sans-serif`;
  ctx.fillText(
    `LVBP • Jornada ${dateStr} • Estimaciones estadísticas del modelo`,
    textStartX,
    headerY + (isSquare ? 122 : 74)
  );

  const currentY = headerY + (isSquare ? 168 : 106);
  const availH = height - currentY - (isSquare ? 140 : 100);
  const cardW = width - marginX * 2;

  if (mode === "top_props") {
    const items = topProps.slice(0, 6);
    if (items.length === 0) {
      ctx.fillStyle = "#0D152B";
      drawRoundedRect(ctx, marginX, currentY + 40, cardW, isSquare ? 360 : 200, 12);
      ctx.fill();
      ctx.strokeStyle = "#1D2B4E";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#FDB827";
      ctx.font = `bold ${isSquare ? 34 : 20}px 'Inter', sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("SIN PROPS DESTACADOS PARA ESTA FECHA", width / 2, currentY + (isSquare ? 210 : 140));
      ctx.textAlign = "left";
    } else {
      const cols = isSquare ? 2 : 1;
      const rows = Math.ceil(items.length / cols);
      const gap = isSquare ? 28 : 18;
      const itemW = (cardW - gap * (cols - 1)) / cols;
      const itemH = (availH - gap * (rows - 1)) / rows;

      items.forEach((item, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = marginX + col * (itemW + gap);
        const y = currentY + row * (itemH + gap);

        ctx.fillStyle = "#0D152B";
        drawRoundedRect(ctx, x, y, itemW, itemH, 12);
        ctx.fill();
        ctx.strokeStyle = "#1D2B4E";
        ctx.lineWidth = 2;
        ctx.stroke();

        const padX = isSquare ? 38 : 26;
        const padY = isSquare ? 42 : 30;

        ctx.fillStyle = "#FDB827";
        ctx.font = `bold ${isSquare ? 22 : 14}px 'Inter', sans-serif`;
        ctx.fillText(`${CATEGORY_LABEL[item.category]} • ${item.matchupLabel}`, x + padX, y + padY);

        ctx.fillStyle = "#F4F7FC";
        ctx.font = `bold ${isSquare ? 40 : 24}px 'Inter', sans-serif`;
        ctx.fillText(item.entityName, x + padX, y + padY + (isSquare ? 62 : 36), itemW - padX * 2);

        ctx.fillStyle = "#C7D2EE";
        ctx.font = `${isSquare ? 30 : 18}px 'Inter', sans-serif`;
        ctx.fillText(item.label, x + padX, y + padY + (isSquare ? 112 : 66), itemW - padX * 2);

        const pct = item.probability * 100;
        const pctColor = pct >= 70 ? "#34D399" : "#FDB827";
        ctx.fillStyle = pctColor;
        ctx.font = `900 ${isSquare ? 84 : 46}px 'Inter', sans-serif`;
        ctx.fillText(`${pct.toFixed(1)}%`, x + padX, y + itemH - (isSquare ? 88 : 54));

        const sub =
          item.hitRate && item.hitRate.games > 0
            ? `Acierto temp.: ${item.hitRate.hits}/${item.hitRate.games} · ${item.subtitle}`
            : item.subtitle;
        ctx.fillStyle = "#9BAAD0";
        ctx.font = `${isSquare ? 24 : 14}px 'Inter', sans-serif`;
        ctx.fillText(sub, x + padX, y + itemH - (isSquare ? 38 : 24), itemW - padX * 2);

        // Barra inferior
        const barW = itemW - padX * 2;
        const barH = isSquare ? 12 : 7;
        const barY = y + itemH - (isSquare ? 18 : 10);
        ctx.fillStyle = "#1D2B4E";
        ctx.fillRect(x + padX, barY, barW, barH);
        ctx.fillStyle = pctColor;
        ctx.fillRect(x + padX, barY, (barW * Math.min(100, pct)) / 100, barH);
      });
    }
  } else if (projections.length === 0) {
    ctx.fillStyle = "#0D152B";
    drawRoundedRect(ctx, marginX, currentY + 40, cardW, isSquare ? 360 : 200, 12);
    ctx.fill();
    ctx.strokeStyle = "#1D2B4E";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#FDB827";
    ctx.font = `bold ${isSquare ? 36 : 20}px 'Inter', sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("SIN ENCUENTROS OFICIALES PROGRAMADOS", width / 2, currentY + (isSquare ? 190 : 120));
    ctx.fillStyle = "#9BAAD0";
    ctx.font = `${isSquare ? 24 : 14}px 'Inter', sans-serif`;
    ctx.fillText("Consulta la cartelera oficial LVBP", width / 2, currentY + (isSquare ? 245 : 155));
    ctx.textAlign = "left";
  } else {
    const gamesCount = Math.min(4, projections.length);
    const cardGap = isSquare ? 28 : 16;
    const cardH = (availH - cardGap * (gamesCount - 1)) / gamesCount;

    for (let i = 0; i < gamesCount; i++) {
      const game = projections[i];
      const cardY = currentY + i * (cardH + cardGap);

      ctx.fillStyle = "#0D152B";
      drawRoundedRect(ctx, marginX, cardY, cardW, cardH, 12);
      ctx.fill();
      ctx.strokeStyle = "#1D2B4E";
      ctx.lineWidth = 2;
      ctx.stroke();

      const homeLogo = logoMap.get(game.homeTeamId);
      const awayLogo = logoMap.get(game.awayTeamId);
      const logoSz = isSquare ? 64 : 36;

      const awayRowY = cardY + cardH * 0.34;
      if (awayLogo) ctx.drawImage(awayLogo, marginX + (isSquare ? 28 : 16), awayRowY - logoSz * 0.7, logoSz, logoSz);
      ctx.fillStyle = "#F4F7FC";
      ctx.font = `bold ${isSquare ? 34 : 18}px 'Inter', sans-serif`;
      ctx.fillText(game.awayTeamAbbr, marginX + (isSquare ? 108 : 60), awayRowY);

      ctx.fillStyle = "#9BAAD0";
      ctx.font = `${isSquare ? 22 : 12}px 'Inter', sans-serif`;
      ctx.fillText(
        game.awayProbableStarter ? game.awayProbableStarter : "Por confirmar",
        marginX + (isSquare ? 196 : 112),
        awayRowY,
        cardW * 0.25
      );

      const homeRowY = cardY + cardH * 0.72;
      if (homeLogo) ctx.drawImage(homeLogo, marginX + (isSquare ? 28 : 16), homeRowY - logoSz * 0.7, logoSz, logoSz);
      ctx.fillStyle = "#F4F7FC";
      ctx.font = `bold ${isSquare ? 34 : 18}px 'Inter', sans-serif`;
      ctx.fillText(game.homeTeamAbbr, marginX + (isSquare ? 108 : 60), homeRowY);

      ctx.fillStyle = "#9BAAD0";
      ctx.font = `${isSquare ? 22 : 12}px 'Inter', sans-serif`;
      ctx.fillText(
        game.homeProbableStarter ? game.homeProbableStarter : "Por confirmar",
        marginX + (isSquare ? 196 : 112),
        homeRowY,
        cardW * 0.25
      );

      // Columna Prob. Victoria
      const colWinX = marginX + cardW * 0.44;
      ctx.fillStyle = "#7082AD";
      ctx.font = `bold ${isSquare ? 18 : 10}px 'Inter', sans-serif`;
      ctx.fillText("VICTORIA", colWinX, cardY + cardH * 0.2);

      ctx.fillStyle = game.model.awayWinProb >= 0.5 ? "#FDB827" : "#C7D2EE";
      ctx.font = `bold ${isSquare ? 34 : 17}px 'Inter', sans-serif`;
      ctx.fillText(`${(game.model.awayWinProb * 100).toFixed(1)}%`, colWinX, awayRowY);

      ctx.fillStyle = game.model.homeWinProb >= 0.5 ? "#FDB827" : "#C7D2EE";
      ctx.fillText(`${(game.model.homeWinProb * 100).toFixed(1)}%`, colWinX, homeRowY);

      // Columna Carreras Proy.
      const colRunsX = marginX + cardW * 0.62;
      ctx.fillStyle = "#7082AD";
      ctx.font = `bold ${isSquare ? 18 : 10}px 'Inter', sans-serif`;
      ctx.fillText("PROY. C", colRunsX, cardY + cardH * 0.2);

      ctx.fillStyle = "#F4F7FC";
      ctx.font = `bold ${isSquare ? 30 : 16}px 'Inter', sans-serif`;
      ctx.fillText(game.model.awayExpectedRuns.toFixed(1), colRunsX, awayRowY);
      ctx.fillText(game.model.homeExpectedRuns.toFixed(1), colRunsX, homeRowY);

      // Columna Props rápidos (Total + NRFI)
      const colPropsX = marginX + cardW * 0.77;
      ctx.fillStyle = "#7082AD";
      ctx.font = `bold ${isSquare ? 18 : 10}px 'Inter', sans-serif`;
      ctx.fillText("TOTAL / 1RO", colPropsX, cardY + cardH * 0.2);

      ctx.fillStyle = "#C7D2EE";
      ctx.font = `bold ${isSquare ? 24 : 13}px 'Inter', sans-serif`;
      ctx.fillText(`Tot: ${game.model.totalExpectedRuns.toFixed(1)}`, colPropsX, awayRowY);
      ctx.fillStyle = "#34D399";
      ctx.fillText(
        `NRFI: ${(game.model.props.firstInning.nrfiProb * 100).toFixed(0)}%`,
        colPropsX,
        homeRowY
      );
    }
  }

  // Pie de página
  const footerY1 = height - (isSquare ? 68 : 44);
  const footerY2 = height - (isSquare ? 36 : 22);

  ctx.fillStyle = "#9BAAD0";
  ctx.font = `${isSquare ? 22 : 12}px 'Inter', sans-serif`;
  ctx.fillText("REPÚBLICA CARAQUISTA • @republicaraquista • Jorge Leonardo Loreto", marginX, footerY1);

  ctx.fillStyle = "#7082AD";
  ctx.font = `italic ${isSquare ? 18 : 10}px 'Inter', sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("Probabilidades calculadas por el modelo estadístico LVBP", width / 2, footerY2);
  ctx.textAlign = "left";

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
