"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CalendarApiResponse,
  CalendarGameEvent,
  FullCalendarGame,
} from "@/types/calendar";
import { LVBP_TEAMS, MONTH_NAMES_ES, getTeam } from "@/lib/constants";
import type { PostseasonSource } from "@/lib/lvbp-postseason-service";
import { getVenezuelanToday } from "@/lib/utils";
import { CalendarSubscribeBar } from "./calendar-subscribe-bar";
import { CalendarGrid } from "./calendar-grid";
import { CalendarEventModal } from "./calendar-event-modal";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  MapPin,
} from "lucide-react";

interface CalendarViewProps {
  initialData: CalendarApiResponse;
  postseasonGames?: FullCalendarGame[];
  postseasonSource?: PostseasonSource;
}

const POSTSEASON_SECTIONS: Array<{
  phase: NonNullable<FullCalendarGame["phase"]>;
  heading: string;
  description?: string;
}> = [
  {
    phase: "wildcard_playin",
    heading: "Serie del Comodín (Play-In) • LVBP 2026-2027",
    description:
      "Tiburones necesita 1 victoria y Magallanes 2 para clasificar al Round Robin. Leones del Caracas ya clasificó directo (2° lugar).",
  },
  {
    phase: "round_robin",
    heading: "Round Robin • LVBP 2026-2027",
  },
  {
    phase: "final",
    heading: "Serie Final • LVBP 2026-2027",
  },
];

function formatShortEsDate(dateIso: string): string {
  const [, mStr, dStr] = dateIso.split("-");
  const monthName = MONTH_NAMES_ES[parseInt(mStr, 10) - 1] || mStr;
  return `${parseInt(dStr, 10)} ${monthName.slice(0, 3)}`;
}

