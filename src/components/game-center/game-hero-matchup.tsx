"use client";

import Image from "next/image";
import {
  GameCenterTeam,
  GameCenterAvailableGame,
} from "@/types/game-center";
import { RefreshCw, Calendar, MapPin, ChevronDown } from "lucide-react";
import { ShareButton } from "@/components/layout/share-button";

interface GameHeroMatchupProps {
  homeTeam: GameCenterTeam;
  awayTeam: GameCenterTeam;
  status: "Live" | "Final" | "Preview";
  statusLabel: string;
  detailedState: string;
  date: string;
  time: string;
  venue: string;
  availableGames: GameCenterAvailableGame[];
  selectedGamePk: number;
  onSelectGame: (gamePk: number) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function GameHeroMatchup({
  homeTeam,
  awayTeam,
  status,
  statusLabel,
  detailedState,
  date,
  time,
  venue,
  availableGames,
  selectedGamePk,
  onSelectGame,
  onRefresh,
  isRefreshing,
}: GameHeroMatchupProps) {
  const isLive = status === "Live";
  const isFinal = status === "Final";

  return (
    <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] relative overflow-hidden">
      {/* Barra superior: Selector de juegos y status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 mb-4 border-b border-[#1D2B4E] gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="game-select"
            className="text-[13px] text-[#9BAAD0] font-semibold"
          >
            Partido:
          </label>
          <div className="relative">
            <select
              id="game-select"
              value={selectedGamePk}
              onChange={(e) => onSelectGame(Number(e.target.value))}
              className="bg-[#070B19] text-[#F4F7FC] text-[13px] font-semibold py-1.5 pl-3 pr-8 rounded-md border border-[#1D2B4E] hover:border-[#2A3D6B] focus:outline-none focus:border-[#FDB827] cursor-pointer appearance-none tabular-data"
            >
              {availableGames.map((g) => (
                <option key={g.gamePk} value={g.gamePk}>
                  {g.date} · {g.opponent} ({g.score}){" "}
                  {g.isLive ? "· [En vivo]" : ""}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-[#9BAAD0] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-md border flex items-center gap-1.5 ${
              isLive
                ? "bg-emerald-500/15 text-[#22C55E] border-emerald-500/35"
                : isFinal
                ? "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E]"
                : "bg-[#121D3A] text-[#FDB827] border-[#2A3D6B]"
            }`}
          >
            {isLive && (
              <span className="flex h-2 w-2 relative" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
              </span>
            )}
            <span>{statusLabel}</span>
          </span>

          <ShareButton
            title={`Game Center: ${awayTeam.name} vs ${homeTeam.name}`}
            text={`Sigue el juego ${awayTeam.name} (${awayTeam.score}) vs ${homeTeam.name} (${homeTeam.score}) en vivo por REPUBLICARAQUISTAPP.`}
            compact
          />

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Actualizar datos del juego"
            aria-label="Actualizar datos del juego"
            className="p-1.5 rounded-md bg-[#070B19] border border-[#1D2B4E] text-[#9BAAD0] hover:text-[#FDB827] hover:border-[#2A3D6B] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[#FDB827]" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Enfrentamiento central y marcador */}
      <div className="grid grid-cols-3 items-center py-2 sm:py-3 gap-2">
        {/* Visitante */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-center justify-center p-2.5 relative">
            <Image
              src={awayTeam.logoUrl}
              alt={awayTeam.name}
              width={60}
              height={60}
              className="object-contain"
            />
          </div>
          <div>
            <h4
              className={`font-display text-base sm:text-xl font-bold tracking-tight ${
                awayTeam.isLeones ? "text-[#FDB827]" : "text-[#F4F7FC]"
              }`}
            >
              {awayTeam.name}
            </h4>
            <p className="text-xs text-[#7F91BD]">
              {awayTeam.isLeones ? "Leones (Visita)" : "Visitante"}
            </p>
          </div>
        </div>

        {/* Marcador central */}
        <div className="flex flex-col items-center text-center">
          <div className="font-display text-4xl sm:text-5xl font-bold tabular-data text-[#F4F7FC] flex items-center gap-2">
            <span>{awayTeam.score}</span>
            <span className="text-[#7F91BD] font-normal">-</span>
            <span>{homeTeam.score}</span>
          </div>
          <span className="text-xs font-semibold text-[#FDB827] mt-1.5 bg-[#121D3A] px-2.5 py-0.5 rounded-md border border-[#1D2B4E]">
            {detailedState}
          </span>
        </div>

        {/* Local */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-center justify-center p-2.5 relative">
            <Image
              src={homeTeam.logoUrl}
              alt={homeTeam.name}
              width={60}
              height={60}
              className="object-contain"
            />
          </div>
          <div>
            <h4
              className={`font-display text-base sm:text-xl font-bold tracking-tight ${
                homeTeam.isLeones ? "text-[#FDB827]" : "text-[#F4F7FC]"
              }`}
            >
              {homeTeam.name}
            </h4>
            <p className="text-xs text-[#7F91BD]">
              {homeTeam.isLeones ? "Leones (Local)" : "Local"}
            </p>
          </div>
        </div>
      </div>

      {/* Metadatos inferiores */}
      <div className="mt-4 pt-3 border-t border-[#1D2B4E] flex flex-wrap items-center justify-between text-[13px] text-[#9BAAD0] gap-2 tabular-data">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#FDB827]" aria-hidden="true" />
          <span>
            {date} · {time}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#FDB827]" aria-hidden="true" />
          <span>{venue}</span>
        </div>
      </div>
    </div>
  );
}
