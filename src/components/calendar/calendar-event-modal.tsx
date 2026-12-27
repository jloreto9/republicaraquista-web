"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarGameEvent } from "@/types/calendar";
import { getTeam } from "@/lib/constants";
import { parseChannels, ChannelBadgeCard } from "./channel-logo";
import {
  X,
  MapPin,
  Clock,
  Tv,
  GitCompare,
  AlertCircle,
  Layers,
  Home,
  Plane,
} from "lucide-react";

interface CalendarEventModalProps {
  event: CalendarGameEvent | null;
  onClose: () => void;
}

export function CalendarEventModal({ event, onClose }: CalendarEventModalProps) {
  if (!event) return null;

  const caracas = getTeam(695);
  const opponent = getTeam(event.opponentId);

  // Formatear fecha en español: e.g. "Viernes, 24 de Octubre de 2026"
  const [yearStr, monthStr, dayStr] = event.date.split("-");
  const dateObj = new Date(
    parseInt(yearStr, 10),
    parseInt(monthStr, 10) - 1,
    parseInt(dayStr, 10)
  );
  const formattedDate = dateObj.toLocaleDateString("es-VE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const isPostponed = Boolean(event.result?.isPostponed);
  const isDoubleHeader = Boolean(
    event.isDoubleHeader && event.doubleHeaderGames && event.doubleHeaderGames.length > 1
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#040711]/85 flex items-center justify-center p-4">
      <div className="bg-[#0D152B] border border-[#2A3D6B] rounded-md max-w-lg w-full p-5 sm:p-6 space-y-4 relative">
        {/* Encabezado del Modal */}
        <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-3">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                event.isHome ? "bg-[#F4F7FC]" : "bg-[#FDB827]"
              }`}
            />
            <h3 className="font-display text-base font-bold tracking-wide text-[#F4F7FC]">
              Detalle del Encuentro
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar detalle del encuentro"
            className="p-1 rounded-md text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Badges y Fecha */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold ${
                event.isHome
                  ? "bg-[#121D3A] text-[#F4F7FC] border border-[#F4F7FC]/40"
                  : "bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/40"
              }`}
            >
              {event.isHome ? (
                <>
                  <Home className="w-3.5 h-3.5" />
                  <span>Juego en Casa (Local)</span>
                </>
              ) : (
                <>
                  <Plane className="w-3.5 h-3.5" />
                  <span>Juego de Visita (Visitante)</span>
                </>
              )}
            </span>
            {isDoubleHeader && (
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-[#FDB827] text-[#070B19]">
                Doble Cartelera
              </span>
            )}
            {isPostponed && (
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                Pospuesto
              </span>
            )}
          </div>
          <span className="text-xs text-[#9BAAD0] capitalize">
            {formattedDate}
          </span>
        </div>

        {/* Banner de Aviso si fue suspendido/pospuesto */}
        {isPostponed && (
          <div className="p-3 rounded-md bg-amber-950/40 border border-amber-600/40 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-amber-300">
                Juego Pospuesto por {event.result?.postponedReason || "Lluvia"}
              </span>
              <p className="text-xs text-amber-200/90 mt-0.5">
                {event.result?.note ||
                  `El compromiso fue suspendido oficialmente y reprogramado para el ${event.result?.rescheduledToDate || "siguiente día"}.`}
              </p>
            </div>
          </div>
        )}

        {/* Si es Doble Juego: Mostrar desglose de ambos compromisos */}
        {isDoubleHeader && event.doubleHeaderGames && event.doubleHeaderGames.length > 1 ? (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs text-[#FDB827] font-bold">
              <Layers className="w-4 h-4 text-[#FDB827]" />
              <span>Resultados de la Doble Cartelera</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {event.doubleHeaderGames.map((dh) => (
                <div
                  key={dh.gamePk}
                  className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#FDB827] tabular-data">
                      Juego {dh.gameNumber}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                        dh.result.won
                          ? "bg-emerald-950 text-emerald-400 border border-emerald-700/50"
                          : "bg-rose-950 text-rose-400 border border-rose-700/50"
                      }`}
                    >
                      {dh.result.won ? "Victoria" : "Derrota"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span className="text-[#F4F7FC]">Leones del Caracas</span>
                    <span
                      className={`tabular-data ${
                        dh.result.won ? "text-emerald-400 text-base" : "text-[#9BAAD0] text-base"
                      }`}
                    >
                      {dh.result.caracasScore}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm font-bold border-t border-[#1D2B4E] pt-1.5">
                    <span className="text-[#9BAAD0] text-xs font-medium truncate max-w-[140px]">
                      {event.opponentName}
                    </span>
                    <span
                      className={`tabular-data ${
                        !dh.result.won ? "text-rose-400 text-base" : "text-[#9BAAD0] text-base"
                      }`}
                    >
                      {dh.result.opponentScore}
                    </span>
                  </div>
                  {dh.result.note && (
                    <span className="text-[11px] text-amber-300 block bg-amber-950/30 px-1.5 py-0.5 rounded border border-amber-600/30">
                      {dh.result.note}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Cara a Cara Tradicional */
          <div className="p-4 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-center justify-around relative">
            {/* Leones del Caracas */}
            <div className="flex flex-col items-center space-y-2 text-center">
              <div className="w-14 h-14 relative bg-[#0D152B] border border-[#FDB827]/40 rounded-md p-1.5 flex items-center justify-center">
                <Image
                  src={caracas.logoUrl}
                  alt={caracas.name}
                  width={48}
                  height={48}
                  className="object-contain"
                />
              </div>
              <span className="text-xs font-bold text-[#F4F7FC]">Leones</span>
              <span className="text-[11px] text-[#FDB827] font-semibold">CAR</span>
            </div>

            {/* Versus o Marcador */}
            <div className="flex flex-col items-center space-y-1">
              {event.result?.isCompleted ? (
                <div className="flex flex-col items-center">
                  <span
                    className={`font-display text-2xl tabular-data font-bold ${
                      event.result.won ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {event.result.caracasScore} - {event.result.opponentScore}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-[#121D3A] text-[#9BAAD0] mt-1">
                    {isPostponed ? "Completado en Doble Juego" : event.result.status}
                  </span>
                </div>
              ) : isPostponed ? (
                <div className="flex flex-col items-center">
                  <span className="text-sm font-bold text-amber-400 bg-amber-950/60 px-2 py-1 rounded border border-amber-600/50">
                    Pospuesto
                  </span>
                  <span className="text-[11px] text-[#9BAAD0] mt-1">
                    {event.result?.postponedReason || "Lluvia"}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <span className="font-display text-lg font-bold text-[#9BAAD0]">
                    {event.isHome ? "VS" : "@"}
                  </span>
                  <span className="text-[11px] text-[#9BAAD0]">
                    {event.isHome ? "En Caracas" : "En la Carretera"}
                  </span>
                </div>
              )}
            </div>

            {/* Rival */}
            <div className="flex flex-col items-center space-y-2 text-center">
              <div className="w-14 h-14 relative bg-[#0D152B] border border-[#1D2B4E] rounded-md p-1.5 flex items-center justify-center">
                <Image
                  src={event.opponentLogo || opponent.logoUrl}
                  alt={event.opponentName}
                  width={48}
                  height={48}
                  className="object-contain"
                />
              </div>
              <span className="text-xs font-bold text-[#F4F7FC] max-w-[90px] truncate">
                {event.opponentName.replace(/del |de /i, "")}
              </span>
              <span className="text-[11px] text-[#9BAAD0] font-semibold">
                {event.opponentAbbr}
              </span>
            </div>
          </div>
        )}

        {/* Fila de Detalles: Hora, Estadio, Transmisiones */}
        <div className="space-y-3 text-xs">
          {/* Fila 1: Horario Oficial y Sede/Estadio */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#FDB827] shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] text-[#9BAAD0] block">Horario Oficial</span>
                <span className="font-semibold text-[#F4F7FC] text-sm tabular-data">
                  {isDoubleHeader ? "Doble Jornada Oficial" : event.timeDisplay}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#FDB827] shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] text-[#9BAAD0] block">Sede / Estadio</span>
                <span className="font-semibold text-[#F4F7FC]">{event.stadiumName}</span>
                {event.city && (
                  <span className="text-xs text-[#9BAAD0] block">{event.city}</span>
                )}
              </div>
            </div>
          </div>

          {/* Fila 2: Transmisión TV & Streaming con Logotipos Oficiales */}
          <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2.5">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-[#FDB827] shrink-0" />
              <span className="text-xs text-[#9BAAD0] font-semibold">
                Transmisión Oficial de TV y Streaming
              </span>
            </div>

            {(() => {
              const channels = parseChannels(event.transmission);
              return channels.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {channels.map((ch) => (
                    <ChannelBadgeCard key={ch.id} channel={ch} />
                  ))}
                </div>
              ) : (
                <span className="font-semibold text-[#9BAAD0] block text-xs">Por confirmar</span>
              );
            })()}
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2.5 border-t border-[#1D2B4E]">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Link
              href={`/matchup`}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#121D3A] hover:bg-[#101C38] border border-[#1D2B4E] hover:border-[#FDB827]/50 text-[#F4F7FC] text-xs font-semibold transition-colors group"
            >
              <GitCompare className="w-3.5 h-3.5 text-[#FDB827] group-hover:scale-105 transition-transform" />
              <span>Matchup 360</span>
            </Link>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-md bg-[#121D3A] border border-[#1D2B4E] hover:border-[#2A3D6B] text-[#9BAAD0] hover:text-[#F4F7FC] text-xs font-semibold transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
