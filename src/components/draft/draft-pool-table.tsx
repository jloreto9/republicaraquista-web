"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Search,
  Trash2,
  UserMinus,
  UserPlus,
} from "lucide-react";
import type { DraftCandidate, DraftRoleCategory } from "@/types/draft";
import { getPlayerHeadshotUrl } from "@/lib/constants";

type EligibilityFilter = "all" | "active_recent" | "uncertain" | "excluded";
type SortOption = "netImpact" | "fit" | "denial" | "intrinsic";

interface DraftPoolTableProps {
  candidates: DraftCandidate[];
  eliminatedTeams: Array<{
    teamId: number;
    teamAbbr: string;
    teamName: string;
    logoUrl: string;
  }>;
  excludedPlayerIds: Set<number>;
  onToggleExclude: (playerId: number) => void;
  officialListRawText: string;
  officialListCount: number;
  officialMatchCount: number;
  onOfficialListChange: (raw: string) => void;
  onClearOfficialList: () => void;
  officialListPublished: boolean;
}

const ROLES: ReadonlyArray<DraftRoleCategory> = ["SP", "RP", "C", "IF", "OF", "DH"];

function formatCandidateStats(c: DraftCandidate): string {
  if (c.isPitcher) {
    return `${c.era.toFixed(2)} PCL · ${c.whip.toFixed(2)} WHIP · ${c.ip.toFixed(1)} EL`;
  }
  return `${c.avg.toFixed(3).replace(/^0/, "")} AVE · ${c.ops.toFixed(3).replace(/^0/, "")} OPS · ${Math.round(c.hr)} HR`;
}

