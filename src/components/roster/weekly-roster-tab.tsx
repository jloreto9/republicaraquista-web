"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import { Search, Filter, FileText, Download, UserCheck } from "lucide-react";
import { RosterPlayer, PlayerPositionCategory, PlayerOrigin } from "@/data/roster-data";
import { cn } from "@/lib/utils";
import { getMlbFallbackHeadshotUrl, getPlayerHeadshotUrl } from "@/lib/constants";

interface WeeklyRosterTabProps {
  players: RosterPlayer[];
  onOpenPdf: () => void;
}

export function WeeklyRosterTab({ players, onOpenPdf }: WeeklyRosterTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [positionFilter, setPositionFilter] = useState<string>("all");
  const [originFilter, setOriginFilter] = useState<string>("all");

  const filteredPlayers = useMemo(() => {
    return players.filter((player) => {
      // Filtro de búsqueda
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = player.name.toLowerCase().includes(query);
        const matchesNumber = player.number.toString().includes(query);
        const matchesPlace = player.birthPlace.toLowerCase().includes(query);
        const matchesLevel = player.level.toLowerCase().includes(query);
        if (!matchesName && !matchesNumber && !matchesPlace && !matchesLevel) {
          return false;
        }
      }

      // Filtro de posición
      if (positionFilter !== "all") {
        if (positionFilter === "outfielder") {
          if (
            player.positionCategory !== "outfielder" &&
            player.positionCategory !== "utility"
          ) {
            return false;
          }
        } else if (player.positionCategory !== positionFilter) {
          return false;
        }
      }

      // Filtro de origen
      if (originFilter !== "all" && player.origin !== originFilter) {
        return false;
      }

      return true;
    });
  }, [players, searchQuery, positionFilter, originFilter]);

  return (
    <div className="space-y-4">
      {/* ── Barra de Controles y Filtros ── */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between p-3 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
        {/* Buscador */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9BAAD0]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar jugador, número, ciudad, nivel..."
            className="w-full pl-9 pr-3 py-2 rounded-md bg-[#070B19] border border-[#1D2B4E] text-xs text-[#F4F7FC] placeholder:text-[#7F91BD] focus:outline-none focus:border-[#FDB827]"
          />
        </div>

        {/* Botones de Filtro por Posición */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: "Todos (34)" },
            { id: "pitcher", label: "Lanzadores (21)" },
            { id: "catcher", label: "Receptores (2)" },
            { id: "infielder", label: "Infielders (6)" },
            { id: "outfielder", label: "Outfield/UT (5)" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPositionFilter(tab.id)}
              className={cn(
                "px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer",
                positionFilter === tab.id
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filtro Origen + Botón PDF */}
        <div className="flex items-center gap-2">
          <select
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-md bg-[#070B19] border border-[#1D2B4E] text-xs text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
          >
            <option value="all">Todo Origen</option>
            <option value="criollo">Criollos (26)</option>
            <option value="importado">Importados (8)</option>
          </select>

          <button
            onClick={onOpenPdf}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#121D3A] hover:bg-[#101C38] text-[#F4F7FC] text-xs font-semibold border border-[#2A3D6B] hover:border-[#FDB827]/50 transition-colors cursor-pointer"
            title="Ver boletín oficial en PDF"
          >
            <FileText className="w-3.5 h-3.5 text-[#FDB827]" />
            <span className="hidden sm:inline">Boletín</span> PDF
          </button>
        </div>
      </div>

      {/* ── Tabla Desktop (md+) ── */}
      <div
        className="hidden md:block overflow-x-auto rounded-md border border-[#1D2B4E] bg-[#0D152B]"
        tabIndex={0}
        role="region"
        aria-label="Tabla de roster semanal de Leones del Caracas"
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#1D2B4E] bg-[#070B19] text-[11px] font-semibold text-[#9BAAD0]">
              <th className="py-3 px-3 w-12 text-center">#</th>
              <th className="py-3 px-3 w-12">Foto</th>
              <th className="py-3 px-4">Pelotero</th>
              <th className="py-3 px-3 text-center">Pos</th>
              <th className="py-3 px-3 text-center">B/L</th>
              <th className="py-3 px-3 text-center">Talla</th>
              <th className="py-3 px-3 text-center">Peso</th>
              <th className="py-3 px-3 text-center">Edad</th>
              <th className="py-3 px-4">Lugar de Nacimiento</th>
              <th className="py-3 px-3 text-center">Nivel</th>
              <th className="py-3 px-3 text-center">Origen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1D2B4E]/60">
            {filteredPlayers.map((player) => (
              <tr
                key={`${player.number}-${player.name}`}
                className="hover:bg-[#121D3A]/60 transition-colors group"
              >
                {/* Número */}
                <td className="py-2.5 px-3 text-center tabular-data font-bold text-[#FDB827]">
                  {player.number}
                </td>

                {/* Avatar / Foto */}
                <td className="py-2.5 px-3">
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-[#070B19] border border-[#1D2B4E] flex items-center justify-center shrink-0">
                    <img
                      src={
                        player.mlbId
                          ? getPlayerHeadshotUrl(player.mlbId)
                          : "/assets/logo.png"
                      }
                      alt={player.name}
                      width={32}
                      height={32}
                      className="object-cover w-full h-full"
                      loading="lazy"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (player.mlbId) {
                          const mlbFallback = getMlbFallbackHeadshotUrl(player.mlbId);
                          if (target.src !== mlbFallback && !target.src.includes("mlbstatic.com")) {
                            target.src = mlbFallback;
                            return;
                          }
                        }
                        if (!target.src.endsWith("/assets/logo.png")) {
                          target.src = "/assets/logo.png";
                        }
                      }}
                    />
                  </div>
                </td>

                {/* Nombre */}
                <td className="py-2.5 px-4 font-semibold text-[#F4F7FC] group-hover:text-[#FDB827] transition-colors">
                  {player.name}
                </td>

                {/* Posición */}
                <td className="py-2.5 px-3 text-center font-bold text-[#F4F7FC]">
                  {player.position}
                </td>

                {/* Batea / Lanza */}
                <td className="py-2.5 px-3 text-center tabular-data text-[#9BAAD0]">
                  {player.batsThrows}
                </td>

                {/* Talla */}
                <td className="py-2.5 px-3 text-center tabular-data text-[#F4F7FC]">
                  {player.height}
                </td>

                {/* Peso */}
                <td className="py-2.5 px-3 text-center tabular-data text-[#9BAAD0]">
                  {player.weight}
                </td>

                {/* Edad */}
                <td className="py-2.5 px-3 text-center tabular-data text-[#F4F7FC]">
                  {player.age}
                </td>

                {/* Lugar Nacimiento */}
                <td className="py-2.5 px-4 text-[#9BAAD0] truncate max-w-[200px]">
                  {player.birthPlace}
                </td>

                {/* Nivel */}
                <td className="py-2.5 px-3 text-center">
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded text-[11px] font-bold",
                      player.level === "MLB"
                        ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                        : player.level === "AAA"
                        ? "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                        : player.level.includes("A")
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-[#121D3A] text-[#9BAAD0]"
                    )}
                  >
                    {player.level}
                  </span>
                </td>

                {/* Origen */}
                <td className="py-2.5 px-3 text-center">
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-bold capitalize",
                      player.origin === "importado"
                        ? "bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/40"
                        : "bg-[#121D3A] text-[#9BAAD0] border border-[#1D2B4E]"
                    )}
                  >
                    {player.origin}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Cuadrícula Móvil (< md) ── */}
      <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {filteredPlayers.map((player) => (
          <div
            key={`mob-${player.number}-${player.name}`}
            className="p-3 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex items-center justify-between"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="relative w-10 h-10 rounded-full overflow-hidden bg-[#070B19] border border-[#1D2B4E] shrink-0">
                <img
                  src={
                    player.mlbId
                      ? getPlayerHeadshotUrl(player.mlbId)
                      : "/assets/logo.png"
                  }
                  alt={player.name}
                  width={40}
                  height={40}
                  className="object-cover w-full h-full"
                  loading="lazy"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (player.mlbId) {
                      const mlbFallback = getMlbFallbackHeadshotUrl(player.mlbId);
                      if (target.src !== mlbFallback && !target.src.includes("mlbstatic.com")) {
                        target.src = mlbFallback;
                        return;
                      }
                    }
                    if (!target.src.endsWith("/assets/logo.png")) {
                      target.src = "/assets/logo.png";
                    }
                  }}
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs text-[#F4F7FC] truncate">
                    {player.name}
                  </span>
                  <span className="tabular-data text-[11px] text-[#FDB827] font-bold shrink-0">
                    #{player.number}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[#9BAAD0] tabular-data mt-0.5">
                  <span>{player.position}</span>
                  <span>•</span>
                  <span>{player.batsThrows}</span>
                  <span>•</span>
                  <span>{player.age}a</span>
                  <span>•</span>
                  <span>{player.level}</span>
                </div>
              </div>
            </div>

            <div className="shrink-0 text-right ml-2">
              <span
                className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-bold capitalize",
                  player.origin === "importado"
                    ? "bg-[#FDB827]/15 text-[#FDB827] border border-[#FDB827]/40"
                    : "bg-[#121D3A] text-[#9BAAD0] border border-[#1D2B4E]"
                )}
              >
                {player.origin}
              </span>
            </div>
          </div>
        ))}
      </div>

      {filteredPlayers.length === 0 && (
        <div className="p-8 text-center rounded-md bg-[#0D152B] border border-[#1D2B4E] text-[#9BAAD0] text-xs">
          No se encontraron peloteros con los filtros seleccionados.
        </div>
      )}
    </div>
  );
}
