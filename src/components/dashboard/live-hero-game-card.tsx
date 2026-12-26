"use client";

import Link from "next/link";
import Image from "next/image";
import { GameCenterData } from "@/types/game-center";
import { ExternalLink, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface LiveHeroGameCardProps {
  game: GameCenterData;
}

export function LiveHeroGameCard({ game }: LiveHeroGameCardProps) {
  const {
    homeTeam,
    awayTeam,
    linescore,
    count,
    bases,
    batter,
    pitcher,
    venue,
    venueCity,
    winProbability,
  } = game;

  // Detección robusta del estado del juego
  const isLive =
    game.status === "Live" ||
    game.statusLabel?.toLowerCase().includes("vivo") ||
    game.detailedState === "In Progress";

  const isFinal =
    game.status === "Final" ||
    game.statusLabel?.toLowerCase().includes("final") ||
    game.detailedState === "Final";

  // Formato de entrada actual para el encabezado
  const halfText =
    linescore?.inningHalf === "Top" || game.inningHalf === "Alta"
      ? "Alta"
      : linescore?.inningHalf === "Bottom" || game.inningHalf === "Baja"
      ? "Baja"
      : "";

  const inningNum = linescore?.currentInning || game.currentInning || 1;

  const inningLabel = isLive
    ? `${halfText ? `${halfText} de la ` : ""}${inningNum}.ª`
    : isFinal
    ? "Final"
    : "Próximo encuentro";

  // Número de entradas a renderizar en el linescore (mínimo 6, hasta 9 o extras)
  const inningsList = linescore?.innings || [];
  const maxInningsToShow = Math.max(
    6,
    Math.min(9, Math.max(inningNum, inningsList.length))
  );
  const displayInnings = Array.from({ length: maxInningsToShow }, (_, i) => i + 1);

  // Probabilidad de ganar de Leones
  const currentLeonesWp = winProbability?.currentLeonesWp ?? 0.5;
  const currentPct = Math.round(currentLeonesWp * 100);
  const keyPlay = winProbability?.keyPlay;

  // Puntos para la curva de Win Probability SVG
  const trend = winProbability?.trend || [];
  const pointsToRender =
    trend.length > 0
      ? trend
      : [{ leonesWp: 0.5 }, { leonesWp: currentLeonesWp }];

  const svgWidth = 360;
  const svgHeight = 40;

  const polylineCoords = pointsToRender
    .map((pt, i) => {
      const x = (i / Math.max(1, pointsToRender.length - 1)) * svgWidth;
      const clampedWp = Math.max(0.05, Math.min(0.95, pt.leonesWp));
      const y = svgHeight - (clampedWp * (svgHeight - 8) + 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const areaCoords = `0,${svgHeight} ${polylineCoords} ${svgWidth},${svgHeight}`;

  return (
    <section
      aria-label="Juego destacado de Leones del Caracas"
      className="@container rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden"
    >
      {/* ── Barra superior de broadcast: Estado y Sede ── */}
      <div className="px-4 py-2.5 bg-[#070B19]/70 border-b border-[#1D2B4E] flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
            {isLive ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22C55E]" />
              </>
            ) : isFinal ? (
              <span className="inline-flex rounded-full h-2.5 w-2.5 bg-[#7F91BD]" />
            ) : (
              <span className="inline-flex rounded-full h-2.5 w-2.5 bg-[#FDB827]" />
            )}
          </span>
          <span
            className={cn(
              "font-semibold",
              isLive
                ? "text-[#22C55E]"
                : isFinal
                ? "text-[#9BAAD0]"
                : "text-[#FDB827]"
            )}
          >
            {isLive ? `En vivo · ${inningLabel}` : inningLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[#9BAAD0] text-[13px]">
          <MapPin className="w-3.5 h-3.5 text-[#FDB827] shrink-0" aria-hidden="true" />
          <span className="truncate">
            {venue || "Estadio Monumental"} · {venueCity || "Caracas"}
          </span>
        </div>
      </div>

      {/* ── Hoja plana de 3 columnas con @container y divisores 1px ── */}
      <div className="grid grid-cols-1 @[880px]:grid-cols-12 divide-y @[880px]:divide-y-0 @[880px]:divide-x divide-[#1D2B4E]">
        {/* Columna A: Equipos y marcador en font-display tabular-data */}
        <div className="@[880px]:col-span-4 p-4 flex flex-col justify-center divide-y divide-[#1D2B4E]/60">
          {/* Visitante */}
          <div className="flex items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 relative shrink-0 flex items-center justify-center">
                <Image
                  src={awayTeam.logoUrl}
                  alt={awayTeam.name}
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <div className="min-w-0">
                <p
                  className={cn(
                    "font-display text-lg font-bold tracking-tight truncate leading-tight",
                    awayTeam.isLeones ? "text-[#FDB827]" : "text-[#F4F7FC]"
                  )}
                >
                  {awayTeam.name}
                </p>
                <p className="text-[13px] text-[#7F91BD] leading-tight">
                  Visitante
                </p>
              </div>
            </div>
            <span className="font-display text-3xl font-bold tabular-data text-[#F4F7FC] shrink-0">
              {awayTeam.score}
            </span>
          </div>

          {/* Local */}
          <div className="flex items-center justify-between gap-3 pt-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 relative shrink-0 flex items-center justify-center">
                <Image
                  src={homeTeam.logoUrl}
                  alt={homeTeam.name}
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <div className="min-w-0">
                <p
                  className={cn(
                    "font-display text-lg font-bold tracking-tight truncate leading-tight",
                    homeTeam.isLeones ? "text-[#FDB827]" : "text-[#F4F7FC]"
                  )}
                >
                  {homeTeam.name}
                </p>
                <p className="text-[13px] text-[#7F91BD] leading-tight">
                  Local
                </p>
              </div>
            </div>
            <span className="font-display text-3xl font-bold tabular-data text-[#F4F7FC] shrink-0">
              {homeTeam.score}
            </span>
          </div>
        </div>

        {/* Columna B: Linescore + curva SVG de Win Probability */}
        <div className="@[880px]:col-span-5 p-4 flex flex-col justify-between gap-3">
          <div className="overflow-x-auto">
            <table className="w-full text-center text-[13px] tabular-data border-collapse">
              <thead>
                <tr className="text-[#7F91BD] border-b border-[#1D2B4E]">
                  <th className="py-1 pr-2 text-left font-semibold">Equipo</th>
                  {displayInnings.map((inn) => (
                    <th key={inn} className="py-1 px-1.5 font-semibold">
                      {inn}
                    </th>
                  ))}
                  <th className="py-1 px-1.5 font-bold text-[#F4F7FC] border-l border-[#1D2B4E]">
                    C
                  </th>
                  <th className="py-1 px-1.5 font-semibold text-[#9BAAD0]">H</th>
                  <th className="py-1 px-1.5 font-semibold text-[#9BAAD0]">E</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2B4E]/50">
                <tr>
                  <td
                    className={cn(
                      "py-1.5 pr-2 text-left font-bold",
                      awayTeam.isLeones ? "text-[#FDB827]" : "text-[#F4F7FC]"
                    )}
                  >
                    {awayTeam.abbreviation}
                  </td>
                  {displayInnings.map((inn) => {
                    const val = linescore?.innings?.find(
                      (item) => item.num === inn
                    )?.away;
                    return (
                      <td key={inn} className="py-1.5 px-1.5 text-[#9BAAD0]">
                        {val !== null && val !== undefined ? val : "-"}
                      </td>
                    );
                  })}
                  <td className="py-1.5 px-1.5 font-bold text-[#F4F7FC] border-l border-[#1D2B4E]">
                    {awayTeam.score}
                  </td>
                  <td className="py-1.5 px-1.5 text-[#9BAAD0]">{awayTeam.hits}</td>
                  <td className="py-1.5 px-1.5 text-[#7F91BD]">{awayTeam.errors}</td>
                </tr>
                <tr>
                  <td
                    className={cn(
                      "py-1.5 pr-2 text-left font-bold",
                      homeTeam.isLeones ? "text-[#FDB827]" : "text-[#F4F7FC]"
                    )}
                  >
                    {homeTeam.abbreviation}
                  </td>
                  {displayInnings.map((inn) => {
                    const val = linescore?.innings?.find(
                      (item) => item.num === inn
                    )?.home;
                    return (
                      <td key={inn} className="py-1.5 px-1.5 text-[#9BAAD0]">
                        {val !== null && val !== undefined ? val : "-"}
                      </td>
                    );
                  })}
                  <td className="py-1.5 px-1.5 font-bold text-[#F4F7FC] border-l border-[#1D2B4E]">
                    {homeTeam.score}
                  </td>
                  <td className="py-1.5 px-1.5 text-[#9BAAD0]">{homeTeam.hits}</td>
                  <td className="py-1.5 px-1.5 text-[#7F91BD]">{homeTeam.errors}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Curva de Probabilidad de Ganar */}
          <div className="pt-2.5 border-t border-[#1D2B4E]/70 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="text-[#9BAAD0] font-medium">
                Probabilidad de ganar
              </span>
              <span className="font-bold tabular-data text-[#FDB827]">
                {currentPct}% Leones
              </span>
            </div>

            <div className="h-9 w-full">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                preserveAspectRatio="none"
                role="img"
                aria-label={`Curva de probabilidad de victoria: ${currentPct}% Leones`}
                className="w-full h-full overflow-visible"
              >
                <defs>
                  <linearGradient
                    id="liveHeroWpGrad"
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#FDB827" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#FDB827" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <polygon points={areaCoords} fill="url(#liveHeroWpGrad)" />
                <line
                  x1="0"
                  y1={svgHeight / 2}
                  x2={svgWidth}
                  y2={svgHeight / 2}
                  stroke="#1D2B4E"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <polyline
                  fill="none"
                  stroke="#FDB827"
                  strokeWidth="2"
                  points={polylineCoords}
                />
              </svg>
            </div>

            {keyPlay && (
              <p className="text-[13px] text-[#7F91BD] truncate" title={keyPlay.description}>
                Clave: {keyPlay.description} ({keyPlay.deltaWpaText})
              </p>
            )}
          </div>
        </div>

        {/* Columna C: Diamante SVG + Conteo/Outs + Duelo + Link a Game Center */}
        <div className="@[880px]:col-span-3 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center gap-3.5">
            {/* Diamante SVG */}
            <div className="w-14 h-14 shrink-0">
              <svg
                viewBox="0 0 56 56"
                role="img"
                aria-label={`Corredores en base: ${
                  [
                    bases?.first?.occupied ? "primera" : "",
                    bases?.second?.occupied ? "segunda" : "",
                    bases?.third?.occupied ? "tercera" : "",
                  ]
                    .filter(Boolean)
                    .join(", ") || "bases limpias"
                }`}
                className="w-full h-full"
              >
                {/* 2da Base */}
                <rect
                  x="24"
                  y="6"
                  width="8"
                  height="8"
                  transform="rotate(45 28 10)"
                  className={cn(
                    "transition-colors",
                    bases?.second?.occupied
                      ? "fill-[#FDB827] stroke-[#FDB827]"
                      : "fill-[#121D3A] stroke-[#7F91BD]"
                  )}
                  strokeWidth="1.5"
                />
                {/* 3ra Base */}
                <rect
                  x="8"
                  y="22"
                  width="8"
                  height="8"
                  transform="rotate(45 12 26)"
                  className={cn(
                    "transition-colors",
                    bases?.third?.occupied
                      ? "fill-[#FDB827] stroke-[#FDB827]"
                      : "fill-[#121D3A] stroke-[#7F91BD]"
                  )}
                  strokeWidth="1.5"
                />
                {/* 1ra Base */}
                <rect
                  x="40"
                  y="22"
                  width="8"
                  height="8"
                  transform="rotate(45 44 26)"
                  className={cn(
                    "transition-colors",
                    bases?.first?.occupied
                      ? "fill-[#FDB827] stroke-[#FDB827]"
                      : "fill-[#121D3A] stroke-[#7F91BD]"
                  )}
                  strokeWidth="1.5"
                />
                {/* Home Plate */}
                <polygon
                  points="28,42 34,46 34,50 22,50 22,46"
                  className="fill-[#9BAAD0] stroke-[#7F91BD]"
                  strokeWidth="1"
                />
              </svg>
            </div>

            {/* Conteo y duelo */}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2.5 text-[13px] font-semibold tabular-data">
                <span className="text-[#9BAAD0]">
                  B <strong className="text-[#34D399]">{count?.balls ?? 0}</strong>
                </span>
                <span className="text-[#9BAAD0]">
                  S <strong className="text-[#FDB827]">{count?.strikes ?? 0}</strong>
                </span>
                <span className="text-[#9BAAD0]">
                  O <strong className="text-[#F87171]">{count?.outs ?? 0}</strong>
                </span>
              </div>

              <div className="text-[13px] space-y-0.5 leading-snug">
                <p className="truncate">
                  <span className="text-[#7F91BD]">Bate: </span>
                  <span className="font-semibold text-[#F4F7FC]">
                    {batter?.name || "En espera"}
                  </span>
                </p>
                <p className="truncate">
                  <span className="text-[#7F91BD]">Lanza: </span>
                  <span className="font-semibold text-[#F4F7FC]">
                    {pitcher?.name || "Por anunciar"}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/game-center"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md bg-[#121D3A] border border-[#2A3D6B] hover:border-[#FDB827] text-[#FDB827] text-[13px] font-semibold transition-colors"
          >
            <span>Abrir Game Center</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
