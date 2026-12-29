"use client";

import React, { useMemo, useState } from "react";
import { ArrowRightLeft, ShieldAlert, TrendingUp } from "lucide-react";
import type {
  DraftCandidate,
  DraftRoleCategory,
  SubstitutionTarget,
  TeamNeedProfile,
} from "@/types/draft";
import { getPlayerHeadshotUrl } from "@/lib/constants";

type RoleFilter = "all" | "SP" | "RP" | "BAT";

interface LeonesScoutingPanelProps {
  teamNeeds: TeamNeedProfile[];
  evaluatedCandidates: DraftCandidate[];
  substitutionTargets: SubstitutionTarget[];
}

const ROLE_LABELS: Record<DraftRoleCategory, string> = {
  SP: "Abridor",
  RP: "Relevista",
  C: "Receptor",
  IF: "Infielder",
  OF: "Jardinero",
  DH: "Designado",
};

const AVAILABILITY_META: Record<
  DraftCandidate["availabilityStatus"],
  { label: string; className: string }
> = {
  confirmed_official: {
    label: "Lista oficial",
    className: "bg-[#34D399]/15 text-[#34D399] border-[#34D399]/35",
  },
  active_recent: {
    label: "Activo dic.",
    className: "bg-[#FDB827]/12 text-[#FDB827] border-[#FDB827]/35",
  },
  uncertain_availability: {
    label: "Disponibilidad incierta",
    className: "bg-[#121D3A] text-[#9BAAD0] border-[#2A3D6B]",
  },
  excluded_manual: {
    label: "Excluido",
    className: "bg-[#F87171]/15 text-[#F87171] border-[#F87171]/35",
  },
};

function formatGap(gap: number): { label: string; className: string } {
  if (gap >= 4) {
    return {
      label: `Déficit ${gap.toFixed(1)}`,
      className: "text-[#F87171] bg-[#F87171]/12 border-[#F87171]/30",
    };
  }
  if (gap > 0) {
    return {
      label: `Brecha ${gap.toFixed(1)}`,
      className: "text-[#FDB827] bg-[#FDB827]/12 border-[#FDB827]/30",
    };
  }
  return {
    label: `Sólido +${Math.abs(gap).toFixed(1)}`,
    className: "text-[#34D399] bg-[#34D399]/12 border-[#34D399]/30",
  };
}

function estimateRunsForScore(score: number, role: DraftRoleCategory): number {
  const delta = score - 50;
  if (role === "SP") return Math.round(delta * 0.145 * 100) / 100;
  if (role === "RP") return Math.round(delta * 0.085 * 100) / 100;
  return Math.round(delta * 0.125 * 100) / 100;
}

function formatStatsLine(c: DraftCandidate): string {
  if (c.isPitcher) {
    return `FIP+ ${Math.round(c.fipPlus)} · PCL ${c.era.toFixed(2)} · WHIP ${c.whip.toFixed(2)} · K/9 ${c.kPer9.toFixed(1)}`;
  }
  return `wRC+ ${Math.round(c.wrcPlus)} · OPS ${c.ops.toFixed(3).replace(/^0/, "")} · ${Math.round(c.hr)} HR`;
}

