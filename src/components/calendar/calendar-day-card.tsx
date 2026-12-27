"use client";

import Image from "next/image";
import { CalendarGameEvent } from "@/types/calendar";
import { getPrimaryBroadcastBadge } from "@/lib/calendar-parser";
import { ChannelIconStack } from "./channel-logo";
import { Clock, Tv, MapPin, AlertCircle, Layers } from "lucide-react";

interface CalendarDayCardProps {
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday?: boolean;
  event?: CalendarGameEvent;
  onSelectEvent?: (event: CalendarGameEvent) => void;
}

export function CalendarDayCard({
  dayNumber,
  isCurrentMonth,
  isToday = false,
  event,
  onSelectEvent,
}: CalendarDayCardProps) {
  // Celda de días fuera del mes (del mes anterior o siguiente)
  if (!isCurrentMonth) {
    return (
      <div className="min-h-[110px] sm:min-h-[135px] p-2 rounded-md bg-[#070B19]/40 border border-[#1D2B4E]/40 opacity-30 select-none pointer-events-none">
        <span className="text-[11px] tabular-data font-medium text-[#7F91BD]">
          {dayNumber}
        </span>
      </div>
    );
  }

  // Día sin juego de Leones (Día Libre / Descanso)
  if (!event) {
    return (
      <div
        className={`min-h-[110px] sm:min-h-[135px] p-2.5 rounded-md flex flex-col justify-between transition-colors ${
          isToday
            ? "bg-[#121D3A] border-2 border-sky-400"
            : "bg-[#070B19] border border-[#1D2B4E]/60 hover:border-[#2A3D6B]"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span
              className={`text-xs tabular-data font-bold ${
                isToday ? "text-sky-400 font-black" : "text-[#9BAAD0]"
              }`}
            >
              {dayNumber}
            </span>
            {isToday && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-400 text-[#070B19]">
                HOY
              </span>
            )}
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center py-2">
          <span
            className={`text-[10px] font-semibold ${
              isToday ? "text-sky-300" : "text-[#7F91BD]"
            }`}
          >
            Libre
          </span>
        </div>
      </div>
    );
  }

  // Día con juego de Leones del Caracas
  const isHome = event.isHome;
  const isPostponed = Boolean(event.result?.isPostponed);
  const isDoubleHeader = Boolean(event.isDoubleHeader && event.doubleHeaderGames && event.doubleHeaderGames.length > 1);
  const hasResult = Boolean(event.result?.isCompleted);
  const won = Boolean(event.result?.won);

  return (
    <div
      onClick={() => onSelectEvent && onSelectEvent(event)}
      className={`min-h-[110px] sm:min-h-[135px] p-2.5 rounded-md flex flex-col justify-between cursor-pointer transition-colors duration-200 select-none group relative overflow-hidden ${
        isToday ? "ring-1 ring-sky-400" : ""
      } ${
        isPostponed && !hasResult
          ? "bg-[#0D152B] border border-amber-500/70 hover:border-amber-400"
          : isDoubleHeader
          ? "bg-[#0D152B] border border-[#FDB827]"
          : isHome
          ? "bg-[#0D152B] border border-[#F4F7FC]/60 hover:border-[#F4F7FC]"
          : "bg-[#0D152B] border border-[#FDB827]/65 hover:border-[#FDB827]"
      }`}
    >
      {/* Cabecera de la celda: Número de día y Badges */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs sm:text-sm tabular-data font-bold ${
              isToday ? "text-sky-400" : isHome ? "text-[#F4F7FC]" : "text-[#FDB827]"
            }`}
          >
            {dayNumber}
          </span>
          {isToday && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-400 text-[#070B19]">
              HOY
            </span>
          )}
        </div>

        {/* Badges Canónicos */}
        <div className="flex items-center gap-1">
          {isDoubleHeader && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#FDB827] text-[#070B19]">
              DOBLE
            </span>
          )}
          {isPostponed && !hasResult && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
              POSP
            </span>
          )}
          <span
            className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
              isHome
                ? "bg-[#F4F7FC] text-[#070B19]"
                : "bg-[#FDB827] text-[#070B19]"
            }`}
          >
            {isHome ? "CASA" : "VISITA"}
          </span>
        </div>
      </div>

      {/* Contenido Central: Logo del rival y enfrentamiento */}
      <div className="my-1.5 flex items-center space-x-2">
        <div className="w-7 h-7 sm:w-8 sm:h-8 relative shrink-0 rounded p-0.5 bg-[#070B19] border border-[#1D2B4E] group-hover:scale-105 transition-transform">
          <Image
            src={event.opponentLogo}
            alt={event.opponentName}
            width={32}
            height={32}
            className="object-contain"
          />
        </div>

        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span
              className={`text-[11px] sm:text-xs font-bold leading-tight truncate ${
                isHome ? "text-[#F4F7FC]" : "text-[#FDB827]"
              }`}
            >
              {isHome ? "vs." : "@"} {event.opponentAbbr}
            </span>
          </div>

          <span className="text-[10px] text-[#9BAAD0] truncate leading-tight">
            {event.opponentName.replace(/del |de /i, "")}
          </span>
        </div>
      </div>

      {/* Pie de la celda: Hora / Resultado / Transmisión */}
      <div className="pt-1.5 border-t border-[#1D2B4E] flex items-center justify-between text-[10px] tabular-data">
        {/* Caso A: Doble Juego con 2 compromisos completados */}
        {isDoubleHeader && event.doubleHeaderGames && event.doubleHeaderGames.length > 1 ? (
          <div className="flex flex-col gap-1 w-full">
            <div className="flex items-center justify-between text-[9px] text-[#9BAAD0]">
              <span className="text-[#FDB827] font-bold">Doble Juego</span>
              <span className="text-[8.5px] px-1 rounded bg-[#121D3A] text-[#9BAAD0]">2J Final</span>
            </div>
            <div className="flex items-center gap-1 w-full justify-between">
              {event.doubleHeaderGames.map((dh) => (
                <span
                  key={dh.gamePk}
                  className={`px-1 py-0.5 rounded font-bold text-[8.5px] tabular-data ${
                    dh.result.won
                      ? "bg-emerald-950 text-emerald-400 border border-emerald-700/50"
                      : "bg-rose-950 text-rose-400 border border-rose-700/50"
                  }`}
                >
                  J{dh.gameNumber}: {dh.result.won ? "G" : "P"} {dh.result.caracasScore}-{dh.result.opponentScore}
                </span>
              ))}
            </div>
          </div>
        ) : isPostponed ? (
          /* Caso B: Juego Pospuesto / Suspendido */
          <div className="flex items-center gap-1 w-full justify-between">
            <span
              className={`px-1.5 py-0.5 rounded font-bold text-[8.5px] tabular-data ${
                hasResult
                  ? won
                    ? "bg-emerald-950 text-emerald-300 border border-emerald-600/50"
                    : "bg-rose-950 text-rose-300 border border-rose-600/50"
                  : "bg-amber-950 text-amber-300 border border-amber-600/50"
              }`}
            >
              {hasResult
                ? `POSP • ${won ? "G" : "P"} ${event.result?.caracasScore}-${event.result?.opponentScore}`
                : "POSPUESTO"}
            </span>
            <span className="text-[9px] text-amber-400 font-bold truncate max-w-[65px]">
              {event.result?.rescheduledToDate
                ? event.result.rescheduledToDate.slice(5).replace("-", "/")
                : event.result?.postponedReason || "Lluvia"}
            </span>
          </div>
        ) : hasResult ? (
          /* Caso C: Juego Individual Completado Normal */
          <div className="flex items-center gap-1 w-full justify-between">
            <span
              className={`px-1.5 py-0.5 rounded font-bold text-[9px] tabular-data ${
                won
                  ? "bg-emerald-950 text-emerald-400 border border-emerald-700/50"
                  : "bg-rose-950 text-rose-400 border border-rose-700/50"
              }`}
            >
              {won ? "G" : "P"} {event.result?.caracasScore}-{event.result?.opponentScore}
            </span>
            <span className="text-[9px] text-[#9BAAD0]">Final</span>
          </div>
        ) : (
          /* Caso D: Juego Programado Futuro */
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-1 text-[#F4F7FC]">
              <Clock className="w-3 h-3 text-[#FDB827] shrink-0" />
              <span className="text-[10px] sm:text-[11px] tabular-data font-bold text-[#F4F7FC]">
                {event.timeDisplay}
              </span>
            </div>

            {event.transmission && event.transmission !== "Por confirmar" ? (
              <ChannelIconStack
                transmission={event.transmission}
                maxIcons={3}
                iconSize={18}
              />
            ) : (
              <span className="text-[9px] text-[#9BAAD0] truncate max-w-[55px]">
                {event.city}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