function PoolAvatar({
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

export function DraftPoolTable({
  candidates,
  eliminatedTeams,
  excludedPlayerIds,
  onToggleExclude,
  officialListRawText,
  officialListCount,
  officialMatchCount,
  onOfficialListChange,
  onClearOfficialList,
  officialListPublished,
}: DraftPoolTableProps) {
  const [search, setSearch] = useState("");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [eligibilityFilter, setEligibilityFilter] = useState<EligibilityFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("netImpact");
  const [showOfficialPanel, setShowOfficialPanel] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = candidates.filter((c) => {
      if (query && !c.name.toLowerCase().includes(query) && !c.teamAbbr.toLowerCase().includes(query)) {
        return false;
      }
      if (teamFilter !== "all" && String(c.teamId) !== teamFilter) {
        return false;
      }
      if (roleFilter !== "all" && c.role !== roleFilter) {
        return false;
      }
      if (eligibilityFilter === "active_recent") {
        if (c.availabilityStatus !== "active_recent" && c.availabilityStatus !== "confirmed_official") {
          return false;
        }
      } else if (eligibilityFilter === "uncertain") {
        if (c.availabilityStatus !== "uncertain_availability") return false;
      } else if (eligibilityFilter === "excluded") {
        if (!excludedPlayerIds.has(c.playerId)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "fit") return b.leonesFitScore - a.leonesFitScore;
      if (sortBy === "denial") return b.denialValue - a.denialValue;
      if (sortBy === "intrinsic") return b.intrinsicValue - a.intrinsicValue;
      return b.netImpactScore - a.netImpactScore;
    });
    return list;
  }, [candidates, search, teamFilter, roleFilter, eligibilityFilter, sortBy, excludedPlayerIds]);

  return (
    <div className="space-y-4">
      {/* Collapsible Official List Input */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowOfficialPanel((prev) => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#121D3A]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <ClipboardList className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#F4F7FC]">
                Pegar lista oficial LVBP
              </div>
              <div className="text-xs text-[#9BAAD0] truncate">
                {officialListPublished
                  ? "Lista oficial cargada desde configuración del torneo."
                  : officialListCount > 0
                  ? `${officialMatchCount} coincidencias de ${officialListCount} nombres pegados`
                  : "Pega los nombres oficiales (30–31 de diciembre) para filtrar automáticamente el pool."}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {officialListCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#34D399]/15 border border-[#34D399]/35 text-xs font-semibold text-[#34D399]">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {officialMatchCount}
              </span>
            )}
            {showOfficialPanel ? (
              <ChevronUp className="w-4 h-4 text-[#9BAAD0]" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#9BAAD0]" aria-hidden="true" />
            )}
          </div>
        </button>

        {showOfficialPanel && (
          <div className="px-4 pb-4 pt-2 border-t border-[#1D2B4E] space-y-3">
            <p className="text-xs text-[#9BAAD0]">
              Separa los nombres por salto de línea, coma o punto y coma. Se ignoran acentos, puntuación y viñetas.
            </p>
            <textarea
              value={officialListRawText}
              onChange={(e) => onOfficialListChange(e.target.value)}
              rows={4}
              placeholder={"Ej.:\nOswaldo Arcia\nBalbino Fuenmayor\nYohander Méndez"}
              className="w-full rounded-md bg-[#070B19] border border-[#2A3D6B] px-3 py-2 text-sm text-[#F4F7FC] placeholder:text-[#7082AD] focus:outline-none focus:border-[#FDB827]"
            />
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs text-[#9BAAD0]">
                {officialListCount > 0
                  ? `${officialMatchCount} jugadores encontrados de ${officialListCount} nombres ingresados.`
                  : "Sin lista pegada: se muestran todos los jugadores de los 3 clubes eliminados."}
              </span>
              {officialListCount > 0 && (
                <button
                  type="button"
                  onClick={onClearOfficialList}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-xs font-semibold text-[#F87171] hover:bg-[#F87171]/15 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Limpiar lista
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Filters & Sort */}
      <section className="rounded-lg bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="p-4 border-b border-[#1D2B4E] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search
              className="w-4 h-4 text-[#7082AD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar jugador..."
              aria-label="Buscar jugador en el pool"
              className="w-full rounded-md bg-[#121D3A] border border-[#2A3D6B] pl-9 pr-3 py-2 text-sm text-[#F4F7FC] placeholder:text-[#7082AD] focus:outline-none focus:border-[#FDB827]"
            />
          </div>

          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filtrar por club eliminado"
            className="rounded-md bg-[#121D3A] border border-[#2A3D6B] px-3 py-2 text-sm text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
          >
            <option value="all">Todos los clubes</option>
            {eliminatedTeams.map((t) => (
              <option key={t.teamId} value={String(t.teamId)}>
                {t.teamName}
              </option>
            ))}
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filtrar por posición"
            className="rounded-md bg-[#121D3A] border border-[#2A3D6B] px-3 py-2 text-sm text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
          >
            <option value="all">Todas las posiciones</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={eligibilityFilter}
            onChange={(e) => setEligibilityFilter(e.target.value as EligibilityFilter)}
            aria-label="Filtrar por elegibilidad"
            className="rounded-md bg-[#121D3A] border border-[#2A3D6B] px-3 py-2 text-sm text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
          >
            <option value="all">Toda elegibilidad</option>
            <option value="active_recent">Activo dic.</option>
            <option value="uncertain">Disponibilidad incierta</option>
            <option value="excluded">Excluidos ({excludedPlayerIds.size})</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Ordenar pool"
            className="rounded-md bg-[#121D3A] border border-[#2A3D6B] px-3 py-2 text-sm text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
          >
            <option value="netImpact">Orden: Impacto Neto</option>
            <option value="fit">Orden: Encaje Leones</option>
            <option value="denial">Orden: Bloqueo rival</option>
            <option value="intrinsic">Orden: Valor</option>
          </select>
        </div>

        <div className="px-4 py-2 border-b border-[#1D2B4E] bg-[#121D3A]/35 flex items-center justify-between text-xs text-[#9BAAD0]">
          <span>
            Mostrando <strong className="text-[#F4F7FC] tabular-nums font-mono">{filtered.length}</strong>{" "}
            de <strong className="text-[#F4F7FC] tabular-nums font-mono">{candidates.length}</strong> jugadores
          </span>
          {excludedPlayerIds.size > 0 && (
            <span className="text-[#F87171]">
              {excludedPlayerIds.size} excluido{excludedPlayerIds.size === 1 ? "" : "s"} manualmente
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#1D2B4E] bg-[#121D3A]/60 text-left text-xs text-[#9BAAD0]">
                <th className="py-2.5 px-4 font-semibold">Jugador</th>
                <th className="py-2.5 px-3 font-semibold text-center">Club</th>
                <th className="py-2.5 px-3 font-semibold text-center">Rol</th>
                <th className="py-2.5 px-3 font-semibold">Estado</th>
                <th className="py-2.5 px-3 font-semibold text-right">Valor</th>
                <th className="py-2.5 px-3 font-semibold text-right">Encaje</th>
                <th className="py-2.5 px-3 font-semibold text-right">Bloqueo</th>
                <th className="py-2.5 px-3 font-semibold text-right">Impacto</th>
                <th className="py-2.5 px-4 font-semibold">Estadísticas</th>
                <th className="py-2.5 px-4 font-semibold text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2B4E]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 px-4 text-center text-sm text-[#9BAAD0]">
                    Sin resultados con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const isExcluded = excludedPlayerIds.has(c.playerId);
                  return (
                    <tr
                      key={c.playerId}
                      className={`transition-colors ${
                        isExcluded
                          ? "opacity-55 bg-[#F87171]/[0.04]"
                          : "hover:bg-[#121D3A]/45"
                      }`}
                    >
                      <td className="py-2 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <PoolAvatar
                            playerId={c.playerId}
                            name={c.name}
                            avatar={c.avatar}
                          />
                          <span className={`font-medium ${isExcluded ? "line-through text-[#9BAAD0]" : "text-[#F4F7FC]"}`}>
                            {c.name}
                          </span>
                        </div>
                      </td>

                      <td className="py-2 px-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 text-xs text-[#9BAAD0]">
                          {c.teamLogo && (
                            <img
                              src={c.teamLogo}
                              alt={c.teamAbbr}
                              className="w-4 h-4 object-contain"
                            />
                          )}
                          <span>{c.teamAbbr}</span>
                        </div>
                      </td>

                      <td className="py-2 px-3 text-center whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-xs font-semibold text-[#F4F7FC]">
                          {c.role}
                        </span>
                      </td>

                      <td className="py-2 px-3 whitespace-nowrap text-xs">
                        {isExcluded ? (
                          <span className="text-[#F87171] font-medium">Excluido</span>
                        ) : c.availabilityStatus === "confirmed_official" ? (
                          <span className="text-[#34D399] font-medium">Lista oficial</span>
                        ) : c.availabilityStatus === "active_recent" ? (
                          <span className="text-[#FDB827] font-medium">Activo dic.</span>
                        ) : (
                          <span className="text-[#9BAAD0]">Disponibilidad incierta</span>
                        )}
                      </td>

                      <td className="py-2 px-3 text-right tabular-nums font-mono text-xs text-[#9BAAD0] whitespace-nowrap">
                        {c.intrinsicValue.toFixed(0)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums font-mono text-xs text-[#F4F7FC] whitespace-nowrap">
                        {isExcluded ? "—" : c.leonesFitScore.toFixed(0)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums font-mono text-xs text-[#9BAAD0] whitespace-nowrap">
                        {isExcluded ? "—" : c.denialValue.toFixed(0)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums font-mono text-xs font-semibold text-[#FDB827] whitespace-nowrap">
                        {isExcluded ? "—" : c.netImpactScore.toFixed(1)}
                      </td>

                      <td className="py-2 px-4 text-xs text-[#9BAAD0] tabular-nums font-mono whitespace-nowrap">
                        {formatCandidateStats(c)}
                      </td>

                      <td className="py-2 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleExclude(c.playerId)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                            isExcluded
                              ? "bg-[#34D399]/12 border-[#34D399]/35 text-[#34D399] hover:bg-[#34D399]/20"
                              : "bg-[#121D3A] border-[#2A3D6B] text-[#9BAAD0] hover:text-[#F87171] hover:border-[#F87171]/40"
                          }`}
                        >
                          {isExcluded ? (
                            <>
                              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                              Incluir
                            </>
                          ) : (
                            <>
                              <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                              Excluir
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
