import { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/layout/header";
import { ProbabilidadesView } from "@/components/probabilidades/probabilidades-view";
import { getActiveSeason } from "@/lib/constants";
import {
  getLivePostseasonGames,
  getNextResolvedLeagueDate,
  getResolvedLeagueGamesForDate,
} from "@/lib/lvbp-postseason-service";
import { loadDailyProjectionCard } from "@/lib/probabilidades-service";
import type { FullCalendarGame } from "@/types/calendar";

export const metadata: Metadata = {
  title: "Probabilidades y Props | REPUBLICARAQUISTAPP",
  description:
    "Probabilidades de victoria, totales alternos, F5, NRFI/YRFI y props de bateadores y abridores para la LVBP.",
};

export const dynamic = "force-dynamic";

function getTodayInVenezuela(): string {
  return new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function getFeaturedPostseasonShortcut(
  postseasonGames: FullCalendarGame[],
  todayInVenezuela: string
): { date: string; label: string } | undefined {
  if (postseasonGames.length === 0) return undefined;
  const pick =
    postseasonGames.find((g) => g.date >= todayInVenezuela) || postseasonGames[0];
  const shortMonths = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const [, mStr, dStr] = pick.date.split("-");
  const monthLabel = shortMonths[parseInt(mStr, 10) - 1] || mStr;
  const phaseWord =
    pick.phase === "wildcard_playin"
      ? "Comodín"
      : pick.phase === "round_robin"
      ? "Round Robin"
      : "Final";
  return { date: pick.date, label: `${parseInt(dStr, 10)} ${monthLabel} (${phaseWord})` };
}

async function Jornada({
  date,
  season,
  postseasonGames,
  maxDate,
  featuredShortcut,
}: {
  date: string;
  season: number;
  postseasonGames: FullCalendarGame[];
  maxDate: string;
  featuredShortcut?: { date: string; label: string };
}) {
  const leagueGames = getResolvedLeagueGamesForDate(date, postseasonGames);
  const { card, simulatorBaselines } = await loadDailyProjectionCard(
    date,
    leagueGames,
    season,
    postseasonGames
  );
  return (
    <ProbabilidadesView
      card={card}
      simulatorBaselines={simulatorBaselines}
      maxDate={maxDate}
      featuredShortcut={featuredShortcut}
    />
  );
}

export default async function ProbabilidadesPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const [{ date }, activeSeason] = await Promise.all([searchParams, getActiveSeason()]);
  const todayInVenezuela = getTodayInVenezuela();
  const postseason = await getLivePostseasonGames(activeSeason);
  const selectedDate =
    typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? date
      : getNextResolvedLeagueDate(todayInVenezuela, postseason.games);
  const maxPostseasonDate = postseason.games.reduce(
    (max, g) => (g.date > max ? g.date : max),
    "2027-02-15"
  );
  const featuredShortcut = getFeaturedPostseasonShortcut(postseason.games, todayInVenezuela);

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Probabilidades y Props"
        subtitle="Proyecciones de juego, equipo, bateadores y abridores"
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 space-y-5 sm:space-y-6 max-w-7xl w-full mx-auto">
        <Suspense
          key={selectedDate}
          fallback={
            <div className="p-12 text-center text-[#9BAAD0] flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#FDB827] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-semibold">
                Cargando cartelera y probabilidades de la jornada…
              </span>
            </div>
          }
        >
          <Jornada
            date={selectedDate}
            season={activeSeason}
            postseasonGames={postseason.games}
            maxDate={maxPostseasonDate}
            featuredShortcut={featuredShortcut}
          />
        </Suspense>
      </main>
    </div>
  );
}
