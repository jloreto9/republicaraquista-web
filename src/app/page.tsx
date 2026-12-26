import Link from "next/link";
import { Header } from "@/components/layout/header";
import { KPISummary } from "@/components/dashboard/kpi-summary";
import { Scoreboard } from "@/components/dashboard/scoreboard";
import { StandingsTable } from "@/components/standings/standings-table";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";
import { LiveHeroGameCard } from "@/components/dashboard/live-hero-game-card";
import { SavantMiniLeaderboards } from "@/components/dashboard/savant-mini-leaderboards";
import {
  getSeasonKPIs,
  getRecentGames,
  getMagicNumbersContext,
  getBattingStats,
  getPitchingStats,
} from "@/lib/supabase";
import { computeMagicNumbersReport } from "@/lib/magic-numbers-engine";
import { MilestoneMagicInfo } from "@/types/magic-numbers";
import { getDashboardTabsData } from "@/lib/leones-stats-service";
import { getGameCenterData } from "@/lib/game-center-service";
import { getActiveSeason, SEASON_LABELS } from "@/lib/constants";
import { ArrowRight, Trophy, Target } from "lucide-react";

function formatShortMilestoneValue(info: MilestoneMagicInfo): string {
  if (info.status === "clinched") return "Asegurado";
  if (info.status === "eliminated") return "Eliminado";
  return `M# ${info.magicNumber}`;
}

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const activeSeason = await getActiveSeason();
  const [
    kpis,
    recentGames,
    magicContext,
    tabsData,
    liveGame,
    battingStats,
    pitchingStats,
  ] = await Promise.all([
    getSeasonKPIs(activeSeason),
    getRecentGames(activeSeason, 6),
    getMagicNumbersContext(activeSeason),
    getDashboardTabsData(activeSeason),
    getGameCenterData(undefined, activeSeason).catch(() => null),
    getBattingStats(activeSeason, "R", "all", 250).catch(() => []),
    getPitchingStats(activeSeason, "R", "all", 250).catch(() => []),
  ]);

  const standings = magicContext.standings;
  const magicNumbers = computeMagicNumbersReport({
    season: magicContext.season,
    standings: magicContext.standings,
    playedGames: magicContext.playedGames,
    scheduledGames: magicContext.scheduledGames,
    todayDate: magicContext.todayDate,
  });
  const leonesMagic = magicNumbers.byTeamId[695];
  const seasonLabel =
    SEASON_LABELS[activeSeason] ||
    `${activeSeason}-${(activeSeason + 1).toString().slice(-2)}`;

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Centro de Mando"
        subtitle={`Temporada Regular LVBP ${seasonLabel} · Leones del Caracas`}
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
        {/* Tarjeta Hero plana de broadcast (above the fold: sin content-visibility) */}
        {liveGame && <LiveHeroGameCard game={liveGame} />}

        {/* Resumen de Temporada (KPIs en tira horizontal unificada, above the fold) */}
        <section aria-label="Resumen de temporada" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#F4F7FC]">
              Resumen de temporada
            </h2>
            <Link
              href="/calendario"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#FDB827] hover:text-[#E5A31A] transition-colors"
            >
              <span>Calendario oficial</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          <KPISummary kpis={kpis} />
        </section>

        {/* Mini-Leaderboards estilo Savant con percentiles LVBP */}
        <SavantMiniLeaderboards
          battingStats={battingStats}
          pitchingStats={pitchingStats}
        />

        {/* Suite de Pestañas: Último Juego, Tendencias, Rachas, Líderes del Equipo y Leones Stats */}
        <DashboardTabs
          data={tabsData}
          seasonLabel={seasonLabel}
          defaultTab="last-game"
        />

        {/* Scoreboard Cara a Cara (below the fold) */}
        <section className="below-fold-section">
          <Scoreboard games={recentGames} />
        </section>

        {/* Posiciones Preview (below the fold) */}
        <section className="below-fold-section space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold tracking-tight text-[#F4F7FC]">
                Posiciones de campeonato
              </h2>
            </div>
            <Link
              href="/standings"
              className="text-[13px] font-semibold text-[#FDB827] hover:text-[#E5A31A] inline-flex items-center gap-1 transition-colors"
            >
              <span>Ver tabla completa</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {leonesMagic && (
            <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] border-l-[3px] border-l-[#FDB827] px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
                  <span className="text-[13px] font-bold text-[#F4F7FC]">
                    Número Mágico — Leones del Caracas
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] tabular-data">
                  <span>
                    <span className="text-[#9BAAD0]">Top 4: </span>
                    <span className="font-bold text-[#FDB827]">
                      {leonesMagic.compactTop4.kind === "clinched"
                        ? "Asegurado"
                        : leonesMagic.compactTop4.kind === "magic"
                        ? leonesMagic.milestones.top4.scheduleSavings > 0
                          ? `M# ${leonesMagic.compactTop4.display} (-${leonesMagic.milestones.top4.scheduleSavings} por calendario)`
                          : `M# ${leonesMagic.compactTop4.display}`
                        : leonesMagic.compactTop4.kind === "eliminated"
                        ? "Eliminado"
                        : leonesMagic.compactTop4.display === "COM"
                        ? "Comodín"
                        : leonesMagic.compactTop4.display}
                    </span>
                  </span>

                  <span>
                    <span className="text-[#9BAAD0]">1° Lugar: </span>
                    <span className="font-semibold text-[#F4F7FC]">
                      {formatShortMilestoneValue(
                        leonesMagic.milestones.firstPlace
                      )}
                    </span>
                  </span>

                  <span>
                    <span className="text-[#9BAAD0]">Top 6: </span>
                    <span className="font-semibold text-[#F4F7FC]">
                      {formatShortMilestoneValue(leonesMagic.milestones.top6)}
                    </span>
                  </span>

                  {leonesMagic.milestones.top4.status === "alive" &&
                    leonesMagic.milestones.top4.probableDateLabel && (
                      <span>
                        <span className="text-[#9BAAD0]">Prob. Top 4: </span>
                        <span className="font-semibold text-[#34D399]">
                          {leonesMagic.milestones.top4.probableDateLabel}
                        </span>
                      </span>
                    )}
                </div>
              </div>

              <Link
                href="/standings?tab=magic"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#FDB827] hover:text-[#E5A31A] transition-colors shrink-0"
              >
                <span>Ver ruta y escenarios</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          <StandingsTable
            standings={standings}
            showPythagorean={false}
            magicByTeamId={magicNumbers.byTeamId}
          />
        </section>
      </main>
    </div>
  );
}
