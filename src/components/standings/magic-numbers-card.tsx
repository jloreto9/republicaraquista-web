"use client";

import { useState } from "react";
import Image from "next/image";
import {
  MagicNumbersReport,
  MilestoneKey,
  MilestoneMagicInfo,
  TeamMagicNumbers,
} from "@/types/magic-numbers";
import { cn } from "@/lib/utils";
import {
  Target,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Calendar,
  Flag,
  ShieldCheck,
  Info,
  Swords,
  GitCompareArrows,
  TrendingUp,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface MagicNumbersCardProps {
  report: MagicNumbersReport;
}

const MILESTONE_ORDER: MilestoneKey[] = [
  "firstPlace",
  "top4",
  "top5",
  "top6",
];

const MILESTONE_TAG_LABELS: Record<MilestoneKey, string> = {
  firstPlace: "1°",
  top4: "Top 4",
  top5: "Top 5",
  top6: "Top 6",
};

function getCompactCellClass(
  info: MilestoneMagicInfo,
  isCaracas: boolean
): string {
  if (info.status === "clinched") {
    return "text-emerald-400 font-bold";
  }
  if (info.status === "eliminated") {
    return "text-rose-400/70";
  }
  if (isCaracas || info.selfControlled) {
    return "text-[#FDB827] font-bold";
  }
  return "text-slate-200 font-semibold";
}

function formatMilestoneCell(info: MilestoneMagicInfo): string {
  if (info.status === "clinched") return "✓";
  if (info.status === "eliminated") return "✗";
  return info.magicNumber !== null ? String(info.magicNumber) : "—";
}

function formatEliminationCell(top6: MilestoneMagicInfo): string {
  if (top6.status === "clinched") return "✓";
  if (top6.status === "eliminated") return "✗";
  return top6.eliminationNumber !== null ? `E${top6.eliminationNumber}` : "—";
}

function formatProbableDateDisplay(
  info: MilestoneMagicInfo,
  isSeasonCompleted: boolean
): { text: string; muted: boolean; isImprobable: boolean } {
  if (info.status === "clinched") {
    return { text: "Asegurado", muted: false, isImprobable: false };
  }
  if (info.status === "eliminated" || isSeasonCompleted) {
    return { text: "—", muted: true, isImprobable: false };
  }
  if (info.probableDateLabel) {
    return { text: info.probableDateLabel, muted: false, isImprobable: false };
  }
  return { text: "Improbable", muted: true, isImprobable: true };
}

function formatScenarioProb(prob: number, guaranteed: boolean): {
  text: string;
  tone: "guaranteed" | "high" | "mid" | "zero";
} {
  if (guaranteed) {
    return { text: "✓ 100%", tone: "guaranteed" };
  }
  const rounded = Math.round(prob * 100);
  if (prob <= 0) {
    return { text: "0%", tone: "zero" };
  }
  if (rounded === 0) {
    return { text: "<1%", tone: "mid" };
  }
  if (rounded >= 75) {
    return { text: `${rounded}%`, tone: "high" };
  }
  return { text: `${rounded}%`, tone: "mid" };
}

function formatTodayDateLabel(asOfDate: string): string {
  const parts = asOfDate.split("-");
  if (parts.length !== 3) return asOfDate;
  const months = [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic",
  ];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(monthIdx) || isNaN(day) || !months[monthIdx]) return asOfDate;
  return `${day} ${months[monthIdx]}`;
}