function PlayerThumb({
  playerId,
  name,
  avatar,
}: {
  playerId: number;
  name: string;
  avatar: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = avatar || getPlayerHeadshotUrl(playerId);
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  if (failed || !src) {
    return (
      <div className="w-9 h-9 rounded-full bg-[#121D3A] border border-[#2A3D6B] flex items-center justify-center text-xs font-semibold text-[#9BAAD0] shrink-0">
        {initials || "—"}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className="w-9 h-9 rounded-full object-cover object-top bg-[#121D3A] border border-[#2A3D6B] shrink-0"
    />
  );
}

export function LeonesScoutingPanel({
  teamNeeds,
  evaluatedCandidates,
  substitutionTargets,
}: LeonesScoutingPanelProps) {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [selectedIncomingId, setSelectedIncomingId] = useState<number | null>(null);
  const [selectedOutgoingId, setSelectedOutgoingId] = useState<number | null>(null);

  const activeTargets = useMemo(
    () => evaluatedCandidates.filter((c) => c.availabilityStatus !== "excluded_manual"),
    [evaluatedCandidates]
  );

  const filteredTargets = useMemo(() => {
    return activeTargets
      .filter((c) => {
        if (roleFilter === "all") return true;
        if (roleFilter === "SP") return c.role === "SP";
        if (roleFilter === "RP") return c.role === "RP";
        return !c.isPitcher;
      })
      .slice(0, 24);
  }, [activeTargets, roleFilter]);

  const effectiveIncoming = useMemo(() => {
    if (selectedIncomingId !== null) {
      const found = activeTargets.find((c) => c.playerId === selectedIncomingId);
      if (found) return found;
    }
    return activeTargets[0] ?? null;
  }, [activeTargets, selectedIncomingId]);

  const effectiveOutgoing = useMemo(() => {
    if (selectedOutgoingId !== null) {
      const found = substitutionTargets.find((t) => t.playerId === selectedOutgoingId);
      if (found) return found;
    }
    if (!effectiveIncoming) return substitutionTargets[0] ?? null;
    const sameRole = substitutionTargets.find((t) => t.role === effectiveIncoming.role);
    const sameUnit = substitutionTargets.find((t) =>
      effectiveIncoming.isPitcher
        ? t.role === "SP" || t.role === "RP"
        : t.role !== "SP" && t.role !== "RP"
    );
    return sameRole ?? sameUnit ?? substitutionTargets[0] ?? null;
  }, [substitutionTargets, selectedOutgoingId, effectiveIncoming]);

  const substitutionDelta16G = useMemo(() => {
    if (!effectiveIncoming || !effectiveOutgoing) return 0;
    const inRuns = estimateRunsForScore(effectiveIncoming.leonesFitScore, effectiveIncoming.role);
    const outRuns = estimateRunsForScore(effectiveOutgoing.baselineValue, effectiveOutgoing.role);
    return Math.round((inRuns - outRuns) * 100) / 100;
  }, [effectiveIncoming, effectiveOutgoing]);

  const filterButtons: ReadonlyArray<{ id: RoleFilter; label: string }> = [
    { id: "all", label: "Todos" },
    { id: "SP", label: "Abridores" },
    { id: "RP", label: "Relevistas" },
    { id: "BAT", label: "Bateadores" },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Diagnóstico de los 5 equipos del Round Robin */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F4F7FC]">
              Diagnóstico de los 5 equipos del Round Robin
            </h2>
            <p className="text-xs text-[#9BAAD0]">
              Brechas frente a la mediana del grupo que explican la prioridad de cada rival en el Draft.
            </p>
          </div>
          <span className="text-xs text-[#7082AD]">Orden ascendente 1.° → 5.°</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#1D2B4E] bg-[#121D3A]/60 text-left text-xs text-[#9BAAD0]">
                <th className="py-2.5 px-4 font-semibold">Turno / Club</th>
                <th className="py-2.5 px-3 font-semibold text-center">Récord</th>
                <th className="py-2.5 px-3 font-semibold text-center">Abridores (SP)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Relevistas (RP)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Bateo</th>
                <th className="py-2.5 px-4 font-semibold">Prioridad principal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2B4E]">
              {teamNeeds.map((team) => {
                const sp = formatGap(team.spGap);
                const rp = formatGap(team.rpGap);
                const lineup = formatGap(team.lineupGap);
                const topNeed = team.topNeeds[0];

                return (
                  <tr
                    key={team.teamId}
                    className={
                      team.isLeones
                        ? "bg-[#FDB827]/[0.06] border-l-2 border-l-[#FDB827]"
                        : "hover:bg-[#121D3A]/40 transition-colors"
                    }
                  >
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`text-xs font-semibold tabular-nums font-mono w-5 ${
                            team.isLeones ? "text-[#FDB827]" : "text-[#7082AD]"
                          }`}
                        >
                          {team.draftSlot}.°
                        </span>
                        {team.logoUrl ? (
                          <img
                            src={team.logoUrl}
                            alt={team.teamAbbr}
                            className="w-6 h-6 object-contain shrink-0"
                          />
                        ) : (
                          <span className="w-6 h-6 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-[11px] font-semibold text-[#F4F7FC] flex items-center justify-center shrink-0">
                            {team.teamAbbr}
                          </span>
                        )}
                        <div>
                          <div className="font-semibold text-[#F4F7FC] leading-tight">
                            {team.teamName}
                          </div>
                          {team.isPlayInWinner && (
                            <div className="text-[11px] text-[#9BAAD0]">
                              Ganador del Comodín
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center tabular-nums font-mono text-xs text-[#F4F7FC] whitespace-nowrap">
                      {team.wins}-{team.losses}
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md border text-xs tabular-nums font-mono ${sp.className}`}
                      >
                        {sp.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md border text-xs tabular-nums font-mono ${rp.className}`}
                      >
                        {rp.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md border text-xs tabular-nums font-mono ${lineup.className}`}
                      >
                        {lineup.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#9BAAD0]">
                      {topNeed ? (
                        <span>
                          <strong className="text-[#F4F7FC]">{topNeed.label}</strong>
                          {" · "}
                          {topNeed.detail}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Mejores blancos para Leones */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FC]">
                Mejores objetivos para Leones
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                Clasificados por Impacto Neto combinando encaje en el Estadio Monumental, urgencia y bloqueo al rival.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {filterButtons.map((btn) => {
              const active = roleFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setRoleFilter(btn.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                      : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC] hover:border-[#2A3D6B]"
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#1D2B4E] bg-[#121D3A]/60 text-left text-xs text-[#9BAAD0]">
                <th className="py-2.5 px-4 font-semibold">Jugador</th>
                <th className="py-2.5 px-3 font-semibold text-center">Rol</th>
                <th className="py-2.5 px-3 font-semibold">Disponibilidad</th>
                <th className="py-2.5 px-3 font-semibold text-right">Encaje</th>
                <th className="py-2.5 px-3 font-semibold text-right">Prob. llegar</th>
                <th className="py-2.5 px-3 font-semibold">Bloqueo rival</th>
                <th className="py-2.5 px-3 font-semibold text-right">Impacto</th>
                <th className="py-2.5 px-3 font-semibold text-right">+Car. (16J)</th>
                <th className="py-2.5 px-4 font-semibold">Línea de temporada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2B4E]">
              {filteredTargets.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-8 px-4 text-center text-sm text-[#9BAAD0]"
                  >
                    No hay candidatos disponibles para este filtro.
                  </td>
                </tr>
              ) : (
                filteredTargets.map((c) => {
                  const availMeta = AVAILABILITY_META[c.availabilityStatus];
                  const runsSign = c.projectedRuns16G >= 0 ? "+" : "";
                  const isSelectedForCompare =
                    effectiveIncoming?.playerId === c.playerId;

                  return (
                    <tr
                      key={c.playerId}
                      onClick={() => setSelectedIncomingId(c.playerId)}
                      className={`cursor-pointer transition-colors ${
                        isSelectedForCompare
                          ? "bg-[#FDB827]/[0.08]"
                          : "hover:bg-[#121D3A]/45"
                      }`}
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <PlayerThumb
                            playerId={c.playerId}
                            name={c.name}
                            avatar={c.avatar}
                          />
                          <div>
                            <div className="font-semibold text-[#F4F7FC] leading-tight">
                              {c.name}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-xs text-[#9BAAD0]">
                              {c.teamLogo && (
                                <img
                                  src={c.teamLogo}
                                  alt={c.teamAbbr}
                                  className="w-4 h-4 object-contain"
                                />
                              )}
                              <span>{c.teamAbbr}</span>
                              {c.fitTags.slice(0, 1).map((tag) => (
                                <span key={tag} className="text-[#7082AD]">
                                  · {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-xs font-semibold text-[#F4F7FC]">
                          {c.role}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md border text-xs font-medium ${availMeta.className}`}
                        >
                          {availMeta.label}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right tabular-nums font-mono font-semibold text-[#F4F7FC] whitespace-nowrap">
                        {c.leonesFitScore.toFixed(0)}
                      </td>

                      <td className="py-2.5 px-3 text-right tabular-nums font-mono text-[#9BAAD0] whitespace-nowrap">
                        {c.availabilityAtLeonesPick.toFixed(0)}%
                      </td>

                      <td className="py-2.5 px-3 min-w-[200px]">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`tabular-nums font-mono text-xs font-semibold ${
                              c.denialValue >= 60
                                ? "text-[#FDB827]"
                                : "text-[#9BAAD0]"
                            }`}
                          >
                            {c.denialValue.toFixed(0)}
                          </span>
                          {c.topThreatTeamAbbr && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#121D3A] border border-[#1D2B4E] text-[11px] font-semibold text-[#F4F7FC]">
                              <ShieldAlert className="w-3 h-3 text-[#FDB827]" aria-hidden="true" />
                              {c.topThreatTeamAbbr}
                            </span>
                          )}
                        </div>
                        {c.topThreatReason && (
                          <p className="text-[11px] text-[#7082AD] truncate max-w-[240px] mt-0.5">
                            {c.topThreatReason}
                          </p>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right tabular-nums font-mono font-semibold text-[#FDB827] whitespace-nowrap">
                        {c.netImpactScore.toFixed(1)}
                      </td>

                      <td
                        className={`py-2.5 px-3 text-right tabular-nums font-mono font-semibold whitespace-nowrap ${
                          c.projectedRuns16G >= 0 ? "text-[#34D399]" : "text-[#F87171]"
                        }`}
                      >
                        {runsSign}
                        {c.projectedRuns16G.toFixed(2)}
                      </td>

                      <td className="py-2.5 px-4 text-xs text-[#9BAAD0] tabular-nums font-mono whitespace-nowrap">
                        {formatStatsLine(c)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Comparador de Sustitución (Rondas 2–4: Entra X / Sale Y) */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-[#F4F7FC]">
              Comparador de sustitución (Rondas 2–4)
            </h2>
            <p className="text-xs text-[#9BAAD0]">
              Evalúa el diferencial estimado de carreras en 16 juegos al reemplazar un cupo de importado activo de Leones (§6.01; el entrante puede ser criollo o importado).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
          {/* Entra */}
          <div className="space-y-1.5">
            <label
              htmlFor="draft-sub-in"
              className="block text-xs font-semibold text-[#34D399]"
            >
              Entra (Refuerzo del pool)
            </label>
            <select
              id="draft-sub-in"
              value={effectiveIncoming?.playerId ?? ""}
              onChange={(e) => setSelectedIncomingId(Number(e.target.value))}
              className="w-full rounded-md bg-[#121D3A] border border-[#2A3D6B] px-3 py-2 text-sm text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
            >
              {activeTargets.slice(0, 60).map((c) => (
                <option key={c.playerId} value={c.playerId}>
                  {c.name} ({c.teamAbbr} · {ROLE_LABELS[c.role]})
                </option>
              ))}
            </select>
            {effectiveIncoming && (
              <p className="text-xs text-[#9BAAD0] tabular-nums font-mono">
                {formatStatsLine(effectiveIncoming)}
              </p>
            )}
          </div>

          {/* Sale */}
          <div className="space-y-1.5">
            <label
              htmlFor="draft-sub-out"
              className="block text-xs font-semibold text-[#F87171]"
            >
              Sale (Importado activo de Leones · §6.01)
            </label>
            <select
              id="draft-sub-out"
              value={effectiveOutgoing?.playerId ?? ""}
              onChange={(e) => setSelectedOutgoingId(Number(e.target.value))}
              className="w-full rounded-md bg-[#121D3A] border border-[#2A3D6B] px-3 py-2 text-sm text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
            >
              {substitutionTargets.map((t) => (
                <option key={t.playerId} value={t.playerId}>
                  {t.name} ({t.role} · Importado)
                </option>
              ))}
            </select>
            {effectiveOutgoing && (
              <p className="text-xs text-[#9BAAD0] tabular-nums font-mono">
                {effectiveOutgoing.statsSummary} · {effectiveOutgoing.sampleLabel}
              </p>
            )}
          </div>

          {/* Diferencial */}
          <div className="flex flex-col sm:items-end justify-center border-t lg:border-t-0 lg:border-l border-[#1D2B4E] pt-3 lg:pt-0 lg:pl-5">
            <span className="text-xs text-[#9BAAD0]">
              Diferencial neto (16 juegos)
            </span>
            <span
              className={`text-2xl font-bold tabular-nums font-mono ${
                substitutionDelta16G >= 0 ? "text-[#34D399]" : "text-[#F87171]"
              }`}
            >
              {substitutionDelta16G >= 0 ? "+" : ""}
              {substitutionDelta16G.toFixed(2)} car.
            </span>
            {effectiveIncoming && effectiveOutgoing && (
              <span className="text-xs text-[#7082AD] mt-0.5 text-left sm:text-right">
                Entra {effectiveIncoming.name} por {effectiveOutgoing.name}
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
