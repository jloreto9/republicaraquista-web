import { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { SprayView } from "@/components/spray/spray-view";
import { PhaseSwitch } from "@/components/ui/phase-switch";
import {
  getPlayerBattedBalls,
  computeSprayStats,
  getPlayerStrikeZoneData,
  getLeonesSprayPlayers,
} from "@/lib/spray-engine";
import { getDynamicSprayData } from "@/lib/game-feed-service";
import { getActiveSeason } from "@/lib/constants";
import { getAvailablePhases, resolveActivePhase } from "@/lib/phase-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Spray Charts & Strike Zone | República Caraquista",
  description:
    "Gráficos espaciales en diamante geométrico con modelo determinístico BIS de dureza y análisis de disciplina en zona de strike 3x3.",
};

export default async function SprayChartsPage({
  searchParams,
}: {
  searchParams?: Promise<{ phase?: string }>;
}) {
  const [activeSeason, resolvedParams] = await Promise.all([
    getActiveSeason(),
    searchParams ?? Promise.resolve({} as { phase?: string }),
  ]);

  if (activeSeason >= 2026) {
    const availablePhases = await getAvailablePhases(activeSeason, 695);
    const activePhase = resolveActivePhase(availablePhases, resolvedParams?.phase);
    const dynamicData = await getDynamicSprayData(activeSeason, 0, activePhase);
    const initialPlayerId = dynamicData.players[0]?.id || 0;
    return (
      <div className="flex-1 flex flex-col min-h-screen">
        <Header
          title="Spray Charts & Strike Zone"
          subtitle="Geometría Espacial en Diamante • Modelo BIS de Dureza • Zona 3x3"
          season={activeSeason}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-[1800px] w-full mx-auto">
          <PhaseSwitch
            activePhase={activePhase}
            availablePhases={availablePhases}
            basePath="/spray-charts"
          />
          <SprayView
            key={activePhase}
            initialPlayerId={initialPlayerId}
            initialBalls={dynamicData.battedBalls}
            initialStats={dynamicData.sprayStats}
            initialPitches={dynamicData.pitches}
            initialMetrics={dynamicData.strikeZoneMetrics}
            players={dynamicData.players}
            season={activeSeason}
          />
        </main>
      </div>
    );
  }

  const players = getLeonesSprayPlayers(activeSeason);
  const initialPlayerId = players[0]?.id || 682900;
  const initialBalls = getPlayerBattedBalls(initialPlayerId, activeSeason);
  const initialStats = computeSprayStats(initialBalls);
  const { pitches: initialPitches, metrics: initialMetrics } = getPlayerStrikeZoneData(initialPlayerId, activeSeason);

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Spray Charts & Strike Zone"
        subtitle="Geometría Espacial en Diamante • Modelo BIS de Dureza • Zona 3x3"
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-[1800px] w-full mx-auto">
        <SprayView
          initialPlayerId={initialPlayerId}
          initialBalls={initialBalls}
          initialStats={initialStats}
          initialPitches={initialPitches}
          initialMetrics={initialMetrics}
          players={players}
          season={activeSeason}
        />
      </main>
    </div>
  );
}
