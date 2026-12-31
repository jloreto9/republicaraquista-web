"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Info, LayoutGrid, Search, Trophy, Users } from "lucide-react";
import type { DraftBootstrapPayload, PlayInScenario } from "@/types/draft";
import {
  LEONES_TEAM_ID,
  MAGALLANES_TEAM_ID,
  TIBURONES_TEAM_ID,
  buildCandidatePool,
  buildRoundRobinContext,
  buildSubstitutionTargets,
  computeFiveTeamNeeds,
  evaluateCandidatesForLeones,
  simulateFullDraft,
} from "@/lib/draft-engine";
import { parseOfficialListInput } from "@/data/lvbp-draft-official-list";
import { getTeam } from "@/lib/constants";
import { DraftPostAnalysisPanel } from "@/components/draft/draft-post-analysis-panel";
import { LeonesScoutingPanel } from "@/components/draft/leones-scouting-panel";
import { DraftSimulatorPanel } from "@/components/draft/draft-simulator-panel";
import { DraftPoolTable } from "@/components/draft/draft-pool-table";

type DraftTab = "results" | "scouting" | "simulator" | "pool";

interface DraftViewProps {
  payload: DraftBootstrapPayload;
}

export function DraftView({ payload }: DraftViewProps) {
  const initialScenario: PlayInScenario =
    payload.autoDetectedWinnerId === MAGALLANES_TEAM_ID
      ? "magallanes_advances"
      : "tiburones_advances";

  const [scenario, setScenario] = useState<PlayInScenario>(initialScenario);
  const [activeTab, setActiveTab] = useState<DraftTab>("results");
  const [excludedPlayerIds, setExcludedPlayerIds] = useState<Set<number>>(
    () => new Set()
  );
  const [officialListRawText, setOfficialListRawText] = useState("");

  const officialListNames = useMemo(() => {
    const parsed = parseOfficialListInput(officialListRawText);
    return new Set(parsed);
  }, [officialListRawText]);

  const context = useMemo(
    () =>
      buildRoundRobinContext(
        payload.standings,
        payload.playedGames,
        payload.season,
        scenario,
        payload.autoDetectedWinnerId
      ),
    [payload.standings, payload.playedGames, payload.season, scenario, payload.autoDetectedWinnerId]
  );

  const teamNeeds = useMemo(
    () => computeFiveTeamNeeds(context.roundRobinOrder, payload.allPlayers),
    [context.roundRobinOrder, payload.allPlayers]
  );

  const leonesPlayers = useMemo(
    () => payload.allPlayers.filter((p) => p.teamId === LEONES_TEAM_ID),
    [payload.allPlayers]
  );

  const substitutionTargets = useMemo(
    () => buildSubstitutionTargets(leonesPlayers),
    [leonesPlayers]
  );

  const candidatePool = useMemo(
    () =>
      buildCandidatePool(context, payload.allPlayers, {
        excludedPlayerIds,
        officialListNames: officialListNames.size > 0 ? officialListNames : null,
      }),
    [context, payload.allPlayers, excludedPlayerIds, officialListNames]
  );

  const evaluatedCandidates = useMemo(
    () => evaluateCandidatesForLeones(context, candidatePool, teamNeeds),
    [context, candidatePool, teamNeeds]
  );

  const autoSimulation = useMemo(
    () =>
      simulateFullDraft(context, evaluatedCandidates, teamNeeds, {
        leonesPlayers,
      }),
    [context, evaluatedCandidates, teamNeeds, leonesPlayers]
  );

  const eliminatedTeams = useMemo(
    () =>
      context.eliminatedTeamIds.map((id) => {
        const t = getTeam(id);
        return {
          teamId: id,
          teamAbbr: t.abbreviation,
          teamName: t.name,
          logoUrl: t.logoUrl,
        };
      }),
    [context.eliminatedTeamIds]
  );

  const officialMatchCount = useMemo(
    () =>
      evaluatedCandidates.filter((c) => c.availabilityStatus === "confirmed_official")
        .length,
    [evaluatedCandidates]
  );

  const handleToggleExclude = (playerId: number) => {
    setExcludedPlayerIds((prev) => {
      const next = new Set(prev);
      if (next.has(playerId)) {
        next.delete(playerId);
      } else {
        next.add(playerId);
      }
      return next;
    });
  };

  const scenarioMatchesOfficial =
    payload.autoDetectedWinnerId !== null &&
    ((scenario === "tiburones_advances" &&
      payload.autoDetectedWinnerId === TIBURONES_TEAM_ID) ||
      (scenario === "magallanes_advances" &&
        payload.autoDetectedWinnerId === MAGALLANES_TEAM_ID));

  const tabs: ReadonlyArray<{
    id: DraftTab;
    label: string;
    icon: typeof Users;
  }> = [
    { id: "results", label: "Resultados y Análisis", icon: Trophy },
    { id: "scouting", label: "Análisis Leones", icon: Users },
    { id: "simulator", label: "Simulador del Draft", icon: LayoutGrid },
    { id: "pool", label: "Pool Disponible", icon: Search },
  ];

  const simKey = `${scenario}-${excludedPlayerIds.size}-${officialListNames.size}`;

  return (
    <div className="space-y-5">
      {/* Conditional Play-In Scenario Selector */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-semibold text-[#F4F7FC]">
                Escenario del Comodín (Play-In)
              </h2>
              {scenarioMatchesOfficial && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#34D399]/15 border border-[#34D399]/35 text-xs font-semibold text-[#34D399]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Resultado oficial confirmado
                </span>
              )}
            </div>
            {payload.playInStatusNote && (
              <p className="text-xs text-[#9BAAD0]">{payload.playInStatusNote}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setScenario("tiburones_advances")}
              aria-pressed={scenario === "tiburones_advances"}
              className={`px-3.5 py-2 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                scenario === "tiburones_advances"
                  ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                  : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC] hover:border-[#2A3D6B]"
              }`}
            >
              Si queda fuera Magallanes (Avanza Tiburones)
            </button>
            <button
              type="button"
              onClick={() => setScenario("magallanes_advances")}
              aria-pressed={scenario === "magallanes_advances"}
              className={`px-3.5 py-2 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                scenario === "magallanes_advances"
                  ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                  : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC] hover:border-[#2A3D6B]"
              }`}
            >
              Si queda fuera Tiburones (Avanza Magallanes)
            </button>
          </div>
        </div>

        {/* Compact flat rules reference strip */}
        <div className="pt-3 border-t border-[#1D2B4E] flex items-start sm:items-center gap-2 text-xs text-[#9BAAD0]">
          <Info className="w-4 h-4 text-[#FDB827] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <span>
            1 Adición (+1 cupo) + 3 Sustituciones (sale un importado activo §6.01) · Orden 1.° → 5.° en las 4 rondas · Eliminados: Caribes, Bravos + perdedor del Comodín
          </span>
        </div>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Secciones del Draft de Refuerzos"
        className="flex flex-nowrap items-center gap-1 border-b border-[#1D2B4E] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className="relative flex-none flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-semibold text-[#9BAAD0] hover:text-[#F4F7FC] aria-selected:text-[#FDB827] transition-colors whitespace-nowrap cursor-pointer after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-transparent aria-selected:after:border-[#FDB827]"
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {activeTab === "results" ? (
        <DraftPostAnalysisPanel />
      ) : activeTab === "scouting" ? (
        <LeonesScoutingPanel
          teamNeeds={teamNeeds}
          evaluatedCandidates={evaluatedCandidates}
          substitutionTargets={substitutionTargets}
        />
      ) : activeTab === "simulator" ? (
        <DraftSimulatorPanel
          key={simKey}
          context={context}
          scenario={scenario}
          evaluatedCandidates={evaluatedCandidates}
          initialTeamNeeds={teamNeeds}
          autoSimulation={autoSimulation}
          substitutionTargets={substitutionTargets}
        />
      ) : (
        <DraftPoolTable
          candidates={evaluatedCandidates}
          eliminatedTeams={eliminatedTeams}
          excludedPlayerIds={excludedPlayerIds}
          onToggleExclude={handleToggleExclude}
          officialListRawText={officialListRawText}
          officialListCount={officialListNames.size}
          officialMatchCount={officialMatchCount}
          onOfficialListChange={setOfficialListRawText}
          onClearOfficialList={() => setOfficialListRawText("")}
          officialListPublished={payload.officialListPublished}
        />
      )}
    </div>
  );
}
