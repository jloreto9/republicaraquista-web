"use client";

import { useState, useMemo } from "react";
import { CalendarApiResponse, CalendarGameEvent } from "@/types/calendar";
import { LVBP_TEAMS } from "@/lib/constants";
import { getVenezuelanToday } from "@/lib/utils";
import { CalendarSubscribeBar } from "./calendar-subscribe-bar";
import { CalendarGrid } from "./calendar-grid";
import { CalendarEventModal } from "./calendar-event-modal";
import { ChevronLeft, ChevronRight, Filter } from "lucide-react";

interface CalendarViewProps {
  initialData: CalendarApiResponse;
}

function toMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function CalendarView({ initialData }: CalendarViewProps) {
  const months = useMemo(() => initialData.months || [], [initialData.months]);
  const todayVet = useMemo(() => getVenezuelanToday(), []);
  const todayMonthKey = toMonthKey(todayVet.year, todayVet.month);

  const monthKeys = useMemo(
    () => months.map((m) => toMonthKey(m.year, m.month)),
    [months]
  );

  // Mes activo: si el mes/año actual de Venezuela está en el calendario, seleccionarlo automáticamente
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() => {
    const today = getVenezuelanToday();
    const todayKey = toMonthKey(today.year, today.month);
    const available = (initialData.months || []).map((m) =>
      toMonthKey(m.year, m.month)
    );
    if (available.includes(todayKey)) {
      return todayKey;
    }
    return available[0] ?? "2026-10";
  });

  const [filterCondition, setFilterCondition] = useState<"all" | "home" | "away">("all");
  const [filterOpponent, setFilterOpponent] = useState<string>("all");
  const [activeModalEvent, setActiveModalEvent] = useState<CalendarGameEvent | null>(null);

  const currentMonthIndex = useMemo(() => {
    const idx = monthKeys.indexOf(selectedMonthKey);
    return idx >= 0 ? idx : 0;
  }, [monthKeys, selectedMonthKey]);

  const currentMonthData = useMemo(() => {
    return (
      months[currentMonthIndex] || {
        year: 2026,
        month: 10,
        monthName: "Octubre",
        totalGames: 0,
        homeGames: 0,
        awayGames: 0,
        events: [],
      }
    );
  }, [months, currentMonthIndex]);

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
    return filteredEvents.filter(
      (ev) => ev.year === currentMonthData.year && ev.month === currentMonthData.month
    );
  }, [filteredEvents, currentMonthData.year, currentMonthData.month]);

  // Navegación cronológica entre meses (soporta salto de año 2026 -> 2027)
  const handlePrevMonth = () => {
    if (currentMonthIndex > 0) {
      setSelectedMonthKey(monthKeys[currentMonthIndex - 1]);
    }
  };

  const handleNextMonth = () => {
    if (currentMonthIndex < monthKeys.length - 1) {
      setSelectedMonthKey(monthKeys[currentMonthIndex + 1]);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── 1. Barra de Suscripción Oficial (Android, iOS, .ics) ── */}
      <CalendarSubscribeBar />

      {/* ── 2. Barra de Navegación de Meses y Filtros ── */}
      <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Selector de Mes con Botones Prev/Next y Acceso a Hoy */}
          <div className="flex items-center space-x-2 min-w-0">
            <button
              onClick={handlePrevMonth}
              disabled={currentMonthIndex <= 0}
              className="p-2 rounded-md bg-[#070B19] border border-[#1D2B4E] text-[#9BAAD0] hover:text-[#FDB827] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Tabs de los meses disponibles */}
            <div className="flex items-center space-x-1 sm:space-x-2 bg-[#070B19] p-1 rounded-md border border-[#1D2B4E] overflow-x-auto">
              {months.map((m) => {
                const key = toMonthKey(m.year, m.month);
                const isActive = key === selectedMonthKey;
                const isCurrentMonthTab = key === todayMonthKey;
                return (
                  <button
                    key={key}
                    onClick={() => setSelectedMonthKey(key)}
                    className={`px-3 sm:px-4 py-2 rounded text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 ${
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
              disabled={currentMonthIndex >= monthKeys.length - 1}
              className="p-2 rounded-md bg-[#070B19] border border-[#1D2B4E] text-[#9BAAD0] hover:text-[#FDB827] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Botón de acceso directo a Hoy (si no se está viendo el mes actual) */}
            {monthKeys.includes(todayMonthKey) && selectedMonthKey !== todayMonthKey && (
              <button
                onClick={() => setSelectedMonthKey(todayMonthKey)}
                className="px-2.5 py-1.5 rounded-md bg-[#070B19] border border-sky-400/50 text-sky-300 hover:bg-sky-400/10 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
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
        month={currentMonthData.month}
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
