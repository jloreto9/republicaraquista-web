"use client";

import { LVBP_TEAMS, LVBP_TEAM_IDS } from "@/lib/constants";
import { Filter } from "lucide-react";

interface StatsFiltersProps {
  selectedTeam: string | number;
  onSelectTeam: (teamId: string | number) => void;
  selectedPhase: string;
  onSelectPhase: (phase: string) => void;
  qualifyingOnly?: boolean;
  onToggleQualifying?: (value: boolean) => void;
  activeTab?: "batting" | "pitching" | "splits" | "fielding" | "awards";
  thresholdLabel?: string;
}

export function StatsFilters({
  selectedTeam,
  onSelectTeam,
  selectedPhase,
  onSelectPhase,
  qualifyingOnly,
  onToggleQualifying,
  activeTab = "batting",
  thresholdLabel,
}: StatsFiltersProps) {
  const phases = [
    { id: "R", label: "Temporada Regular" },
    { id: "D", label: "Play-In" },
    { id: "L", label: "Round Robin" },
    { id: "F", label: "Serie Final" },
    { id: "all", label: "Todas las Fases" },
  ];

  return (
    <div className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Selector de Fase */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          <div className="flex items-center gap-1 mr-1 text-xs text-[#9BAAD0] font-medium shrink-0">
            <Filter className="w-3.5 h-3.5 text-[#FDB827]" />
            <span className="hidden sm:inline">Fase:</span>
          </div>
          {phases.map((p) => {
            const isActive = selectedPhase === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPhase(p.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors shrink-0 whitespace-nowrap cursor-pointer border ${
                  isActive
                    ? "bg-[#121D3A] text-[#FDB827] border-[#FDB827]/50"
                    : "border-transparent text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A]/60"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Selector de Franquicia y Toggle de Calificados */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <div className="flex items-center gap-2 flex-1 sm:flex-none">
            <label
              htmlFor="stats-team-filter"
              className="text-xs text-[#9BAAD0] font-medium shrink-0"
            >
              Franquicia:
            </label>
            <select
              id="stats-team-filter"
              value={selectedTeam}
              onChange={(e) => onSelectTeam(e.target.value)}
              className="flex-1 sm:flex-none bg-[#070B19] text-xs font-semibold text-[#F4F7FC] border border-[#1D2B4E] rounded-md px-3 py-1.5 focus:outline-none focus:border-[#FDB827]"
            >
              <option value="all">Toda la LVBP</option>
              {LVBP_TEAM_IDS.map((id) => (
                <option key={id} value={id}>
                  {LVBP_TEAMS[id].name}
                </option>
              ))}
            </select>
          </div>

          {onToggleQualifying &&
            (activeTab === "batting" ||
              activeTab === "pitching" ||
              activeTab === "fielding") && (
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(qualifyingOnly)}
                onClick={() => onToggleQualifying(!qualifyingOnly)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors border shrink-0 cursor-pointer ${
                  qualifyingOnly
                    ? "bg-[#121D3A] border-[#FDB827]/60 text-[#FDB827]"
                    : "bg-[#070B19] border-[#1D2B4E] text-[#9BAAD0] hover:text-[#F4F7FC]"
                }`}
                title={
                  activeTab === "batting"
                    ? "Regla oficial de bateo: mínimo 3.1 apariciones al plato por juego del equipo"
                    : activeTab === "pitching"
                    ? "Regla oficial de pitcheo: mínimo 1.0 entrada lanzada por juego del equipo"
                    : "Mínimo de oportunidades defensivas (lances totales) según juegos disputados"
                }
              >
                <div
                  className={`w-6 h-3.5 flex items-center rounded-full p-0.5 transition-colors ${
                    qualifyingOnly ? "bg-[#FDB827]" : "bg-[#1D2B4E]"
                  }`}
                >
                  <div
                    className={`bg-[#070B19] w-2.5 h-2.5 rounded-full transition-transform ${
                      qualifyingOnly ? "translate-x-2.5" : "translate-x-0"
                    }`}
                  />
                </div>
                <span>
                  {activeTab === "batting"
                    ? "Solo Calificados (3.1 AP/J)"
                    : activeTab === "pitching"
                    ? "Solo Calificados (1.0 IP/J)"
                    : "Solo Calificados (TC mín.)"}
                </span>
                {thresholdLabel && (
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded font-bold tabular-nums ${
                      qualifyingOnly
                        ? "bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/35"
                        : "bg-[#121D3A] text-[#9BAAD0] border border-[#1D2B4E]"
                    }`}
                  >
                    {thresholdLabel}
                  </span>
                )}
              </button>
            )}
        </div>
      </div>
    </div>
  );
}
