"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { TeamStanding } from "@/types/sports";
import { runMonteCarloSimulation, MonteCarloResults } from "@/lib/monte-carlo";
import { Dice5, RefreshCw, Trophy, Shield, Flame, Activity } from "lucide-react";

interface SimulatorCardProps {
  standings: TeamStanding[];
  initialResults: MonteCarloResults;
  remainingGames?: [number, number][];
}

export function SimulatorCard({
  standings,
  initialResults,
  remainingGames,
}: SimulatorCardProps) {
  const [mode, setMode] = useState<"actual" | "scratch">("actual");
  const [results, setResults] = useState<MonteCarloResults>(initialResults);
  const [isPending, startTransition] = useTransition();

  const handleSimulate = (selectedMode: "actual" | "scratch") => {
    startTransition(() => {
      const res = runMonteCarloSimulation(
        standings,
        selectedMode,
        3000,
        remainingGames
      );
      setResults(res);
    });
  };

  const handleModeChange = (newMode: "actual" | "scratch") => {
    setMode(newMode);
    handleSimulate(newMode);
  };

  const caracas = results.caracasProjection;

  return (
    <div className="space-y-5">
      {/* Barra de Control del Simulador */}
      <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Dice5 className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
              Simulador de clasificación y postemporada
            </h3>
            <p className="text-xs text-[#9BAAD0]">
              Estructura LVBP: Top 4 directo + Comodín (5° vs. 6°) + Round Robin + Final
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex rounded-md bg-[#070B19] p-0.5 border border-[#1D2B4E] text-xs">
            <button
              type="button"
              onClick={() => handleModeChange("actual")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                mode === "actual"
                  ? "bg-[#121D3A] text-[#FDB827]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              }`}
            >
              Posición actual
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("scratch")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                mode === "scratch"
                  ? "bg-[#121D3A] text-[#FDB827]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              }`}
            >
              Desde cero
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSimulate(mode)}
            disabled={isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FDB827] text-[#070B19] text-xs font-bold hover:bg-[#E5A31A] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isPending ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Simular</span>
          </button>
        </div>
      </div>

      {/* Probabilidades de Leones del Caracas (tira horizontal plana) */}
      {caracas && (
        <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#1D2B4E] tabular-data">
            <div className="p-4 text-center">
              <div className="text-xs text-[#9BAAD0] mb-1">Top 4 directo</div>
              <div className="font-display text-2xl font-bold text-[#F4F7FC]">
                {(caracas.top4Prob * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-[#7F91BD] mt-0.5">
                Pase sin comodín
              </div>
            </div>

            <div className="p-4 text-center">
              <div className="text-xs text-[#9BAAD0] mb-1">Serie Comodín</div>
              <div className="font-display text-2xl font-bold text-[#9BAAD0]">
                {(caracas.wcProb * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-[#7F91BD] mt-0.5">
                Puestos 5° o 6°
              </div>
            </div>

            <div className="p-4 text-center">
              <div className="text-xs text-[#34D399] mb-1 flex items-center justify-center gap-1">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Round Robin</span>
              </div>
              <div className="font-display text-2xl font-bold text-[#34D399]">
                {(caracas.rrProb * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-[#7F91BD] mt-0.5">
                Pase definitivo
              </div>
            </div>

            <div className="p-4 text-center">
              <div className="text-xs text-[#5A98D4] mb-1 flex items-center justify-center gap-1">
                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Gran Final</span>
              </div>
              <div className="font-display text-2xl font-bold text-[#5A98D4]">
                {(caracas.finalProb * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-[#7F91BD] mt-0.5">
                Top 2 Round Robin
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 p-4 text-center bg-[#101C38] border-l-[3px] border-l-[#FDB827]">
              <div className="text-xs text-[#FDB827] font-semibold mb-1 flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Campeón LVBP</span>
              </div>
              <div className="font-display text-2xl font-bold text-[#FDB827]">
                {(caracas.champProb * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-[#9BAAD0] mt-0.5">
                Ganador Serie Final
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabla de Probabilidades para las 8 Franquicias */}
      <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1D2B4E] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <h4 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
              Probabilidades de Clasificación por Franquicia
            </h4>
          </div>
          <span className="text-xs text-[#7F91BD]">
            Ordenado por probabilidad de campeonato
          </span>
        </div>

        <div
          role="region"
          aria-label="Probabilidades de Clasificación por Franquicia"
          tabIndex={0}
          className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
        >
          <table className="w-full text-left text-[13px] min-w-[680px] border-separate border-spacing-0">
            <thead className="sticky top-0 z-10 bg-[#070B19]">
              <tr className="text-[#7F91BD] text-xs font-semibold">
                <th className="py-2.5 px-4 border-b border-r border-[#1D2B4E] sticky left-0 z-20 bg-[#070B19]">
                  Equipo
                </th>
                <th className="py-2.5 px-3 text-right text-[#FDB827] border-b border-[#1D2B4E]">
                  ELO
                </th>
                <th className="py-2.5 px-3 text-right border-b border-[#1D2B4E]">
                  Top 4
                </th>
                <th className="py-2.5 px-3 text-right border-b border-[#1D2B4E]">
                  Comodín
                </th>
                <th className="py-2.5 px-3 text-right text-[#34D399] border-b border-[#1D2B4E]">
                  Round Robin
                </th>
                <th className="py-2.5 px-3 text-right text-[#5A98D4] border-b border-[#1D2B4E]">
                  Gran Final
                </th>
                <th className="py-2.5 px-4 text-right text-[#FDB827] border-b border-[#1D2B4E]">
                  Campeón
                </th>
              </tr>
            </thead>
            <tbody className="tabular-data">
              {results.projections.map((team) => {
                const isCaracas = team.teamId === 695;
                const rowBg = isCaracas ? "bg-[#101C38]" : "bg-[#0D152B]";

                return (
                  <tr
                    key={team.teamId}
                    className={`transition-colors group ${
                      isCaracas
                        ? "bg-[#101C38] hover:bg-[#121D3A] font-semibold text-[#F4F7FC]"
                        : "bg-[#0D152B] hover:bg-[#121D3A] text-[#9BAAD0]"
                    }`}
                  >
                    <td
                      className={`py-2.5 px-4 font-semibold sticky left-0 z-10 border-b border-r border-[#1D2B4E] group-hover:bg-[#121D3A] transition-colors ${rowBg} ${
                        isCaracas ? "border-l-[3px] border-l-[#FDB827]" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 whitespace-nowrap">
                        <div className="w-6 h-6 relative shrink-0">
                          <Image
                            src={team.logoUrl}
                            alt={team.teamName}
                            width={24}
                            height={24}
                            className="object-contain"
                          />
                        </div>
                        <span
                          className={
                            isCaracas ? "text-[#FDB827]" : "text-[#F4F7FC]"
                          }
                        >
                          {team.teamName}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#FDB827] border-b border-[#1D2B4E]/60">
                      {team.elo.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#F4F7FC] border-b border-[#1D2B4E]/60">
                      {(team.top4Prob * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#9BAAD0] border-b border-[#1D2B4E]/60">
                      {(team.wcProb * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#34D399] border-b border-[#1D2B4E]/60">
                      {(team.rrProb * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#5A98D4] border-b border-[#1D2B4E]/60">
                      {(team.finalProb * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 text-right border-b border-[#1D2B4E]/60">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
                          team.champProb > 0.15
                            ? "bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/40"
                            : team.champProb > 0.05
                            ? "bg-[#121D3A] text-[#F4F7FC] border border-[#1D2B4E]"
                            : "text-[#7F91BD]"
                        }`}
                      >
                        {(team.champProb * 100).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
