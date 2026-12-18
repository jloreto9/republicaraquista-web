"use client";

import { useState } from "react";
import Image from "next/image";
import type { GameProjection } from "@/types/probabilidades";
import { MapPin, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface GameProbabilityCardProps {
  game: GameProjection;
}

export function GameProbabilityCard({ game }: GameProbabilityCardProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [showPitcherStats, setShowPitcherStats] = useState(false);

  const homeWinPct = (game.model.homeWinProb * 100).toFixed(1);
  const awayWinPct = (game.model.awayWinProb * 100).toFixed(1);

  return (
    <div className="rounded-2xl bg-[#0D152B] border border-[#1E2B4D] hover:border-[#FDB827]/40 transition-all shadow-md overflow-hidden">
      {/* ── 1. Barra Superior: Estadio, Factor de Parque y Badges ── */}
      <div className="px-4 py-2.5 bg-[#070B19]/80 border-b border-[#1E2B4D] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2 text-slate-300">
          <MapPin className="w-3.5 h-3.5 text-[#FDB827] shrink-0" />
          <span className="font-semibold text-slate-200">{game.stadium}</span>
          <span className="text-slate-400">({game.city})</span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono bg-[#1E2B4D] text-slate-300">
            Parque: {game.parkFactor.runFactor.toFixed(2)}x carreras
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {game.isOfficialCalendarGame && (
            <span className="flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/40 shadow-sm">
              <span>📅 Juego Oficial LVBP</span>
            </span>
          )}
          {game.gameTime && (
            <span className="text-[11px] font-mono font-bold text-slate-400">
              {game.gameTime}
            </span>
          )}
        </div>
      </div>

      {/* ── 2. Duelo Principal: Equipos, Logos y Abridores ── */}
      <div className="p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Equipo Visitante (Away) */}
          <div className="md:col-span-5 flex items-center space-x-3.5">
            <div className="relative w-12 h-12 rounded-xl bg-[#070B19] border border-[#1E2B4D] p-1 flex items-center justify-center shrink-0">
              {game.awayTeamLogo ? (
                <Image
                  src={game.awayTeamLogo}
                  alt={game.awayTeamName}
                  width={40}
                  height={40}
                  className="object-contain"
                />
              ) : (
                <span className="font-black text-xs text-slate-300">{game.awayTeamAbbr}</span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-base text-slate-100 truncate">
                  {game.awayTeamName}
                </span>
                <span className="text-xs font-mono font-bold text-slate-400">
                  ({game.awayTeamAbbr})
                </span>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <span className="font-semibold text-slate-300">{game.awayPitcher.name}</span>
                <span className="text-[10px] font-mono text-slate-400">({game.awayPitcher.throws})</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#1E2B4D] text-[#FDB827] font-mono">
                  FIP {game.awayPitcher.fip.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* VS Central y Carreras Esperadas */}
          <div className="md:col-span-2 flex flex-col items-center justify-center py-2 md:py-0 border-y md:border-y-0 md:border-x border-[#1E2B4D]/60">
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
              Carreras Proy.
            </span>
            <div className="text-sm font-black font-mono text-slate-200 mt-0.5 flex items-center space-x-2">
              <span className={cn(game.model.awayExpectedRuns > game.model.homeExpectedRuns && "text-[#FDB827]")}>
                {game.model.awayExpectedRuns.toFixed(1)}
              </span>
              <span className="text-slate-400 font-light">-</span>
              <span className={cn(game.model.homeExpectedRuns > game.model.awayExpectedRuns && "text-[#FDB827]")}>
                {game.model.homeExpectedRuns.toFixed(1)}
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              Total: {game.model.totalExpectedRuns.toFixed(1)}
            </span>
          </div>

          {/* Equipo Local (Home) */}
          <div className="md:col-span-5 flex items-center justify-start md:justify-end space-x-3.5">
            <div className="flex-1 min-w-0 md:text-right">
              <div className="flex items-center md:justify-end space-x-2">
                <span className="text-xs font-mono font-bold text-slate-400">
                  ({game.homeTeamAbbr})
                </span>
                <span className="font-extrabold text-base text-slate-100 truncate">
                  {game.homeTeamName}
                </span>
              </div>
              <div className="text-xs text-slate-400 flex items-center md:justify-end gap-1.5 mt-0.5">
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#1E2B4D] text-[#FDB827] font-mono">
                  FIP {game.homePitcher.fip.toFixed(2)}
                </span>
                <span className="text-[10px] font-mono text-slate-400">({game.homePitcher.throws})</span>
                <span className="font-semibold text-slate-300">{game.homePitcher.name}</span>
              </div>
            </div>

            <div className="relative w-12 h-12 rounded-xl bg-[#070B19] border border-[#1E2B4D] p-1 flex items-center justify-center shrink-0">
              {game.homeTeamLogo ? (
                <Image
                  src={game.homeTeamLogo}
                  alt={game.homeTeamName}
                  width={40}
                  height={40}
                  className="object-contain"
                />
              ) : (
                <span className="font-black text-xs text-slate-300">{game.homeTeamAbbr}</span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#1E2B4D]">
          <p className="mb-2 text-center text-xs font-semibold text-slate-400">
            Probabilidad de victoria según el modelo
          </p>
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-300">
            <span>{game.awayTeamAbbr} {awayWinPct}%</span>
            <span>{game.homeTeamAbbr} {homeWinPct}%</span>
          </div>

          {/* Barra de progreso de dos colores */}
          <div className="h-2.5 w-full bg-[#070B19] rounded-full overflow-hidden flex border border-[#1E2B4D]">
            <div
              className="h-full bg-slate-400 transition-all"
              style={{ width: `${awayWinPct}%` }}
              title={`${game.awayTeamAbbr}: ${awayWinPct}%`}
            />
            <div
              className="h-full bg-[#FDB827] transition-all"
              style={{ width: `${homeWinPct}%` }}
              title={`${game.homeTeamAbbr}: ${homeWinPct}%`}
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#1E2B4D]/60 text-xs">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center space-x-1 text-slate-400 hover:text-[#FDB827] transition-colors"
          >
            <span>Más probabilidades del modelo</span>
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setShowPitcherStats(!showPitcherStats)}
            className="flex items-center space-x-1 text-slate-400 hover:text-[#FDB827] transition-colors"
          >
            <span>Duelo Monticular (K/9, BB/9, WHIP)</span>
            {showPitcherStats ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Desglose Secundario Expandible */}
        {showDetails && (
          <div className="mt-3 p-3.5 rounded-xl bg-[#070B19] border border-[#1E2B4D] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-[#0D152B] border border-[#1E2B4D]">
              <div className="font-bold text-slate-300 mb-1 text-[11px] uppercase">Margen de victoria</div>
              <div className="flex justify-between text-slate-400 text-[11px]">
                <span>{game.homeTeamAbbr} gana por 2 o más:</span>
                <span className="font-bold text-slate-200">
                  {(game.model.runlineHomeProb * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between text-slate-400 text-[11px] mt-1">
                <span>{game.awayTeamAbbr} gana o pierde por 1:</span>
                <span className="font-bold text-slate-200">
                  {(game.model.runlineAwayProb * 100).toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Totales */}
            <div className="p-2.5 rounded-lg bg-[#0D152B] border border-[#1E2B4D]">
              <div className="font-bold text-slate-300 mb-1 text-[11px] uppercase">Total de carreras</div>
              <div className="flex justify-between text-slate-400 text-[11px]">
                <span>Más de {game.model.recommendedTotal}:</span>
                <span className="font-bold text-slate-200">
                  {(game.model.overProb * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between text-slate-400 text-[11px] mt-1">
                <span>Menos de {game.model.recommendedTotal}:</span>
                <span className="font-bold text-slate-200">
                  {(game.model.underProb * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Desglose de Abridores Expandible */}
        {showPitcherStats && (
          <div className="mt-3 p-3.5 rounded-xl bg-[#070B19] border border-[#1E2B4D] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            {/* Away Starter */}
            <div className="p-2.5 rounded-lg bg-[#0D152B] border border-[#1E2B4D]">
              <div className="font-bold text-slate-200 mb-1">
                {game.awayPitcher.name} ({game.awayTeamAbbr})
              </div>
              <div className="grid grid-cols-4 gap-1 text-[11px] text-center text-slate-300">
                <div>ERA: <strong className="text-white">{game.awayPitcher.era.toFixed(2)}</strong></div>
                <div>FIP: <strong className="text-[#FDB827]">{game.awayPitcher.fip.toFixed(2)}</strong></div>
                <div>WHIP: <strong className="text-white">{game.awayPitcher.whip.toFixed(2)}</strong></div>
                <div>K/9: <strong className="text-white">{game.awayPitcher.k9.toFixed(1)}</strong></div>
              </div>
            </div>

            {/* Home Starter */}
            <div className="p-2.5 rounded-lg bg-[#0D152B] border border-[#1E2B4D]">
              <div className="font-bold text-slate-200 mb-1">
                {game.homePitcher.name} ({game.homeTeamAbbr})
              </div>
              <div className="grid grid-cols-4 gap-1 text-[11px] text-center text-slate-300">
                <div>ERA: <strong className="text-white">{game.homePitcher.era.toFixed(2)}</strong></div>
                <div>FIP: <strong className="text-[#FDB827]">{game.homePitcher.fip.toFixed(2)}</strong></div>
                <div>WHIP: <strong className="text-white">{game.homePitcher.whip.toFixed(2)}</strong></div>
                <div>K/9: <strong className="text-white">{game.homePitcher.k9.toFixed(1)}</strong></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
