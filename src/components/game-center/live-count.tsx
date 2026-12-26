"use client";

import { GameCenterCount } from "@/types/game-center";

interface LiveCountProps {
  count: GameCenterCount;
  inning: number;
  inningHalf: string;
  isTopInning: boolean;
  status: "Live" | "Final" | "Preview";
}

export function LiveCount({
  count,
  inning,
  inningHalf,
  isTopInning,
  status,
}: LiveCountProps) {
  const isFinal = status === "Final";

  return (
    <div className="flex flex-col items-center justify-center p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
      {/* Indicador de entrada */}
      <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-[#1D2B4E] w-full justify-center">
        <span
          className={`text-[13px] font-bold tabular-data flex items-center gap-1 ${
            isFinal ? "text-[#9BAAD0]" : "text-[#FDB827]"
          }`}
        >
          <span className="text-sm">{isTopInning ? "▲" : "▼"}</span>
          <span>
            {inningHalf} {inning}
            {inning === 1
              ? "ra"
              : inning === 2
              ? "da"
              : inning === 3
              ? "ra"
              : "ta"}
          </span>
        </span>
        {status === "Live" && (
          <span className="flex h-2 w-2 relative" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
          </span>
        )}
      </div>

      {/* Indicadores de conteo B - S - O */}
      <div className="grid grid-cols-3 gap-3 w-full text-center">
        <div className="flex flex-col items-center">
          <span className="text-xs font-bold text-[#9BAAD0] mb-1.5">B</span>
          <div className="flex gap-1.5">
            {[1, 2, 3].map((b) => {
              const active = count.balls >= b;
              return (
                <div
                  key={`ball-${b}`}
                  className={`w-3 h-3 rounded-full transition-colors duration-200 ${
                    active
                      ? "bg-[#34D399] border border-emerald-300"
                      : "bg-[#121D3A] border border-[#2A3D6B]"
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center">
          <span className="text-xs font-bold text-[#9BAAD0] mb-1.5">S</span>
          <div className="flex gap-1.5">
            {[1, 2].map((s) => {
              const active = count.strikes >= s;
              return (
                <div
                  key={`strike-${s}`}
                  className={`w-3 h-3 rounded-full transition-colors duration-200 ${
                    active
                      ? "bg-[#FDB827] border border-amber-300"
                      : "bg-[#121D3A] border border-[#2A3D6B]"
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center">
          <span className="text-xs font-bold text-[#9BAAD0] mb-1.5">O</span>
          <div className="flex gap-1.5">
            {[1, 2].map((o) => {
              const active = count.outs >= o;
              return (
                <div
                  key={`out-${o}`}
                  className={`w-3 h-3 rounded-full transition-colors duration-200 ${
                    active
                      ? "bg-[#F87171] border border-rose-300"
                      : "bg-[#121D3A] border border-[#2A3D6B]"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
