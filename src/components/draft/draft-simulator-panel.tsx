"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  Play,
  RotateCcw,
  SkipForward,
  Undo2,
} from "lucide-react";
import type {
  DraftCandidate,
  DraftControlMode,
  DraftPick,
  DraftSimulationResult,
  InteractiveDraftState,
  PlayInScenario,
  RoundRobinContext,
  SubstitutionTarget,
  TeamNeedProfile,
} from "@/types/draft";
import {
  DRAFT_ROUNDS,
  LEONES_TEAM_ID,
  applyInteractivePick,
  autoAdvanceToNextUserTurn,
  createInteractiveDraftState,
  undoInteractivePick,
} from "@/lib/draft-engine";
import { exportDraftCardPng } from "@/lib/draft-card-canvas";
import { getPlayerHeadshotUrl } from "@/lib/constants";

type SimulatorMode = "auto" | "interactive";
type PickerSort = "fit" | "netImpact";

interface DraftSimulatorPanelProps {
  context: RoundRobinContext;
  scenario: PlayInScenario;
  evaluatedCandidates: DraftCandidate[];
  initialTeamNeeds: TeamNeedProfile[];
  autoSimulation: DraftSimulationResult;
  substitutionTargets: SubstitutionTarget[];
}

function getRoundTitle(round: number): string {
  if (round === 1) return "Adición";
  return `Sustitución ${round - 1}`;
}

