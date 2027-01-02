import type {
  QuinielaPickStatus,
  QuinielaProfileSummary,
  QuinielaRetoLeones,
  QuinielaSlateGame,
} from "@/types/quiniela";

export interface QuinielaCardRenderInput {
  mode: "pre-game" | "post-game";
  isPractice: boolean;
  gameDate: string;
  profile: QuinielaProfileSummary | null;
  games: QuinielaSlateGame[];
  retoLeones: QuinielaRetoLeones | null;
  selectedWinners: Record<number, string>;
  selectedRetoTotal: "over" | "under" | null;
  selectedRetoHr: "yes" | "no" | null;
  summary?: {
    pointsEarned: number;
    winnersCorrect: number;
    winnersTotal: number;
    retoCorrect: number;
    retoTotal: number;
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function statusBadgeStyle(status: QuinielaPickStatus): {
  bg: string;
  text: string;
  label: string;
} {
  if (status === "won") {
    return { bg: "rgba(16, 185, 129, 0.22)", text: "#34D399", label: "ACIERTO" };
  }
  if (status === "lost") {
    return { bg: "rgba(239, 68, 68, 0.22)", text: "#F87171", label: "FALLO" };
  }
  if (status === "void") {
    return { bg: "rgba(148, 163, 184, 0.2)", text: "#CBD5E1", label: "ANULADO" };
  }
  return { bg: "rgba(212, 175, 55, 0.2)", text: "#FACC15", label: "PENDIENTE" };
}

export async function renderQuinielaCardCanvas(
  input: QuinielaCardRenderInput
): Promise<HTMLCanvasElement> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("No se pudo inicializar el contexto Canvas.");
  }

