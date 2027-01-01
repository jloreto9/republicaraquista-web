import { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { WpaView } from "@/components/wpa/wpa-view";
import { PhaseSwitch } from "@/components/ui/phase-switch";
import {
  processGameWpa,
  fetchSeasonWpaLeaders,
  fetchLeonesGamesList,
} from "@/lib/wpa-engine";
import { getActiveSeason } from "@/lib/constants";
import { getAvailablePhases, resolveActivePhase } from "@/lib/phase-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Win Expectancy & WPA | República Caraquista",
  description:
    "Curvas de probabilidad de victoria por encuentro, matriz Tango RE24 de 24 estados, apalancamiento (Leverage Index) y líderes de Clutch de Leones del Caracas.",
};

export default async function WpaPage({
  searchParams,
}: {
  searchParams?: Promise<{ phase?: string }>;
}) {
  const [activeSeason, resolvedParams] = await Promise.all([
    getActiveSeason(),
    searchParams ?? Promise.resolve({} as { phase?: string }),
  ]);
  const availablePhases = await getAvailablePhases(activeSeason, 695);
  const activePhase = resolveActivePhase(availablePhases, resolvedParams?.phase);

  const games = await fetchLeonesGamesList(activeSeason, activePhase);
  const initialGameId = games[0]?.id || 870093;
  const [initialGameData, seasonLeaders] = await Promise.all([
    processGameWpa(initialGameId),
    fetchSeasonWpaLeaders(activeSeason, activePhase),
  ]);

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Win Expectancy & WPA"
        subtitle="Probabilidad de Victoria • Matriz Tango RE24 • Apalancamiento (Leverage Index)"
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-[1800px] w-full mx-auto">
        <PhaseSwitch
          activePhase={activePhase}
          availablePhases={availablePhases}
          basePath="/wpa"
        />
        <WpaView
          key={activePhase}
          initialGameData={initialGameData}
          seasonLeaders={seasonLeaders}
          games={games}
          season={activeSeason}
        />
      </main>
    </div>
  );
}
