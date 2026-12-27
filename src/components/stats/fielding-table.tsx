"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FieldingStats } from "@/types/sports";
import { ArrowUpDown, Download, Search, Zap } from "lucide-react";
import { getMlbFallbackHeadshotUrl } from "@/lib/constants";

interface FieldingTableProps {
  stats: FieldingStats[];
  season?: number;
  onSelectPlayerForSplits?: (playerId: number) => void;
}

type SortField = keyof FieldingStats;

const POSITION_FILTERS = [
  { id: "ALL", label: "Todas" },
  { id: "C", label: "C" },
  { id: "1B", label: "1B" },
  { id: "2B", label: "2B" },
  { id: "3B", label: "3B" },
  { id: "SS", label: "SS" },
  { id: "IF", label: "Infield" },
  { id: "LF", label: "LF" },
  { id: "CF", label: "CF" },
  { id: "RF", label: "RF" },
  { id: "OF", label: "Outfield" },
  { id: "P", label: "P" },
];

const INFIELD_POSITIONS = new Set(["1B", "2B", "3B", "SS"]);
const OUTFIELD_POSITIONS = new Set(["LF", "CF", "RF", "OF"]);

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function FieldingTable({
  stats,
  season,
  onSelectPlayerForSplits,
}: FieldingTableProps) {
  const [positionFilter, setPositionFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortField, setSortField] = useState<SortField>("totalChances");
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  const isCatcherView = positionFilter === "C";

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === "errors" || field === "playerName");
    }
  };

  const filteredStats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (stats || []).filter((row) => {
      if (positionFilter === "IF") {
        if (!INFIELD_POSITIONS.has(row.position)) return false;
      } else if (positionFilter === "OF") {
        if (!OUTFIELD_POSITIONS.has(row.position)) return false;
      } else if (positionFilter !== "ALL") {
        if (row.position !== positionFilter) return false;
      }

      if (q && !row.playerName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [stats, positionFilter, searchQuery]);

  const sortedStats = useMemo(() => {
    return [...filteredStats].sort((a, b) => {
      let valA: unknown = a[sortField];
      let valB: unknown = b[sortField];

      if (sortField === "innings") {
        valA = a.inningsDecimal ?? 0;
        valB = b.inningsDecimal ?? 0;
      }

      if (typeof valA === "number" && typeof valB === "number") {
        if (valA !== valB) return sortAsc ? valA - valB : valB - valA;
        return b.totalChances - a.totalChances;
      }
      if (valA === undefined || valB === undefined) {
        const numA = Number(valA ?? 0);
        const numB = Number(valB ?? 0);
        if (numA !== numB) return sortAsc ? numA - numB : numB - numA;
        return b.totalChances - a.totalChances;
      }
      return sortAsc
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [filteredStats, sortField, sortAsc]);

  const handleExportCsv = () => {
    const headers = [
      "Rank",
      "Jugador",
      "Equipo",
      "Pos",
      "JJ",
      "JI",
      "INN",
      "TC",
      "PO",
      "A",
      "E",
      "DP",
      "FPCT",
      "RF/9",
    ];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...sortedStats.map((p, idx) =>
        [
          idx + 1,
          p.playerName,
          p.teamAbbr,
          p.position,
          p.games,
          p.gamesStarted ?? 0,
          p.innings ?? "0.0",
          p.totalChances,
          p.putouts,
          p.assists,
          p.errors,
          p.doublePlays,
          p.fieldingPct.toFixed(3).replace(/^0/, ""),
          (p.rangeFactorPer9 ?? 0).toFixed(2),
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lvbp_fildeo_${season ?? "temporada"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!stats || stats.length === 0) {
    return (
      <div className="p-8 text-center rounded-xl bg-[#11192E] border border-white/[0.07] text-[#9BAAD0] text-sm">
        No se encontraron registros de fildeo con los filtros seleccionados.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Barra de filtros por posición, búsqueda y exportación */}
      <div className="p-3 rounded-xl bg-[#11192E] border border-white/[0.07] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {POSITION_FILTERS.map((pos) => {
            const active = positionFilter === pos.id;
            return (
              <button
                key={pos.id}
                type="button"
                onClick={() => setPositionFilter(pos.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#FDB827] text-[#080D1A] font-bold"
                    : "bg-[#0B1224] text-[#9BAAD0] hover:text-[#F4F7FC] border border-white/[0.07]"
                }`}
              >
                {pos.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64">
            <Search className="w-3.5 h-3.5 text-[#9BAAD0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar defensor por nombre..."
              className="w-full bg-[#080D1A] text-xs text-[#F4F7FC] placeholder:text-[#7F91BD] border border-white/[0.08] rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-[#FDB827]"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0B1224] hover:bg-[#17223B] text-[#F4F7FC] border border-white/[0.07] transition-colors shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#FDB827]" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {sortedStats.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-[#11192E] border border-white/[0.07] text-[#9BAAD0] text-sm space-y-2">
          <p>No hay jugadores que coincidan con la posición o búsqueda actual.</p>
          <button
            type="button"
            onClick={() => {
              setPositionFilter("ALL");
              setSearchQuery("");
            }}
            className="px-3 py-1.5 rounded-lg bg-[#17223B] hover:bg-[#FDB827] text-[#FDB827] hover:text-[#080D1A] text-xs font-semibold transition-colors border border-white/[0.08] cursor-pointer"
          >
            Restablecer filtro de posición
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-[#11192E] border border-white/[0.07] overflow-hidden">
          <p className="sm:hidden px-3.5 py-1.5 text-xs text-[#7F91BD] bg-[#0B1224] border-b border-white/[0.06]">
            Desliza de lado · toca una columna para ordenar
          </p>
          <div
            role="region"
            aria-label="Tabla de líderes de fildeo LVBP"
            tabIndex={0}
            className="overflow-x-auto max-h-[75vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
          >
            <table className="w-full text-left text-xs min-w-[860px] border-collapse">
              <thead className="sticky top-0 z-10 bg-[#080D1A] border-b border-white/[0.08]">
                <tr className="text-[#9BAAD0] text-xs font-semibold">
                  <th className="py-2.5 px-2.5 text-right w-10">#</th>
                  <th
                    onClick={() => handleSort("playerName")}
                    className="py-2.5 px-3 text-left cursor-pointer hover:text-[#F4F7FC] sticky left-0 z-20 bg-[#080D1A]"
                  >
                    <div className="flex items-center gap-1">
                      <span>Jugador</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="py-2.5 px-2 text-center">Eq</th>
                  <th
                    onClick={() => handleSort("position")}
                    className="py-2.5 px-2 text-center cursor-pointer hover:text-[#F4F7FC]"
                  >
                    Pos
                  </th>
                  <th
                    onClick={() => handleSort("games")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Juegos Jugados a la Defensiva"
                  >
                    JJ
                  </th>
                  <th
                    onClick={() => handleSort("gamesStarted")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Juegos Iniciados en la Posición"
                  >
                    JI
                  </th>
                  <th
                    onClick={() => handleSort("innings")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Entradas Jugadas en la Posición"
                  >
                    INN
                  </th>
                  <th
                    onClick={() => handleSort("totalChances")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] font-bold text-[#FDB827]"
                    title="Lances Totales (PO + A + E)"
                  >
                    TC
                  </th>
                  <th
                    onClick={() => handleSort("putouts")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC] text-[#F4F7FC]"
                    title="Outs Realizados (Putouts)"
                  >
                    PO
                  </th>
                  <th
                    onClick={() => handleSort("assists")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC] text-[#F4F7FC]"
                    title="Asistencias"
                  >
                    A
                  </th>
                  <th
                    onClick={() => handleSort("errors")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-rose-300 text-rose-400"
                    title="Errores Cometidos"
                  >
                    E
                  </th>
                  <th
                    onClick={() => handleSort("doublePlays")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Doble Plays Participados"
                  >
                    DP
                  </th>
                  <th
                    onClick={() => handleSort("fieldingPct")}
                    className="py-2.5 px-2.5 text-right cursor-pointer hover:text-[#FDB827] text-[#F4F7FC] font-bold"
                    title="Porcentaje de Fildeo ((PO + A) / TC)"
                  >
                    FPCT
                  </th>
                  <th
                    onClick={() => handleSort("rangeFactorPer9")}
                    className="py-2.5 px-2.5 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Factor de Alcance por 9 Entradas"
                  >
                    RF/9
                  </th>
                  {isCatcherView && (
                    <>
                      <th
                        onClick={() => handleSort("caughtStealing")}
                        className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#FDB827]"
                        title="Corredores Atrapados Robando"
                      >
                        CS
                      </th>
                      <th
                        onClick={() => handleSort("stolenBases")}
                        className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                        title="Bases Robadas Permitidas"
                      >
                        SB
                      </th>
                      <th
                        onClick={() => handleSort("caughtStealingPct")}
                        className="py-2.5 px-2.5 text-right cursor-pointer hover:text-[#F4F7FC]"
                        title="Porcentaje de Atrapados Robando"
                      >
                        CS%
                      </th>
                      <th
                        onClick={() => handleSort("passedBalls")}
                        className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                        title="Passed Balls"
                      >
                        PB
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {sortedStats.map((player, idx) => {
                  const isCaracas = player.teamId === 695;
                  const playerType = player.position === "P" ? "pitcher" : "batter";
                  const playerHref = season
                    ? `/jugadores?player=${player.playerId}&type=${playerType}&season=${season}`
                    : `/jugadores?player=${player.playerId}&type=${playerType}`;

                  return (
                    <tr
                      key={`${player.playerId}-${player.teamId}-${player.position}`}
                      className={`transition-colors ${
                        isCaracas
                          ? "bg-[#15213F] hover:bg-[#1B2A50] text-[#F4F7FC]"
                          : "hover:bg-[#17223B]/60 text-[#F4F7FC]"
                      }`}
                    >
                      <td className="py-2 px-2.5 text-right tabular-nums text-[#9BAAD0]">
                        {idx + 1}
                      </td>
                      <td
                        className={`py-2 px-3 font-semibold sticky left-0 z-10 ${
                          isCaracas ? "bg-[#15213F]" : "bg-[#11192E]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full overflow-hidden bg-[#070B19] border border-[#1D2B4E] relative shrink-0">
                            <Image
                              src={player.playerAvatar}
                              alt={player.playerName}
                              width={24}
                              height={24}
                              className="object-cover"
                              unoptimized
                              onError={(e) => {
                                const target = e.currentTarget;
                                const mlbFallback = getMlbFallbackHeadshotUrl(player.playerId);
                                if (
                                  target.src !== mlbFallback &&
                                  !target.src.includes("mlbstatic.com")
                                ) {
                                  target.src = mlbFallback;
                                } else if (target.src !== player.teamLogo) {
                                  target.src = player.teamLogo;
                                }
                              }}
                            />
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Link
                              href={playerHref}
                              className={`hover:underline truncate ${
                                isCaracas ? "text-[#FDB827]" : "text-[#F4F7FC]"
                              }`}
                            >
                              {player.playerName}
                            </Link>
                            {onSelectPlayerForSplits && (
                              <button
                                type="button"
                                onClick={() => onSelectPlayerForSplits(player.playerId)}
                                title={`Ver splits de ${player.playerName}`}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs bg-[#070B19] hover:bg-[#FDB827] text-[#9BAAD0] hover:text-[#070B19] border border-[#1D2B4E] transition-colors shrink-0 cursor-pointer"
                              >
                                <Zap className="w-3 h-3" />
                                <span className="sr-only">Ver splits de {player.playerName}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-2 text-center">
                        <div className="inline-flex items-center justify-center gap-1">
                          <div className="w-4 h-4 relative shrink-0">
                            <Image
                              src={player.teamLogo}
                              alt={player.teamAbbr}
                              width={16}
                              height={16}
                              className="object-contain"
                            />
                          </div>
                          <span className="text-xs text-[#9BAAD0] font-semibold">
                            {player.teamAbbr}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-[#070B19] text-[#FDB827] text-xs font-bold border border-[#1D2B4E]">
                          {player.position}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.games}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.gamesStarted ?? 0}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.innings ?? "0.0"}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums font-bold text-[#FDB827]">
                        {player.totalChances}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#F4F7FC]">
                        {player.putouts}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#F4F7FC]">
                        {player.assists}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-rose-400 font-semibold">
                        {player.errors}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.doublePlays}
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums text-[#F4F7FC] font-bold">
                        {player.fieldingPct.toFixed(3).replace(/^0/, "")}
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums text-[#9BAAD0]">
                        {(player.rangeFactorPer9 ?? 0).toFixed(2)}
                      </td>
                      {isCatcherView && (
                        <>
                          <td className="py-2 px-2 text-right tabular-nums text-[#FDB827] font-bold">
                            {player.caughtStealing ?? 0}
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                            {player.stolenBases ?? 0}
                          </td>
                          <td className="py-2 px-2.5 text-right tabular-nums text-[#F4F7FC] font-semibold">
                            {(player.caughtStealingPct ?? 0).toFixed(3).replace(/^0/, "")}
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                            {player.passedBalls ?? 0}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
