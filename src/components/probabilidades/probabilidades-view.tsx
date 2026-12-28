"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DailyProjectionCard, SimulatorBaselines } from "@/types/probabilidades";
import { ProbabilidadesHeader } from "@/components/probabilidades/probabilidades-header";
import { NextGameBanner } from "@/components/probabilidades/next-game-banner";
import { TopPropsBanner } from "@/components/probabilidades/top-props-banner";
import { GameProbabilityCard } from "@/components/probabilidades/game-probability-card";
import { FreeSimulatorModal } from "@/components/probabilidades/free-simulator-modal";
import { ExportCardModal } from "@/components/probabilidades/export-card-modal";
import { Info, ArrowRight, Calendar, Database } from "lucide-react";

export function ProbabilidadesView({
  card,
  simulatorBaselines,
  maxDate,
  featuredShortcut,
}: {
  card: DailyProjectionCard;
  simulatorBaselines: SimulatorBaselines;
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

  const caracasProjection =
    nextGame &&
    card.projections.find(
      (game) =>
        game.gameDate === nextGame.date &&
        game.homeTeamId === (nextGame.isHome ? 695 : nextGame.opponentId) &&
        game.awayTeamId === (nextGame.isHome ? nextGame.opponentId : 695)
    );

  const handleSelectGame = (gameId: string) => {
    const el = document.getElementById(`game-${gameId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── Barra de Herramientas ── */}
      <ProbabilidadesHeader
        currentDate={currentDate}
        onDateChange={setCurrentDate}
        onOpenSimulator={() => setSimulatorOpen(true)}
        onOpenExport={() => setExportOpen(true)}
        maxDate={maxDate}
        featuredShortcut={featuredShortcut}
      />

      {/* ── Próximo Juego Oficial de Leones ── */}
      <NextGameBanner
        nextGame={nextGame}
        currentDate={currentDate}
        onSelectDate={setCurrentDate}
        caracasProjection={caracasProjection}
      />

      {/* ── Top Props del Día ── */}
      {card.topProps.length > 0 && (
        <TopPropsBanner topProps={card.topProps} onSelectGame={handleSelectGame} />
      )}

      {/* ── Pretemporada ── */}
      {card.isPreSeason && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-md bg-[#0D152B] border border-amber-500/40 text-xs">
          <div className="flex items-start gap-3 text-[#9BAAD0]">
            <span className="p-2 rounded-md bg-amber-500/15 text-[#FDB827] shrink-0 mt-0.5">
              <Info className="w-5 h-5" />
            </span>
            <div>
              <span className="font-display font-bold text-base text-[#F4F7FC] block">
                Pretemporada / Fuera de Calendario Regular
              </span>
              <p className="text-[#9BAAD0] text-xs mt-1 leading-relaxed">
                La temporada oficial 2026-2027 de la LVBP comienza el{" "}
                <strong className="text-[#F4F7FC]">lunes 12 de octubre de 2026</strong> con el
                juego inaugural <strong className="text-[#F4F7FC]">La Guaira en Magallanes (7:00 PM)</strong>.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCurrentDate("2026-10-12")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] text-[#070B19] font-bold text-xs shrink-0 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>Ir al Juego Inaugural (12 Oct)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Día de Descanso ── */}
      {card.isRestDay && !card.isPreSeason && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] text-xs">
          <div className="flex items-center gap-2.5 text-[#9BAAD0]">
            <Info className="w-4 h-4 text-[#FDB827] shrink-0" />
            <span>
              <strong className="text-[#F4F7FC]">Día de Descanso Oficial en la LVBP:</strong> No
              hay encuentros programados en toda la liga para el {currentDate}.
            </span>
          </div>

          {card.nextScheduledGame && (
            <button
              type="button"
              onClick={() => setCurrentDate(card.nextScheduledGame!.date)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FDB827]/15 hover:bg-[#FDB827]/25 border border-[#FDB827]/40 text-[#FDB827] font-bold text-xs self-start sm:self-auto transition-colors cursor-pointer"
            >
              <span>Ir al Próximo Juego ({card.nextScheduledGame.date})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* ── Cartelera de Partidos ── */}
      {card.projections.length > 0 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#F4F7FC] tracking-wide">
                Partidos de la Jornada ({card.projections.length} Encuentro
                {card.projections.length > 1 ? "s" : ""})
              </h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Calendario Oficial LVBP
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs text-[#9BAAD0] tabular-data">
              <Database className="w-3.5 h-3.5 text-[#FDB827]" />
              {card.dataMeta.mode === "supabase_live"
                ? `Datos reales ${card.dataMeta.season}–${card.dataMeta.season + 1} · ${card.dataMeta.gamesAnalyzed} juegos`
                : "Base estadística de respaldo (sin juegos suficientes aún)"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {card.projections.map((game) => (
              <GameProbabilityCard
                key={game.gameId}
                id={`game-${game.gameId}`}
                game={game}
              />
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
              type="button"
              onClick={() => setCurrentDate("2026-10-12")}
              className="px-3.5 py-1.5 rounded-md bg-[#FDB827] text-[#070B19] font-bold text-xs hover:bg-[#E5A31A] transition-colors cursor-pointer"
            >
              Juego Inaugural: La Guaira @ Magallanes (12 Oct)
            </button>
            <button
              type="button"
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
        baselines={simulatorBaselines}
      />

      {exportOpen && (
        <ExportCardModal
          key={currentDate}
          onClose={() => setExportOpen(false)}
          dateStr={currentDate}
          projections={card.projections}
          topProps={card.topProps}
        />
      )}
    </div>
  );
}
