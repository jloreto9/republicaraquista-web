import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/layout/header";
import { StandingsView, StandingsTab } from "@/components/standings/standings-view";
import { PhaseSwitch } from "@/components/ui/phase-switch";
import { getMagicNumbersContext, getStandings } from "@/lib/supabase";
import { computeMagicNumbersReport } from "@/lib/magic-numbers-engine";
import { runMonteCarloSimulation } from "@/lib/monte-carlo";
import { getActiveSeason } from "@/lib/constants";
import {
  getAvailablePhases,
  getPhaseLabel,
  resolveActivePhase,
} from "@/lib/phase-service";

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
  searchParams: Promise<{ tab?: string; phase?: string }>;
}) {
  const [activeSeason, resolvedSearchParams] = await Promise.all([
    getActiveSeason(),
    searchParams,
  ]);

  const rawTab = resolvedSearchParams?.tab;
  const initialTab: StandingsTab = VALID_TABS.includes(rawTab as StandingsTab)
    ? (rawTab as StandingsTab)
    : "standings";

  const availablePhases = await getAvailablePhases(activeSeason);
  const activePhase = resolveActivePhase(
    availablePhases,
    resolvedSearchParams?.phase
  );
  const isRegular = activePhase === "regular";
  const isRoundRobin = activePhase === "round_robin";
  const showAnalyticsTabs = isRegular || isRoundRobin;

  const context = await getMagicNumbersContext(activeSeason);
  const {
    standings: regularStandings,
    playedGames,
    scheduledGames,
    remainingPairs,
    todayDate,
  } = context;

  const standings = isRegular
    ? regularStandings
    : await getStandings(activeSeason, activePhase);

  const magicNumbers = computeMagicNumbersReport({
    season: context.season,
    standings: isRoundRobin ? standings : regularStandings,
    playedGames: isRoundRobin ? [] : playedGames,
    scheduledGames: isRoundRobin ? [] : scheduledGames,
    todayDate,
  });

  const initialSimulation = runMonteCarloSimulation(
    isRoundRobin ? standings : regularStandings,
    "actual",
    3000,
    isRoundRobin ? [] : remainingPairs
  );

  const activePhaseLabel = getPhaseLabel(activePhase);

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Posiciones"
        subtitle={
          showAnalyticsTabs
            ? `${activePhaseLabel} · Tabla oficial · Números mágicos · Simulador · Power Rankings`
            : `${activePhaseLabel} · Tabla oficial de posiciones`
        }
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-[1800px] w-full mx-auto">
        <PhaseSwitch
          activePhase={activePhase}
          availablePhases={availablePhases}
          basePath="/standings"
          extraQuery={
            showAnalyticsTabs && initialTab !== "standings"
              ? { tab: initialTab }
              : undefined
          }
        />

        <Link
          href="/draft"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#0D152B] border border-[#1D2B4E] hover:border-[#FDB827]/50 rounded-lg px-4 py-3 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F4F7FC]">
              Draft de Refuerzos · Round Robin 2026–2027
            </p>
            <p className="text-xs text-[#9BAAD0]">
              Simulador condicional del Play-In y análisis para Leones
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#FDB827] hover:text-[#E5A31A] transition-colors shrink-0">
            <span>Abrir Draft</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </Link>

        <StandingsView
          key={`${activePhase}-${initialTab}`}
          standings={standings}
          magicNumbers={magicNumbers}
          initialSimulation={initialSimulation}
          remainingGames={isRoundRobin ? [] : remainingPairs}
          initialTab={showAnalyticsTabs ? initialTab : "standings"}
          isPostseasonPhase={!isRegular}
          showAnalyticsTabs={showAnalyticsTabs}
        />
      </main>
    </div>
  );
}
