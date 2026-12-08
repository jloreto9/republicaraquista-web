import Link from "next/link";
import { Header } from "@/components/layout/header";
import { KPISummary } from "@/components/dashboard/kpi-summary";
import { Scoreboard } from "@/components/dashboard/scoreboard";
import { StandingsTable } from "@/components/standings/standings-table";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";
import { LiveHeroGameCard } from "@/components/dashboard/live-hero-game-card";
import {
  getSeasonKPIs,
  getRecentGames,
  getMagicNumbersContext,
} from "@/lib/supabase";
import { computeMagicNumbersReport } from "@/lib/magic-numbers-engine";
import { MilestoneMagicInfo } from "@/types/magic-numbers";
import { getDashboardTabsData } from "@/lib/leones-stats-service";
import { getGameCenterData } from "@/lib/game-center-service";
import { getActiveSeason, SEASON_LABELS } from "@/lib/constants";
import { ArrowRight, Trophy, Calendar, Target } from "lucide-react";

function formatShortMilestoneValue(info: MilestoneMagicInfo): string {
  if (info.status === "clinched") return "✓ Asegurado";
  if (info.status === "eliminated") return "✗ Eliminado";
  return `M# ${info.magicNumber}`;
}

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const activeSeason = await getActiveSeason();
  const [kpis, recentGames, magicContext, tabsData, liveGame] =
    await Promise.all([
      getSeasonKPIs(activeSeason),
      getRecentGames(activeSeason, 6),
      getMagicNumbersContext(activeSeason),
      getDashboardTabsData(activeSeason),
      getGameCenterData(undefined, activeSeason).catch(() => null),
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

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <Header
        title="Centro de Mando"
        subtitle={`Temporada Regular LVBP • Leones del Caracas`}
        season={activeSeason}
      />

      <main className="flex-1 p-4 sm:p-6 space-y-5 sm:space-y-6 max-w-7xl w-full mx-auto">
        {/* Tarjeta Hero Resumida del Juego en Vivo o Reciente */}
        {liveGame && (
          <LiveHeroGameCard game={liveGame} />
        )}

        {/* Banner Temporada Oficial 2026-2027 */}
        <section className="p-4 rounded-2xl bg-gradient-to-r from-[#0D152B] via-[#131E3D] to-[#0D152B] border border-[#FDB827]/40 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDB827]/10 border border-[#FDB827]/30 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-[#FDB827]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#FDB827] font-semibold">
                  Temporada LVBP 2026-2027
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-100">
                ¡Temporada 2026-2027 en Marcha!
              </h3>
              <p className="text-[11px] text-slate-400">
                Seguimiento en vivo, estadísticas y boxscores oficiales de Leones del Caracas.
              </p>
            </div>
          </div>
          <Link
            href="/calendario"
            className="flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl bg-[#FDB827] text-[#070B19] text-xs font-bold hover:bg-[#FDB827]/90 transition-all shrink-0 shadow-md font-mono"
          >
            <span>Ver Calendario & Sincronizar</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>

        {/* Resumen de Temporada (KPIs) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider">
              Resumen de Temporada
            </h2>
          </div>
          <KPISummary kpis={kpis} />
        </section>

        {/* Suite de Pestañas: Último Juego, Tendencias, Líderes del Equipo y Leones Stats */}
        <DashboardTabs
          data={tabsData}
          seasonLabel={SEASON_LABELS[activeSeason] || `${activeSeason}-${(activeSeason + 1).toString().slice(-2)}`}
          defaultTab="last-game"
        />

        {/* Scoreboard Cara a Cara */}
        <section>
          <Scoreboard games={recentGames} />
        </section>

        {/* Standings Preview */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Trophy className="w-4 h-4 text-[#FDB827]" />
              <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                Posiciones de Campeonato
              </h2>
            </div>
            <Link
              href="/standings"
              className="text-xs text-[#FDB827] hover:text-[#FDB827]/80 flex items-center space-x-1 font-mono transition-colors"
            >
              <span>Ver tabla completa</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {leonesMagic && (
            <div className="rounded-xl bg-[#0D152B] border border-[#FDB827]/35 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <div className="flex items-center space-x-2">
                  <Target className="w-4 h-4 text-[#FDB827] shrink-0" />
                  <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                    Número Mágico — Leones del Caracas
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
                  <span>
                    <span className="text-slate-400">Top 4: </span>
                    <span className="font-bold text-[#FDB827]">
                      {leonesMagic.compactTop4.kind === "clinched"
                        ? "✓ Asegurado"
                        : leonesMagic.compactTop4.kind === "magic"
                        ? leonesMagic.milestones.top4.scheduleWinsToClinch !==
                            null &&
                          leonesMagic.milestones.top4.scheduleSavings > 0
                          ? `M# ${leonesMagic.compactTop4.display} (${leonesMagic.milestones.top4.scheduleWinsToClinch}G por calendario)`
                          : `M# ${leonesMagic.compactTop4.display}`
                        : leonesMagic.compactTop4.kind === "eliminated"
                        ? "✗ Eliminado"
                        : leonesMagic.compactTop4.display === "COM"
                        ? "Comodín"
                        : leonesMagic.compactTop4.display}
                    </span>
                  </span>

                  <span>
                    <span className="text-slate-400">1° Lugar: </span>
                    <span className="font-semibold text-slate-200">
                      {formatShortMilestoneValue(
                        leonesMagic.milestones.firstPlace
                      )}
                    </span>
                  </span>

                  <span>
                    <span className="text-slate-400">Top 6: </span>
                    <span className="font-semibold text-slate-200">
                      {formatShortMilestoneValue(leonesMagic.milestones.top6)}
                    </span>
                  </span>

                  {leonesMagic.milestones.top4.status === "alive" &&
                    leonesMagic.milestones.top4.probableDateLabel && (
                      <span>
                        <span className="text-slate-400">Prob. Top 4: </span>
                        <span className="font-semibold text-emerald-400">
                          {leonesMagic.milestones.top4.probableDateLabel}
                        </span>
                      </span>
                    )}
                </div>
              </div>

              <Link
                href="/standings?tab=magic"
                className="inline-flex items-center space-x-1 text-xs font-mono font-semibold text-[#FDB827] hover:text-[#FDB827]/80 transition-colors shrink-0"
              >
                <span>Ver ruta y escenarios</span>
                <ArrowRight className="w-3.5 h-3.5" />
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