function PickAvatar({
  playerId,
  name,
  avatar,
}: {
  playerId: number | null;
  name: string;
  avatar: string | null;
}) {
  const [failed, setFailed] = useState(false);
  const src = avatar || (playerId ? getPlayerHeadshotUrl(playerId) : "");
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  if (failed || !src) {
    return (
      <div className="w-8 h-8 rounded-full bg-[#121D3A] border border-[#2A3D6B] flex items-center justify-center text-[11px] font-semibold text-[#9BAAD0] shrink-0">
        {initials || "—"}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className="w-8 h-8 rounded-full object-cover object-top bg-[#121D3A] border border-[#2A3D6B] shrink-0"
    />
  );
}

export function DraftSimulatorPanel({
  context,
  scenario,
  evaluatedCandidates,
  initialTeamNeeds,
  autoSimulation,
  substitutionTargets,
}: DraftSimulatorPanelProps) {
  const [mode, setMode] = useState<SimulatorMode>("auto");
  const [controlMode, setControlMode] = useState<DraftControlMode>("leones_only");
  const [pickerSort, setPickerSort] = useState<PickerSort>("netImpact");
  const [selectedOutgoingId, setSelectedOutgoingId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const [interactiveState, setInteractiveState] = useState<InteractiveDraftState>(() => {
    const base = createInteractiveDraftState(
      evaluatedCandidates,
      initialTeamNeeds,
      "leones_only"
    );
    return autoAdvanceToNextUserTurn(base, context, evaluatedCandidates);
  });

  // Reset interactive state safely when switching controlMode or pool changes drastically
  const handleStartInteractive = (nextControl: DraftControlMode = controlMode) => {
    const base = createInteractiveDraftState(
      evaluatedCandidates,
      initialTeamNeeds,
      nextControl
    );
    const ready =
      nextControl === "leones_only"
        ? autoAdvanceToNextUserTurn(base, context, evaluatedCandidates)
        : base;
    setControlMode(nextControl);
    setInteractiveState(ready);
    setMode("interactive");
  };

  const numTeams = context.roundRobinOrder.length || 5;
  const activePicks: DraftPick[] =
    mode === "auto" ? autoSimulation.picks : interactiveState.picks;

  const activeLeonesPicks = useMemo(
    () => activePicks.filter((p) => p.teamId === LEONES_TEAM_ID),
    [activePicks]
  );

  const currentSlotInfo = useMemo(() => {
    if (mode !== "interactive" || interactiveState.isComplete || numTeams === 0) {
      return null;
    }
    const round = Math.floor(interactiveState.currentPickIndex / numTeams) + 1;
    const slot = context.roundRobinOrder[interactiveState.currentPickIndex % numTeams];
    if (!slot) return null;
    return {
      round,
      roundType: round === 1 ? "addition" : "substitution",
      slot,
    };
  }, [mode, interactiveState, numTeams, context.roundRobinOrder]);

  const availableForCurrentTurn = useMemo(() => {
    if (!currentSlotInfo) return [];
    const remainingSet = new Set(interactiveState.remainingPlayerIds);
    const teamProfile = interactiveState.teamNeeds.find(
      (t) => t.teamId === currentSlotInfo.slot.teamId
    );

    return evaluatedCandidates
      .filter((c) => remainingSet.has(c.playerId) && c.availabilityStatus !== "excluded_manual")
      .sort((a, b) => {
        if (pickerSort === "fit" && teamProfile) {
          const scoreA = a.intrinsicValue * 0.78 + (teamProfile.needWeights[a.role] ?? 0.4) * 22;
          const scoreB = b.intrinsicValue * 0.78 + (teamProfile.needWeights[b.role] ?? 0.4) * 22;
          return scoreB - scoreA;
        }
        return b.netImpactScore - a.netImpactScore;
      })
      .slice(0, 12);
  }, [currentSlotInfo, interactiveState.remainingPlayerIds, interactiveState.teamNeeds, evaluatedCandidates, pickerSort]);

  const usedOutgoingIds = useMemo(() => {
    const ids = new Set<number>();
    for (const p of interactiveState.picks) {
      if (p.teamId === LEONES_TEAM_ID && p.replacedPlayerId !== null) {
        ids.add(p.replacedPlayerId);
      }
    }
    return ids;
  }, [interactiveState.picks]);

  const availableOutgoing = useMemo(
    () => substitutionTargets.filter((t) => !usedOutgoingIds.has(t.playerId)),
    [substitutionTargets, usedOutgoingIds]
  );

  const resolvedOutgoing = useMemo(() => {
    if (selectedOutgoingId !== null) {
      const found = availableOutgoing.find((t) => t.playerId === selectedOutgoingId);
      if (found) return found;
    }
    return availableOutgoing[0] ?? null;
  }, [availableOutgoing, selectedOutgoingId]);

  const handlePickCandidate = (candidate: DraftCandidate) => {
    if (!currentSlotInfo) return;
    const isSub = currentSlotInfo.roundType === "substitution";
    const isLeonesTurn = currentSlotInfo.slot.isLeones;
    const replaced = isSub && isLeonesTurn ? resolvedOutgoing : null;

    let next = applyInteractivePick(interactiveState, context, evaluatedCandidates, {
      playerId: candidate.playerId,
      replacedPlayerId: replaced?.playerId ?? null,
      replacedPlayerName: replaced?.name ?? null,
      rationale: isLeonesTurn
        ? candidate.topThreatReason && candidate.denialValue >= 55
          ? `${candidate.topThreatReason}.`
          : `Refuerza ${candidate.role} con encaje ${candidate.leonesFitScore.toFixed(0)}/100.`
        : `Selección de usuario para ${currentSlotInfo.slot.teamAbbr}.`,
    });

    if (controlMode === "leones_only" && !next.isComplete) {
      next = autoAdvanceToNextUserTurn(next, context, evaluatedCandidates);
    }
    setInteractiveState(next);
    setSelectedOutgoingId(null);
  };

  const handlePassTurn = () => {
    if (!currentSlotInfo) return;
    let next = applyInteractivePick(interactiveState, context, evaluatedCandidates, {
      playerId: null,
      passed: true,
      rationale: "Turno cedido (Pase).",
    });
    if (controlMode === "leones_only" && !next.isComplete) {
      next = autoAdvanceToNextUserTurn(next, context, evaluatedCandidates);
    }
    setInteractiveState(next);
  };

  const handleUndo = () => {
    if (interactiveState.picks.length === 0) return;
    const undone = undoInteractivePick(
      interactiveState,
      context,
      evaluatedCandidates,
      initialTeamNeeds
    );
    setInteractiveState(undone);
  };

  const handleExportPng = async () => {
    setExporting(true);
    try {
      const candidateMap = new Map(evaluatedCandidates.map((c) => [c.playerId, c]));
      const totalRuns =
        mode === "auto"
          ? autoSimulation.totalLeonesRuns16G
          : Math.round(
              activeLeonesPicks.reduce((acc, p) => {
                if (!p.playerId || p.passed) return acc;
                return acc + (candidateMap.get(p.playerId)?.projectedRuns16G ?? 0);
              }, 0) * 100
            ) / 100;

      const blockedCounts = new Map<string, number>();
      for (const p of activeLeonesPicks) {
        if (p.topThreatTeamAbbr && (p.denialValue ?? 0) >= 45) {
          blockedCounts.set(
            p.topThreatTeamAbbr,
            (blockedCounts.get(p.topThreatTeamAbbr) ?? 0) + 1
          );
        }
      }
      let topBlockedRival: string | null =
        mode === "auto" ? autoSimulation.topBlockedRival : null;
      if (mode === "interactive") {
        let maxC = 0;
        for (const [abbr, c] of blockedCounts.entries()) {
          if (c > maxC) {
            maxC = c;
            topBlockedRival = abbr;
          }
        }
      }

      await exportDraftCardPng({
        scenario,
        leonesPicks: activeLeonesPicks,
        totalLeonesRuns16G: totalRuns,
        topBlockedRival,
        season: context.season,
        draftSlot: context.leonesSlot,
      });
    } finally {
      setExporting(false);
    }
  };

  const pickByRoundAndTeam = useMemo(() => {
    const map = new Map<string, DraftPick>();
    for (const p of activePicks) {
      map.set(`${p.round}:${p.teamId}`, p);
    }
    return map;
  }, [activePicks]);

  return (
    <div className="space-y-5">
      {/* Controls bar */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("auto")}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
              mode === "auto"
                ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC]"
            }`}
          >
            Proyección Automática
          </button>
          <button
            type="button"
            onClick={() => handleStartInteractive(controlMode)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
              mode === "interactive"
                ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC]"
            }`}
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            Mock Draft Interactivo
          </button>

          {mode === "interactive" && (
            <div className="flex items-center gap-1 border-l border-[#1D2B4E] pl-2 ml-1">
              <button
                type="button"
                onClick={() => handleStartInteractive("leones_only")}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                  controlMode === "leones_only"
                    ? "bg-[#121D3A] text-[#FDB827] border-[#FDB827]/50"
                    : "bg-transparent text-[#9BAAD0] border-transparent hover:text-[#F4F7FC]"
                }`}
              >
                Solo Leones
              </button>
              <button
                type="button"
                onClick={() => handleStartInteractive("all_teams")}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                  controlMode === "all_teams"
                    ? "bg-[#121D3A] text-[#FDB827] border-[#FDB827]/50"
                    : "bg-transparent text-[#9BAAD0] border-transparent hover:text-[#F4F7FC]"
                }`}
              >
                Todos los clubes
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "interactive" && (
            <>
              <button
                type="button"
                onClick={handleUndo}
                disabled={interactiveState.picks.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-xs font-semibold text-[#F4F7FC] hover:border-[#FDB827]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                Deshacer
              </button>
              <button
                type="button"
                onClick={() => handleStartInteractive(controlMode)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-xs font-semibold text-[#F4F7FC] hover:border-[#FDB827]/50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reiniciar
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleExportPng}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] text-[#070B19] text-xs font-semibold disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {exporting ? "Generando PNG..." : "Descargar Tarjeta PNG"}
          </button>
        </div>
      </section>

      {/* Interactive picker for current turn */}
      {mode === "interactive" && currentSlotInfo && (
        <section className="rounded-lg bg-[#0D152B] border border-[#FDB827]/50 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FC]">
                Turno en curso: {currentSlotInfo.slot.teamName} ({currentSlotInfo.slot.draftSlot}.°) · Ronda {currentSlotInfo.round} ({getRoundTitle(currentSlotInfo.round)})
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                {currentSlotInfo.roundType === "addition"
                  ? "Selecciona un refuerzo adicional (no sustituye jugador del roster)."
                  : "Selecciona el refuerzo entrante y la pieza saliente."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={pickerSort}
                onChange={(e) => setPickerSort(e.target.value as PickerSort)}
                aria-label="Ordenar candidatos del turno"
                className="rounded-md bg-[#121D3A] border border-[#2A3D6B] px-2.5 py-1.5 text-xs text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
              >
                <option value="netImpact">Impacto Leones</option>
                <option value="fit">Encaje del equipo</option>
              </select>
              <button
                type="button"
                onClick={handlePassTurn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-xs font-semibold text-[#9BAAD0] hover:text-[#F4F7FC] hover:border-[#FDB827]/50 transition-colors cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                Pasar turno
              </button>
            </div>
          </div>

          {currentSlotInfo.roundType === "substitution" &&
            currentSlotInfo.slot.isLeones &&
            availableOutgoing.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 border-t border-[#1D2B4E] pt-3">
                <label
                  htmlFor="sim-outgoing-player"
                  className="text-xs font-semibold text-[#F87171] shrink-0"
                >
                  Importado que sale (§6.01):
                </label>
                <select
                  id="sim-outgoing-player"
                  value={resolvedOutgoing?.playerId ?? ""}
                  onChange={(e) => setSelectedOutgoingId(Number(e.target.value))}
                  className="rounded-md bg-[#121D3A] border border-[#2A3D6B] px-3 py-1.5 text-xs text-[#F4F7FC] focus:outline-none focus:border-[#FDB827] max-w-md"
                >
                  {availableOutgoing.map((t) => (
                    <option key={t.playerId} value={t.playerId}>
                      {t.name} ({t.role} · {t.statsSummary})
                    </option>
                  ))}
                </select>
              </div>
            )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {availableForCurrentTurn.map((c) => (
              <button
                key={c.playerId}
                type="button"
                onClick={() => handlePickCandidate(c)}
                className="text-left p-2.5 rounded-md bg-[#121D3A] border border-[#1D2B4E] hover:border-[#FDB827] transition-colors flex items-center gap-2.5 cursor-pointer"
              >
                <PickAvatar playerId={c.playerId} name={c.name} avatar={c.avatar} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#F4F7FC] truncate">
                    {c.name}
                  </div>
                  <div className="text-[11px] text-[#9BAAD0] flex items-center gap-1.5">
                    <span>{c.teamAbbr}</span>
                    <span>·</span>
                    <span className="font-semibold text-[#FDB827]">{c.role}</span>
                    <span className="tabular-nums font-mono ml-auto text-[#34D399]">
                      {c.netImpactScore.toFixed(0)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 4 Rondas × 5 Equipos Board */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F4F7FC]">
              Tablero del Draft (4 rondas × 5 clubes)
            </h2>
            <p className="text-xs text-[#9BAAD0]">
              Orden ascendente 1.° → 5.° en todas las rondas.
            </p>
          </div>
          {mode === "auto" && (
            <div className="flex items-center gap-4 text-xs">
              <span className="text-[#9BAAD0]">
                Impacto Leones:{" "}
                <strong
                  className={`tabular-nums font-mono ${
                    autoSimulation.totalLeonesRuns16G >= 0
                      ? "text-[#34D399]"
                      : "text-[#F87171]"
                  }`}
                >
                  {autoSimulation.totalLeonesRuns16G >= 0 ? "+" : ""}
                  {autoSimulation.totalLeonesRuns16G.toFixed(1)} car. (16J)
                </strong>
              </span>
              {autoSimulation.topBlockedRival && (
                <span className="text-[#9BAAD0]">
                  Rival bloqueado:{" "}
                  <strong className="text-[#FDB827]">
                    {autoSimulation.topBlockedRival}
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse">
            <thead>
              <tr className="border-b border-[#1D2B4E] bg-[#121D3A]/60">
                <th className="py-3 px-3 text-left text-xs font-semibold text-[#9BAAD0] w-32">
                  Ronda
                </th>
                {context.roundRobinOrder.map((slot) => (
                  <th
                    key={slot.teamId}
                    className={`py-3 px-3 text-left border-l border-[#1D2B4E] ${
                      slot.isLeones
                        ? "bg-[#FDB827]/[0.08] border-t-2 border-t-[#FDB827]"
                        : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {slot.logoUrl && (
                        <img
                          src={slot.logoUrl}
                          alt={slot.teamAbbr}
                          className="w-5 h-5 object-contain shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#F4F7FC] truncate">
                          {slot.draftSlot}.° {slot.teamAbbr}
                        </div>
                        <div className="text-[11px] text-[#7082AD] tabular-nums font-mono">
                          {slot.wins}-{slot.losses}
                        </div>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2B4E]">
              {Array.from({ length: DRAFT_ROUNDS }, (_, i) => i + 1).map((round) => (
                <tr key={round}>
                  <td className="py-3 px-3 align-top bg-[#121D3A]/35">
                    <div className="text-xs font-semibold text-[#F4F7FC]">
                      Ronda {round}
                    </div>
                    <div
                      className={`text-[11px] font-medium mt-0.5 ${
                        round === 1 ? "text-[#FDB827]" : "text-[#9BAAD0]"
                      }`}
                    >
                      {getRoundTitle(round)}
                    </div>
                  </td>

                  {context.roundRobinOrder.map((slot) => {
                    const pick = pickByRoundAndTeam.get(`${round}:${slot.teamId}`);
                    const isCurrent =
                      currentSlotInfo?.round === round &&
                      currentSlotInfo?.slot.teamId === slot.teamId;

                    return (
                      <td
                        key={`${round}-${slot.teamId}`}
                        className={`p-3 align-top border-l border-[#1D2B4E] ${
                          slot.isLeones ? "bg-[#FDB827]/[0.05]" : ""
                        } ${isCurrent ? "ring-1 ring-inset ring-[#FDB827]" : ""}`}
                      >
                        {!pick ? (
                          <div className="text-xs text-[#7082AD] py-3">
                            {isCurrent ? "Seleccionando..." : "Pendiente"}
                          </div>
                        ) : pick.passed || !pick.playerName ? (
                          <div className="space-y-1">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-[11px] font-semibold text-[#9BAAD0]">
                              Pase
                            </span>
                            <p className="text-[11px] text-[#7082AD]">
                              {pick.rationale}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-start gap-2">
                              <PickAvatar
                                playerId={pick.playerId}
                                name={pick.playerName}
                                avatar={pick.playerAvatar}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-[#F4F7FC] leading-tight">
                                  {pick.playerName}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  {pick.teamLogo && (
                                    <img
                                      src={pick.teamLogo}
                                      alt={pick.teamAbbr}
                                      className="w-3.5 h-3.5 object-contain"
                                    />
                                  )}
                                  {pick.playerRole && (
                                    <span className="text-[11px] font-semibold text-[#FDB827]">
                                      {pick.playerRole}
                                    </span>
                                  )}
                                  <span className="text-[11px] text-[#7082AD] tabular-nums font-mono">
                                    #{pick.pickNumber}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {pick.playerStatsSummary && (
                              <div className="text-[11px] text-[#9BAAD0] tabular-nums font-mono">
                                {pick.playerStatsSummary}
                              </div>
                            )}

                            {round >= 2 && pick.replacedPlayerName && (
                              <div className="text-[11px] text-[#F87171]">
                                Sale: {pick.replacedPlayerName}
                              </div>
                            )}

                            <p className="text-[11px] text-[#7082AD] leading-snug">
                              {pick.rationale}
                            </p>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
