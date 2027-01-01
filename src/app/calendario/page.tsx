import { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { CalendarView } from "@/components/calendar/calendar-view";
import {
  attachSupabaseResults,
  buildCalendarResponse,
  enrichWithVerifiedSchedule,
} from "@/lib/calendar-parser";
import {
  convertPostseasonGamesToCaracasEvents,
  getLivePostseasonGames,
} from "@/lib/lvbp-postseason-service";
import fallbackData from "@/data/calendar_2026_27.json";
import { CalendarApiResponse, CalendarGameEvent } from "@/types/calendar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Calendario Oficial LVBP | Leones del Caracas | REPUBLICARAQUISTAPP",
  description:
    "Calendario completo e interactivo de la temporada regular y postemporada LVBP 2026-2027 para Leones del Caracas. Sincronización con Google Calendar, Apple Calendar y seguimiento de resultados.",
};

async function getCalendarData(): Promise<CalendarApiResponse> {
  try {
    // Combinar los 56 juegos oficiales de ronda regular con los juegos de postemporada de Leones
    const [baseEvents, postseason] = await Promise.all([
      Promise.resolve(enrichWithVerifiedSchedule(fallbackData.events as CalendarGameEvent[])),
      getLivePostseasonGames(2026),
    ]);
    const existingDates = new Set(baseEvents.map((ev) => ev.date));
    const caracasPostseasonEvents = convertPostseasonGamesToCaracasEvents(postseason.games).filter(
      (ev) => !existingDates.has(ev.date)
    );
    const mergedEvents = [...baseEvents, ...caracasPostseasonEvents].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const eventsWithResults = await attachSupabaseResults(mergedEvents);
    return buildCalendarResponse(eventsWithResults);
  } catch (error) {
    console.error("Error al obtener calendario:", error);
    return fallbackData as CalendarApiResponse;
  }
}

export default async function CalendarioPage() {
  const calendarData = await getCalendarData();

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Calendario Oficial"
        subtitle="Temporada Regular y Postemporada LVBP 2026-2027"
        season={2026}
      />

      <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
        <CalendarView initialData={calendarData} />
      </main>
    </div>
  );
}
