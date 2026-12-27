"use client";

import Image from "next/image";
import { GameCenterPlayerMatchup } from "@/types/game-center";
import { getMlbFallbackHeadshotUrl } from "@/lib/constants";
import { Crosshair } from "lucide-react";
import { MatchupPlatoonStrip } from "./matchup-platoon-strip";

interface CurrentMatchupCardProps {
  batter: GameCenterPlayerMatchup | null;
  pitcher: GameCenterPlayerMatchup | null;
  season?: number;
}

export function CurrentMatchupCard({
  batter,
  pitcher,
  season,
}: CurrentMatchupCardProps) {
  if (!batter && !pitcher) {
    return null;
  }

  return (
    <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1D2B4E]">
        <div className="flex items-center gap-2">
          <Crosshair className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
            Duelo en el plato
          </h3>
        </div>
        <span className="text-xs font-semibold text-[#9BAAD0] bg-[#121D3A] px-2.5 py-0.5 rounded border border-[#1D2B4E]">
          Enfrentamiento directo
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Bateador en turno */}
        <div className="flex items-center gap-3 p-3 rounded-md bg-[#070B19] border border-[#1D2B4E]">
          <div className={`relative w-14 h-14 rounded-full overflow-hidden border-2 border-[#FDB827] shrink-0 ${batter?.headshotUrl ? "bg-white" : "bg-[#121D3A]"}`}>
            {batter?.headshotUrl ? (
              <Image
                src={batter.headshotUrl}
                alt={batter.name}
                fill
                sizes="56px"
                unoptimized
                className="object-cover"
                onError={(e) => {
                  const target = e.currentTarget;
                  const mlbFallback = getMlbFallbackHeadshotUrl(batter.id);
                  if (
                    target.src !== mlbFallback &&
                    !target.src.includes("mlbstatic.com")
                  ) {
                    target.src = mlbFallback;
                  } else if (!target.src.endsWith("/assets/logo.png")) {
                    target.src = "/assets/logo.png";
                  }
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#9BAAD0] font-bold">
                B
              </div>
            )}
          </div>

          <div className="overflow-hidden flex-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7F91BD] flex-wrap">
              <span className="text-[#FDB827]">Al bate</span>
              <span>·</span>
              <span>{batter?.position || "BAT"}</span>
              <span>·</span>
              <span>Batea: {batter?.side || "D"}</span>
              {batter?.jerseyNumber && (
                <>
                  <span>·</span>
                  <span className="tabular-data">#{batter.jerseyNumber}</span>
                </>
              )}
            </div>
            <h4 className="font-bold text-[#F4F7FC] text-sm truncate">
              {batter?.name || "Bateador en espera"}
            </h4>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-data">
              <span className="bg-[#121D3A] text-[#F4F7FC] px-2 py-0.5 rounded border border-[#1D2B4E]">
                Hoy: {batter?.todaySummary || "0-0"}
              </span>
              {batter?.seasonSlash && (
                <span className="text-[#9BAAD0]">({batter.seasonSlash})</span>
              )}
            </div>
          </div>
        </div>

        {/* Lanzador actuante */}
        <div className="flex items-center gap-3 p-3 rounded-md bg-[#070B19] border border-[#1D2B4E]">
          <div className={`relative w-14 h-14 rounded-full overflow-hidden border-2 border-[#7F91BD] shrink-0 ${pitcher?.headshotUrl ? "bg-white" : "bg-[#121D3A]"}`}>
            {pitcher?.headshotUrl ? (
              <Image
                src={pitcher.headshotUrl}
                alt={pitcher.name}
                fill
                sizes="56px"
                unoptimized
                className="object-cover"
                onError={(e) => {
                  const target = e.currentTarget;
                  const mlbFallback = getMlbFallbackHeadshotUrl(pitcher.id);
                  if (
                    target.src !== mlbFallback &&
                    !target.src.includes("mlbstatic.com")
                  ) {
                    target.src = mlbFallback;
                  } else if (!target.src.endsWith("/assets/logo.png")) {
                    target.src = "/assets/logo.png";
                  }
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#9BAAD0] font-bold">
                P
              </div>
            )}
          </div>

          <div className="overflow-hidden flex-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7F91BD] flex-wrap">
              <span className="text-[#9BAAD0]">Lanzando</span>
              <span>·</span>
              <span>Pitcher</span>
              <span>·</span>
              <span>Brazo: {pitcher?.side || "D"}</span>
              {pitcher?.jerseyNumber && (
                <>
                  <span>·</span>
                  <span className="tabular-data">#{pitcher.jerseyNumber}</span>
                </>
              )}
            </div>
            <h4 className="font-bold text-[#F4F7FC] text-sm truncate">
              {pitcher?.name || "Lanzador en espera"}
            </h4>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-data">
              <span className="bg-[#121D3A] text-[#F4F7FC] px-2 py-0.5 rounded border border-[#1D2B4E]">
                Labor: {pitcher?.todaySummary || "0.0 IP"}
              </span>
              {pitcher?.seasonSlash && (
                <span className="text-[#9BAAD0]">({pitcher.seasonSlash})</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <MatchupPlatoonStrip batter={batter} pitcher={pitcher} season={season} />
    </div>
  );
}
