import { Suspense } from "react";
import { IndividualesView } from "@/components/stats/individuales-view";
import { getBattingStats, getPitchingStats, getFieldingStats, getTeamGamesMap } from "@/lib/supabase";
import { getActiveSeason } from "@/lib/constants";
import {
  getAvailablePhases,
  phaseToMlbGameType,
  resolveActivePhase,
} from "@/lib/phase-service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Líderes Individuales | República Caraquista",
  description: "Estadísticas individuales de bateo, pitcheo y fildeo de la LVBP y Leones del Caracas.",
};

export default async function IndividualesPage({
  searchParams,
}: {
  searchParams?: Promise<{ phase?: string }>;
}) {
  const [activeSeason, resolvedParams] = await Promise.all([
    getActiveSeason(),
    searchParams ?? Promise.resolve({} as { phase?: string }),
  ]);
  const availablePhases = await getAvailablePhases(activeSeason);
  const initialPhase = phaseToMlbGameType(
    resolveActivePhase(availablePhases, resolvedParams?.phase)
  );
  const [
    initialBattingStats,
    initialPitchingStats,
    initialFieldingStats,
    { teamGamesMap, teamWinPctMap, maxGames },
  ] = await Promise.all([
    getBattingStats(activeSeason, initialPhase, "all", 500, 0),
    getPitchingStats(activeSeason, initialPhase, "all", 500, 0.0),
    getFieldingStats(activeSeason, initialPhase, "all", 1000, 0),
    getTeamGamesMap(activeSeason, initialPhase),
  ]);

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <main className="flex-1 p-4 sm:p-5 xl:px-6 space-y-4 max-w-[1440px] w-full mx-auto">
        <h1 className="sr-only">Líderes Individuales LVBP</h1>
        <Suspense
          fallback={
            <div className="p-12 text-center text-[#9BAAD0] text-sm rounded-xl bg-[#11192E] border border-white/[0.07]">
              Cargando estadísticas individuales...
            </div>
          }
        >
          <IndividualesView
            initialBattingStats={initialBattingStats}
            initialPitchingStats={initialPitchingStats}
            initialFieldingStats={initialFieldingStats}
            initialSeason={activeSeason}
            initialPhase={initialPhase}
            initialTeamGamesMap={teamGamesMap}
            initialTeamWinPctMap={teamWinPctMap}
            initialMaxGames={maxGames}
          />
        </Suspense>
      </main>
    </div>
  );
}
