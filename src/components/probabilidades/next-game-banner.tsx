"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  MapPin,
  Clock,
  Tv,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { NextScheduledGameSummary, GameProjection } from "@/types/probabilidades";
import { getTeam } from "@/lib/constants";

interface NextGameBannerProps {
  nextGame?: NextScheduledGameSummary;
  currentDate: string;
  onSelectDate: (date: string) => void;
  caracasProjection?: GameProjection;
}

export function NextGameBanner({
  nextGame,
  currentDate,
  onSelectDate,
  caracasProjection,
}: NextGameBannerProps) {
  if (!nextGame) return null;

  const caracas = getTeam(695);
  const isViewingNextGame = currentDate === nextGame.date;

  // Formatear fecha legible en español (ej: Martes, 13 de Octubre de 2026)
  const [yearStr, monthStr, dayStr] = nextGame.date.split("-");
  const dateObj = new Date(
    parseInt(yearStr, 10),
    parseInt(monthStr, 10) - 1,
    parseInt(dayStr, 10)
  );
  const rawFormattedDate = dateObj.toLocaleDateString("es-VE", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const formattedDate =
    rawFormattedDate.charAt(0).toUpperCase() + rawFormattedDate.slice(1);

  // Extraer métricas del modelo si la proyección actual corresponde a Caracas
  const isCaracasHome = nextGame.isHome;
  const caracasWinProb = isCaracasHome
    ? caracasProjection?.model.homeWinProb
    : caracasProjection?.model.awayWinProb;

  return (
    <div className="relative rounded-md bg-[#0D152B] border border-[#1D2B4E] border-l-4 border-l-[#FDB827] p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        {/* ── Columna Izquierda: Identificador del Próximo Juego Oficial ── */}
        <div className="space-y-3 max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold bg-[#FDB827] text-[#070B19]">
              <Sparkles className="w-3 h-3" />
              <span>Próximo Juego Oficial en Calendario</span>
            </span>

            {nextGame.daysUntil > 0 ? (
              <span className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#121D3A] text-[#F4F7FC] border border-[#1D2B4E] tabular-data">
                Faltan {nextGame.daysUntil} día{nextGame.daysUntil > 1 ? "s" : ""}
              </span>
            ) : nextGame.daysUntil === 0 ? (
              <span className="px-2.5 py-1 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                ¡Hoy es Día de Juego!
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#121D3A] text-[#9BAAD0] border border-[#1D2B4E]">
                Temporada 2026-2027
              </span>
            )}

            <span className="text-xs text-[#9BAAD0] font-medium">
              • {formattedDate}
            </span>
          </div>

          {/* Duelo de Equipos */}
          <div className="flex items-center space-x-4">
            {/* Leones del Caracas */}
            <div className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-md bg-[#070B19] border border-[#FDB827]/40 p-1 flex items-center justify-center shrink-0">
                <Image
                  src={caracas.logoUrl}
                  alt={caracas.name}
                  width={34}
                  height={34}
                  className="object-contain"
                />
              </div>
              <div>
                <span className="font-display text-base font-bold text-[#F4F7FC] block leading-tight">
                  {caracas.name}
                </span>
                <span className="text-[11px] font-semibold text-[#FDB827]">
                  {isCaracasHome ? "Local" : "Visitante"}
                </span>
              </div>
            </div>

            <span className="font-display text-sm font-bold text-[#7F91BD]">
              {isCaracasHome ? "VS" : "@"}
            </span>

            {/* Rival */}
            <div className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-md bg-[#070B19] border border-[#1D2B4E] p-1 flex items-center justify-center shrink-0">
                <Image
                  src={nextGame.opponentLogo}
                  alt={nextGame.opponentName}
                  width={34}
                  height={34}
                  className="object-contain"
                />
              </div>
              <div>
                <span className="font-display text-base font-bold text-[#F4F7FC] block leading-tight">
                  {nextGame.opponentName}
                </span>
                <span className="text-[11px] font-semibold text-[#9BAAD0]">
                  {isCaracasHome ? "Visitante" : "Local"}
                </span>
              </div>
            </div>
          </div>

          {/* Metadata de Sede y TV */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#9BAAD0]">
            <span className="flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#FDB827]" />
              <span className="text-[#F4F7FC] font-medium">{nextGame.stadiumName}</span>
            </span>

            <span className="flex items-center space-x-1.5 tabular-data">
              <Clock className="w-3.5 h-3.5 text-[#FDB827]" />
              <span>{nextGame.timeDisplay}</span>
            </span>

            {nextGame.transmission && (
              <span className="flex items-center space-x-1.5">
                <Tv className="w-3.5 h-3.5 text-[#9BAAD0]" />
                <span>{nextGame.transmission}</span>
              </span>
            )}
          </div>
        </div>

        {/* ── Columna Derecha: Proyección Rápida y Acciones ── */}
        <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#1D2B4E]">
          {caracasWinProb !== undefined && (
            <div className="rounded-md border border-[#1D2B4E] bg-[#070B19] px-3.5 py-2 text-center">
              <span className="block text-[11px] font-semibold text-[#9BAAD0]">Probabilidad de victoria de Leones</span>
              <span className="font-display text-lg tabular-data font-bold text-emerald-400">
                {(caracasWinProb * 100).toFixed(1)}%
              </span>
            </div>
          )}

          {/* Botones de Navegación y Sincronización */}
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            {!isViewingNextGame ? (
              <button
                onClick={() => onSelectDate(nextGame.date)}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-1.5 px-3.5 py-2 rounded-md text-xs font-bold bg-[#FDB827] text-[#070B19] hover:bg-[#E5A31A] transition-colors cursor-pointer"
              >
                <span>Ver Cartelera de este Partido</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                <span>✓ Jornada Seleccionada</span>
              </div>
            )}

            <Link
              href="/calendario"
              className="flex items-center space-x-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-[#121D3A] hover:bg-[#101C38] border border-[#1D2B4E] hover:border-[#2A3D6B] text-[#F4F7FC] transition-colors"
            >
              <CalendarIcon className="w-3.5 h-3.5 text-[#FDB827]" />
              <span>Ver Calendario</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