export function MagicNumbersCard({ report }: MagicNumbersCardProps) {
  const defaultTeamId =
    report.byTeamId[695]?.teamId ?? report.teams[0]?.teamId ?? 695;
  const [selectedTeamId, setSelectedTeamId] = useState<number>(defaultTeamId);
  const [showAllMatchups, setShowAllMatchups] = useState<boolean>(false);
  const [activeMobileMilestone, setActiveMobileMilestone] =
    useState<MilestoneKey>("top4");
  const [showScenariosMobile, setShowScenariosMobile] =
    useState<boolean>(false);
  const [showMatchupsMobile, setShowMatchupsMobile] = useState<boolean>(false);
  const [showComparisonMobile, setShowComparisonMobile] =
    useState<boolean>(false);

  if (!report.teams || report.teams.length === 0) {
    return (
      <div className="p-8 text-center rounded-xl bg-[#0D152B] border border-[#1E2B4D] text-slate-400 text-xs">
        No hay datos disponibles para calcular los números mágicos.
      </div>
    );
  }

  const selectedTeam: TeamMagicNumbers =
    report.byTeamId[selectedTeamId] ??
    report.teams.find((t) => t.teamId === selectedTeamId) ??
    report.teams[0];

  const handleSelectTeam = (teamId: number) => {
    setSelectedTeamId(teamId);
    setShowAllMatchups(false);
  };

  const todayLabel = formatTodayDateLabel(report.asOfDate);
  const visibleMatchups = showAllMatchups
    ? selectedTeam.directMatchups
    : selectedTeam.directMatchups.slice(0, 6);
  const stickyTop4Date = formatProbableDateDisplay(
    selectedTeam.milestones.top4,
    report.isSeasonCompleted
  );

  return (
    <div className="space-y-6">
      {/* Resumen Sticky Móvil (< md) */}
      <div
        aria-label="Resumen rápido del equipo seleccionado"
        className="md:hidden sticky top-14 z-20 rounded-xl bg-[#070B19]/95 backdrop-blur border border-[#1E2B4D] px-3 py-2.5 shadow-lg"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 relative shrink-0">
              <Image
                src={selectedTeam.logoUrl}
                alt={selectedTeam.teamName}
                width={24}
                height={24}
                className="object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100 leading-tight">
                <span>{selectedTeam.teamAbbr}</span>
                <span className="font-mono text-[#FDB827]">
                  {selectedTeam.currentRank}°
                </span>
                <span className="font-mono text-slate-300 font-semibold">
                  {selectedTeam.wins}-{selectedTeam.losses}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {report.isSeasonCompleted
                  ? "Temporada finalizada"
                  : `Fecha probable Top 4: ${stickyTop4Date.text}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-right">
            <div>
              <span className="block text-[9px] text-slate-400 uppercase">
                M# Top 4
              </span>
              <span
                className={cn(
                  "text-xs font-bold",
                  getCompactCellClass(
                    selectedTeam.milestones.top4,
                    selectedTeam.teamId === 695
                  )
                )}
              >
                {formatMilestoneCell(selectedTeam.milestones.top4)}
              </span>
            </div>
            <div>
              <span className="block text-[9px] text-slate-400 uppercase">
                E# Top 6
              </span>
              <span className="text-xs font-bold text-amber-400">
                {formatEliminationCell(selectedTeam.milestones.top6)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Banner Escenario de Hoy (solo si hay alertas activas hoy) */}
      {report.todayScenarios.length > 0 && (
        <section
          aria-label="Escenario de hoy"
          className="rounded-xl bg-[#0D152B] border border-[#FDB827]/40 overflow-hidden shadow-lg"
        >
          <div className="px-4 py-3 border-b border-[#1E2B4D] bg-[#131E3D]/70 flex items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <Flag className="w-4 h-4 text-[#FDB827] shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-100">
                Escenario de Hoy
              </h3>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[#FDB827]">
              Jornada {todayLabel}
            </span>
          </div>

          <div className="divide-y divide-[#1E2B4D]/60">
            {report.todayScenarios.map((scenario, idx) => {
              const isClinch = scenario.type === "clinch";
              return (
                <div
                  key={`${scenario.teamId}-${scenario.milestoneKey}-${scenario.type}-${idx}`}
                  className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase",
                          isClinch
                            ? "bg-emerald-950/80 text-emerald-400 border border-emerald-700/40"
                            : "bg-rose-950/80 text-rose-400 border border-rose-700/40"
                        )}
                      >
                        {isClinch ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        <span>
                          {isClinch ? "Puede Asegurar Hoy" : "Riesgo de Eliminación"}
                        </span>
                      </span>
                      <span className="text-xs font-bold text-slate-100">
                        {scenario.teamName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        · {scenario.milestoneLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-prose">
                      {scenario.summary}
                    </p>
                    {scenario.conditions.length > 0 && (
                      <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-[11px] text-slate-400 font-mono">
                        {scenario.conditions.map((cond, cIdx) => (
                          <li key={cIdx} className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "w-1.5 h-1.5 rounded-full shrink-0",
                                isClinch ? "bg-emerald-400" : "bg-rose-400"
                              )}
                            />
                            <span>{cond}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Selector de Equipos + Resumen de Franquicia */}
      <section className="rounded-xl bg-[#0D152B] border border-[#1E2B4D] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Target className="w-4 h-4 text-[#FDB827] shrink-0" />
            <h2 className="text-xs sm:text-sm font-bold text-slate-100 uppercase tracking-wider">
              Ruta de Clasificación y Números Mágicos
            </h2>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-400">
            {report.isSeasonCompleted
              ? `Temporada Completada · ${report.totalSeasonGames} JJ`
              : `Corte ${todayLabel} · ${report.remainingLeagueGames} juegos por disputar`}
          </span>
        </div>

        {/* Selector de las 8 Franquicias */}
        <div
          role="tablist"
          aria-label="Seleccionar franquicia"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
        >
          {report.teams.map((team) => {
            const isSelected = team.teamId === selectedTeam.teamId;
            const isCaracas = team.teamId === 695;

            return (
              <button
                key={team.teamId}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectTeam(team.teamId)}
                className={cn(
                  "flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 border",
                  isSelected
                    ? "bg-[#FDB827] text-[#070B19] border-[#FDB827] shadow-[0_0_12px_rgba(253,184,39,0.25)]"
                    : isCaracas
                    ? "bg-[#002D62]/45 text-[#FDB827] border-[#FDB827]/40 hover:bg-[#002D62]/70"
                    : "bg-[#070B19]/70 text-slate-300 border-[#1E2B4D] hover:border-slate-600 hover:text-slate-100"
                )}
              >
                <div className="w-4 h-4 relative shrink-0">
                  <Image
                    src={team.logoUrl}
                    alt={team.teamName}
                    width={16}
                    height={16}
                    className="object-contain"
                  />
                </div>
                <span className="font-mono tabular-nums">{team.teamAbbr}</span>
              </button>
            );
          })}
        </div>

        {/* Cabecera Resumen del Equipo Seleccionado (separada por línea de ritmo, sin tarjetas anidadas) */}
        <div className="pt-4 border-t border-[#1E2B4D] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 relative shrink-0">
              <Image
                src={selectedTeam.logoUrl}
                alt={selectedTeam.teamName}
                width={40}
                height={40}
                className="object-contain"
              />
            </div>
            <div>
              <h3
                className={cn(
                  "text-base sm:text-lg font-bold tracking-tight",
                  selectedTeam.teamId === 695
                    ? "text-[#FDB827]"
                    : "text-slate-100"
                )}
              >
                {selectedTeam.teamName}
              </h3>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-400">
                <span className="text-slate-200 font-semibold">
                  {selectedTeam.currentRank}° Lugar
                </span>
                <span>·</span>
                <span className="text-slate-100 font-bold">
                  {selectedTeam.wins}-{selectedTeam.losses}
                </span>
                <span>·</span>
                <span>{selectedTeam.gamesPlayed} JJ</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-4 sm:gap-6 text-xs font-mono tabular-nums">
            <div>
              <div className="text-[10px] font-sans uppercase tracking-wider text-slate-400">
                Juegos Restantes
              </div>
              <div className="text-sm font-bold text-slate-100 mt-0.5">
                {selectedTeam.gamesRemaining}{" "}
                <span className="text-[11px] font-normal text-slate-400">
                  (Casa {selectedTeam.homeRemaining} / Visita{" "}
                  {selectedTeam.awayRemaining})
                </span>
              </div>
            </div>

            <div className="sm:pl-6 sm:border-l sm:border-[#1E2B4D]">
              <div className="text-[10px] font-sans uppercase tracking-wider text-slate-400">
                Rango Posible
              </div>
              <div className="text-sm font-bold text-[#FDB827] mt-0.5">
                {selectedTeam.bestPossibleRank}° –{" "}
                {selectedTeam.worstPossibleRank}°
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Tarjetas de Hitos de Clasificación (al nivel superior del grid, sin tarjetas dentro de tarjetas) */}
      <section aria-label="Hitos de clasificación" className="space-y-3">
        {/* Chips de hito solo en móvil (< md) */}
        <div
          role="tablist"
          aria-label="Seleccionar hito en móvil"
          className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none"
        >
          {MILESTONE_ORDER.map((mKey) => {
            const isActive = mKey === activeMobileMilestone;
            return (
              <button
                key={mKey}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveMobileMilestone(mKey)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0",
                  isActive
                    ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                    : "bg-[#0D152B] text-slate-300 border-[#1E2B4D]"
                )}
              >
                {MILESTONE_TAG_LABELS[mKey]}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MILESTONE_ORDER.map((key) => {
          const info = selectedTeam.milestones[key];
          const isClinched = info.status === "clinched";
          const isEliminated = info.status === "eliminated";
          const isAlive = info.status === "alive";
          const probDate = formatProbableDateDisplay(
            info,
            report.isSeasonCompleted
          );

          return (
            <div
              key={key}
              className={cn(
                "rounded-xl bg-[#0D152B] border p-4 sm:p-5 flex-col justify-between space-y-4 transition-colors",
                key === activeMobileMilestone ? "flex" : "hidden md:flex",
                isClinched
                  ? "border-emerald-500/35"
                  : isEliminated
                  ? "border-rose-500/25 opacity-90"
                  : key === "top4"
                  ? "border-[#FDB827]/40"
                  : "border-[#1E2B4D]"
              )}
            >
              {/* Cabecera del Hito */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-100">
                    {info.label}
                  </h4>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[11px] font-mono font-semibold",
                      isClinched
                        ? "text-emerald-400"
                        : isEliminated
                        ? "text-rose-400"
                        : "text-[#FDB827]"
                    )}
                  >
                    {isClinched ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Asegurado</span>
                      </>
                    ) : isEliminated ? (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Eliminado</span>
                      </>
                    ) : (
                      <>
                        <Target className="w-3.5 h-3.5" />
                        <span>En Carrera</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Número Mágico, Requisito por Calendario y Eliminación */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      {isClinched ? (
                        <div>
                          <span className="text-2xl font-bold font-mono text-emerald-400">
                            ✓ Asegurado
                          </span>
                          {info.scheduleClinched && (
                            <span className="block text-[11px] font-mono text-emerald-300/90 mt-0.5">
                              Asegurado por calendario
                            </span>
                          )}
                        </div>
                      ) : isEliminated ? (
                        <span className="text-2xl font-bold font-mono text-rose-400">
                          ✗ Eliminado
                        </span>
                      ) : (
                        <>
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-[11px] font-mono uppercase text-slate-400">
                              M#
                            </span>
                            <span className="text-3xl font-bold font-mono tabular-nums text-[#FDB827]">
                              {info.magicNumber}
                            </span>
                          </div>
                          {info.h2hAdjustedMagicNumber !== null &&
                            info.h2h?.ownsTiebreaker && (
                              <span
                                title={`Con la serie particular asegurada, ${info.h2hAdjustedMagicNumber} combinaciones bastan`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-700/40 text-[10px] font-mono font-bold text-emerald-400"
                              >
                                <ShieldCheck className="w-3 h-3" />
                                <span>-1 en empate directo</span>
                              </span>
                            )}
                        </>
                      )}
                    </div>

                    {isAlive && info.eliminationNumber !== null && (
                      <div
                        className="text-xs font-mono tabular-nums text-slate-300"
                        title={
                          info.classicEliminationNumber !== null &&
                          info.eliminationNumber < info.classicEliminationNumber
                            ? `Por calendario: E#${info.eliminationNumber} (clásico: E#${info.classicEliminationNumber})`
                            : undefined
                        }
                      >
                        <span className="text-slate-400">E#: </span>
                        <span className="font-bold text-amber-400">
                          {info.eliminationNumber}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Comparativa contra cálculo clásico por pares cuando el calendario recorta el M# */}
                  {isAlive &&
                    info.scheduleSavings > 0 &&
                    info.classicMagicNumber !== null && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
                        <span
                          title={`El cálculo clásico sin cruces es ${info.classicMagicNumber}; los duelos directos y choques entre rivales reducen en ${info.scheduleSavings} el requisito real`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-950/70 border border-sky-700/40 text-sky-300 font-semibold"
                        >
                          <span>
                            Clásico: {info.classicMagicNumber} (-
                            {info.scheduleSavings} por calendario)
                          </span>
                        </span>
                      </div>
                    )}
                </div>

                {/* Rival Clave + Serie Particular H2H */}
                {info.keyRival && (
                  <div className="text-xs text-slate-300 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <span className="text-slate-400">Rival clave: </span>
                        <span className="font-semibold text-slate-100">
                          {info.keyRival.teamName}
                        </span>{" "}
                        <span className="font-mono tabular-nums text-slate-400">
                          ({info.keyRival.wins}-{info.keyRival.losses}, máx.{" "}
                          {info.keyRival.maxWins}G)
                        </span>
                      </span>
                    </div>

                    {info.h2h && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-400">
                        <span>
                          Serie {info.h2h.wins}-{info.h2h.losses}
                          {info.h2h.remaining > 0
                            ? ` (${info.h2h.remaining} rest.)`
                            : ""}
                        </span>
                        {info.directGamesVsKeyRival > 0 && (
                          <span className="text-sky-400">
                            · {info.directGamesVsKeyRival}{" "}
                            {info.directGamesVsKeyRival === 1
                              ? "duelo directo pendiente"
                              : "duelos directos pendientes"}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Fechas y Ruta Mínima */}
              <div className="pt-3 border-t border-[#1E2B4D]/70 space-y-2.5">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>Fecha Probable</span>
                    </div>
                    <div
                      className={cn(
                        "font-mono tabular-nums font-bold mt-0.5",
                        isClinched
                          ? "text-emerald-400"
                          : probDate.isImprobable
                          ? "text-amber-400/90"
                          : probDate.muted
                          ? "text-slate-500"
                          : "text-slate-100"
                      )}
                    >
                      {probDate.text}
                      {isAlive &&
                        info.probableWindowLabel &&
                        info.probableDateLabel && (
                          <span className="block text-[10px] font-normal text-slate-400">
                            Ventana: {info.probableWindowLabel}
                          </span>
                        )}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Más Temprana
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-slate-200 mt-0.5">
                      {info.earliestPossibleLabel ?? "—"}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed max-w-prose">
                  {info.minPathText}
                </p>
              </div>
            </div>
          );
        })}
        </div>
      </section>

      {/* NUEVA SECCIÓN 1: Escenarios de Cierre — Posibles Resultados de Rivales */}
      {!report.isSeasonCompleted && selectedTeam.finishScenarios.length > 0 && (
        <section
          aria-label="Escenarios de cierre"
          className="rounded-xl bg-[#0D152B] border border-[#1E2B4D] overflow-hidden shadow-lg"
        >
          <div className="p-3.5 sm:p-4 border-b border-[#1E2B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
              <div className="flex items-center space-x-2 min-w-0">
                <TrendingUp className="w-4 h-4 text-[#FDB827] shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold text-slate-100 uppercase tracking-wider truncate">
                  Escenarios de Cierre
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowScenariosMobile((v) => !v)}
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#1E2B4D] text-[11px] font-medium text-slate-200 shrink-0"
              >
                <span>{showScenariosMobile ? "Ocultar" : "Ver"}</span>
                {showScenariosMobile ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-slate-400">
              {selectedTeam.teamName} · {selectedTeam.gamesRemaining} juegos
              restantes
            </span>
          </div>

          <div
            className={cn(
              "overflow-x-auto",
              showScenariosMobile ? "block" : "hidden md:block"
            )}
          >
            <table className="w-full text-left text-xs min-w-[500px]">
              <thead>
                <tr className="bg-[#070B19]/70 text-slate-400 font-mono border-b border-[#1E2B4D] text-[11px]">
                  <th className="py-2.5 px-3 sm:px-4 font-semibold">CIERRE</th>
                  <th className="py-2.5 px-2.5 sm:px-3 font-semibold text-center">
                    RÉCORD FINAL
                  </th>
                  <th className="py-2.5 px-2.5 sm:px-3 font-semibold text-center">
                    1° LUGAR
                  </th>
                  <th className="py-2.5 px-2.5 sm:px-3 font-semibold text-center text-[#FDB827]">
                    TOP 4 DIRECTO
                  </th>
                  <th className="py-2.5 px-3 sm:px-4 font-semibold text-center">
                    TOP 6+
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2B4D]/50 font-mono tabular-nums">
                {selectedTeam.finishScenarios.map((sc) => {
                  const first = formatScenarioProb(
                    sc.firstPlaceProb,
                    sc.guaranteedFirst
                  );
                  const top4 = formatScenarioProb(
                    sc.top4Prob,
                    sc.guaranteedTop4
                  );
                  const top6 = formatScenarioProb(
                    sc.top6Prob,
                    sc.guaranteedTop6
                  );

                  return (
                    <tr
                      key={sc.label}
                      className="hover:bg-[#131E3D]/40 transition-colors"
                    >
                      <td className="py-2.5 px-3 sm:px-4 font-semibold text-slate-100">
                        {sc.label}
                      </td>
                      <td className="py-2.5 px-2.5 sm:px-3 text-center text-slate-300">
                        {sc.projectedFinalRecord}
                      </td>
                      <td className="py-2.5 px-2.5 sm:px-3 text-center">
                        <span
                          className={cn(
                            "inline-block px-2 py-0.5 rounded text-[11px] font-semibold",
                            first.tone === "guaranteed"
                              ? "bg-emerald-950/75 text-emerald-400 border border-emerald-700/40 font-bold"
                              : first.tone === "high"
                              ? "text-[#FDB827] font-bold"
                              : first.tone === "zero"
                              ? "text-slate-500"
                              : "text-slate-300"
                          )}
                        >
                          {first.text}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 sm:px-3 text-center">
                        <span
                          className={cn(
                            "inline-block px-2 py-0.5 rounded text-[11px] font-semibold",
                            top4.tone === "guaranteed"
                              ? "bg-emerald-950/75 text-emerald-400 border border-emerald-700/40 font-bold"
                              : top4.tone === "high"
                              ? "text-[#FDB827] font-bold"
                              : top4.tone === "zero"
                              ? "text-slate-500"
                              : "text-slate-200"
                          )}
                        >
                          {top4.text}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 sm:px-4 text-center">
                        <span
                          className={cn(
                            "inline-block px-2 py-0.5 rounded text-[11px] font-semibold",
                            top6.tone === "guaranteed"
                              ? "bg-emerald-950/75 text-emerald-400 border border-emerald-700/40 font-bold"
                              : top6.tone === "high"
                              ? "text-emerald-300 font-bold"
                              : top6.tone === "zero"
                              ? "text-slate-500"
                              : "text-slate-200"
                          )}
                        >
                          {top6.text}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div
            className={cn(
              "px-3.5 sm:px-4 py-2.5 bg-[#070B19]/70 border-t border-[#1E2B4D] text-[11px] text-slate-400",
              showScenariosMobile ? "block" : "hidden md:block"
            )}
          >
            Los porcentajes ya incluyen el efecto de todos los duelos directos y
            choques entre rivales en el calendario restante.
          </div>
        </section>
      )}

      {/* NUEVA SECCIÓN 2: Duelos Directos y Choques Entre Rivales */}
      {!report.isSeasonCompleted &&
        (selectedTeam.directMatchups.length > 0 ||
          selectedTeam.rivalClashes.upcomingClashes.length > 0) && (
          <section
            aria-label="Duelos directos y choques entre rivales"
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h3 className="text-xs sm:text-sm font-bold text-slate-200 uppercase tracking-wider">
                Duelos Directos y Choques Entre Rivales
              </h3>
              <button
                type="button"
                onClick={() => setShowMatchupsMobile((v) => !v)}
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0D152B] border border-[#1E2B4D] text-[11px] font-medium text-slate-200 shrink-0"
              >
                <span>{showMatchupsMobile ? "Ocultar" : "Ver cruces"}</span>
                {showMatchupsMobile ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <div
              className={cn(
                "grid-cols-1 lg:grid-cols-2 gap-4",
                showMatchupsMobile ? "grid" : "hidden md:grid"
              )}
            >
              {/* Panel Izquierdo — Duelos Directos del Equipo Seleccionado */}
              <div className="rounded-xl bg-[#0D152B] border border-[#1E2B4D] overflow-hidden flex flex-col">
                <div className="p-3.5 sm:px-4 border-b border-[#1E2B4D] flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 min-w-0">
                    <Swords className="w-4 h-4 text-[#FDB827] shrink-0" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100 truncate">
                      Duelos Directos de {selectedTeam.teamAbbr} (Impacto -2 en
                      M#)
                    </h4>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#131E3D] border border-[#1E2B4D] text-[10px] font-mono tabular-nums font-bold text-[#FDB827] shrink-0">
                    {selectedTeam.directMatchups.length}{" "}
                    {selectedTeam.directMatchups.length === 1
                      ? "duelo"
                      : "duelos"}
                  </span>
                </div>

                {selectedTeam.directMatchups.length === 0 ? (
                  <div className="p-5 text-xs text-slate-400">
                    Sin duelos directos pendientes ante contendientes en este
                    tramo.
                  </div>
                ) : (
                  <>
                    <div className="divide-y divide-[#1E2B4D]/60 flex-1">
                      {visibleMatchups.map((g, idx) => (
                        <div
                          key={`${g.date}-${g.opponentId}-${idx}`}
                          className="p-3 sm:px-4 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center space-x-2.5 min-w-0">
                              <span className="text-[11px] font-mono tabular-nums text-slate-400 w-12 shrink-0">
                                {g.dateLabel}
                              </span>
                              <span className="text-[10px] font-mono uppercase text-slate-400 shrink-0">
                                {g.isHome ? "vs" : "@"}
                              </span>
                              <div className="w-5 h-5 relative shrink-0">
                                <Image
                                  src={g.opponentLogoUrl}
                                  alt={g.opponentName}
                                  width={20}
                                  height={20}
                                  className="object-contain"
                                />
                              </div>
                              <span className="text-xs font-bold text-slate-100 truncate">
                                {g.opponentAbbr}{" "}
                                <span className="font-mono tabular-nums font-normal text-slate-400">
                                  ({g.opponentRecord})
                                </span>
                              </span>
                            </div>

                            <span className="text-[11px] font-mono tabular-nums text-slate-300 shrink-0">
                              H2H {g.h2hSummary}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pl-14">
                            <span className="text-[11px] text-sky-300">
                              {g.swingNote}
                            </span>
                            {g.impactMilestones.length > 0 && (
                              <div className="flex items-center gap-1">
                                {g.impactMilestones.map((mk) => (
                                  <span
                                    key={mk}
                                    className="px-1.5 py-0.2 rounded bg-[#131E3D] border border-[#1E2B4D] text-[10px] font-mono text-slate-300"
                                  >
                                    {MILESTONE_TAG_LABELS[mk]}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {selectedTeam.directMatchups.length > 6 && (
                      <div className="p-2.5 border-t border-[#1E2B4D] bg-[#070B19]/50 text-center">
                        <button
                          type="button"
                          onClick={() => setShowAllMatchups((prev) => !prev)}
                          className="text-[11px] font-mono font-semibold text-[#FDB827] hover:text-[#FDB827]/80 transition-colors"
                        >
                          {showAllMatchups
                            ? "Ver menos"
                            : `Ver todos (${selectedTeam.directMatchups.length})`}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Panel Derecho — Choques Clave Entre Rivales */}
              <div className="rounded-xl bg-[#0D152B] border border-[#1E2B4D] overflow-hidden flex flex-col">
                <div className="p-3.5 sm:px-4 border-b border-[#1E2B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <div className="flex items-center space-x-2 min-w-0">
                    <GitCompareArrows className="w-4 h-4 text-sky-400 shrink-0" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100 truncate">
                      Choques Clave Entre Rivales (Derrotas Garantizadas)
                    </h4>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                    {selectedTeam.rivalClashes.totalMutualGames} choques
                    directos
                  </span>
                </div>

                {selectedTeam.rivalClashes.contenderAbbrs.length > 0 && (
                  <div className="px-3.5 sm:px-4 py-2 bg-[#070B19]/60 border-b border-[#1E2B4D] text-[11px] font-mono text-slate-400">
                    Contendientes monitoreados:{" "}
                    <span className="text-slate-200 font-semibold">
                      {selectedTeam.rivalClashes.contenderAbbrs.join(", ")}
                    </span>
                  </div>
                )}

                {selectedTeam.rivalClashes.upcomingClashes.length === 0 ? (
                  <div className="p-5 text-xs text-slate-400">
                    Sin choques directos pendientes entre rivales clave.
                  </div>
                ) : (
                  <div className="divide-y divide-[#1E2B4D]/60 flex-1">
                    {selectedTeam.rivalClashes.upcomingClashes.map(
                      (clash, idx) => (
                        <div
                          key={`${clash.date}-${clash.awayTeamId}-${clash.homeTeamId}-${idx}`}
                          className="p-3 sm:px-4 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center space-x-2.5 min-w-0">
                              <span className="text-[11px] font-mono tabular-nums text-slate-400 w-12 shrink-0">
                                {clash.dateLabel}
                              </span>
                              <span className="font-mono tabular-nums font-bold text-slate-100 truncate">
                                <span
                                  className={
                                    clash.preferredLoserAbbr === clash.awayAbbr
                                      ? "text-amber-300"
                                      : "text-slate-100"
                                  }
                                >
                                  {clash.awayAbbr}
                                </span>{" "}
                                <span className="text-[10px] font-normal text-slate-400">
                                  ({clash.awayRecord})
                                </span>{" "}
                                <span className="text-slate-500 font-normal">
                                  @
                                </span>{" "}
                                <span
                                  className={
                                    clash.preferredLoserAbbr === clash.homeAbbr
                                      ? "text-amber-300"
                                      : "text-slate-100"
                                  }
                                >
                                  {clash.homeAbbr}
                                </span>{" "}
                                <span className="text-[10px] font-normal text-slate-400">
                                  ({clash.homeRecord})
                                </span>
                              </span>
                            </div>
                          </div>

                          <div className="pl-14 text-[11px] text-emerald-300/90">
                            {clash.benefitNote}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

      {/* Tabla Comparativa de las 8 Franquicias */}
      <section className="rounded-xl bg-[#0D152B] border border-[#1E2B4D] overflow-hidden shadow-xl">
        <div className="p-3.5 sm:p-4 border-b border-[#1E2B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
            <h3 className="text-xs sm:text-sm font-bold text-slate-200 uppercase tracking-wider">
              Comparativa de Números Mágicos — 8 Franquicias
            </h3>
            <button
              type="button"
              onClick={() => setShowComparisonMobile((v) => !v)}
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#1E2B4D] text-[11px] font-medium text-slate-200 shrink-0"
            >
              <span>
                {showComparisonMobile ? "Ocultar tabla" : "Ver tabla completa"}
              </span>
              {showComparisonMobile ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <span className="hidden sm:inline text-[11px] font-mono text-slate-400">
            Toca cualquier fila para inspeccionar su ruta
          </span>
        </div>

        {/* Vista Desktop (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead>
              <tr className="bg-[#070B19]/70 text-slate-400 font-mono border-b border-[#1E2B4D] text-[11px]">
                <th className="py-3 px-3 font-semibold text-center w-12">POS</th>
                <th className="py-3 px-3 font-semibold">EQUIPO</th>
                <th className="py-3 px-2.5 font-semibold text-center">G-P</th>
                <th className="py-3 px-2.5 font-semibold text-center">REST</th>
                <th className="py-3 px-2.5 font-semibold text-center">RANGO</th>
                <th className="py-3 px-2.5 font-semibold text-center">1°</th>
                <th className="py-3 px-2.5 font-semibold text-center text-[#FDB827]">
                  TOP 4
                </th>
                <th className="py-3 px-2.5 font-semibold text-center">TOP 5</th>
                <th className="py-3 px-2.5 font-semibold text-center">TOP 6</th>
                <th className="py-3 px-2.5 font-semibold text-center">
                  E# (TOP 6)
                </th>
                <th className="py-3 px-3 font-semibold text-right">
                  FECHA PROB. TOP 4
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2B4D]/50 font-mono tabular-nums">
              {report.teams.map((team) => {
                const isCaracas = team.teamId === 695;
                const isSelected = team.teamId === selectedTeam.teamId;
                const probTop4 = formatProbableDateDisplay(
                  team.milestones.top4,
                  report.isSeasonCompleted
                );

                return (
                  <tr
                    key={team.teamId}
                    onClick={() => handleSelectTeam(team.teamId)}
                    className={cn(
                      "cursor-pointer transition-colors",
                      isSelected
                        ? "bg-[#131E3D] text-slate-100"
                        : isCaracas
                        ? "bg-[#002D62]/30 hover:bg-[#002D62]/45 text-slate-100"
                        : "hover:bg-[#131E3D]/50 text-slate-300",
                      team.currentRank === 4 ? "border-b-2 border-[#FDB827]/35" : ""
                    )}
                  >
                    <td className="py-3 px-3 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center justify-center w-5 h-5 rounded text-[11px] font-bold",
                          isSelected
                            ? "bg-[#FDB827] text-[#070B19]"
                            : team.currentRank <= 4
                            ? "bg-[#1E2B4D] text-[#FDB827]"
                            : "text-slate-400"
                        )}
                      >
                        {team.currentRank}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-sans font-semibold">
                      <div className="flex items-center space-x-2.5">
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
                          className={
                            isCaracas ? "text-[#FDB827]" : "text-slate-100"
                          }
                        >
                          {team.teamName}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-2.5 text-center font-bold text-slate-100">
                      {team.wins}-{team.losses}
                    </td>
                    <td className="py-3 px-2.5 text-center text-slate-300">
                      {team.gamesRemaining}
                    </td>
                    <td className="py-3 px-2.5 text-center text-slate-400">
                      {team.bestPossibleRank}°–{team.worstPossibleRank}°
                    </td>
                    {MILESTONE_ORDER.map((mKey) => {
                      const m = team.milestones[mKey];
                      const cellTooltipParts: string[] = [];
                      if (
                        m.status === "alive" &&
                        m.scheduleSavings > 0 &&
                        m.classicMagicNumber !== null
                      ) {
                        cellTooltipParts.push(
                          `Clásico: ${m.classicMagicNumber} (-${m.scheduleSavings} por calendario)`
                        );
                      }
                      if (m.h2hAdjustedMagicNumber !== null) {
                        cellTooltipParts.push(
                          `Con desempate H2H: ${m.h2hAdjustedMagicNumber}`
                        );
                      }

                      return (
                        <td
                          key={mKey}
                          className={cn(
                            "py-3 px-2.5 text-center",
                            getCompactCellClass(m, isCaracas)
                          )}
                          title={
                            cellTooltipParts.length > 0
                              ? cellTooltipParts.join(" · ")
                              : undefined
                          }
                        >
                          {formatMilestoneCell(m)}
                        </td>
                      );
                    })}
                    <td className="py-3 px-2.5 text-center text-amber-400 font-semibold">
                      {formatEliminationCell(team.milestones.top6)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span
                        className={cn(
                          "font-semibold",
                          team.milestones.top4.status === "clinched"
                            ? "text-emerald-400"
                            : probTop4.isImprobable
                            ? "text-amber-400/90"
                            : probTop4.muted
                            ? "text-slate-500"
                            : "text-slate-200"
                        )}
                      >
                        {probTop4.text}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Vista Móvil (< md) sin desborde en 390px */}
        <div
          className={cn(
            "divide-y divide-[#1E2B4D]/60 md:hidden",
            showComparisonMobile ? "block" : "hidden"
          )}
        >
          {report.teams.map((team) => {
            const isCaracas = team.teamId === 695;
            const isSelected = team.teamId === selectedTeam.teamId;
            const probTop4 = formatProbableDateDisplay(
              team.milestones.top4,
              report.isSeasonCompleted
            );

            return (
              <button
                key={team.teamId}
                type="button"
                onClick={() => handleSelectTeam(team.teamId)}
                className={cn(
                  "w-full text-left p-3 space-y-2 transition-colors",
                  isSelected
                    ? "bg-[#131E3D]"
                    : isCaracas
                    ? "bg-[#002D62]/30"
                    : "hover:bg-[#131E3D]/40"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span
                      className={cn(
                        "inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-mono font-bold shrink-0",
                        isSelected
                          ? "bg-[#FDB827] text-[#070B19]"
                          : "bg-[#1E2B4D] text-slate-200"
                      )}
                    >
                      {team.currentRank}
                    </span>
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
                        "text-xs font-semibold truncate",
                        isCaracas ? "text-[#FDB827]" : "text-slate-100"
                      )}
                    >
                      {team.teamAbbr} · {team.wins}-{team.losses}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                    Rest: {team.gamesRemaining} · {team.bestPossibleRank}°–
                    {team.worstPossibleRank}°
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-1 text-center font-mono tabular-nums text-[11px] pt-1">
                  {MILESTONE_ORDER.map((mKey) => {
                    const m = team.milestones[mKey];
                    const shortHeader =
                      mKey === "firstPlace"
                        ? "1°"
                        : mKey === "top4"
                        ? "TOP 4"
                        : mKey === "top5"
                        ? "TOP 5"
                        : "TOP 6";

                    return (
                      <div key={mKey}>
                        <span
                          className={cn(
                            "block text-[9px]",
                            mKey === "top4" ? "text-[#FDB827]" : "text-slate-400"
                          )}
                        >
                          {shortHeader}
                        </span>
                        <span className={getCompactCellClass(m, isCaracas)}>
                          {formatMilestoneCell(m)}
                        </span>
                      </div>
                    );
                  })}
                  <div>
                    <span className="block text-[9px] text-slate-400">
                      E# 6°
                    </span>
                    <span className="text-amber-400 font-semibold">
                      {formatEliminationCell(team.milestones.top6)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-slate-400">
                      PROB 4°
                    </span>
                    <span
                      className={cn(
                        "text-[10px]",
                        team.milestones.top4.status === "clinched"
                          ? "text-emerald-400 font-bold"
                          : probTop4.isImprobable
                          ? "text-amber-400"
                          : "text-slate-300"
                      )}
                    >
                      {probTop4.text}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Leyenda al pie */}
        <div className="p-3.5 sm:px-4 bg-[#070B19]/70 border-t border-[#1E2B4D] flex flex-col gap-1.5 text-[11px] text-slate-400">
          <div className="flex items-start gap-2">
            <Info className="w-3.5 h-3.5 text-[#FDB827] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p>
                <strong className="text-slate-200 font-mono">
                  M# (por Calendario):
                </strong>{" "}
                Combinación real mínima de victorias propias y derrotas ajenas
                considerando los duelos directos y los choques pendientes entre
                rivales (calendario regular de {report.totalSeasonGames}{" "}
                juegos).
              </p>
              <p>
                <strong className="text-slate-200 font-mono">E#:</strong>{" "}
                Derrotas propias + victorias del rival límite que dejan al
                equipo sin opción matemática.{" "}
                <strong className="text-slate-200 font-mono">H2H:</strong>{" "}
                Tener la serie particular ganada reduce en 1 juego el requisito
                real en empate directo.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
