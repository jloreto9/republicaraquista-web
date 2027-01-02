"use client";

import { useState } from "react";
import { TeamStanding } from "@/types/sports";
import { MagicNumbersReport } from "@/types/magic-numbers";
import { MonteCarloResults } from "@/lib/monte-carlo";
import { StandingsTable } from "@/components/standings/standings-table";
import { MagicNumbersCard } from "@/components/standings/magic-numbers-card";
import { SimulatorCard } from "@/components/standings/simulator-card";
import { EloCard } from "@/components/standings/elo-card";
import { Trophy, Target, Dice5, Zap } from "lucide-react";

export type StandingsTab = "standings" | "magic" | "simulator" | "elo";

interface StandingsViewProps {
  standings: TeamStanding[];
  magicNumbers: MagicNumbersReport;
  initialSimulation: MonteCarloResults;
  remainingGames?: [number, number][];
  initialTab?: StandingsTab;
  isPostseasonPhase?: boolean;
  showAnalyticsTabs?: boolean;
}

export function StandingsView({
  standings,
  magicNumbers,
  initialSimulation,
  remainingGames,
  initialTab = "standings",
  isPostseasonPhase = false,
  showAnalyticsTabs = true,
}: StandingsViewProps) {
  const [activeTab, setActiveTab] = useState<StandingsTab>(initialTab);

  const allTabs: ReadonlyArray<{
    id: StandingsTab;
    label: string;
    icon: typeof Trophy;
  }> = [
    { id: "standings", label: "Posiciones oficiales", icon: Trophy },
    { id: "magic", label: "Números mágicos", icon: Target },
    { id: "simulator", label: "Simulador de clasificación", icon: Dice5 },
    { id: "elo", label: "Power Rankings", icon: Zap },
  ];
  const tabs = showAnalyticsTabs ? allTabs : allTabs.slice(0, 1);

  return (
    <div className="space-y-6">
      {/* Pestañas de Navegación de Posiciones */}
      <div
        role="tablist"
        aria-label="Secciones de Posiciones"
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

      {/* Contenido de la Pestaña Activa */}
      {activeTab === "standings" ? (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          <div className="min-w-0 space-y-4">
            <StandingsTable
              standings={standings}
              showPythagorean={true}
              magicByTeamId={isPostseasonPhase ? undefined : magicNumbers.byTeamId}
              isSeasonCompleted={
                !isPostseasonPhase &&
                magicNumbers.isSeasonCompleted &&
                magicNumbers.season >= 2026
              }
              isPostseasonPhase={isPostseasonPhase}
            />
            <div className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] text-xs text-[#9BAAD0] tabular-data flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                <strong className="text-[#F4F7FC]">xPCT:</strong> Expectativa
                Pitagórica = CA^1.83 / (CA^1.83 + CP^1.83)
              </span>
              <span className="text-[#FDB827] font-medium">
                Fórmula Pitagórica (Exponente 1.83)
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <EloCard standings={standings} />
          </div>
        </div>
      ) : activeTab === "magic" ? (
        <MagicNumbersCard report={magicNumbers} />
      ) : activeTab === "simulator" ? (
        <SimulatorCard
          standings={standings}
          initialResults={initialSimulation}
          remainingGames={remainingGames}
        />
      ) : (
        <div className="max-w-2xl mx-auto">
          <EloCard standings={standings} />
        </div>
      )}
    </div>
  );
}
