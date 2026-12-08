import { Header } from "@/components/layout/header";
import { StandingsView, StandingsTab } from "@/components/standings/standings-view";
import { getMagicNumbersContext } from "@/lib/supabase";
import { computeMagicNumbersReport } from "@/lib/magic-numbers-engine";
import { runMonteCarloSimulation } from "@/lib/monte-carlo";
import { getActiveSeason } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Posiciones | REPUBLICARAQUISTAPP",
  description:
    "Tabla de posiciones oficial, números mágicos, simulador de clasificación y Power Rankings.",
};

const VALID_TABS: readonly StandingsTab[] = [
  "standings",
  "magic",
  "simulator",
  "elo",
];

export default async function StandingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [activeSeason, resolvedSearchParams] = await Promise.all([
    getActiveSeason(),
    searchParams,
  ]);

  const rawTab = resolvedSearchParams?.tab;
  const initialTab: StandingsTab = VALID_TABS.includes(rawTab as StandingsTab)
    ? (rawTab as StandingsTab)
    : "standings";

  const context = await getMagicNumbersContext(activeSeason);
  const { standings, playedGames, scheduledGames, remainingPairs, todayDate } =
    context;

  const magicNumbers = computeMagicNumbersReport({
    season: context.season,
    standings,
    playedGames,
    scheduledGames,
    todayDate,
  });

  const initialSimulation = runMonteCarloSimulation(
    standings,
    "actual",
    3000,
    remainingPairs
  );

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Posiciones"
        subtitle="Tabla Oficial • Números Mágicos • Simulador • Power Rankings"
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-[1800px] w-full mx-auto">
        <StandingsView
          standings={standings}
          magicNumbers={magicNumbers}
          initialSimulation={initialSimulation}
          remainingGames={remainingPairs}
          initialTab={initialTab}
        />
      </main>
    </div>
  );
}
