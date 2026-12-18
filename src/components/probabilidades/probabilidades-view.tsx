"use client";

import { useState, useMemo } from "react";
import { getSampleDailyCard } from "@/lib/probabilidades-engine";
import { useSearchParams } from "next/navigation";
import {
  getNextScheduledLeagueDate,
  SEASON_START_DATE,
} from "@/lib/calendar-service";
import { ProbabilidadesHeader } from "@/components/probabilidades/probabilidades-header";
import { NextGameBanner } from "@/components/probabilidades/next-game-banner";
import { GameProbabilityCard } from "@/components/probabilidades/game-probability-card";
import { FreeSimulatorModal } from "@/components/probabilidades/free-simulator-modal";
import { ExportCardModal } from "@/components/probabilidades/export-card-modal";
import { Info, ArrowRight } from "lucide-react";

export function ProbabilidadesView() {
  const searchParams = useSearchParams();
  const urlDate = searchParams?.get("date");
  return <ProbabilidadesJornada key={urlDate} initialDate={urlDate} />;
}

function ProbabilidadesJornada({ initialDate }: { initialDate?: string | null }) {
  // Obtener la fecha inicial de la jornada respetando el huso horario oficial de Venezuela (VET: UTC-4)
  const defaultInitialDate = useMemo(() => {
    try {
      const now = new Date();
      // Desplazamiento explícito a hora de Venezuela (UTC-4) para evitar saltos prematuros de fecha en juegos nocturnos
      const vetDate = new Date(now.getTime() - 4 * 60 * 60 * 1000);
      const today = vetDate.toISOString().split("T")[0];
      return getNextScheduledLeagueDate(today);
    } catch {
      return SEASON_START_DATE || "2026-10-12";
    }
  }, []);

  const [currentDate, setCurrentDate] = useState<string>(
    initialDate || defaultInitialDate || "2026-10-12"
  );

  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const card = useMemo(() => getSampleDailyCard(currentDate), [currentDate]);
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0D152B] border border-amber-500/40 text-xs shadow-lg">
          <div className="flex items-start space-x-3 text-slate-300">
            <span className="p-2 rounded-xl bg-amber-500/20 text-[#FDB827] shrink-0 mt-0.5">
              <Info className="w-5 h-5" />
            </span>
            <div>
              <span className="font-extrabold text-sm text-slate-100 block">
                Pretemporada / Fuera de Calendario Regular
              </span>
              <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                La temporada oficial 2026-2027 de la LVBP comienza el <strong>lunes 12 de octubre de 2026</strong> con el juego inaugural <strong>La Guaira en Magallanes (7:00 PM)</strong>. No existen encuentros oficiales antes de esta fecha.
              </p>
            </div>
          </div>

          <button
            onClick={() => setCurrentDate("2026-10-12")}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#FDB827] hover:bg-[#E5A520] text-[#070B19] font-extrabold text-xs shrink-0 transition-all shadow-md self-start sm:self-auto"
          >
            <span>Ir al Juego Inaugural (12 Oct)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Aviso contextual si la fecha seleccionada es Día de Descanso en Temporada ── */}
      {card.isRestDay && !card.isPreSeason && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#0D152B]/80 border border-slate-700/60 text-xs">
          <div className="flex items-center space-x-2.5 text-slate-300">
            <Info className="w-4 h-4 text-[#FDB827] shrink-0" />
            <span>
              <strong>Día de Descanso Oficial en la LVBP:</strong> No hay encuentros programados en toda la liga para el {currentDate}.
            </span>
          </div>

          {card.nextScheduledGame && (
            <button
              onClick={() => setCurrentDate(card.nextScheduledGame!.date)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#FDB827]/15 hover:bg-[#FDB827]/25 border border-[#FDB827]/40 text-[#FDB827] font-bold text-xs self-start sm:self-auto transition-all"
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
              <h2 className="text-sm font-extrabold text-slate-200 uppercase tracking-wider">
                Partidos de la Jornada ({card.projections.length} Encuentro{card.projections.length > 1 ? "s" : ""})
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Calendario Oficial LVBP
              </span>
            </div>
            <span className="text-xs text-slate-400 hidden sm:inline">
              Fórmulas: Poisson / Skellam • FIP + Parques
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {card.projections.map((game) => (
              <GameProbabilityCard key={game.gameId} game={game} />
            ))}
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-2xl bg-[#0D152B]/60 border border-[#1E2B4D] text-center space-y-3">
          <span className="text-3xl">⚾</span>
          <h3 className="text-base font-bold text-slate-200">
            Sin Encuentros Oficiales para el {currentDate}
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {card.isPreSeason
              ? "La temporada regular aún no ha comenzado. Consulta las jornadas oficiales a partir del 12 de octubre de 2026."
              : "Esta fecha corresponde a un día de descanso oficial en el calendario de la LVBP. Selecciona otra fecha para ver los partidos."}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            <button
              onClick={() => setCurrentDate("2026-10-12")}
              className="px-3.5 py-1.5 rounded-lg bg-[#FDB827] text-[#070B19] font-bold text-xs hover:bg-[#E5A520] transition-colors shadow-sm"
            >
              Juego Inaugural: La Guaira @ Magallanes (12 Oct)
            </button>
            <button
              onClick={() => setCurrentDate("2026-10-13")}
              className="px-3.5 py-1.5 rounded-lg bg-[#1E2B4D] text-[#FDB827] font-bold text-xs hover:bg-[#1E2B4D]/80 border border-[#FDB827]/30 transition-colors"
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
