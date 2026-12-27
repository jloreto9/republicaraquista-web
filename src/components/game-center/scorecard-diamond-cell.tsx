"use client";

import { useState } from "react";
import { ScorecardCell } from "@/types/scorecard";

interface ScorecardDiamondCellProps {
  cells?: ScorecardCell[];
  openTooltipDown?: boolean;
  alignTooltipLeft?: boolean;
}

export function ScorecardDiamondCell({
  cells,
  openTooltipDown = false,
  alignTooltipLeft = false,
}: ScorecardDiamondCellProps) {
  const [activeTooltip, setActiveTooltip] = useState<ScorecardCell | null>(null);

  if (!cells || cells.length === 0) {
    return (
      <div className="w-[84px] h-[84px] min-w-[84px] border-r border-b border-[#1D2B4E]/60 flex items-center justify-center bg-[#070B19]/40">
        <span className="text-[#2A3D6B] text-xs select-none">·</span>
      </div>
    );
  }

  return (
    <div className="flex items-center min-w-[84px] h-[84px] border-r border-b border-[#1D2B4E]/60 bg-[#070B19]/60 divide-x divide-[#1D2B4E]/40 relative">
      {cells.map((cell) => {
        const {
          diamond,
          eventCode,
          outNumber,
          rbi,
          countText,
          isHit,
          isScoringPlay,
        } = cell;

        let textColor = "text-[#9BAAD0]";
        if (eventCode === "HR" || isScoringPlay || diamond.scored) {
          textColor = "text-[#FDB827] font-bold";
        } else if (cell.isGhostRunner) {
          textColor = "text-violet-300 font-bold";
        } else if (isHit) {
          textColor = "text-[#34D399] font-bold";
        } else if (eventCode === "K" || eventCode === "ꓘ") {
          textColor = "text-[#F87171] font-bold";
        } else if (
          eventCode.startsWith("BB") ||
          eventCode === "IBB" ||
          eventCode === "HBP"
        ) {
          textColor = "text-[#5A98D4] font-bold";
        } else if (cell.isOut) {
          textColor = "text-[#9BAAD0] font-semibold";
        }

        const pathColor = diamond.scored
          ? "#FDB827"
          : cell.isGhostRunner
          ? "#A78BFA"
          : isHit
          ? "#34D399"
          : "#5A98D4";

        const reach1BTo2B = diamond.reach2B && !cell.isGhostRunner;

        return (
          <div
            key={cell.playId}
            className="w-[84px] h-[84px] min-w-[84px] relative p-1 flex items-center justify-center hover:bg-[#121D3A] transition-colors cursor-pointer group"
            onClick={() => setActiveTooltip(activeTooltip === cell ? null : cell)}
            onMouseEnter={() => setActiveTooltip(cell)}
            onMouseLeave={() => setActiveTooltip(null)}
          >
            {cell.isPitchingChange && (
              <svg
                viewBox="0 0 84 84"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <polyline
                  points="1.5,34 1.5,1.5 82.5,1.5 82.5,34"
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="3"
                  strokeLinecap="square"
                />
              </svg>
            )}

            <svg viewBox="0 0 100 100" className="w-full h-full">
              <defs>
                <linearGradient
                  id={`goldGrad-${cell.playId}`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#FDB827" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#D97706" stopOpacity="0.2" />
                </linearGradient>
                <linearGradient
                  id={`emeraldGrad-${cell.playId}`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#34D399" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#059669" stopOpacity="0.12" />
                </linearGradient>
              </defs>

              <polygon
                points="50,18 82,50 50,82 18,50"
                fill={
                  diamond.scored
                    ? `url(#goldGrad-${cell.playId})`
                    : diamond.reach3B
                    ? `url(#emeraldGrad-${cell.playId})`
                    : "rgba(13, 21, 43, 0.5)"
                }
              />

              <line
                x1="50"
                y1="82"
                x2="82"
                y2="50"
                stroke={diamond.reach1B ? pathColor : "#1D2B4E"}
                strokeWidth={diamond.reach1B ? "3.5" : "1.5"}
                strokeLinecap="round"
              />
              <line
                x1="82"
                y1="50"
                x2="50"
                y2="18"
                stroke={reach1BTo2B ? pathColor : "#1D2B4E"}
                strokeWidth={reach1BTo2B ? "3.5" : "1.5"}
                strokeLinecap="round"
              />
              <line
                x1="50"
                y1="18"
                x2="18"
                y2="50"
                stroke={diamond.reach3B ? pathColor : "#1D2B4E"}
                strokeWidth={diamond.reach3B ? "3.5" : "1.5"}
                strokeLinecap="round"
              />
              <line
                x1="18"
                y1="50"
                x2="50"
                y2="82"
                stroke={diamond.scored ? pathColor : "#1D2B4E"}
                strokeWidth={diamond.scored ? "3.5" : "1.5"}
                strokeLinecap="round"
              />

              {diamond.outAt &&
                (diamond.reach1B || diamond.outAt !== "1B") &&
                (() => {
                  const seg =
                    diamond.outAt === "2B"
                      ? {
                          x1: 82,
                          y1: 50,
                          x2: 66,
                          y2: 34,
                          tx1: 62,
                          ty1: 38,
                          tx2: 70,
                          ty2: 30,
                        }
                      : diamond.outAt === "3B"
                      ? {
                          x1: 50,
                          y1: 18,
                          x2: 34,
                          y2: 34,
                          tx1: 30,
                          ty1: 30,
                          tx2: 38,
                          ty2: 38,
                        }
                      : diamond.outAt === "HP"
                      ? {
                          x1: 18,
                          y1: 50,
                          x2: 34,
                          y2: 66,
                          tx1: 30,
                          ty1: 70,
                          tx2: 38,
                          ty2: 62,
                        }
                      : {
                          x1: 50,
                          y1: 82,
                          x2: 66,
                          y2: 66,
                          tx1: 62,
                          ty1: 62,
                          tx2: 70,
                          ty2: 70,
                        };
                  return (
                    <g>
                      <line
                        x1={seg.x1}
                        y1={seg.y1}
                        x2={seg.x2}
                        y2={seg.y2}
                        stroke="#F87171"
                        strokeWidth="3"
                        strokeDasharray="3 2"
                        strokeLinecap="round"
                      />
                      <line
                        x1={seg.tx1}
                        y1={seg.ty1}
                        x2={seg.tx2}
                        y2={seg.ty2}
                        stroke="#F87171"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })()}

              <circle
                cx="82"
                cy="50"
                r="2.5"
                fill={diamond.reach1B ? pathColor : "#2A3D6B"}
              />
              <circle
                cx="50"
                cy="18"
                r={cell.isGhostRunner ? "3.5" : "2.5"}
                fill={diamond.reach2B ? pathColor : "#2A3D6B"}
              />
              <circle
                cx="18"
                cy="50"
                r="2.5"
                fill={diamond.reach3B ? pathColor : "#2A3D6B"}
              />
              <polygon
                points="50,85 47,81 53,81"
                fill={diamond.scored ? pathColor : "#2A3D6B"}
              />

              <text
                x="50"
                y={cell.outEvent ? "47" : "53"}
                textAnchor="middle"
                dominantBaseline="central"
                className={`select-none ${
                  eventCode.length > 3 ? "text-[11px]" : "text-[13px]"
                } ${textColor}`}
                fill="currentColor"
              >
                {eventCode}
              </text>
              {cell.outEvent && (
                <text
                  x="50"
                  y="62"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-[8.5px] font-bold fill-[#F87171] select-none"
                >
                  {cell.outEvent}
                </text>
              )}

              {countText && (
                <text
                  x="82"
                  y="87"
                  textAnchor="end"
                  className="text-[9px] fill-[#7F91BD] select-none"
                >
                  {countText}
                </text>
              )}

              {rbi > 0 && (
                <text
                  x="16"
                  y="87"
                  textAnchor="start"
                  className="text-[10px] font-bold fill-[#FDB827] select-none"
                >
                  {"•".repeat(Math.min(4, rbi))}
                </text>
              )}
            </svg>

            {outNumber !== null && (
              <div className="absolute top-1 left-1 w-4 h-4 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[9px] font-bold flex items-center justify-center pointer-events-none tabular-data">
                {outNumber}
              </div>
            )}

            {cell.isPitchingChange && (
              <div
                title={`Cambio de lanzador: ${cell.pitchingChangeTo}`}
                className="absolute top-[2px] left-1/2 -translate-x-1/2 px-1 rounded-b bg-red-500/25 border border-t-0 border-red-500/70 text-red-300 text-[8px] font-bold leading-tight pointer-events-none"
              >
                CL
              </div>
            )}

            {cell.isGhostRunner && !cell.isPitchingChange && (
              <div
                title="Corredor Fantasma (inicia en 2da base)"
                className="absolute top-0.5 left-1/2 -translate-x-1/2 px-1 rounded bg-violet-500/25 border border-violet-400/60 text-violet-300 text-[8px] font-bold leading-tight pointer-events-none"
              >
                CF
              </div>
            )}

            {diamond.scored && (
              <div className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#FDB827]/25 border border-[#FDB827]/60 text-[#FDB827] font-bold text-[8px] flex items-center justify-center pointer-events-none">
                R
              </div>
            )}

            {activeTooltip === cell && (
              <div
                className={`absolute z-50 w-64 p-3 rounded-md bg-[#0D152B] border border-[#2A3D6B] text-left pointer-events-none ${
                  openTooltipDown ? "top-full mt-2" : "bottom-full mb-2"
                } ${alignTooltipLeft ? "left-1" : "left-1/2 -translate-x-1/2"}`}
              >
                <div className="flex items-center justify-between pb-1.5 border-b border-[#1D2B4E] mb-1.5">
                  <span className="text-[11px] font-bold text-[#FDB827] tabular-data">
                    Entrada {cell.inning} · {cell.isTopInning ? "Alta" : "Baja"}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#121D3A] text-[#F4F7FC]">
                    {cell.eventCode}
                  </span>
                </div>
                {cell.isGhostRunner && (
                  <div className="mb-1.5 px-2 py-1 rounded bg-violet-500/15 border border-violet-400/40 text-[11px] text-violet-300 font-semibold">
                    Corredor Fantasma (Extrainning en 2da base)
                  </div>
                )}
                {cell.isPitchingChange && cell.pitchingChangeTo && (
                  <div className="mb-1.5 px-2 py-1 rounded bg-red-500/15 border border-red-500/40 text-[11px] text-red-300 font-semibold">
                    Cambio de lanzador: Entra {cell.pitchingChangeTo}
                    {cell.pitchingChangeFrom
                      ? ` (por ${cell.pitchingChangeFrom})`
                      : ""}
                  </div>
                )}
                <div className="text-xs font-bold text-[#F4F7FC]">
                  {cell.batterName}
                </div>
                {cell.pitcherName && (
                  <div className="text-[11px] text-[#7F91BD] mb-1">
                    vs. {cell.pitcherName}
                  </div>
                )}
                <div className="text-xs text-[#9BAAD0] leading-snug line-clamp-3">
                  {cell.description}
                </div>
                {(cell.rbi > 0 || cell.outNumber !== null) && (
                  <div className="flex items-center gap-2 mt-2 pt-1.5 border-t border-[#1D2B4E] text-[11px] tabular-data">
                    {cell.rbi > 0 && (
                      <span className="text-[#FDB827] font-bold">
                        {cell.rbi} CI (Impulsada{cell.rbi > 1 ? "s" : ""})
                      </span>
                    )}
                    {cell.outNumber !== null && (
                      <span className="text-[#F87171] font-semibold">
                        Out #{cell.outNumber} de la entrada
                        {cell.outEvent ? ` (${cell.outEvent})` : ""}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
