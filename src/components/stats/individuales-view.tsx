"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BattingStats, PitchingStats, FieldingStats } from "@/types/sports";
import { StatsFilters } from "@/components/stats/stats-filters";
import { BattingTable } from "@/components/stats/batting-table";
import { PitchingTable } from "@/components/stats/pitching-table";
import { FieldingTable } from "@/components/stats/fielding-table";
import { AwardsView } from "@/components/stats/awards-view";
import { PlayerSplitsView } from "@/components/stats/splits/player-splits-view";
import { StatheadIndividualSearch } from "@/components/stats/stathead-individual-search";
import { StatsHubHero } from "@/components/stats/stats-hub-hero";
import {
  Flame,
  Target,
  Shield,
  Loader2,
  Zap,
  Trophy,
  Search,
  ArrowUpRight,
  TrendingUp,
  Layers,
  Crosshair,
  Building2,
  Percent,
} from "lucide-react";
import { useSeason } from "@/context/season-context";

interface IndividualesViewProps {
  initialBattingStats: BattingStats[];
  initialPitchingStats: PitchingStats[];
  initialFieldingStats?: FieldingStats[];
  initialSeason?: number;
  initialPhase?: string;
  initialTeamGamesMap?: Record<number, number>;
  initialTeamWinPctMap?: Record<number, number>;
  initialMaxGames?: number;
}

type IndividualesTab = "batting" | "pitching" | "awards" | "splits" | "fielding" | "stathead";

function resolveTabFromParams(params: ReturnType<typeof useSearchParams>): IndividualesTab {
  const tabParam = params?.get("tab");
  if (tabParam === "splits") return "splits";
  if (tabParam === "pitching") return "pitching";
  if (tabParam === "awards" || tabParam === "premios") return "awards";
  if (tabParam === "fielding") return "fielding";
  if (tabParam === "stathead" || tabParam === "buscador") return "stathead";
  return "batting";
}

function resolveSplitPlayerFromParams(
  params: ReturnType<typeof useSearchParams>
): { id: number; type: "batter" | "pitcher" } | null {
  if (params?.get("tab") !== "splits") return null;
  const playerParam = params.get("player");
  if (!playerParam) return null;
  return {
    id: Number(playerParam),
    type: params.get("type") === "pitcher" ? "pitcher" : "batter",
  };
}

