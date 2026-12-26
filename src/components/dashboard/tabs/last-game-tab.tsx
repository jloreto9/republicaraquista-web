"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LastGameDetail } from "@/types/leones-stats";
import { Trophy, Calendar, MapPin, Zap, ExternalLink, Swords } from "lucide-react";
import { getMlbFallbackHeadshotUrl } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface LastGameTabProps {
  lastGame: LastGameDetail | null;
}

export function LastGameTab({ lastGame }: LastGameTabProps) {
  const [viewMode, setViewMode] = useState<"general" | "batting" | "pitching">("general");

  if (!lastGame) {
    return (
      <div className="p-8 text-center rounded-md bg-[#0D152B] border border-[#1D2B4E] text-[#9BAAD0] text-[13px]">
        No hay datos de juego reciente disponibles.
      </div>
    );
  }

  const won = lastGame.leonesWon;
  const mvp = lastGame.mvp;
  const topBatter = lastGame.topBatter;
  const topPitcher = lastGame.topPitcher;

  const activePlayer =
    viewMode === "batting"
      ? topBatter || mvp
      : viewMode === "pitching"
      ? topPitcher || mvp
      : mvp;

  const cardTitle = won
    ? viewMode === "batting"
      ? "Líder ofensivo"
      : viewMode === "pitching"
      ? "Líder de pitcheo"
      : "MVP de Leones"
    : viewMode === "batting"
    ? "Destacado al bate"
    : viewMode === "pitching"
    ? "Destacado en la loma"
    : "Destacado de Leones";

  const isPitcher =
    activePlayer?.type === "pitcher" || (viewMode === "pitching" && !topBatter);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Columna 1 y 2: Marcador final del último encuentro */}
      <div className="lg:col-span-2 p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 mb-5 border-b border-[#1D2B4E] gap-2">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
                Último resultado
              </h3>
            </div>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${
                won
                  ? "bg-emerald-500/15 text-[#34D399] border-emerald-500/30"
                  : "bg-rose-500/15 text-[#F87171] border-rose-500/30"
              }`}
            >
              {won ? "Victoria Caraquista" : "Derrota"}
            </span>
          </div>

          <div className="grid grid-cols-3 items-center py-4 gap-2">
            {/* Local */}
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-center justify-center p-2 relative">
                <Image
                  src={lastGame.homeTeamLogo}
                  alt={lastGame.homeTeamName}
                  width={56}
                  height={56}
                  className="object-contain"
                />
              </div>
              <div>
                <p className="text-[13px] sm:text-sm font-bold text-[#F4F7FC]">
                  {lastGame.homeTeamName}
                </p>
                <p className="text-xs text-[#7F91BD]">
                  {lastGame.isHomeLeones ? "Home Club (Local)" : "Rival"}
                </p>
              </div>
            </div>

            {/* Marcador Central */}
            <div className="flex flex-col items-center text-center">
              <div className="font-display text-3xl sm:text-4xl font-bold tabular-data text-[#F4F7FC]">
                {lastGame.homeScore} - {lastGame.awayScore}
              </div>
              <span className="text-xs font-semibold text-[#FDB827] mt-1 bg-[#121D3A] px-2.5 py-0.5 rounded-md border border-[#1D2B4E]">
                Final
              </span>
            </div>

            {/* Visitante */}
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-center justify-center p-2 relative">
                <Image
                  src={lastGame.awayTeamLogo}
                  alt={lastGame.awayTeamName}
                  width={56}
                  height={56}
                  className="object-contain"
                />
              </div>
              <div>
                <p className="text-[13px] sm:text-sm font-bold text-[#F4F7FC]">
                  {lastGame.awayTeamName}
                </p>
                <p className="text-xs text-[#7F91BD]">
                  {!lastGame.isHomeLeones ? "Leones (Visita)" : "Rival"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-3.5 border-t border-[#1D2B4E] flex flex-col sm:flex-row items-center justify-between text-xs text-[#9BAAD0] gap-2 tabular-data">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#FDB827]" aria-hidden="true" />
            <span>{lastGame.gameDateFormatted}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#FDB827]" aria-hidden="true" />
            <span>{lastGame.venue}</span>
          </div>
          <Link
            href="/game-center"
            className="inline-flex items-center gap-1 text-[#FDB827] hover:text-[#E5A31A] font-semibold text-xs bg-[#121D3A] px-2.5 py-1 rounded-md border border-[#1D2B4E] transition-colors"
          >
            <span>Ver en Game Center</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Columna 3: MVP / Destacado de Leones */}
      <div className="p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] border-t-[3px] border-t-[#FDB827] flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1D2B4E]">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#FDB827]">
                {cardTitle}
              </h3>
            </div>
            <span className="text-xs text-[#7F91BD]">
              {isPitcher ? "Tango Game Score" : "Tango RE24"}
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#070B19] rounded-md border border-[#1D2B4E] text-xs mb-4">
            <button
              type="button"
              onClick={() => setViewMode("general")}
              className={cn(
                "flex-1 py-1 px-2 rounded font-semibold transition-colors text-center cursor-pointer",
                viewMode === "general"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              {won ? "MVP" : "General"}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("batting")}
              className={cn(
                "flex-1 py-1 px-2 rounded font-semibold transition-colors text-center cursor-pointer",
                viewMode === "batting"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              Bateo
            </button>
            <button
              type="button"
              onClick={() => setViewMode("pitching")}
              className={cn(
                "flex-1 py-1 px-2 rounded font-semibold transition-colors text-center cursor-pointer",
                viewMode === "pitching"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              Pitcheo
            </button>
          </div>

          {activePlayer ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full bg-[#070B19] border-2 border-[#FDB827] overflow-hidden relative shrink-0">
                  <Image
                    src={activePlayer.playerAvatar}
                    alt={activePlayer.playerName}
                    width={56}
                    height={56}
                    className="object-cover"
                    unoptimized
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src =
                        getMlbFallbackHeadshotUrl(activePlayer.playerId);
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Link
                      href={`/jugadores?player=${activePlayer.playerId}`}
                      className="text-sm font-bold text-[#F4F7FC] hover:text-[#FDB827] transition-colors truncate"
                    >
                      {activePlayer.playerName}
                    </Link>
                    <span
                      className={cn(
                        "text-[11px] px-1.5 py-0.5 rounded font-semibold border",
                        isPitcher
                          ? "bg-[#121D3A] text-[#FDB827] border-[#2A3D6B]"
                          : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E]"
                      )}
                    >
                      {isPitcher ? "Lanzador" : "Bateador"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-[#34D399] font-bold tabular-data mt-0.5">
                    <Zap className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                    <span>
                      WPA:{" "}
                      {activePlayer.wpaTotal >= 0
                        ? `+${activePlayer.wpaTotal.toFixed(3)}`
                        : activePlayer.wpaTotal.toFixed(3)}
                    </span>
                  </div>
                </div>
              </div>

              {isPitcher ? (
                <div className="grid grid-cols-3 gap-2 text-center tabular-data py-2.5 px-2 bg-[#070B19] rounded-md border border-[#1D2B4E]">
                  <div>
                    <p className="text-xs text-[#7F91BD]">Game Score</p>
                    <p className="text-[13px] font-bold text-[#FDB827]">
                      {activePlayer.gameScore ?? 50}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7F91BD]">Pitcheo WPA</p>
                    <p className="text-[13px] font-bold text-[#F4F7FC]">
                      {activePlayer.wpaPit >= 0
                        ? `+${activePlayer.wpaPit.toFixed(3)}`
                        : activePlayer.wpaPit.toFixed(3)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7F91BD]">Clutch</p>
                    <p className="text-[13px] font-bold text-[#F4F7FC]">
                      {activePlayer.clutch >= 0
                        ? `+${activePlayer.clutch.toFixed(3)}`
                        : activePlayer.clutch.toFixed(3)}
                    </p>
                  </div>
                </div>
              ) : viewMode === "batting" ? (
                <div className="grid grid-cols-3 gap-2 text-center tabular-data py-2.5 px-2 bg-[#070B19] rounded-md border border-[#1D2B4E]">
                  <div>
                    <p className="text-xs text-[#7F91BD]">Línea</p>
                    <p className="text-[13px] font-bold text-[#F4F7FC] truncate px-1">
                      {activePlayer.statsSummary ||
                        (activePlayer.wpaBat >= 0
                          ? `+${activePlayer.wpaBat.toFixed(3)}`
                          : activePlayer.wpaBat.toFixed(3))}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7F91BD]">Bateo WPA</p>
                    <p className="text-[13px] font-bold text-[#F4F7FC]">
                      {activePlayer.wpaBat >= 0
                        ? `+${activePlayer.wpaBat.toFixed(3)}`
                        : activePlayer.wpaBat.toFixed(3)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7F91BD]">Clutch</p>
                    <p className="text-[13px] font-bold text-[#FDB827]">
                      {activePlayer.clutch >= 0
                        ? `+${activePlayer.clutch.toFixed(3)}`
                        : activePlayer.clutch.toFixed(3)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-center tabular-data py-2.5 px-2 bg-[#070B19] rounded-md border border-[#1D2B4E]">
                  <div>
                    <p className="text-xs text-[#7F91BD]">Bateo</p>
                    <p className="text-[13px] font-bold text-[#F4F7FC]">
                      {activePlayer.wpaBat >= 0
                        ? `+${activePlayer.wpaBat.toFixed(3)}`
                        : activePlayer.wpaBat.toFixed(3)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7F91BD]">Pitcheo</p>
                    <p className="text-[13px] font-bold text-[#F4F7FC]">
                      {activePlayer.wpaPit >= 0
                        ? `+${activePlayer.wpaPit.toFixed(3)}`
                        : activePlayer.wpaPit.toFixed(3)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7F91BD]">Clutch</p>
                    <p className="text-[13px] font-bold text-[#FDB827]">
                      {activePlayer.clutch >= 0
                        ? `+${activePlayer.clutch.toFixed(3)}`
                        : activePlayer.clutch.toFixed(3)}
                    </p>
                  </div>
                </div>
              )}

              <p className="text-xs text-[#9BAAD0] italic leading-relaxed">
                &ldquo;{activePlayer.headline}&rdquo;
              </p>
            </div>
          ) : (
            <p className="text-[13px] text-[#9BAAD0]">
              Sin datos disponibles para esta categoría.
            </p>
          )}
        </div>

        <div className="pt-3 mt-3 border-t border-[#1D2B4E] text-xs text-[#7F91BD] text-center">
          {won ? "Aporte a la victoria" : "Mayor rendimiento individual"} · Win Probability Added
        </div>
      </div>
    </div>
  );
}
