"use client";

import { useState } from "react";
import Image from "next/image";
import { GameCenterScorecard, TeamScorecard } from "@/types/scorecard";
import { GameCenterTeam } from "@/types/game-center";
import { ScorecardDiamondCell } from "./scorecard-diamond-cell";
import { Info, HelpCircle, ChevronDown, ChevronUp } from "lucide-react";

interface ScorecardTabProps {
  scorecard?: GameCenterScorecard;
  homeTeam: GameCenterTeam;
  awayTeam: GameCenterTeam;
  isLive?: boolean;
  battingTeam?: "away" | "home";
}

export function ScorecardTab({
  scorecard,
  homeTeam,
  awayTeam,
  isLive = false,
  battingTeam,
}: ScorecardTabProps) {
  const [manualTeam, setManualTeam] = useState<"away" | "home" | null>(null);
  const [showLegend, setShowLegend] = useState<boolean>(false);

  const defaultTeam =
    isLive && battingTeam
      ? battingTeam
      : homeTeam.isLeones
      ? "home"
      : "away";
  const selectedTeam = manualTeam ?? defaultTeam;

  const handleSelectTeam = (team: "away" | "home") => {
    if (isLive && battingTeam && team === battingTeam) {
      setManualTeam(null);
    } else {
      setManualTeam(team);
    }
  };

  if (!scorecard) {
    return (
      <div className="p-8 rounded-md bg-[#0D152B] border border-[#1D2B4E] text-center space-y-2.5">
        <Info className="w-7 h-7 text-[#FDB827] mx-auto" aria-hidden="true" />
        <h3 className="font-display text-lg font-bold text-[#F4F7FC]">
          Hoja de anotación en espera
        </h3>
        <p className="text-[13px] text-[#9BAAD0] max-w-md mx-auto">
          La hoja de anotación oficial se construye en vivo a medida que los
          árbitros y anotadores de la LVBP registran jugadas en la telemetría
          oficial.
        </p>
      </div>
    );
  }

  const activeTeamData: TeamScorecard =
    selectedTeam === "away" ? scorecard.away : scorecard.home;
  const maxInnings = Math.max(9, scorecard.maxInnings || 9);
  const inningCols = Array.from({ length: maxInnings }, (_, i) => i + 1);

  return (
    <div className="space-y-5 pb-16">
      {/* Selector de equipo */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => handleSelectTeam("away")}
            className={`flex-1 sm:flex-initial flex items-center gap-3 px-4 py-2 rounded-md border transition-colors cursor-pointer ${
              selectedTeam === "away"
                ? awayTeam.isLeones
                  ? "bg-[#101C38] border-[#FDB827] text-[#FDB827]"
                  : "bg-[#121D3A] border-[#2A3D6B] text-[#F4F7FC]"
                : "border-[#1D2B4E] text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A]"
            }`}
          >
            <div className="w-6 h-6 relative shrink-0">
              <Image
                src={awayTeam.logoUrl}
                alt={awayTeam.name}
                fill
                className="object-contain"
                unoptimized
              />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold leading-none flex items-center gap-1.5">
                <span>{awayTeam.name}</span>
                {isLive && battingTeam === "away" && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-[#34D399] text-[10px] font-bold">
                    Al bate
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#7F91BD] mt-0.5">Visitante</div>
            </div>
            <span className="ml-2 px-2 py-0.5 rounded font-bold text-xs tabular-data bg-[#070B19] border border-[#1D2B4E] text-[#F4F7FC]">
              {awayTeam.score}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTeam("home")}
            className={`flex-1 sm:flex-initial flex items-center gap-3 px-4 py-2 rounded-md border transition-colors cursor-pointer ${
              selectedTeam === "home"
                ? homeTeam.isLeones
                  ? "bg-[#101C38] border-[#FDB827] text-[#FDB827]"
                  : "bg-[#121D3A] border-[#2A3D6B] text-[#F4F7FC]"
                : "border-[#1D2B4E] text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A]"
            }`}
          >
            <div className="w-6 h-6 relative shrink-0">
              <Image
                src={homeTeam.logoUrl}
                alt={homeTeam.name}
                fill
                className="object-contain"
                unoptimized
              />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold leading-none flex items-center gap-1.5">
                <span>{homeTeam.name}</span>
                {isLive && battingTeam === "home" && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-[#34D399] text-[10px] font-bold">
                    Al bate
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#7F91BD] mt-0.5">Home Club</div>
            </div>
            <span className="ml-2 px-2 py-0.5 rounded font-bold text-xs tabular-data bg-[#070B19] border border-[#1D2B4E] text-[#F4F7FC]">
              {homeTeam.score}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowLegend(!showLegend)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#121D3A] hover:bg-[#1D2B4E] border border-[#2A3D6B] text-[#F4F7FC] text-xs font-semibold transition-colors cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#FDB827]" aria-hidden="true" />
          <span>Simbología de anotación</span>
          {showLegend ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Glosario de anotación */}
      {showLegend && (
        <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] text-xs space-y-3">
          <div className="flex items-center gap-2 text-[#FDB827] font-bold pb-2 border-b border-[#1D2B4E]">
            <Info className="w-4 h-4" aria-hidden="true" />
            <span>Guía rápida para interpretar la hoja de anotación</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-[#9BAAD0] text-xs leading-relaxed">
            <div className="space-y-1">
              <div className="font-bold text-[#F4F7FC] flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FDB827]" />
                <span>Rombo de bases</span>
              </div>
              <p>
                Líneas iluminadas en el rombo indican avance a 1B, 2B o 3B. Si
                el interior está{" "}
                <span className="text-[#FDB827] font-semibold">
                  sombreado en dorado
                </span>
                , anotó carrera.
              </p>
            </div>

            <div className="space-y-1">
              <div className="font-bold text-[#F4F7FC] flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#F87171]" />
                <span>Ponches y boletos</span>
              </div>
              <p>
                <strong className="text-[#F87171]">K</strong>: Ponche tirándole.{" "}
                <br />
                <strong className="text-[#F87171]">ꓘ</strong>: Ponche cantado.{" "}
                <br />
                <strong className="text-[#5A98D4]">BB</strong>: Boleto |{" "}
                <strong className="text-[#5A98D4]">HBP</strong>: Pelotazo.
              </p>
            </div>

            <div className="space-y-1">
              <div className="font-bold text-[#F4F7FC] flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#34D399]" />
                <span>Batazos y hits</span>
              </div>
              <p>
                <strong className="text-[#34D399]">1B</strong>,{" "}
                <strong className="text-[#34D399]">2B</strong>,{" "}
                <strong className="text-[#34D399]">3B</strong>,{" "}
                <strong className="text-[#FDB827]">HR</strong> (Jonrón). <br />
                Los puntos dorados (<strong className="text-[#FDB827]">•</strong>
                ) indican carreras impulsadas (RBI).
              </p>
            </div>

            <div className="space-y-1">
              <div className="font-bold text-[#F4F7FC] flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#9BAAD0]" />
                <span>Outs de campo</span>
              </div>
              <p>
                <strong>6-3</strong>, <strong>4-3</strong>, <strong>F8</strong>,{" "}
                <strong>L6</strong>, <strong>DP</strong>. El badge{" "}
                <strong className="text-[#F87171]">➀, ➁, ➂</strong> marca el
                out, <strong className="text-red-400">CL</strong> cambio de
                lanzador y <strong className="text-violet-300">2B* (CF)</strong>{" "}
                corredor de extrainning.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Cuadrícula principal */}
      <div className="rounded-md border border-[#1D2B4E] bg-[#0D152B] overflow-hidden">
        <div className="p-4 bg-[#070B19] border-b border-[#1D2B4E] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 relative shrink-0">
              <Image
                src={activeTeamData.logoUrl}
                alt={activeTeamData.teamName}
                fill
                className="object-contain"
                unoptimized
              />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
                Hoja oficial de anotación · {activeTeamData.teamName}
              </h3>
              <p className="text-xs text-[#9BAAD0]">
                Cuadrícula tradicional por orden al bate y entradas disputadas.
                Haz clic en cualquier rombo para ver el detalle.
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-md bg-[#121D3A] border border-[#1D2B4E] text-[#F4F7FC] text-xs font-semibold tabular-data">
            {activeTeamData.totals.runs} C · {activeTeamData.totals.hits} H ·{" "}
            {activeTeamData.totals.errors} E · {activeTeamData.totals.lob} LOB
          </span>
        </div>

        {activeTeamData.pitchersUsed && activeTeamData.pitchersUsed.length > 0 && (
          <div className="px-4 py-2 bg-[#070B19]/80 border-b border-[#1D2B4E] flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#7F91BD] font-semibold">
              Lanzadores enfrentados:
            </span>
            {activeTeamData.pitchersUsed.map((p, idx) => (
              <span
                key={`${p.pitcherId}-${p.inning}-${idx}`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs tabular-data border ${
                  p.isStarter
                    ? "bg-[#121D3A] border-[#1D2B4E] text-[#F4F7FC]"
                    : "bg-rose-500/15 border-rose-500/40 text-rose-300"
                }`}
              >
                <span className="font-bold">{p.inning}°</span>
                <span>{p.isStarter ? p.pitcherName : `↳ ${p.pitcherName}`}</span>
              </span>
            ))}
          </div>
        )}

        <div
          role="region"
          aria-label={`Hoja de anotación de ${activeTeamData.teamName}`}
          tabIndex={0}
          className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
        >
          <table className="w-full text-left border-collapse min-w-[1200px] tabular-data">
            <thead>
              <tr className="bg-[#070B19] border-b border-[#1D2B4E] text-xs font-semibold text-[#7F91BD] select-none">
                <th className="sticky left-0 z-10 bg-[#070B19] px-4 py-3 min-w-[240px] w-[240px] border-r border-[#1D2B4E]">
                  Orden al bate
                </th>

                {inningCols.map((inn) => (
                  <th
                    key={inn}
                    className="px-2 py-3 text-center min-w-[84px] w-[84px] border-r border-[#1D2B4E]/60 text-[#9BAAD0]"
                  >
                    {inn}
                  </th>
                ))}

                <th className="px-2 py-3 text-center min-w-[34px] border-r border-[#1D2B4E]/50 text-[#9BAAD0]">
                  VB
                </th>
                <th className="px-2 py-3 text-center min-w-[34px] border-r border-[#1D2B4E]/50 text-[#9BAAD0]">
                  C
                </th>
                <th className="px-2 py-3 text-center min-w-[34px] border-r border-[#1D2B4E]/50 text-[#9BAAD0]">
                  H
                </th>
                <th className="px-2 py-3 text-center min-w-[34px] border-r border-[#1D2B4E]/50 text-[#9BAAD0]">
                  2B
                </th>
                <th className="px-2 py-3 text-center min-w-[34px] border-r border-[#1D2B4E]/50 text-[#9BAAD0]">
                  3B
                </th>
                <th className="px-2 py-3 text-center min-w-[34px] border-r border-[#1D2B4E]/50 text-[#9BAAD0]">
                  HR
                </th>
                <th className="px-2 py-3 text-center min-w-[34px] border-r border-[#1D2B4E]/50 text-[#FDB827]">
                  CI
                </th>
                <th className="px-2 py-3 text-center min-w-[34px] border-r border-[#1D2B4E]/50 text-[#9BAAD0]">
                  BB
                </th>
                <th className="px-2 py-3 text-center min-w-[34px] border-r border-[#1D2B4E]/50 text-[#9BAAD0]">
                  K
                </th>
                <th className="px-3 py-3 text-center min-w-[50px] text-[#9BAAD0]">
                  AVG
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#1D2B4E]/50 text-xs">
              {activeTeamData.batters.map((batter, rowIndex) => {
                const isSub = batter.isSubstitute;

                return (
                  <tr
                    key={`${batter.id}-${batter.order}`}
                    className="hover:bg-[#121D3A]/60 transition-colors group"
                  >
                    <td
                      className={`sticky left-0 z-10 bg-[#0D152B] group-hover:bg-[#121D3A] px-4 py-2 border-r border-[#1D2B4E] ${
                        isSub ? "pl-7 bg-[#070B19]" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {isSub ? (
                          <span className="text-[#7F91BD] text-xs shrink-0 select-none">
                            ↳
                          </span>
                        ) : (
                          <span className="w-5 h-5 rounded bg-[#121D3A] border border-[#1D2B4E] text-[#FDB827] font-bold text-xs flex items-center justify-center shrink-0">
                            {batter.slot}
                          </span>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 leading-tight">
                            {batter.note && (
                              <span className="text-[11px] text-[#9BAAD0] font-bold">
                                {batter.note}
                              </span>
                            )}
                            <span className="font-bold text-[#F4F7FC] truncate text-[13px]">
                              {batter.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[#7F91BD] mt-0.5">
                            <span className="px-1.5 py-0.2 rounded bg-[#121D3A] text-[#9BAAD0] font-semibold">
                              {batter.position}
                            </span>
                            {batter.jersey !== "-" && <span>#{batter.jersey}</span>}
                            <span className="truncate">{batter.todaySummary}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {inningCols.map((inn) => (
                      <td key={inn} className="p-0 text-center">
                        <ScorecardDiamondCell
                          cells={batter.innings[inn]}
                          openTooltipDown={rowIndex < 2}
                          alignTooltipLeft={inn === 1}
                        />
                      </td>
                    ))}

                    <td className="px-2 py-2 text-center font-bold text-[#F4F7FC] border-r border-[#1D2B4E]/50">
                      {batter.ab}
                    </td>
                    <td className="px-2 py-2 text-center font-bold text-[#F4F7FC] border-r border-[#1D2B4E]/50">
                      {batter.r}
                    </td>
                    <td className="px-2 py-2 text-center font-bold text-[#34D399] border-r border-[#1D2B4E]/50">
                      {batter.h}
                    </td>
                    <td className="px-2 py-2 text-center text-[#9BAAD0] border-r border-[#1D2B4E]/50">
                      {batter.doubles}
                    </td>
                    <td className="px-2 py-2 text-center text-[#9BAAD0] border-r border-[#1D2B4E]/50">
                      {batter.triples}
                    </td>
                    <td className="px-2 py-2 text-center font-bold text-[#FDB827] border-r border-[#1D2B4E]/50">
                      {batter.hr}
                    </td>
                    <td className="px-2 py-2 text-center font-bold text-[#FDB827] border-r border-[#1D2B4E]/50">
                      {batter.rbi}
                    </td>
                    <td className="px-2 py-2 text-center text-[#5A98D4] border-r border-[#1D2B4E]/50">
                      {batter.bb}
                    </td>
                    <td className="px-2 py-2 text-center text-[#F87171] border-r border-[#1D2B4E]/50">
                      {batter.so}
                    </td>
                    <td className="px-3 py-2 text-center text-[#9BAAD0]">
                      {batter.avg}
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot className="border-t-2 border-[#1D2B4E] bg-[#070B19] text-xs">
              <tr className="border-b border-[#1D2B4E]/50">
                <td className="sticky left-0 z-20 bg-[#070B19] px-4 py-2 font-bold text-[#F4F7FC] border-r border-[#1D2B4E]">
                  Carreras (R)
                </td>
                {inningCols.map((inn) => {
                  const r = activeTeamData.inningsSummary[inn - 1]?.runs ?? 0;
                  return (
                    <td
                      key={inn}
                      className={`text-center py-2 border-r border-[#1D2B4E]/50 font-bold ${
                        r > 0
                          ? "text-[#FDB827] bg-[#101C38]"
                          : "text-[#7F91BD]"
                      }`}
                    >
                      {r}
                    </td>
                  );
                })}
                <td
                  colSpan={10}
                  className="px-3 py-2 font-bold text-right text-[#9BAAD0]"
                >
                  Total:{" "}
                  <span className="text-[#FDB827] font-bold ml-1">
                    {activeTeamData.totals.runs}
                  </span>
                </td>
              </tr>

              <tr className="border-b border-[#1D2B4E]/50">
                <td className="sticky left-0 z-20 bg-[#070B19] px-4 py-2 font-bold text-[#9BAAD0] border-r border-[#1D2B4E]">
                  Imparables (H)
                </td>
                {inningCols.map((inn) => {
                  const h = activeTeamData.inningsSummary[inn - 1]?.hits ?? 0;
                  return (
                    <td
                      key={inn}
                      className={`text-center py-2 border-r border-[#1D2B4E]/50 font-bold ${
                        h > 0 ? "text-[#34D399]" : "text-[#7F91BD]"
                      }`}
                    >
                      {h}
                    </td>
                  );
                })}
                <td
                  colSpan={10}
                  className="px-3 py-2 font-bold text-right text-[#9BAAD0]"
                >
                  Total:{" "}
                  <span className="text-[#34D399] font-bold ml-1">
                    {activeTeamData.totals.hits}
                  </span>
                </td>
              </tr>

              <tr className="border-b border-[#1D2B4E]/50">
                <td className="sticky left-0 z-20 bg-[#070B19] px-4 py-2 font-bold text-[#9BAAD0] border-r border-[#1D2B4E]">
                  Errores rival (E)
                </td>
                {inningCols.map((inn) => {
                  const e = activeTeamData.inningsSummary[inn - 1]?.errors ?? 0;
                  return (
                    <td
                      key={inn}
                      className={`text-center py-2 border-r border-[#1D2B4E]/50 ${
                        e > 0 ? "text-[#F87171] font-bold" : "text-[#7F91BD]"
                      }`}
                    >
                      {e}
                    </td>
                  );
                })}
                <td
                  colSpan={10}
                  className="px-3 py-2 font-bold text-right text-[#9BAAD0]"
                >
                  Total:{" "}
                  <span className="text-[#F87171] font-bold ml-1">
                    {activeTeamData.totals.errors}
                  </span>
                </td>
              </tr>

              <tr>
                <td className="sticky left-0 z-20 bg-[#070B19] px-4 py-2 font-bold text-[#9BAAD0] border-r border-[#1D2B4E]">
                  Dejados en base (LOB)
                </td>
                {inningCols.map((inn) => {
                  const lob = activeTeamData.inningsSummary[inn - 1]?.lob ?? 0;
                  return (
                    <td
                      key={inn}
                      className={`text-center py-2 border-r border-[#1D2B4E]/50 ${
                        lob > 0 ? "text-[#5A98D4] font-semibold" : "text-[#7F91BD]"
                      }`}
                    >
                      {lob}
                    </td>
                  );
                })}
                <td
                  colSpan={10}
                  className="px-3 py-2 font-bold text-right text-[#9BAAD0]"
                >
                  Total:{" "}
                  <span className="text-[#5A98D4] font-bold ml-1">
                    {activeTeamData.totals.lob}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