export function IndividualesView({
  initialBattingStats,
  initialPitchingStats,
  initialFieldingStats = [],
  initialSeason = 2026,
  initialPhase = "R",
  initialTeamGamesMap = {},
  initialTeamWinPctMap = {},
  initialMaxGames = 56,
}: IndividualesViewProps) {
  const { season: globalSeason } = useSeason();
  const season = globalSeason || initialSeason;
  const loadedScopeRef = useRef<{ season: number; phase: string }>({
    season: initialSeason,
    phase: initialPhase,
  });
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams?.toString() ?? "";
  const [prevSearchParamsKey, setPrevSearchParamsKey] = useState(searchParamsKey);
  const [activeTab, setActiveTab] = useState<IndividualesTab>(() =>
    resolveTabFromParams(searchParams)
  );
  const [selectedPhase, setSelectedPhase] = useState<string>(initialPhase);
  const [selectedTeam, setSelectedTeam] = useState<string | number>("all");
  const [qualifyingOnly, setQualifyingOnly] = useState<boolean>(true);

  const [teamGamesMap, setTeamGamesMap] = useState<Record<number, number>>(initialTeamGamesMap);
  const [teamWinPctMap, setTeamWinPctMap] =
    useState<Record<number, number>>(initialTeamWinPctMap);
  const [maxGames, setMaxGames] = useState<number>(initialMaxGames);

  const [battingStats, setBattingStats] = useState<BattingStats[]>(initialBattingStats);
  const [pitchingStats, setPitchingStats] = useState<PitchingStats[]>(initialPitchingStats);
  const [fieldingStats, setFieldingStats] = useState<FieldingStats[]>(initialFieldingStats);
  const [loading, setLoading] = useState<boolean>(false);

  const [targetSplitPlayer, setTargetSplitPlayer] = useState<{
    id: number;
    type: "batter" | "pitcher";
  } | null>(() => resolveSplitPlayerFromParams(searchParams));

  if (searchParamsKey !== prevSearchParamsKey) {
    setPrevSearchParamsKey(searchParamsKey);
    if (searchParams?.get("tab")) {
      setActiveTab(resolveTabFromParams(searchParams));
    }
    const nextSplit = resolveSplitPlayerFromParams(searchParams);
    if (nextSplit) {
      setTargetSplitPlayer(nextSplit);
    }
  }

  useEffect(() => {
    if (
      loadedScopeRef.current.season === season &&
      loadedScopeRef.current.phase === selectedPhase
    ) {
      return;
    }

    let isMounted = true;
    async function fetchLeagueStats() {
      setLoading(true);
      try {
        const [batRes, pitRes, fldRes] = await Promise.all([
          fetch(
            `/api/stats/batting?season=${season}&phase=${selectedPhase}&team_id=all&limit=500`
          ),
          fetch(
            `/api/stats/pitching?season=${season}&phase=${selectedPhase}&team_id=all&limit=500`
          ),
          fetch(
            `/api/stats/fielding?season=${season}&phase=${selectedPhase}&team_id=all&limit=1000`
          ),
        ]);

        if (!isMounted) return;

        if (batRes.ok) {
          const batJson = await batRes.json();
          if (isMounted) {
            setBattingStats(batJson.data || batJson.stats || []);
            if (batJson.teamGamesMap) setTeamGamesMap(batJson.teamGamesMap);
            if (batJson.teamWinPctMap) setTeamWinPctMap(batJson.teamWinPctMap);
            if (typeof batJson.maxGames === "number" && batJson.maxGames >= 0) {
              setMaxGames(batJson.maxGames);
            }
          }
        }

        if (pitRes.ok) {
          const pitJson = await pitRes.json();
          if (isMounted) {
            setPitchingStats(pitJson.data || pitJson.stats || []);
            if (pitJson.teamGamesMap) setTeamGamesMap(pitJson.teamGamesMap);
            if (pitJson.teamWinPctMap) setTeamWinPctMap(pitJson.teamWinPctMap);
            if (typeof pitJson.maxGames === "number" && pitJson.maxGames >= 0) {
              setMaxGames(pitJson.maxGames);
            }
          }
        }

        if (fldRes.ok) {
          const fldJson = await fldRes.json();
          if (isMounted) {
            setFieldingStats(fldJson.data || fldJson.stats || []);
          }
        }

        if (batRes.ok || pitRes.ok || fldRes.ok) {
          loadedScopeRef.current = { season, phase: selectedPhase };
        }
      } catch (err) {
        console.error("Error al cargar estadísticas individuales:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchLeagueStats();
    return () => {
      isMounted = false;
    };
  }, [selectedPhase, season]);

  const currentTeamGames = useMemo(() => {
    if (selectedTeam !== "all") {
      const g = teamGamesMap[Number(selectedTeam)];
      if (typeof g === "number") return g;
    }
    return maxGames;
  }, [selectedTeam, teamGamesMap, maxGames]);

  const minPaThreshold = Math.round(currentTeamGames * 3.1);
  const minIpThreshold = Number((currentTeamGames * 1.0).toFixed(1));
  const minTcThreshold = currentTeamGames > 0 ? Math.max(5, Math.round(currentTeamGames * 0.5)) : 0;

  const thresholdBadgeLabel =
    activeTab === "batting"
      ? `≥ ${minPaThreshold} AP`
      : activeTab === "pitching"
      ? `≥ ${minIpThreshold.toFixed(1)} IP`
      : activeTab === "fielding"
      ? `≥ ${minTcThreshold} TC`
      : undefined;

  const teamBattingStats = useMemo(() => {
    if (selectedTeam === "all") return battingStats;
    const targetId = Number(selectedTeam);
    return battingStats.filter((b) => b.teamId === targetId);
  }, [battingStats, selectedTeam]);

  const teamPitchingStats = useMemo(() => {
    if (selectedTeam === "all") return pitchingStats;
    const targetId = Number(selectedTeam);
    return pitchingStats.filter((p) => p.teamId === targetId);
  }, [pitchingStats, selectedTeam]);

  const teamFieldingStats = useMemo(() => {
    if (selectedTeam === "all") return fieldingStats;
    const targetId = Number(selectedTeam);
    return fieldingStats.filter((f) => f.teamId === targetId);
  }, [fieldingStats, selectedTeam]);

  const displayedBattingStats = useMemo(() => {
    if (!qualifyingOnly) return teamBattingStats;
    return teamBattingStats.filter((b) => {
      const tGames = teamGamesMap[b.teamId];
      const teamGames =
        selectedTeam !== "all"
          ? currentTeamGames
          : typeof tGames === "number"
          ? tGames
          : maxGames;
      const reqPa = Math.max(0, Math.round(teamGames * 3.1));
      const playerPa =
        b.plateAppearances ?? b.pa ?? (b.atBats || 0) + (b.walks || 0);
      return playerPa >= reqPa;
    });
  }, [teamBattingStats, qualifyingOnly, selectedTeam, teamGamesMap, maxGames, currentTeamGames]);

  const displayedPitchingStats = useMemo(() => {
    if (!qualifyingOnly) return teamPitchingStats;
    return teamPitchingStats.filter((p) => {
      const tGames = teamGamesMap[p.teamId];
      const teamGames =
        selectedTeam !== "all"
          ? currentTeamGames
          : typeof tGames === "number"
          ? tGames
          : maxGames;
      const reqIp = Math.max(0, teamGames * 1.0);
      return (p.inningsPitched || 0) >= (reqIp > 0 ? reqIp - 0.05 : 0);
    });
  }, [teamPitchingStats, qualifyingOnly, selectedTeam, teamGamesMap, maxGames, currentTeamGames]);

  const displayedFieldingStats = useMemo(() => {
    if (!qualifyingOnly) return teamFieldingStats;
    return teamFieldingStats.filter((f) => {
      const tGames = teamGamesMap[f.teamId];
      const teamGames =
        selectedTeam !== "all"
          ? currentTeamGames
          : typeof tGames === "number"
          ? tGames
          : maxGames;
      const reqTc = teamGames > 0 ? Math.max(5, Math.round(teamGames * 0.5)) : 0;
      return (f.totalChances || 0) >= reqTc;
    });
  }, [teamFieldingStats, qualifyingOnly, selectedTeam, teamGamesMap, maxGames, currentTeamGames]);

  const handleSelectBatterForSplits = (playerId: number) => {
    setTargetSplitPlayer({ id: playerId, type: "batter" });
    setActiveTab("splits");
  };

  const handleSelectPitcherForSplits = (playerId: number) => {
    setTargetSplitPlayer({ id: playerId, type: "pitcher" });
    setActiveTab("splits");
  };

  const handleSelectFielderForSplits = (playerId: number) => {
    const isPitcherOnly =
      fieldingStats.some((f) => f.playerId === playerId && f.position === "P") &&
      !battingStats.some((b) => b.playerId === playerId && b.atBats > 0);
    setTargetSplitPlayer({ id: playerId, type: isPitcherOnly ? "pitcher" : "batter" });
    setActiveTab("splits");
  };

  const tabButtonClass = (isActive: boolean) =>
    `flex items-center justify-center sm:justify-start gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border shrink-0 whitespace-nowrap ${
      isActive
        ? "bg-[#FDB827] text-[#080D1A] border-[#FDB827] font-bold"
        : "bg-[#11192E] text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#17223B] border-white/[0.07]"
    }`;

  const EXPLORE_MORE_LINKS = [
    {
      href: "/wpa",
      title: "Win Expectancy y WPA",
      desc: "Aporte real a la probabilidad de victoria",
      icon: TrendingUp,
    },
    {
      href: "/situacional",
      title: "Splits Situacionales",
      desc: "Corredores en base, RISP y outs clave",
      icon: Layers,
    },
    {
      href: "/pitching",
      title: "Resumen de Pitcheo",
      desc: "Perfiles de lanzadores y tarjetas visuales",
      icon: Crosshair,
    },
    {
      href: "/park-factors",
      title: "Factores de Parque",
      desc: "Efecto de cada estadio en carreras y poder",
      icon: Building2,
    },
    {
      href: "/probabilidades",
      title: "Probabilidades",
      desc: "Simulación de clasificación y proyección",
      icon: Percent,
    },
  ] as const;

  return (
    <div className="space-y-4">
      {/* Cabecera unificada Hub Stats */}
      <StatsHubHero
        season={season}
        battingStats={battingStats}
        pitchingStats={pitchingStats}
        teamGamesMap={teamGamesMap}
        maxGames={maxGames}
      />

      {/* Selector de Pestañas Principales (selector de temporada vive en TopNavbar y /mas) */}
      <div className="border-b border-white/[0.07] pb-2.5">
        <div
          role="tablist"
          aria-label="Secciones de líderes individuales"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "batting"}
            onClick={() => setActiveTab("batting")}
            className={tabButtonClass(activeTab === "batting")}
          >
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>Bateo</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "pitching"}
            onClick={() => setActiveTab("pitching")}
            className={tabButtonClass(activeTab === "pitching")}
          >
            <Target className="w-3.5 h-3.5 shrink-0" />
            <span>Pitcheo</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "awards"}
            onClick={() => setActiveTab("awards")}
            className={tabButtonClass(activeTab === "awards")}
          >
            <Trophy
              className={`w-3.5 h-3.5 shrink-0 ${
                activeTab === "awards" ? "text-[#070B19]" : "text-[#FDB827]"
              }`}
            />
            <span>Premios</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "splits"}
            onClick={() => setActiveTab("splits")}
            className={tabButtonClass(activeTab === "splits")}
          >
            <Zap
              className={`w-3.5 h-3.5 shrink-0 ${
                activeTab === "splits" ? "text-[#070B19]" : "text-[#FDB827]"
              }`}
            />
            <span>Splits</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "fielding"}
            onClick={() => setActiveTab("fielding")}
            className={tabButtonClass(activeTab === "fielding")}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>Fildeo</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "stathead"}
            onClick={() => setActiveTab("stathead")}
            className={tabButtonClass(activeTab === "stathead")}
          >
            <Search
              className={`w-3.5 h-3.5 shrink-0 ${
                activeTab === "stathead" ? "text-[#070B19]" : "text-[#FDB827]"
              }`}
            />
            <span>Buscador</span>
          </button>
        </div>
      </div>

      {/* Barra de Filtros General */}
      {activeTab !== "splits" && activeTab !== "stathead" && (
        <StatsFilters
          selectedPhase={selectedPhase}
          onSelectPhase={setSelectedPhase}
          selectedTeam={selectedTeam}
          onSelectTeam={setSelectedTeam}
          qualifyingOnly={qualifyingOnly}
          onToggleQualifying={setQualifyingOnly}
          activeTab={activeTab}
          thresholdLabel={thresholdBadgeLabel}
        />
      )}

      {/* Contenido de Pestañas */}
      {activeTab === "stathead" ? (
        <StatheadIndividualSearch
          season={season}
          onSelectBatterForSplits={handleSelectBatterForSplits}
          onSelectPitcherForSplits={handleSelectPitcherForSplits}
          onSelectFielderForSplits={handleSelectFielderForSplits}
        />
      ) : loading ? (
        <div className="p-12 flex flex-col items-center justify-center gap-3 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
          <Loader2 className="w-6 h-6 text-[#FDB827] animate-spin" />
          <span className="text-sm text-[#9BAAD0]">
            Consultando estadísticas oficiales de la LVBP...
          </span>
        </div>
      ) : activeTab === "batting" ? (
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#9BAAD0] px-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums">
                Mostrando {displayedBattingStats.length} de {teamBattingStats.length} bateadores{" "}
                {qualifyingOnly ? "(solo calificados)" : "(todos)"}
              </span>
              {qualifyingOnly && (
                <span className="bg-[#121D3A] text-[#FDB827] text-xs px-2 py-0.5 rounded font-semibold border border-[#FDB827]/30 tabular-nums">
                  Mínimo: {minPaThreshold} AP ({currentTeamGames} J × 3.1)
                </span>
              )}
            </div>
            <span className="text-[#FDB827] font-medium">
              Orden por defecto: OPS descendente
            </span>
          </div>
          {displayedBattingStats.length === 0 ? (
            <div className="p-8 text-center rounded-md bg-[#0D152B] border border-[#1D2B4E] text-[#9BAAD0] text-sm space-y-3">
              <p>
                Ningún bateador alcanza el mínimo requerido de {minPaThreshold} AP ({currentTeamGames} juegos × 3.1) con los filtros actuales.
              </p>
              <button
                type="button"
                onClick={() => setQualifyingOnly(false)}
                className="px-3.5 py-1.5 rounded-md bg-[#121D3A] hover:bg-[#FDB827] text-[#FDB827] hover:text-[#070B19] text-xs font-semibold transition-colors border border-[#FDB827]/40 cursor-pointer"
              >
                Ver todos los bateadores
              </button>
            </div>
          ) : (
            <BattingTable
              stats={displayedBattingStats}
              leaguePool={battingStats}
              teamGamesMap={teamGamesMap}
              maxGames={maxGames}
              season={season}
              onSelectPlayerForSplits={handleSelectBatterForSplits}
            />
          )}
        </div>
      ) : activeTab === "pitching" ? (
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#9BAAD0] px-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums">
                Mostrando {displayedPitchingStats.length} de {teamPitchingStats.length} lanzadores{" "}
                {qualifyingOnly ? "(solo calificados)" : "(todos)"}
              </span>
              {qualifyingOnly && (
                <span className="bg-[#121D3A] text-[#FDB827] text-xs px-2 py-0.5 rounded font-semibold border border-[#FDB827]/30 tabular-nums">
                  Mínimo: {minIpThreshold.toFixed(1)} IP ({currentTeamGames} J × 1.0)
                </span>
              )}
            </div>
            <span className="text-[#FDB827] font-medium">
              Orden por defecto: ERA ascendente
            </span>
          </div>
          {displayedPitchingStats.length === 0 ? (
            <div className="p-8 text-center rounded-md bg-[#0D152B] border border-[#1D2B4E] text-[#9BAAD0] text-sm space-y-3">
              <p>
                Ningún lanzador alcanza el mínimo requerido de {minIpThreshold.toFixed(1)} IP ({currentTeamGames} juegos × 1.0) con los filtros actuales.
              </p>
              <button
                type="button"
                onClick={() => setQualifyingOnly(false)}
                className="px-3.5 py-1.5 rounded-md bg-[#121D3A] hover:bg-[#FDB827] text-[#FDB827] hover:text-[#070B19] text-xs font-semibold transition-colors border border-[#FDB827]/40 cursor-pointer"
              >
                Ver todo el cuerpo de lanzadores
              </button>
            </div>
          ) : (
            <PitchingTable
              stats={displayedPitchingStats}
              leaguePool={pitchingStats}
              teamGamesMap={teamGamesMap}
              maxGames={maxGames}
              season={season}
              onSelectPlayerForSplits={handleSelectPitcherForSplits}
            />
          )}
        </div>
      ) : activeTab === "awards" ? (
        <AwardsView
          battingStats={battingStats}
          pitchingStats={pitchingStats}
          teamGamesMap={teamGamesMap}
          teamWinPctMap={teamWinPctMap}
          maxGames={maxGames}
          selectedTeam={selectedTeam}
          season={season}
          onSelectBatterForSplits={handleSelectBatterForSplits}
          onSelectPitcherForSplits={handleSelectPitcherForSplits}
        />
      ) : activeTab === "splits" ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
            <p className="text-xs text-[#9BAAD0]">
              Explora la ficha completa con percentiles LVBP, historial por temporada, bitácora de juegos y presión (LI).
            </p>
            <Link
              href={
                targetSplitPlayer
                  ? `/jugadores?player=${targetSplitPlayer.id}&type=${targetSplitPlayer.type}&season=${season}`
                  : `/jugadores?season=${season}`
              }
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FDB827]/15 hover:bg-[#FDB827] text-[#FDB827] hover:text-[#070B19] border border-[#FDB827]/40 text-xs font-bold transition-colors shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Abrir en Buscador de Jugadores</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <PlayerSplitsView
            initialPlayerId={targetSplitPlayer?.id}
            initialType={targetSplitPlayer?.type}
            season={season}
          />
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#9BAAD0] px-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums">
                Mostrando {displayedFieldingStats.length} de {teamFieldingStats.length} registros defensivos{" "}
                {qualifyingOnly ? "(solo calificados)" : "(todos)"}
              </span>
              {qualifyingOnly && minTcThreshold > 0 && (
                <span className="bg-[#121D3A] text-[#FDB827] text-xs px-2 py-0.5 rounded font-semibold border border-[#FDB827]/30 tabular-nums">
                  Mínimo: {minTcThreshold} TC
                </span>
              )}
            </div>
            <span className="text-[#FDB827] font-medium">
              Orden por defecto: TC descendente
            </span>
          </div>
          {displayedFieldingStats.length === 0 ? (
            <div className="p-8 text-center rounded-md bg-[#0D152B] border border-[#1D2B4E] text-[#9BAAD0] text-sm space-y-3">
              <p>
                Ningún defensor alcanza el mínimo requerido de {minTcThreshold} lances totales (TC) con los filtros actuales.
              </p>
              <button
                type="button"
                onClick={() => setQualifyingOnly(false)}
                className="px-3.5 py-1.5 rounded-md bg-[#121D3A] hover:bg-[#FDB827] text-[#FDB827] hover:text-[#070B19] text-xs font-semibold transition-colors border border-[#FDB827]/40 cursor-pointer"
              >
                Ver todos los registros defensivos
              </button>
            </div>
          ) : (
            <FieldingTable
              stats={displayedFieldingStats}
              season={season}
              onSelectPlayerForSplits={handleSelectFielderForSplits}
            />
          )}
        </div>
      )}

      {/* Bloque Explora más al pie */}
      <section
        aria-label="Explora más herramientas analíticas"
        className="pt-4 border-t border-white/[0.07] space-y-3"
      >
        <h2 className="text-sm font-semibold text-[#F4F7FC]">Explora más</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {EXPLORE_MORE_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group p-3.5 rounded-xl bg-[#11192E] border border-white/[0.07] hover:border-[#FDB827]/45 hover:bg-[#17223B] transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <Icon className="w-4 h-4 text-[#FDB827]" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#7F91BD] group-hover:text-[#FDB827] transition-colors" />
                </div>
                <div className="text-sm font-semibold text-[#F4F7FC] group-hover:text-[#FDB827] transition-colors">
                  {item.title}
                </div>
                <p className="text-xs text-[#9BAAD0] leading-snug">{item.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