  // Fondo Dark Navy degradado sutil
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#060B16");
  bg.addColorStop(0.55, "#0B1426");
  bg.addColorStop(1, "#050912");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Halo dorado superior discreto
  const glow = ctx.createRadialGradient(width * 0.5, 120, 40, width * 0.5, 120, 560);
  glow.addColorStop(0, "rgba(212, 175, 55, 0.16)");
  glow.addColorStop(1, "rgba(212, 175, 55, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, 620);

  // Barra superior de marca
  ctx.fillStyle = "#D4AF37";
  ctx.font = "800 26px system-ui, -apple-system, sans-serif";
  ctx.fillText("REPUBLICARAQUISTAPP · LA QUINIELA CARAQUISTA", 64, 86);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  const dateLabel = input.isPractice
    ? `MODO PRÁCTICA · ${input.gameDate}`
    : `JORNADA LVBP · ${input.gameDate}`;
  ctx.fillText(dateLabel, 64, 124);

  // Título principal
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "900 54px system-ui, -apple-system, sans-serif";
  const headline =
    input.mode === "post-game"
      ? "MI RESULTADO DE LA JORNADA"
      : "MIS PRONÓSTICOS DE HOY";
  ctx.fillText(headline, 64, 198);

  // Bloque de perfil / KPIs
  drawRoundedRect(ctx, 64, 228, width - 128, 122, 22);
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(212, 175, 55, 0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const aliasText = input.profile ? `@${input.profile.alias}` : "Fanático Caraquista";
  const rankText = input.profile ? input.profile.rank.label : "Modo Práctica";
  const posText =
    input.profile?.position ? ` · Posición #${input.profile.position}` : "";
  const streakText = input.profile
    ? `Racha: ${input.profile.currentStreak} ${input.profile.currentStreak === 1 ? "jornada" : "jornadas"}`
    : "Sin puntos oficiales";

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 34px system-ui, -apple-system, sans-serif";
  ctx.fillText(aliasText, 96, 282);

  ctx.fillStyle = "#D4AF37";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${rankText}${posText} · ${streakText}`, 96, 322);

  // KPI derecho (puntos potenciales o ganados)
  let potentialPoints = 0;
  for (const g of input.games) {
    const sel = input.selectedWinners[g.gameId] ?? g.userPick?.selection;
    if (sel === String(g.homeTeam.id)) potentialPoints += g.homePotentialPoints;
    else if (sel === String(g.awayTeam.id)) potentialPoints += g.awayPotentialPoints;
  }
  if (input.retoLeones) {
    if (input.selectedRetoTotal ?? input.retoLeones.totalPick?.selection) {
      potentialPoints += input.retoLeones.totalPointsReward;
    }
    if (input.selectedRetoHr ?? input.retoLeones.hrPick?.selection) {
      potentialPoints += input.retoLeones.hrPointsReward;
    }
  }

  const rightLabel =
    input.mode === "post-game"
      ? `ACIERTOS ${input.summary?.winnersCorrect ?? 0}/${input.summary?.winnersTotal ?? 0}${
          (input.summary?.retoTotal ?? 0) > 0
            ? ` · RETO ${input.summary?.retoCorrect ?? 0}/${input.summary?.retoTotal ?? 0}`
            : ""
        }`
      : "PUNTOS EN JUEGO";
  const rightValue =
    input.mode === "post-game"
      ? `+${input.summary?.pointsEarned ?? 0} PTS`
      : `Hasta +${potentialPoints} PTS`;

  ctx.textAlign = "right";
  ctx.fillStyle = "#94A3B8";
  ctx.font = "700 20px system-ui, -apple-system, sans-serif";
  ctx.fillText(rightLabel, width - 96, 276);

  ctx.fillStyle = "#FACC15";
  ctx.font = "900 38px system-ui, -apple-system, sans-serif";
  ctx.fillText(rightValue, width - 96, 324);
  ctx.textAlign = "left";

  let cursorY = 382;

  // Bloque Reto Leones
  if (input.retoLeones) {
    drawRoundedRect(ctx, 64, cursorY, width - 128, 168, 22);
    ctx.fillStyle = "rgba(212, 175, 55, 0.11)";
    ctx.fill();
    ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#FACC15";
    ctx.font = "800 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      `RETO LEONES · CARACAS vs ${input.retoLeones.opponent.shortName.toUpperCase()}`,
      96,
      cursorY + 46
    );

    const totalSel =
      input.selectedRetoTotal ??
      (input.retoLeones.totalPick?.selection as "over" | "under" | undefined) ??
      null;
    const hrSel =
      input.selectedRetoHr ??
      (input.retoLeones.hrPick?.selection as "yes" | "no" | undefined) ??
      null;

    ctx.fillStyle = "#E2E8F0";
    ctx.font = "700 26px system-ui, -apple-system, sans-serif";
    const totalTxt = totalSel
      ? totalSel === "over"
        ? `Alta ${input.retoLeones.totalLine} carreras (+${input.retoLeones.totalPointsReward} pts)`
        : `Baja ${input.retoLeones.totalLine} carreras (+${input.retoLeones.totalPointsReward} pts)`
      : "Sin selección";
    const hrTxt = hrSel
      ? hrSel === "yes"
        ? `Jonrón de Leones: SÍ (+${input.retoLeones.hrPointsReward} pts)`
        : `Jonrón de Leones: NO (+${input.retoLeones.hrPointsReward} pts)`
      : "Sin selección";

    ctx.fillText(`1. Total carreras: ${totalTxt}`, 96, cursorY + 96);
    ctx.fillText(`2. Poder caraquista: ${hrTxt}`, 96, cursorY + 138);

    cursorY += 196;
  }

  // Lista de partidos de la jornada (máximo 5 en tarjeta para mantener legibilidad)
  ctx.fillStyle = "#94A3B8";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("GANADORES DE LA JORNADA LVBP", 64, cursorY + 18);
  cursorY += 36;

  const visibleGames = input.games.slice(0, 5);
  const rowH = 112;
  const rowGap = 16;

  for (const g of visibleGames) {
    drawRoundedRect(ctx, 64, cursorY, width - 128, rowH, 18);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const sel = input.selectedWinners[g.gameId] ?? g.userPick?.selection ?? null;
    const pickedHome = sel === String(g.homeTeam.id);
    const pickedAway = sel === String(g.awayTeam.id);

    ctx.fillStyle = "#CBD5E1";
    ctx.font = "700 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${g.awayTeam.shortName} @ ${g.homeTeam.shortName}`, 96, cursorY + 42);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 28px system-ui, -apple-system, sans-serif";
    const pickLabel = pickedHome
      ? `Pronóstico: ${g.homeTeam.shortName} (+${g.homePotentialPoints} pts)`
      : pickedAway
        ? `Pronóstico: ${g.awayTeam.shortName} (+${g.awayPotentialPoints} pts)`
        : "Sin pronóstico";
    ctx.fillText(pickLabel, 96, cursorY + 84);

    if (input.mode === "post-game" && g.userPick) {
      const badge = statusBadgeStyle(g.userPick.status);
      drawRoundedRect(ctx, width - 270, cursorY + 32, 174, 48, 12);
      ctx.fillStyle = badge.bg;
      ctx.fill();
      ctx.fillStyle = badge.text;
      ctx.textAlign = "center";
      ctx.font = "800 20px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        g.userPick.status === "won"
          ? `+${g.userPick.pointsAwarded} PTS`
          : badge.label,
        width - 183,
        cursorY + 63
      );
      ctx.textAlign = "left";
    } else if (g.homeScore != null && g.awayScore != null && g.isFinal) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#94A3B8";
      ctx.font = "800 26px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        `${g.awayTeam.abbr} ${g.awayScore} - ${g.homeScore} ${g.homeTeam.abbr}`,
        width - 96,
        cursorY + 66
      );
      ctx.textAlign = "left";
    }

    cursorY += rowH + rowGap;
  }

  // Pie de marca
  ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
  ctx.fillRect(64, height - 108, width - 128, 1.5);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("Juega gratis en republicaraquistapp.com/quiniela", 64, height - 56);

  ctx.textAlign = "right";
  ctx.fillStyle = "#D4AF37";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("@RepubliCaraquista", width - 64, height - 56);
  ctx.textAlign = "left";

  return canvas;
}
