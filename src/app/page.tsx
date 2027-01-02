import Link from "next/link";
import { KPISummary } from "@/components/dashboard/kpi-summary";
import { Scoreboard } from "@/components/dashboard/scoreboard";
import { StandingsTable } from "@/components/standings/standings-table";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";
import { HomePlayerSearchBar } from "@/components/dashboard/home-player-search-bar";
import { QuinielaHomeCard } from "@/components/dashboard/quiniela-home-card";
import {
  HomeContextRail,
  LeonesFeaturedStrip,
} from "@/components/dashboard/home-context-rail";
import {
  getSeasonKPIs,
  getRecentGames,
  getMagicNumbersContext,
  getBattingStats,
  getPitchingStats,
} from "@/lib/supabase";
import { computeMagicNumbersReport } from "@/lib/magic-numbers-engine";
import { MilestoneMagicInfo } from "@/types/magic-numbers";
import {
  getAvailableLeonesPhases,
  getDashboardTabsData,
  resolveActiveLeonesPhase,
} from "@/lib/leones-stats-service";
import { getActiveSeason, SEASON_LABELS } from "@/lib/constants";
import { ArrowRight, Trophy, Target } from "lucide-react";

function formatShortMilestoneValue(info: MilestoneMagicInfo): string {
  if (info.status === "clinched") return "Asegurado";
  if (info.status === "eliminated") return "Eliminado";
  if (info.status === "pending_tiebreak") return "Desempate pendiente";
  return `M# ${info.magicNumber}`;
}

type HomeTabId = "last-game" | "leones-stats" | "leaders" | "trends" | "rachas";

const VALID_HOME_TABS: readonly HomeTabId[] = [
  "last-game",
  "leones-stats",
  "leaders",
  "trends",
  "rachas",
];

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string; phase?: string }>;
}) {
  const [activeSeason, resolvedSearchParams] = await Promise.all([
    getActiveSeason(),
    searchParams ?? Promise.resolve({} as { tab?: string; phase?: string }),
  ]);
  const rawTab = resolvedSearchParams?.tab;
  const initialTab: HomeTabId = VALID_HOME_TABS.includes(rawTab as HomeTabId)
    ? (rawTab as HomeTabId)
    : "last-game";
  const availablePhases = await getAvailableLeonesPhases(activeSeason);
  const activePhase = resolveActiveLeonesPhase(
    availablePhases,
    resolvedSearchParams?.phase
  );
  const [
    kpis,
    recentGames,
    magicContext,
    tabsData,
    battingStats,
    pitchingStats,
  ] = await Promise.all([
    getSeasonKPIs(activeSeason),
    getRecentGames(activeSeason, 6),
    getMagicNumbersContext(activeSeason),
    getDashboardTabsData(activeSeason, activePhase),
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
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 xl:px-6 py-4 sm:py-5">
        <h1 className="sr-only">
          Leones Stats · Temporada Regular LVBP {seasonLabel} · Leones del Caracas
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          {/* Columna Principal */}
          <div className="min-w-0 space-y-5">
            {/* 1. Buscador rápido de jugadores */}
            <HomePlayerSearchBar />

            {/* 2. Resumen de temporada (KPIs arriba de todo) */}
            <section aria-label="Resumen de temporada" className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold tracking-tight text-[#F4F7FC]">
                  Resumen de temporada
                </h2>
                <Link
                  href="/calendario"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-[#FDB827] hover:text-[#E5A31A] transition-colors"
                >
                  <span>Calendario oficial</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
              <KPISummary kpis={kpis} />
            </section>

            {/* Acceso directo a La Quiniela Caraquista */}
            <QuinielaHomeCard />

            {/* Acceso directo al Draft de Refuerzos */}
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

            {/* 3. Último juego, Líderes del equipo, Tendencias y Rachas */}
            <DashboardTabs
              key={`${initialTab}-${activePhase}`}
              data={tabsData}
              seasonLabel={seasonLabel}
              defaultTab={initialTab}
              activePhase={activePhase}
              availablePhases={availablePhases}
            />

            {/* 4. Destacados de Leones (tira horizontal solo en móvil < lg) */}
            <div className="lg:hidden">
              <LeonesFeaturedStrip
                battingStats={battingStats}
                pitchingStats={pitchingStats}
                variant="mobile"
              />
            </div>

            {/* 5. Posiciones completas (Número Mágico + StandingsTable) */}
            <section className="below-fold-section space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy
                    className="w-4 h-4 text-[#FDB827]"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-semibold tracking-tight text-[#F4F7FC]">
                    Posiciones de campeonato
                  </h2>
                </div>
                <Link
                  href="/standings"
                  className="text-[13px] font-medium text-[#FDB827] hover:text-[#E5A31A] inline-flex items-center gap-1 transition-colors"
                >
                  <span>Ver tabla completa</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {leonesMagic && (
                <div className="rounded-xl bg-[#11192E] border border-white/[0.07] border-l-[3px] border-l-[#FDB827] px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <div className="flex items-center gap-2">
                      <Target
                        className="w-4 h-4 text-[#FDB827] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-[13px] font-semibold text-[#F4F7FC]">
                        Número Mágico — Leones del Caracas
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] tabular-data">
                      <span>
                        <span className="text-[#9BAAD0]">Top 4: </span>
                        <span className="font-semibold text-[#FDB827]">
                          {leonesMagic.compactTop4.kind === "clinched"
                            ? "Asegurado"
                            : leonesMagic.milestones.top4.status === "pending_tiebreak"
                            ? "Desempate pendiente"
                            : leonesMagic.milestones.top4.status === "eliminated" &&
                              leonesMagic.milestones.top6.status === "pending_tiebreak"
                            ? "Eliminado"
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
                          {formatShortMilestoneValue(
                            leonesMagic.milestones.top6
                          )}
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
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-[#FDB827] hover:text-[#E5A31A] transition-colors shrink-0"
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
                isSeasonCompleted={magicNumbers.isSeasonCompleted && magicNumbers.season >= 2026}
              />
            </section>

            {/* 6. Scoreboard Cara a Cara (below the fold) */}
            <section className="below-fold-section">
              <Scoreboard games={recentGames} />
            </section>
          </div>

          {/* Rail Derecho Sticky (solo Desktop >= lg) */}
          <aside className="hidden lg:block lg:sticky lg:top-20 space-y-5">
            <HomeContextRail
              battingStats={battingStats}
              pitchingStats={pitchingStats}
              standings={standings}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