export function CalendarView({
  initialData,
  postseasonGames = [],
  postseasonSource = "fallback",
}: CalendarViewProps) {
  const months = initialData.months || [];
  const todayVet = useMemo(() => getVenezuelanToday(), []);

  const monthNumbers = useMemo(() => months.map((m) => m.month), [months]);
  const minMonth = monthNumbers.length > 0 ? Math.min(...monthNumbers) : 10;
  const maxMonth = monthNumbers.length > 0 ? Math.max(...monthNumbers) : 12;

  // Mes activo: si el mes actual de Venezuela está en el calendario, seleccionarlo automáticamente
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    const today = getVenezuelanToday();
    const available = (initialData.months || []).map((m) => m.month);
    if (available.includes(today.month)) {
      return today.month;
    }
    return available[0] ?? 10;
  });

  const [filterCondition, setFilterCondition] = useState<"all" | "home" | "away">("all");
  const [filterOpponent, setFilterOpponent] = useState<string>("all");
  const [activeModalEvent, setActiveModalEvent] = useState<CalendarGameEvent | null>(null);

  const currentMonthData = useMemo(() => {
    return (
      months.find((m) => m.month === selectedMonth) ||
      months[0] || {
        year: 2026,
        month: 10,
        monthName: "Octubre",
        totalGames: 0,
        homeGames: 0,
        awayGames: 0,
        events: [],
      }
    );
  }, [months, selectedMonth]);

  // Filtrar eventos por condición y rival
  const filteredEvents = useMemo(() => {
    return initialData.events.filter((ev) => {
      // Filtro de condición
      if (filterCondition === "home" && !ev.isHome) return false;
      if (filterCondition === "away" && ev.isHome) return false;

      // Filtro de rival
      if (filterOpponent !== "all" && ev.opponentId !== Number(filterOpponent)) {
        return false;
      }

      return true;
    });
  }, [initialData.events, filterCondition, filterOpponent]);

  // Conteo de juegos del mes filtrados
  const monthFilteredEvents = useMemo(() => {
    return filteredEvents.filter((ev) => ev.month === selectedMonth);
  }, [filteredEvents, selectedMonth]);

  // Navegación entre meses
  const handlePrevMonth = () => {
    const idx = monthNumbers.indexOf(selectedMonth);
    if (idx > 0) {
      setSelectedMonth(monthNumbers[idx - 1]);
    } else if (selectedMonth > minMonth) {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    const idx = monthNumbers.indexOf(selectedMonth);
    if (idx >= 0 && idx < monthNumbers.length - 1) {
      setSelectedMonth(monthNumbers[idx + 1]);
    } else if (selectedMonth < maxMonth) {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── 1. Barra de Suscripción Oficial (Android, iOS, .ics) ── */}
      <CalendarSubscribeBar />

      {/* ── 1b. Postemporada LVBP (sincronizada en vivo con MLB Stats API) ── */}
      {(() => {
        const hasRoundRobin = postseasonGames.some((g) => g.phase === "round_robin");
        const sections = POSTSEASON_SECTIONS.map((sec) => ({
          ...sec,
          games: postseasonGames.filter((g) => g.phase === sec.phase),
        })).filter((sec) => sec.games.length > 0);

        return sections.map((sec) => (
          <section
            key={sec.phase}
            aria-labelledby={`postseason-${sec.phase}-heading`}
            className="bg-[#0D152B] border border-[#1D2B4E] rounded-md overflow-hidden"
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2
                  id={`postseason-${sec.phase}-heading`}
                  className="font-display text-base sm:text-lg font-bold tracking-wide text-[#F4F7FC]"
                >
                  {sec.heading}
                </h2>
                {sec.description && (
                  <p className="text-xs text-[#9BAAD0] mt-0.5 max-w-[70ch]">
                    {sec.description}
                  </p>
                )}
              </div>
              <span className="text-xs font-medium text-[#9BAAD0] shrink-0">
                {postseasonSource === "mlb_api"
                  ? "En vivo • MLB Stats API"
                  : "Respaldo local"}
                {sec.phase === "wildcard_playin" && !hasRoundRobin
                  ? " • Round Robin pendiente"
                  : ""}
              </span>
            </div>

            <div className="divide-y divide-[#1D2B4E]">
              {sec.games.map((g) => {
                const away = getTeam(g.awayTeamId);
                const home = getTeam(g.homeTeamId);
                const dateLabel = formatShortEsDate(g.date);
                const isTodayGame = g.date === todayVet.dateString;

                return (
                  <div
                    key={g.gameId}
                    className="px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#121D3A]/40 transition-colors"
                  >
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 min-w-0">
                      <div className="min-w-[145px]">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-[#F4F7FC] tabular-data">
                            {dateLabel}
                          </span>
                          {isTodayGame && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-400 text-[#070B19]">
                              HOY
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-[#FDB827] font-semibold">
                          {g.seriesLabel || (g.isIfNecessary ? "Si es necesario" : "Postemporada")}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="flex items-center gap-1.5">
                          <Image
                            src={away.logoUrl}
                            alt={away.name}
                            width={24}
                            height={24}
                            className="object-contain"
                          />
                          <span className="text-sm font-bold text-[#F4F7FC]">
                            {away.abbreviation}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-[#7F91BD]">@</span>
                        <div className="flex items-center gap-1.5">
                          <Image
                            src={home.logoUrl}
                            alt={home.name}
                            width={24}
                            height={24}
                            className="object-contain"
                          />
                          <span className="text-sm font-bold text-[#F4F7FC]">
                            {home.abbreviation}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9BAAD0]">
                        <span className="inline-flex items-center gap-1 tabular-data font-semibold text-[#F4F7FC]">
                          <Clock className="w-3.5 h-3.5 text-[#FDB827]" />
                          {g.time}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#FDB827]" />
                          {g.stadium}
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/probabilidades?date=${g.date}`}
                      className="self-start md:self-auto px-3 py-1.5 rounded-md text-xs font-semibold bg-[#121D3A] hover:bg-[#101C38] border border-[#1D2B4E] hover:border-[#FDB827]/50 text-[#F4F7FC] transition-colors shrink-0"
                    >
                      Ver probabilidades
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        ));
      })()}

      {/* ── 2. Barra de Navegación de Meses y Filtros ── */}
      <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Selector de Mes con Botones Prev/Next y Acceso a Hoy */}
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrevMonth}
              disabled={selectedMonth <= minMonth}
              className="p-2 rounded-md bg-[#070B19] border border-[#1D2B4E] text-[#9BAAD0] hover:text-[#FDB827] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Tabs de los meses disponibles */}
            <div className="flex items-center space-x-1 sm:space-x-2 bg-[#070B19] p-1 rounded-md border border-[#1D2B4E]">
              {months.map((m) => {
                const isActive = m.month === selectedMonth;
                const isCurrentMonthTab = m.month === todayVet.month;
                return (
                  <button
                    key={m.month}
                    onClick={() => setSelectedMonth(m.month)}
                    className={`px-3 sm:px-4 py-2 rounded text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                      isActive
                        ? "bg-[#121D3A] text-[#FDB827] border border-[#FDB827]/40"
                        : "text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A]/60"
                    }`}
                  >
                    <span>{m.monthName}</span>
                    {isCurrentMonthTab && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0"
                        title="Mes actual"
                      />
                    )}
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded tabular-data ${
                        isActive
                          ? "bg-[#070B19] text-[#FDB827]"
                          : "bg-[#121D3A] text-[#9BAAD0]"
                      }`}
                    >
                      {m.totalGames}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleNextMonth}
              disabled={selectedMonth >= maxMonth}
              className="p-2 rounded-md bg-[#070B19] border border-[#1D2B4E] text-[#9BAAD0] hover:text-[#FDB827] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Botón de acceso directo a Hoy (si no se está viendo el mes actual) */}
            {monthNumbers.includes(todayVet.month) && selectedMonth !== todayVet.month && (
              <button
                onClick={() => setSelectedMonth(todayVet.month)}
                className="px-2.5 py-1.5 rounded-md bg-[#070B19] border border-sky-400/50 text-sky-300 hover:bg-sky-400/10 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Volver al mes actual"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span>Hoy</span>
              </button>
            )}
          </div>

          {/* Filtros de Condición (Todos / Casa / Visita) y Rival */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Filtro Casa / Visita */}
            <div className="flex items-center bg-[#070B19] p-1 rounded-md border border-[#1D2B4E]">
              <button
                onClick={() => setFilterCondition("all")}
                className={`px-2.5 py-1.5 rounded text-xs font-semibold transition-colors tabular-data cursor-pointer ${
                  filterCondition === "all"
                    ? "bg-[#121D3A] text-[#F4F7FC]"
                    : "text-[#9BAAD0] hover:text-[#F4F7FC]"
                }`}
              >
                Todos ({initialData.totalGames})
              </button>

              <button
                onClick={() => setFilterCondition("home")}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-colors tabular-data cursor-pointer ${
                  filterCondition === "home"
                    ? "bg-[#F4F7FC] text-[#070B19] font-bold"
                    : "text-[#9BAAD0] hover:text-[#F4F7FC]"
                }`}
                title="Filtrar juegos en el Estadio Monumental"
              >
                <span className="w-2 h-2 rounded-full bg-[#F4F7FC]" />
                <span>Casa ({initialData.homeGames})</span>
              </button>

              <button
                onClick={() => setFilterCondition("away")}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-colors tabular-data cursor-pointer ${
                  filterCondition === "away"
                    ? "bg-[#FDB827] text-[#070B19] font-bold"
                    : "text-[#9BAAD0] hover:text-[#FDB827]"
                }`}
                title="Filtrar juegos de visita en la carretera"
              >
                <span className="w-2 h-2 rounded-full bg-[#FDB827]" />
                <span>Visita ({initialData.awayGames})</span>
              </button>
            </div>

            {/* Selector de Rival */}
            <div className="relative">
              <select
                value={filterOpponent}
                onChange={(e) => setFilterOpponent(e.target.value)}
                className="appearance-none bg-[#070B19] border border-[#1D2B4E] text-[#F4F7FC] text-xs font-medium rounded-md px-3 py-2 pr-8 focus:outline-none focus:border-[#FDB827]"
              >
                <option value="all">Todos los rivales</option>
                {Object.values(LVBP_TEAMS)
                  .filter((t) => t.id !== 695)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-[#9BAAD0]">
                <Filter className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>

        {/* Leyenda y Resumen del Mes Activo */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1D2B4E] text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[#9BAAD0] text-xs">Leyenda Oficial:</span>

            {/* Leyenda Casa (Blanco) */}
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#070B19] border border-[#F4F7FC]/50">
              <span className="w-2 h-2 rounded-full bg-[#F4F7FC]" />
              <span className="font-semibold text-[#F4F7FC] text-[11px]">
                En Casa (Blanco)
              </span>
            </div>

            {/* Leyenda Visita (Dorado) */}
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#070B19] border border-[#FDB827]/60">
              <span className="w-2 h-2 rounded-full bg-[#FDB827]" />
              <span className="font-semibold text-[#FDB827] text-[11px]">
                De Visita (Dorado)
              </span>
            </div>

            {/* Leyenda Día Actual (Hoy) */}
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#070B19] border border-sky-400/60">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              <span className="font-semibold text-sky-300 text-[11px]">
                Día Actual (Hoy)
              </span>
            </div>
          </div>

          <div className="text-xs text-[#9BAAD0] tabular-data">
            Mostrando{" "}
            <span className="text-[#FDB827] font-bold">
              {monthFilteredEvents.length}
            </span>{" "}
            juegos en {currentMonthData.monthName} {currentMonthData.year}
          </div>
        </div>
      </div>

      {/* ── 3. Cuadrícula de Calendario Mensual (Lun-Dom) ── */}
      <CalendarGrid
        year={currentMonthData.year}
        month={selectedMonth}
        events={filteredEvents}
        onSelectEvent={(ev) => setActiveModalEvent(ev)}
      />

      {/* ── 4. Modal de Detalle de Partido ── */}
      <CalendarEventModal
        event={activeModalEvent}
        onClose={() => setActiveModalEvent(null)}
      />
    </div>
  );
}
