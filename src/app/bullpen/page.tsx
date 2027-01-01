import { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { getBullpenAndLineups } from "@/lib/bullpen";
import {
  getDynamicBullpenAndLineups,
  getHistoricalPlayerStatsMap,
  getRequestedGameLineupAndStats,
} from "@/lib/game-feed-service";
import { getBullpenBudget } from "@/lib/bullpen-budget";
import { BullpenView } from "@/components/bullpen/bullpen-view";
import { PhaseSwitch } from "@/components/ui/phase-switch";
import { getActiveSeason } from "@/lib/constants";
import { getAvailablePhases, resolveActivePhase } from "@/lib/phase-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bullpen & Tracker de Alineaciones — República Caraquista",
  description:
    "Efectividad en herencia de corredores (IR/IRS) del cuerpo de relevistas y optimización del orden al bate 1-9 de Leones del Caracas.",
};

type ValidTab = "bullpen" | "budget" | "lineups";
type ValidLineupSubtab = "card" | "frequent" | "heatmap" | "player" | "optimizer";

const VALID_TABS = new Set<ValidTab>(["bullpen", "budget", "lineups"]);
const VALID_SUBTABS = new Set<ValidLineupSubtab>([
  "card",
  "frequent",
  "heatmap",
  "player",
  "optimizer",
]);

interface BullpenPageProps {
  searchParams?: Promise<{
    tab?: string;
    subtab?: string;
    gamePk?: string;
    teamId?: string;
    phase?: string;
  }>;
}

export default async function BullpenPage({ searchParams }: BullpenPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const initialTab =
    resolvedParams.tab && VALID_TABS.has(resolvedParams.tab as ValidTab)
      ? (resolvedParams.tab as ValidTab)
      : undefined;
  const initialLineupSubtab =
    resolvedParams.subtab &&
    VALID_SUBTABS.has(resolvedParams.subtab as ValidLineupSubtab)
      ? (resolvedParams.subtab as ValidLineupSubtab)
      : undefined;

  const parsedGamePk = resolvedParams.gamePk
    ? parseInt(resolvedParams.gamePk, 10)
    : NaN;
  const initialGamePk =
    Number.isFinite(parsedGamePk) && parsedGamePk > 0 ? parsedGamePk : undefined;

  const parsedTeamId = resolvedParams.teamId
    ? parseInt(resolvedParams.teamId, 10)
    : NaN;
  const initialTeamId =
    Number.isFinite(parsedTeamId) && parsedTeamId > 0 ? parsedTeamId : undefined;
  const resolvedTeamId = initialTeamId ?? 695;

  const activeSeason = await getActiveSeason();
  const availablePhases = await getAvailablePhases(activeSeason, resolvedTeamId);
  const activePhase = resolveActivePhase(availablePhases, resolvedParams.phase);
  const season = activeSeason;
  const isDynamicSeason = season >= activeSeason;
  const [baseData, bullpenBudget, fallbackRequested, historicalStatsMap] = await Promise.all([
    isDynamicSeason
      ? getDynamicBullpenAndLineups(season, {
          targetGamePk: initialGamePk,
          teamId: resolvedTeamId,
          phase: activePhase,
        })
      : Promise.resolve(getBullpenAndLineups(season, resolvedTeamId)),
    getBullpenBudget(season, resolvedTeamId),
    !isDynamicSeason && initialGamePk
      ? getRequestedGameLineupAndStats(initialGamePk, season, resolvedTeamId)
      : Promise.resolve(null),
    !isDynamicSeason && !initialGamePk
      ? getHistoricalPlayerStatsMap(season)
      : Promise.resolve(undefined),
  ]);

  const data = {
    ...baseData,
    lineups: fallbackRequested
      ? {
          ...baseData.lineups,
          requestedLineup: fallbackRequested.requestedLineup,
          playerStatsMap: fallbackRequested.playerStatsMap,
        }
      : historicalStatsMap
      ? {
          ...baseData.lineups,
          playerStatsMap: historicalStatsMap,
        }
      : baseData.lineups,
    bullpenBudget,
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Bullpen & Lineups"
        subtitle="Herencia de Corredores (IR/IRS) • Dugout Scorecard 1-9 • Matriz de Alineaciones"
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-[1800px] w-full mx-auto">
        <PhaseSwitch
          activePhase={activePhase}
          availablePhases={availablePhases}
          basePath="/bullpen"
          extraQuery={{
            tab: initialTab,
            subtab: initialLineupSubtab,
            teamId: initialTeamId ? String(initialTeamId) : undefined,
          }}
        />
        <BullpenView
          key={`${activePhase}-${resolvedTeamId}`}
          initialData={data}
          season={activeSeason}
          initialTab={initialTab}
          initialLineupSubtab={initialLineupSubtab}
          initialGamePk={initialGamePk}
          initialTeamId={initialTeamId}
        />
      </main>
    </div>
  );
}
