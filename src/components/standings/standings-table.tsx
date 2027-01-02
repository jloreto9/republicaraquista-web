"use client";

import { useState } from "react";
import Image from "next/image";
import { TeamStanding } from "@/types/sports";
import { CompactMagicBadge, TeamMagicNumbers } from "@/types/magic-numbers";
import { Trophy, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface StandingsTableProps {
  standings: TeamStanding[];
  showPythagorean?: boolean;
  magicByTeamId?: Record<number, TeamMagicNumbers>;
  isSeasonCompleted?: boolean;
  isPostseasonPhase?: boolean;
}

function getMagicBadgeClass(
  badge: CompactMagicBadge,
  isCaracas: boolean
): string {
  if (badge.display === "DES") return "text-[#FDB827] font-semibold";
  if (badge.kind === "clinched") {
    return "bg-emerald-950/75 text-[#34D399] border border-emerald-700/40";
  }
  if (badge.kind === "eliminated") {
    return "bg-rose-950/45 text-[#F87171] border border-rose-900/40";
  }
  if (badge.kind === "elimination") {
    return badge.display === "COM"
      ? "bg-amber-950/75 text-[#FDB827] border border-amber-700/40"
      : "bg-rose-950/60 text-amber-300 border border-rose-800/40";
  }
  return isCaracas
    ? "bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/40 font-semibold"
    : "text-[#F4F7FC] font-semibold";
}

function getStreakBadgeClass(streak: string): string {
  const s = (streak || "").trim().toUpperCase();
  if (s.startsWith("G") || s.startsWith("W") || s.endsWith("W") || s.endsWith("G")) {
    return "bg-emerald-950/80 text-[#34D399] border border-emerald-800/40";
  }
  if (s.startsWith("P") || s.startsWith("L") || s.endsWith("L") || s.endsWith("P")) {
    return "bg-rose-950/80 text-[#F87171] border border-rose-800/40";
  }
  return "bg-[#0B1224] text-[#9BAAD0] border border-white/[0.06]";
}

export function StandingsTable({
  standings,
  showPythagorean = true,
  magicByTeamId,
  isSeasonCompleted = false,
  isPostseasonPhase = false,
}: StandingsTableProps) {
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);
  const showMagic = Boolean(magicByTeamId);

  if (!standings || standings.length === 0) {
    return (
      <div className="p-8 text-center rounded-xl bg-[#11192E] border border-white/[0.07] text-[#9BAAD0] text-[13px]">
        No se encontraron registros de tabla de posiciones.
      </div>
    );
  }

  const orderedStandings = isSeasonCompleted && magicByTeamId
    ? [...standings].sort((a, b) => (magicByTeamId[a.teamId]?.currentRank ?? 99) - (magicByTeamId[b.teamId]?.currentRank ?? 99))
    : standings;
  const rankLabel = (teamId: number, idx: number) => {
    const info = magicByTeamId?.[teamId];
    return isSeasonCompleted && info && info.bestPossibleRank !== info.worstPossibleRank
      ? `${info.bestPossibleRank}–${info.worstPossibleRank}` : String(idx + 1);
  };

  const toggleExpand = (teamId: number) => {
    setExpandedTeamId((prev) => (prev === teamId ? null : teamId));
  };

  return (
    <div className="rounded-xl bg-[#11192E] border border-white/[0.07] overflow-hidden">
      <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
          <h2 className="text-[15px] font-semibold text-[#F4F7FC] tracking-tight">
            Tabla de posiciones oficial
          </h2>
        </div>
        <span className="text-xs text-[#7F91BD]">
          Top 4 directo · 5° y 6° Comodín
        </span>
      </div>

      {/* Microcopy discreto solo en móvil */}
      <p className="sm:hidden px-3 py-1.5 bg-[#0B1224] border-b border-white/[0.05] text-[11px] text-[#7F91BD]">
        Desliza de lado para ver todo · toca un encabezado para ordenar
      </p>

      {/* ── VISTA MÓVIL ESENCIAL + FILA EXPANDIBLE (< sm) ── */}
      <div className="block sm:hidden">
        <div className="bg-[#0B1224] text-[#7F91BD] tabular-data border-b border-white/[0.07] text-[11px] font-semibold grid grid-cols-12 py-2 px-3 text-center">
          <span className="col-span-1">#</span>
          <span
            className={cn(
              "text-left",
              showMagic ? "col-span-4" : "col-span-5"
            )}
          >
            Equipo
          </span>
          <span className="col-span-1">JJ</span>
          <span className="col-span-1 text-[#F4F7FC]">G</span>
          <span className="col-span-1 text-[#F4F7FC]">P</span>
          <span className="col-span-2 text-[#FDB827]">PCT</span>
          <span className="col-span-1">DIF</span>
          {showMagic && (
            <span className="col-span-1 text-[#FDB827]">M#</span>
          )}
        </div>

        <div className="tabular-data text-xs">
          {orderedStandings.map((team, idx) => {
            const isCaracas = team.teamId === 695;
            const isExpanded = expandedTeamId === team.teamId;
            const magicInfo = magicByTeamId?.[team.teamId];
            const isDirectRoundRobin = isSeasonCompleted && magicInfo
              ? magicInfo.milestones.top4.status === "clinched" : idx < 4;
            const badge = magicInfo?.compactTop4;
            const isTop4Cut = !isPostseasonPhase && idx === 3 && standings.length > 4 && magicInfo?.milestones.top4.status !== "pending_tiebreak";
            const isWildcardCut = !isPostseasonPhase && idx === 5 && standings.length > 6 && magicInfo?.milestones.top6.status !== "pending_tiebreak";

            return (
              <div
                key={team.teamId}
                className={cn(
                  "flex flex-col",
                  isTop4Cut
                    ? "border-b-2 border-b-[#FDB827]/70"
                    : isWildcardCut
                    ? "border-b border-dashed border-b-white/[0.24]"
                    : idx < standings.length - 1
                    ? "border-b border-white/[0.05]"
                    : ""
                )}
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(team.teamId)}
                  aria-expanded={isExpanded}
                  className={cn(
                    "w-full text-left grid grid-cols-12 py-3 px-3 items-center transition-colors text-xs cursor-pointer",
                    isCaracas
                      ? "bg-[#15213F] border-l-[3px] border-l-[#FDB827] text-[#F4F7FC] font-semibold"
                      : "text-[#9BAAD0] hover:bg-[#17223B]/60"
                  )}
                >
                  <span className="col-span-1 text-center">
                    <span
                      className={cn(
                        "inline-flex items-center justify-center w-5 h-5 rounded text-[11px] font-semibold",
                        isDirectRoundRobin
                          ? "bg-[#0B1224] text-[#FDB827] border border-white/[0.08]"
                          : "text-[#7F91BD]"
                      )}
                    >
                      {rankLabel(team.teamId, idx)}
                    </span>
                  </span>

                  <div
                    className={cn(
                      "flex items-center gap-1.5 min-w-0 pr-1",
                      showMagic ? "col-span-4" : "col-span-5"
                    )}
                  >
                    <div className="w-5 h-5 relative shrink-0">
                      <Image
                        src={team.logoUrl}
                        alt={team.teamName}
                        width={20}
                        height={20}
                        className="object-contain"
                      />
                    </div>
                    <span
                      className={cn(
                        "truncate text-xs",
                        isCaracas
                          ? "text-[#FDB827] font-semibold"
                          : "text-[#F4F7FC] font-medium"
                      )}
                    >
                      {team.teamName}
                    </span>
                    {showMagic &&
                      (isExpanded ? (
                        <ChevronUp className="w-3 h-3 text-[#FDB827] shrink-0" />
                      ) : (
                        <ChevronDown className="w-3 h-3 text-[#7F91BD] shrink-0" />
                      ))}
                  </div>

                  <span className="col-span-1 text-center text-[#9BAAD0]">
                    {team.gamesPlayed}
                  </span>
                  <span className="col-span-1 text-center font-semibold text-[#F4F7FC]">
                    {team.wins}
                  </span>
                  <span className="col-span-1 text-center text-[#9BAAD0]">
                    {team.losses}
                  </span>
                  <span className="col-span-2 text-center font-semibold text-[#FDB827]">
                    {team.pct.toFixed(3).replace(/^0+/, "")}
                  </span>
                  {showMagic ? (
                    <>
                      <span className="col-span-1 text-center text-[#9BAAD0]">
                        {team.gamesBack}
                      </span>
                      <span className="col-span-1 flex items-center justify-center">
                        {badge ? (
                          <span
                            title={badge.tooltip}
                            className={cn(
                              "px-1 py-0.5 rounded text-[11px] leading-none",
                              getMagicBadgeClass(badge, isCaracas)
                            )}
                          >
                            {badge.display}
                          </span>
                        ) : (
                          <span className="text-[#7F91BD]">—</span>
                        )}
                      </span>
                    </>
                  ) : (
                    <div className="col-span-1 flex items-center justify-center gap-0.5 text-[#9BAAD0]">
                      <span>{team.gamesBack}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3 h-3 text-[#FDB827]" />
                      ) : (
                        <ChevronDown className="w-3 h-3 text-[#7F91BD]" />
                      )}
                    </div>
                  )}
                </button>

                {isExpanded && (
                  <div className="p-3 bg-[#0B1224] border-t border-white/[0.06] space-y-2 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 rounded-lg bg-[#11192E] border border-white/[0.06]">
                        <span className="text-[11px] text-[#7F91BD]">
                          Récord Local / Visita
                        </span>
                        <p className="text-[#F4F7FC] font-semibold mt-0.5">
                          Casa: {team.homeRecord} · Visita: {team.awayRecord}
                        </p>
                      </div>

                      <div className="p-2 rounded-lg bg-[#11192E] border border-white/[0.06]">
                        <span className="text-[11px] text-[#7F91BD]">
                          Racha y L10
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span
                            className={cn(
                              "px-1.5 py-0.2 rounded text-[11px] font-semibold",
                              getStreakBadgeClass(team.streak)
                            )}
                          >
                            {team.streak}
                          </span>
                          <span className="text-[#F4F7FC] font-semibold">
                            L10: {team.last10}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-1.5 rounded-lg bg-[#11192E] border border-white/[0.06]">
                        <span className="text-[11px] text-[#7F91BD]">CA</span>
                        <p className="font-semibold text-[#F4F7FC]">
                          {team.runsScored}
                        </p>
                      </div>
                      <div className="p-1.5 rounded-lg bg-[#11192E] border border-white/[0.06]">
                        <span className="text-[11px] text-[#7F91BD]">CP</span>
                        <p className="font-semibold text-[#F4F7FC]">
                          {team.runsAllowed}
                        </p>
                      </div>
                      <div className="p-1.5 rounded-lg bg-[#11192E] border border-white/[0.06]">
                        <span className="text-[11px] text-[#7F91BD]">Dif</span>
                        <p
                          className={cn(
                            "font-semibold",
                            team.runDifferential > 0
                              ? "text-[#34D399]"
                              : team.runDifferential < 0
                              ? "text-[#F87171]"
                              : "text-[#9BAAD0]"
                          )}
                        >
                          {team.runDifferential > 0
                            ? `+${team.runDifferential}`
                            : team.runDifferential}
                        </p>
                      </div>
                    </div>

                    {magicInfo && (
                      <div className="p-2 rounded-lg bg-[#11192E] border border-white/[0.06] flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#9BAAD0]">
                          M# Top 4 · Rango {magicInfo.bestPossibleRank}°–
                          {magicInfo.worstPossibleRank}°
                        </span>
                        <span className="font-semibold text-[#FDB827]">
                          {magicInfo.milestones.top4.status === "clinched"
                            ? "Asegurado"
                            : magicInfo.milestones.top4.status === "pending_tiebreak"
                            ? "Desempate pendiente"
                            : magicInfo.milestones.top4.status === "eliminated"
                            ? `Top 6: ${
                                magicInfo.milestones.top6.status === "clinched"
                                  ? "Comodín"
                                  : magicInfo.milestones.top6.status ===
                                    "pending_tiebreak"
                                  ? "Desempate pendiente"
                                  : magicInfo.milestones.top6.status ===
                                    "eliminated"
                                  ? "Eliminado"
                                  : `E${magicInfo.milestones.top6.eliminationNumber}`
                              }`
                            : `M# ${magicInfo.milestones.top4.magicNumber}`}
                        </span>
                      </div>
                    )}

                    {showPythagorean && (
                      <div className="p-2 rounded-lg bg-[#17223B] border border-white/[0.08] flex items-center justify-between text-[#9BAAD0]">
                        <span>Pitagórico esperado (xW-xL):</span>
                        <span className="font-semibold text-[#F4F7FC]">
                          {team.expectedWins}-{team.expectedLosses} (
                          {team.pythagoreanPct.toFixed(3).replace(/^0+/, "")})
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── VISTA DESKTOP COMPLETA CON WRAPPER ACCESIBLE Y COLUMNAS STICKY (>= sm) ── */}
      <div
        role="region"
        aria-label="Tabla de Posiciones Oficial LVBP"
        tabIndex={0}
        className="hidden sm:block overflow-x-auto max-h-[75vh] overflow-y-auto no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
      >
        <table className="w-full text-left text-[12px] border-separate border-spacing-0">
          <thead className="sticky top-0 z-20 bg-[#0B1224]">
            <tr className="text-[#7F91BD] text-xs font-semibold">
              <th className="py-2.5 px-2 text-center w-10 border-b border-white/[0.07]">
                Pos
              </th>
              <th className="py-2.5 px-2.5 text-left sticky left-0 z-30 bg-[#0B1224] border-b border-r border-white/[0.07]">
                Equipo
              </th>
              <th className="py-2.5 px-1.5 text-right border-b border-white/[0.07]">
                JJ
              </th>
              <th className="py-2.5 px-1.5 text-right text-[#F4F7FC] border-b border-white/[0.07]">
                G
              </th>
              <th className="py-2.5 px-1.5 text-right text-[#F4F7FC] border-b border-white/[0.07]">
                P
              </th>
              <th className="py-2.5 px-1.5 text-right text-[#FDB827] border-b border-white/[0.07]">
                PCT
              </th>
              <th className="py-2.5 px-1.5 text-right border-b border-white/[0.07]">
                DIF
              </th>
              {showMagic && (
                <th
                  className="py-2.5 px-1.5 text-center text-[#FDB827] border-b border-white/[0.07]"
                  title="Número Mágico para Top 4 Directo (o Eliminación en Top 6)"
                >
                  M#
                </th>
              )}
              <th className="py-2.5 px-1.5 text-right border-b border-white/[0.07]">
                CA
              </th>
              <th className="py-2.5 px-1.5 text-right border-b border-white/[0.07]">
                CP
              </th>
              <th className="py-2.5 px-1.5 text-right border-b border-white/[0.07]">
                +/-
              </th>
              <th className="py-2.5 px-1.5 text-center border-b border-white/[0.07]">
                Casa
              </th>
              <th className="py-2.5 px-1.5 text-center border-b border-white/[0.07]">
                Visita
              </th>
              <th className="py-2.5 px-1.5 text-center border-b border-white/[0.07]">
                Racha
              </th>
              <th className="py-2.5 px-1.5 text-center border-b border-white/[0.07]">
                L10
              </th>
              {showPythagorean && (
                <>
                  <th className="py-2.5 px-1.5 text-right text-[#5A98D4] border-b border-white/[0.07]">
                    xPCT
                  </th>
                  <th className="py-2.5 px-1.5 text-center text-[#5A98D4] border-b border-white/[0.07]">
                    xW-xL
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {orderedStandings.map((team, idx) => {
              const isCaracas = team.teamId === 695;
              const magicInfo = magicByTeamId?.[team.teamId];
              const isDirectRoundRobin = isSeasonCompleted && magicInfo
                ? magicInfo.milestones.top4.status === "clinched" : idx < 4;
              const badge = magicByTeamId?.[team.teamId]?.compactTop4;
              const isTop4Cut = !isPostseasonPhase && idx === 3 && standings.length > 4 && magicInfo?.milestones.top4.status !== "pending_tiebreak";
              const isWildcardCut = !isPostseasonPhase && idx === 5 && standings.length > 6 && magicInfo?.milestones.top6.status !== "pending_tiebreak";
              const rowBg = isCaracas ? "bg-[#15213F]" : "bg-[#11192E]";
              const cellBorder = isTop4Cut
                ? "border-b-2 border-b-[#FDB827]/70"
                : isWildcardCut
                ? "border-b border-dashed border-b-white/[0.24]"
                : "border-b border-white/[0.05]";

              return (
                <tr
                  key={team.teamId}
                  className={cn(
                    "transition-colors tabular-data group",
                    isCaracas
                      ? "bg-[#15213F] hover:bg-[#17223B] font-semibold text-[#F4F7FC]"
                      : "bg-[#11192E] hover:bg-[#17223B]/75 text-[#9BAAD0]"
                  )}
                >
                  <td
                    className={cn(
                      "py-2.5 px-3 text-center",
                      cellBorder,
                      isCaracas ? "border-l-[3px] border-l-[#FDB827]" : ""
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex items-center justify-center w-5 h-5 rounded text-xs font-semibold",
                        isDirectRoundRobin
                          ? "bg-[#0B1224] text-[#FDB827] border border-white/[0.08]"
                          : "text-[#7F91BD]"
                      )}
                    >
                      {rankLabel(team.teamId, idx)}
                    </span>
                  </td>
                  <td
                    className={cn(
                      "py-2.5 px-3 font-semibold sticky left-0 z-10 border-r border-white/[0.06] group-hover:bg-[#17223B] transition-colors",
                      rowBg,
                      cellBorder
                    )}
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
                  <td className={cn("py-2.5 px-2.5 text-right", cellBorder)}>
                    {team.gamesPlayed}
                  </td>
                  <td
                    className={cn(
                      "py-2.5 px-2.5 text-right font-semibold text-[#F4F7FC]",
                      cellBorder
                    )}
                  >
                    {team.wins}
                  </td>
                  <td className={cn("py-2.5 px-2.5 text-right", cellBorder)}>
                    {team.losses}
                  </td>
                  <td
                    className={cn(
                      "py-2.5 px-2 text-right font-semibold text-[#FDB827] whitespace-nowrap",
                      cellBorder
                    )}
                  >
                    {team.pct.toFixed(3).replace(/^0+/, "")}
                  </td>
                  <td className={cn("py-2.5 px-2 text-right whitespace-nowrap", cellBorder)}>
                    {team.gamesBack}
                  </td>
                  {showMagic && (
                    <td className={cn("py-2.5 px-2 text-center whitespace-nowrap", cellBorder)}>
                      {badge ? (
                        <span
                          title={badge.tooltip}
                          className={cn(
                            "inline-flex items-center justify-center min-w-[2rem] px-1.5 py-0.5 rounded text-xs",
                            getMagicBadgeClass(badge, isCaracas)
                          )}
                        >
                          {badge.display}
                        </span>
                      ) : (
                        <span className="text-[#7F91BD]">—</span>
                      )}
                    </td>
                  )}
                  <td className={cn("py-2.5 px-2 text-right whitespace-nowrap", cellBorder)}>
                    {team.runsScored}
                  </td>
                  <td className={cn("py-2.5 px-2 text-right whitespace-nowrap", cellBorder)}>
                    {team.runsAllowed}
                  </td>
                  <td
                    className={cn(
                      "py-2.5 px-2 text-right font-semibold whitespace-nowrap",
                      cellBorder,
                      team.runDifferential > 0
                        ? "text-[#34D399]"
                        : team.runDifferential < 0
                        ? "text-[#F87171]"
                        : "text-[#7F91BD]"
                    )}
                  >
                    {team.runDifferential > 0
                      ? `+${team.runDifferential}`
                      : team.runDifferential}
                  </td>
                  <td className={cn("py-2.5 px-2 text-center whitespace-nowrap", cellBorder)}>
                    {team.homeRecord}
                  </td>
                  <td className={cn("py-2.5 px-2 text-center whitespace-nowrap", cellBorder)}>
                    {team.awayRecord}
                  </td>
                  <td className={cn("py-2.5 px-2 text-center whitespace-nowrap", cellBorder)}>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded text-xs font-semibold",
                        getStreakBadgeClass(team.streak)
                      )}
                    >
                      {team.streak}
                    </span>
                  </td>
                  <td className={cn("py-2.5 px-2 text-center whitespace-nowrap", cellBorder)}>
                    {team.last10}
                  </td>
                  {showPythagorean && (
                    <>
                      <td
                        className={cn(
                          "py-2.5 px-2 text-right text-[#5A98D4] font-semibold whitespace-nowrap",
                          cellBorder
                        )}
                      >
                        {team.pythagoreanPct.toFixed(3).replace(/^0+/, "")}
                      </td>
                      <td
                        className={cn(
                          "py-2.5 px-2 text-center text-[#9BAAD0] whitespace-nowrap",
                          cellBorder
                        )}
                      >
                        {team.expectedWins}-{team.expectedLosses}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Leyenda compacta de cortes de clasificación (solo Ronda Regular) */}
      {!isPostseasonPhase && (
        <div className="px-4 py-2.5 bg-[#0B1224] border-t border-white/[0.06] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#7F91BD]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-4 border-t-2 border-[#FDB827]/70"
              aria-hidden="true"
            />
            <span>Corte Round Robin directo (1°–4°)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-4 border-t border-dashed border-white/[0.35]"
              aria-hidden="true"
            />
            <span>Zona Comodín (5°–6°)</span>
          </span>
        </div>
      )}
    </div>
  );
}
