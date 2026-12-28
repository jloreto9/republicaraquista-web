"use client";

import { useState } from "react";
import Image from "next/image";
import type { GameProjection } from "@/types/probabilidades";
import { MapPin, ChevronDown, ChevronUp, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

interface GameProbabilityCardProps {
  game: GameProjection;
}

export function GameProbabilityCard({ game }: GameProbabilityCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  const homeWinPct = (game.model.homeWinProb * 100).toFixed(1);
  const awayWinPct = (game.model.awayWinProb * 100).toFixed(1);

  return (
    <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] hover:border-[#2A3D6B] transition-colors overflow-hidden">
      {/* ── 1. Barra Superior: Estadio, Factor de Parque y Badges ── */}
      <div className="px-4 py-2.5 bg-[#070B19] border-b border-[#1D2B4E] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2 text-[#9BAAD0]">
          <MapPin className="w-3.5 h-3.5 text-[#FDB827] shrink-0" />
          <span className="font-semibold text-[#F4F7FC]">{game.stadium}</span>
          <span className="text-[#9BAAD0]">({game.city})</span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[11px] tabular-data bg-[#121D3A] text-[#9BAAD0] border border-[#1D2B4E]">
            Parque: {game.parkFactor.runFactor.toFixed(2)}x carreras
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {game.isOfficialCalendarGame && (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-bold bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/40">
              <Calendar className="w-3 h-3" />
              <span>{game.phaseLabel || "Juego Oficial LVBP"}</span>
            </span>
          )}
          {game.gameTime && (
            <span className="text-xs tabular-data font-bold text-[#9BAAD0]">
              {game.gameTime}
            </span>
          )}
        </div>
      </div>

      {game.seriesNote && (
        <div className="px-4 py-2 bg-[#121D3A]/60 border-b border-[#1D2B4E] text-xs text-[#C7D2EE]">
          {game.seriesNote}
        </div>
      )}

      {/* ── 2. Duelo Principal: Equipos, Logos y Abridores ── */}
      <div className="p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Equipo Visitante (Away) */}
          <div className="md:col-span-5 flex items-center space-x-3.5">
            <div className="relative w-12 h-12 rounded-md bg-[#070B19] border border-[#1D2B4E] p-1 flex items-center justify-center shrink-0">
              {game.awayTeamLogo ? (
                <Image
                  src={game.awayTeamLogo}
                  alt={game.awayTeamName}
                  width={40}
                  height={40}
                  className="object-contain"
                />
              ) : (
                <span className="font-bold text-xs text-[#F4F7FC]">{game.awayTeamAbbr}</span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <span className="font-display font-bold text-lg text-[#F4F7FC] truncate">
                  {game.awayTeamName}
                </span>
                <span className="text-xs font-semibold text-[#9BAAD0]">
                  ({game.awayTeamAbbr})
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#9BAAD0]">
                {game.awayProbableStarter ? `Abridor probable: ${game.awayProbableStarter}` : "Sin abridor verificado"}
              </p>
            </div>
          </div>

          {/* VS Central y Carreras Esperadas */}
          <div className="md:col-span-2 flex flex-col items-center justify-center py-2 md:py-0 border-y md:border-y-0 md:border-x border-[#1D2B4E]">
            <span className="text-[11px] font-semibold text-[#9BAAD0]">
              Carreras Proy.
            </span>
            <div className="font-display text-lg font-bold tabular-data text-[#F4F7FC] mt-0.5 flex items-center space-x-2">
              <span className={cn(game.model.awayExpectedRuns > game.model.homeExpectedRuns && "text-[#FDB827]")}>
                {game.model.awayExpectedRuns.toFixed(1)}
              </span>
              <span className="text-[#7F91BD] font-light">-</span>
              <span className={cn(game.model.homeExpectedRuns > game.model.awayExpectedRuns && "text-[#FDB827]")}>
                {game.model.homeExpectedRuns.toFixed(1)}
              </span>
            </div>
            <span className="text-[11px] tabular-data text-[#9BAAD0]">
              Total: {game.model.totalExpectedRuns.toFixed(1)}
            </span>
          </div>

          {/* Equipo Local (Home) */}
          <div className="md:col-span-5 flex items-center justify-start md:justify-end space-x-3.5">
            <div className="flex-1 min-w-0 md:text-right">
              <div className="flex items-center md:justify-end space-x-2">
                <span className="text-xs font-semibold text-[#9BAAD0]">
                  ({game.homeTeamAbbr})
                </span>
                <span className="font-display font-bold text-lg text-[#F4F7FC] truncate">
                  {game.homeTeamName}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#9BAAD0]">
                {game.homeProbableStarter ? `Abridor probable: ${game.homeProbableStarter}` : "Sin abridor verificado"}
              </p>
            </div>

            <div className="relative w-12 h-12 rounded-md bg-[#070B19] border border-[#1D2B4E] p-1 flex items-center justify-center shrink-0">
              {game.homeTeamLogo ? (
                <Image
                  src={game.homeTeamLogo}
                  alt={game.homeTeamName}
                  width={40}
                  height={40}
                  className="object-contain"
                />
              ) : (
                <span className="font-bold text-xs text-[#F4F7FC]">{game.homeTeamAbbr}</span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#1D2B4E]">
          <p className="mb-2 text-center text-xs font-semibold text-[#9BAAD0]">
            Probabilidad de victoria según el modelo
          </p>
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#F4F7FC] tabular-data">
            <span>{game.awayTeamAbbr} {awayWinPct}%</span>
            <span>{game.homeTeamAbbr} {homeWinPct}%</span>
          </div>

          {/* Barra de progreso de dos colores */}
          <div className="h-2.5 w-full bg-[#070B19] rounded-full overflow-hidden flex border border-[#1D2B4E]">
            <div
              className="h-full bg-[#5A98D4] transition-opacity"
              style={{ width: `${awayWinPct}%` }}
              title={`${game.awayTeamAbbr}: ${awayWinPct}%`}
            />
            <div
              className="h-full bg-[#FDB827] transition-opacity"
              style={{ width: `${homeWinPct}%` }}
              title={`${game.homeTeamAbbr}: ${homeWinPct}%`}
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#1D2B4E] text-xs">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center space-x-1 text-[#9BAAD0] hover:text-[#FDB827] transition-colors cursor-pointer"
          >
            <span>Más probabilidades del modelo</span>
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Desglose Secundario Expandible */}
        {showDetails && (
          <div className="mt-3 p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="font-bold text-[#F4F7FC] mb-1 text-xs">Margen de victoria</div>
              <div className="flex justify-between text-[#9BAAD0] text-xs tabular-data">
                <span>{game.homeTeamAbbr} gana por 2 o más:</span>
                <span className="font-bold text-[#F4F7FC]">
                  {(game.model.runlineHomeProb * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between text-[#9BAAD0] text-xs mt-1 tabular-data">
                <span>{game.awayTeamAbbr} gana o pierde por 1:</span>
                <span className="font-bold text-[#F4F7FC]">
                  {(game.model.runlineAwayProb * 100).toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Totales */}
            <div className="p-2.5 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="font-bold text-[#F4F7FC] mb-1 text-xs">Total de carreras</div>
              <div className="flex justify-between text-[#9BAAD0] text-xs tabular-data">
                <span>Más de {game.model.recommendedTotal}:</span>
                <span className="font-bold text-[#F4F7FC]">
                  {(game.model.overProb * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between text-[#9BAAD0] text-xs mt-1 tabular-data">
                <span>Menos de {game.model.recommendedTotal}:</span>
                <span className="font-bold text-[#F4F7FC]">
                  {(game.model.underProb * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
