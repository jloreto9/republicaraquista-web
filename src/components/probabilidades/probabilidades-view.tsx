"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DailyProjectionCard } from "@/types/probabilidades";
import { ProbabilidadesHeader } from "@/components/probabilidades/probabilidades-header";
import { NextGameBanner } from "@/components/probabilidades/next-game-banner";
import { GameProbabilityCard } from "@/components/probabilidades/game-probability-card";
import { FreeSimulatorModal } from "@/components/probabilidades/free-simulator-modal";
import { ExportCardModal } from "@/components/probabilidades/export-card-modal";
import { Info, ArrowRight, Calendar } from "lucide-react";

export function ProbabilidadesView({
  card,
  maxDate,
  featuredShortcut,
}: {
  card: DailyProjectionCard;
  maxDate?: string;
  featuredShortcut?: { date: string; label: string };
}) {
  const router = useRouter();
  const currentDate = card.date;
  const setCurrentDate = (date: string) => {
    router.push(`/probabilidades?${new URLSearchParams({ date })}`, { scroll: false });
  };

  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const nextGame = card.nextScheduledGame;

  // Mostrar la proyección del banner solo si corresponde al partido anunciado.
  const caracasProjection = nextGame && card.projections.find(
    (game) =>
      game.gameDate === nextGame.date &&
      game.homeTeamId === (nextGame.isHome ? 695 : nextGame.opponentId) &&
      game.awayTeamId === (nextGame.isHome ? nextGame.opponentId : 695)
  );

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. Barra de Herramientas y Filtros Globales (Toolbar) ── */}
      <ProbabilidadesHeader
        currentDate={currentDate}
        onDateChange={setCurrentDate}
        onOpenSimulator={() => setSimulatorOpen(true)}
        onOpenExport={() => setExportOpen(true)}
        maxDate={maxDate}
        featuredShortcut={featuredShortcut}
      />

      {/* ── 2. Banner del Próximo Juego Oficial en Calendario ── */}
      <NextGameBanner
        nextGame={nextGame}
        currentDate={currentDate}
        onSelectDate={setCurrentDate}
        caracasProjection={caracasProjection}
      />

      {/* ── Aviso contextual si la fecha seleccionada es Pretemporada ── */}
      {card.isPreSeason && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-md bg-[#0D152B] border border-amber-500/40 text-xs">
          <div className="flex items-start space-x-3 text-[#9BAAD0]">
            <span className="p-2 rounded-md bg-amber-500/15 text-[#FDB827] shrink-0 mt-0.5">
              <Info className="w-5 h-5" />
            </span>
            <div>
              <span className="font-display font-bold text-base text-[#F4F7FC] block">
                Pretemporada / Fuera de Calendario Regular
              </span>
              <p className="text-[#9BAAD0] text-xs mt-1 leading-relaxed">
                La temporada oficial 2026-2027 de la LVBP comienza el <strong className="text-[#F4F7FC]">lunes 12 de octubre de 2026</strong> con el juego inaugural <strong className="text-[#F4F7FC]">La Guaira en Magallanes (7:00 PM)</strong>. No existen encuentros oficiales antes de esta fecha.
              </p>
            </div>
          </div>

          <button
            onClick={() => setCurrentDate("2026-10-12")}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] text-[#070B19] font-bold text-xs shrink-0 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>Ir al Juego Inaugural (12 Oct)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Aviso contextual si la fecha seleccionada es Día de Descanso en Temporada ── */}
      {card.isRestDay && !card.isPreSeason && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] text-xs">
          <div className="flex items-center space-x-2.5 text-[#9BAAD0]">
            <Info className="w-4 h-4 text-[#FDB827] shrink-0" />
            <span>
              <strong className="text-[#F4F7FC]">Día de Descanso Oficial en la LVBP:</strong> No hay encuentros programados en toda la liga para el {currentDate}.
            </span>
          </div>

          {card.nextScheduledGame && (
            <button
              onClick={() => setCurrentDate(card.nextScheduledGame!.date)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#FDB827]/15 hover:bg-[#FDB827]/25 border border-[#FDB827]/40 text-[#FDB827] font-bold text-xs self-start sm:self-auto transition-colors cursor-pointer"
            >
              <span>Ir al Próximo Juego ({card.nextScheduledGame.date})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {card.projections.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center space-x-2">
              <h2 className="font-display text-lg font-bold text-[#F4F7FC] tracking-wide">
                Partidos de la Jornada ({card.projections.length} Encuentro{card.projections.length > 1 ? "s" : ""})
              </h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Calendario Oficial LVBP
              </span>
            </div>
            <span className="text-xs text-[#9BAAD0] hidden sm:inline">
              Modelo por equipo, bullpen, estadio y localía
            </span>
          </div>

          <p className="px-1 text-xs text-[#9BAAD0]">
            Las proyecciones se calculan sin estadísticas de abridores. Los nombres que figuran como
            probables provienen de la cartelera oficial.
          </p>

          <div className="grid grid-cols-1 gap-4">
            {card.projections.map((game) => (
              <GameProbabilityCard key={game.gameId} game={game} />
            ))}
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-md bg-[#0D152B] border border-[#1D2B4E] text-center space-y-3">
          <Calendar className="w-8 h-8 text-[#FDB827] mx-auto" />
          <h3 className="font-display text-lg font-bold text-[#F4F7FC]">
            Sin Encuentros Oficiales para el {currentDate}
          </h3>
          <p className="text-xs text-[#9BAAD0] max-w-md mx-auto leading-relaxed">
            {card.isPreSeason
              ? "La temporada regular aún no ha comenzado. Consulta las jornadas oficiales a partir del 12 de octubre de 2026."
              : "Esta fecha corresponde a un día de descanso oficial en el calendario de la LVBP. Selecciona otra fecha para ver los partidos."}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            <button
              onClick={() => setCurrentDate("2026-10-12")}
              className="px-3.5 py-1.5 rounded-md bg-[#FDB827] text-[#070B19] font-bold text-xs hover:bg-[#E5A31A] transition-colors cursor-pointer"
            >
              Juego Inaugural: La Guaira @ Magallanes (12 Oct)
            </button>
            <button
              onClick={() => setCurrentDate("2026-10-13")}
              className="px-3.5 py-1.5 rounded-md bg-[#121D3A] text-[#FDB827] font-bold text-xs hover:bg-[#101C38] border border-[#FDB827]/40 transition-colors cursor-pointer"
            >
              Debut de Caracas: Caracas @ Zulia (13 Oct)
            </button>
          </div>
        </div>
      )}

      <FreeSimulatorModal
        isOpen={simulatorOpen}
        onClose={() => setSimulatorOpen(false)}
      />

      {exportOpen && (
        <ExportCardModal
          key={currentDate}
          onClose={() => setExportOpen(false)}
          dateStr={currentDate}
          projections={card.projections}
        />
      )}
    </div>
  );
}
