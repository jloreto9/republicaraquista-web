"use client";

import { useState } from "react";
import {
  GameCenterWinProbability,
  GameCenterWinProbabilityPoint,
} from "@/types/game-center";
import { TrendingUp, Activity } from "lucide-react";

interface GameWinProbabilityCardProps {
  data?: GameCenterWinProbability;
  homeTeamName: string;
  awayTeamName: string;
  status: string;
}

export function GameWinProbabilityCard({
  data,
  homeTeamName,
  awayTeamName,
  status,
}: GameWinProbabilityCardProps) {
  const [hoveredPoint, setHoveredPoint] =
    useState<GameCenterWinProbabilityPoint | null>(null);

  const isLive = status === "Live";
  const points = data?.trend || [];
  const currentLeonesWp = data?.currentLeonesWp ?? 0.5;
  const currentPct = Math.round(currentLeonesWp * 100);
  const rivalPct = 100 - currentPct;

  const keyPlay = data?.keyPlay;

  if (!points || points.length === 0) {
    return (
      <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
              Probabilidad de ganar (Win Expectancy)
            </h3>
          </div>
          <span className="text-xs text-[#7F91BD]">
            {isLive ? "En curso" : "Pre-juego"}
          </span>
        </div>

        <div className="h-28 flex flex-col items-center justify-center text-center space-y-1.5 border border-dashed border-[#1D2B4E] rounded-md bg-[#070B19]">
          <span className="text-[13px] font-bold tabular-data text-[#FDB827]">
            50% – 50%
          </span>
          <p className="text-xs text-[#9BAAD0] max-w-xs">
            Paridad inicial. La curva en tiempo real se trazará jugada a jugada
            mediante la matriz Tango RE24 una vez inicie el encuentro.
          </p>
        </div>
      </div>
    );
  }

  const svgWidth = 600;
  const svgHeight = 140;
  const padLeft = 20;
  const padRight = 20;
  const padTop = 30;
  const padBottom = 20;

  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;

  const total = Math.max(points.length, 1);
  const getX = (idx: number) =>
    padLeft + (idx / Math.max(total - 1, 1)) * chartW;
  const getY = (wp: number) =>
    padTop + (1 - Math.max(0, Math.min(1, wp))) * chartH;

  const linePoints = points
    .map((p, i) => `${getX(i).toFixed(1)},${getY(p.leonesWp).toFixed(1)}`)
    .join(" ");

  const areaPath =
    `M ${getX(0).toFixed(1)},${(padTop + chartH).toFixed(1)} ` +
    points
      .map((p, i) => `L ${getX(i).toFixed(1)},${getY(p.leonesWp).toFixed(1)}`)
      .join(" ") +
    ` L ${getX(total - 1).toFixed(1)},${(padTop + chartH).toFixed(1)} Z`;

  let keyPlayIndex = -1;
  if (keyPlay) {
    let maxDeltaFound = 0;
    points.forEach((p, idx) => {
      if (Math.abs(p.deltaWpa) > maxDeltaFound) {
        maxDeltaFound = Math.abs(p.deltaWpa);
        keyPlayIndex = idx;
      }
    });
  }

  const keyPoint = keyPlayIndex >= 0 ? points[keyPlayIndex] : null;
  const keyX = keyPlayIndex >= 0 ? getX(keyPlayIndex) : 0;
  const keyY = keyPlayIndex >= 0 && keyPoint ? getY(keyPoint.leonesWp) : 0;

  const lastIndex = points.length - 1;
  const lastPoint = points[lastIndex];
  const lastX = getX(lastIndex);
  const lastY = lastPoint
    ? getY(lastPoint.leonesWp)
    : getY(currentLeonesWp);

  return (
    <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-3 relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1D2B4E]">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
            Probabilidad de ganar
          </h3>
        </div>

        <div className="flex items-center gap-2 text-[13px] tabular-data">
          <span className="font-bold text-[#FDB827]">{currentPct}% Leones</span>
          <span className="text-[#7F91BD]">·</span>
          <span className="text-[#9BAAD0] font-medium">
            {rivalPct}% {data?.isLeonesHome ? awayTeamName : homeTeamName}
          </span>
        </div>
      </div>

      <div className="relative w-full aspect-[24/7] min-h-[140px] max-h-[180px] select-none">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label={`Gráfico de probabilidad de victoria: ${currentPct}% Leones`}
          className="w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="leonesGoldGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDB827" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#FDB827" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          <line
            x1={padLeft}
            y1={getY(0.5)}
            x2={svgWidth - padRight}
            y2={getY(0.5)}
            stroke="#2A3D6B"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          <path d={areaPath} fill="url(#leonesGoldGradient)" />

          <polyline
            fill="none"
            stroke="#FDB827"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={linePoints}
          />

          {keyPoint && keyPlay && (
            <g>
              <line
                x1={keyX}
                y1={keyY}
                x2={keyX}
                y2={Math.max(16, keyY - 24)}
                stroke="#FDB827"
                strokeWidth="1"
                strokeDasharray="2 2"
                opacity="0.8"
              />
              <circle cx={keyX} cy={keyY} r="4.5" fill="#FDB827" />
              <circle
                cx={keyX}
                cy={keyY}
                r="7"
                fill="none"
                stroke="#FDB827"
                strokeWidth="1.5"
                opacity="0.4"
              />

              <g
                transform={`translate(${Math.min(
                  svgWidth - 95,
                  Math.max(95, keyX)
                )}, ${Math.max(16, keyY - 26)})`}
              >
                <rect
                  x="-85"
                  y="-12"
                  width="170"
                  height="16"
                  rx="4"
                  fill="#070B19"
                  stroke="#FDB827"
                  strokeWidth="0.8"
                />
                <text
                  textAnchor="middle"
                  y="0"
                  fill="#FDB827"
                  fontSize="8.5"
                  fontWeight="bold"
                >
                  {keyPlay.description
                    ? `${keyPlay.description.slice(0, 24)} · ${keyPlay.deltaWpaText}`
                    : `Jugada clave · ${keyPlay.deltaWpaText}`}
                </text>
              </g>
            </g>
          )}

          {/* Punto final actual */}
          <circle
            cx={lastX}
            cy={lastY}
            r="4.5"
            fill="#FDB827"
            stroke="#070B19"
            strokeWidth="2"
          />
          {isLive && (
            <circle
              cx={lastX}
              cy={lastY}
              r="8"
              fill="none"
              stroke="#FDB827"
              strokeWidth="1"
              className="animate-ping"
              opacity="0.6"
            />
          )}

          {points.map((p, i) => (
            <rect
              key={i}
              x={getX(i) - chartW / total / 2}
              y={padTop}
              width={chartW / total}
              height={chartH}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoveredPoint(p)}
              onMouseLeave={() => setHoveredPoint(null)}
              onTouchStart={() => setHoveredPoint(p)}
            />
          ))}
        </svg>

        {hoveredPoint && (
          <div className="absolute top-2 right-2 pointer-events-none bg-[#070B19] border border-[#2A3D6B] rounded-md p-2.5 text-xs tabular-data z-20 max-w-xs">
            <div className="flex items-center justify-between text-[#FDB827] font-bold border-b border-[#1D2B4E] pb-1 mb-1 gap-3">
              <span>
                {hoveredPoint.half} {hoveredPoint.inning}.ª
              </span>
              <span>{Math.round(hoveredPoint.leonesWp * 100)}% Leones</span>
            </div>
            <p className="text-[#F4F7FC] line-clamp-2 text-xs">
              {hoveredPoint.description}
            </p>
            <div className="flex items-center justify-between mt-1 text-[#9BAAD0] text-[11px]">
              <span>Marcador: {hoveredPoint.scoreStr}</span>
              <span
                className={
                  hoveredPoint.deltaWpa >= 0
                    ? "text-[#34D399] font-bold"
                    : "text-[#F87171] font-bold"
                }
              >
                {hoveredPoint.deltaWpa >= 0 ? "+" : ""}
                {Math.round(hoveredPoint.deltaWpa * 100)}% WPA
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-[#7F91BD] pt-2 border-t border-[#1D2B4E]">
        <span>Matriz Tango RE24 · 24 Estados</span>
        <span>Línea media: 50% paridad</span>
      </div>
    </div>
  );
}
