"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import type {
  BatterGameLine,
  HotStreakCell,
  HotStreakDataset,
  HotStreakGameEntry,
  HotStreakMatrixRow,
  HotStreakMetricDef,
  HotStreakMode,
  PitcherGameLine,
} from "@/types/hot-streak";
import { outsToIp } from "@/lib/pitching-constants";
import type { StackedStatKey } from "./hot-streak-controls";

interface HotStreakMatrixProps {
  dataset: HotStreakDataset;
  mode: HotStreakMode;
  metric: HotStreakMetricDef;
  spanGames: HotStreakGameEntry[];
  teamRow: HotStreakMatrixRow;
  rows: HotStreakMatrixRow[];
  stackedStats: StackedStatKey[];
  sortKey: string; // "summary" | `g:${gameId}`
  sortDir: "asc" | "desc";
  onSortChange: (key: string) => void;
}

interface ActiveTooltip {
  row: HotStreakMatrixRow;
  cell: HotStreakCell;
  game: HotStreakGameEntry;
  x: number;
  y: number;
  pinned: boolean;
}

function formatDateShort(iso: string): string {
  const clean = iso.slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return clean;
  return `${parts[2]}/${parts[1]}`;
}

function getHeatColors(heat: number, played: boolean): {
  bg: string;
  text: string;
  border: string;
} {
  if (!played) {
    return {
      bg: "#090F21",
      text: "#7082AD",
      border: "#162240",
    };
  }
  const h = Math.max(-1, Math.min(1, heat));
  if (Math.abs(h) < 0.08) {
    return {
      bg: "#101A33",
      text: "#E6ECF7",
      border: "#1D2B4E",
    };
  }
  if (h > 0) {
    // Caliente: rojo-naranja editorial de alto contraste
    const alpha = (0.18 + h * 0.54).toFixed(3);
    const borderAlpha = (0.28 + h * 0.45).toFixed(3);
    return {
      bg: `rgba(220, 68, 38, ${alpha})`,
      text: h > 0.45 ? "#FFF7F4" : "#F4F7FC",
      border: `rgba(248, 113, 113, ${borderAlpha})`,
    };
  }
  // Frío: azul cobalto editorial de alto contraste
  const c = Math.abs(h);
  const alpha = (0.18 + c * 0.54).toFixed(3);
  const borderAlpha = (0.28 + c * 0.45).toFixed(3);
  return {
    bg: `rgba(28, 116, 198, ${alpha})`,
    text: c > 0.45 ? "#F2F8FF" : "#E6ECF7",
    border: `rgba(56, 189, 248, ${borderAlpha})`,
  };
}

function formatBatterBoxscore(line: BatterGameLine): string {
  const parts: string[] = [`${line.h}-${line.ab}`];
  if (line.doubles > 0) parts.push(`${line.doubles > 1 ? line.doubles : ""}2B`);
  if (line.triples > 0) parts.push(`${line.triples > 1 ? line.triples : ""}3B`);
  if (line.hr > 0) parts.push(`${line.hr > 1 ? line.hr : ""}HR`);
  if (line.rbi > 0) parts.push(`${line.rbi} CI`);
  if (line.r > 0) parts.push(`${line.r} CA`);
  if (line.bb > 0) parts.push(`${line.bb} BB`);
  if (line.so > 0) parts.push(`${line.so} K`);
  if (line.sb > 0) parts.push(`${line.sb} BR`);
  return parts.join(", ");
}

function formatPitcherBoxscore(line: PitcherGameLine): string {
  const ip = line.ipString || outsToIp(line.outs);
  return `${ip} IP, ${line.h} H, ${line.er} CL, ${line.so} K, ${line.bb} BB${
    line.hr > 0 ? `, ${line.hr} HR` : ""
  }`;
}

function formatStackedLabel(
  mode: HotStreakMode,
  stackedStats: StackedStatKey[],
  batterLine?: BatterGameLine,
  pitcherLine?: PitcherGameLine
): string {
  if (stackedStats.length === 0) return "";
  const chunks: string[] = [];

  if (mode === "batting" && batterLine) {
    for (const key of stackedStats) {
      if (key === "h_ab") chunks.push(`${batterLine.h}-${batterLine.ab}`);
      if (key === "hr" && batterLine.hr > 0) chunks.push(`${batterLine.hr}HR`);
      if (key === "hr" && batterLine.hr === 0) chunks.push("0HR");
      if (key === "rbi") chunks.push(`${batterLine.rbi}CI`);
      if (key === "bb") chunks.push(`${batterLine.bb}BB`);
    }
  } else if (mode === "pitching" && pitcherLine) {
    for (const key of stackedStats) {
      if (key === "ip") chunks.push(pitcherLine.ipString || outsToIp(pitcherLine.outs));
      if (key === "er") chunks.push(`${pitcherLine.er}CL`);
      if (key === "so") chunks.push(`${pitcherLine.so}K`);
    }
  }

  return chunks.join(" · ");
}

export function HotStreakMatrix({
  dataset,
  mode,
  metric,
  spanGames,
  teamRow,
  rows,
  stackedStats,
  sortKey,
  sortDir,
  onSortChange,
}: HotStreakMatrixProps) {
  const [tooltip, setTooltip] = useState<ActiveTooltip | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTooltip(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Mapas rápidos para boxscore en tooltips y datos apilados
  const batterLineMap = useMemo(() => {
    const m = new Map<number, Record<number, BatterGameLine>>();
    for (const b of dataset.batters) {
      m.set(b.playerId, b.gamesById);
    }
    return m;
  }, [dataset.batters]);

  const pitcherLineMap = useMemo(() => {
    const m = new Map<number, Record<number, PitcherGameLine>>();
    for (const p of dataset.pitchers) {
      m.set(p.playerId, p.gamesById);
    }
    return m;
  }, [dataset.pitchers]);

  const gameById = useMemo(() => {
    const m = new Map<number, HotStreakGameEntry>();
    for (const g of spanGames) m.set(g.gameId, g);
    return m;
  }, [spanGames]);

  const sortedRows = useMemo(() => {
    const list = [...rows];
    const getSortVal = (r: HotStreakMatrixRow): number | null => {
      if (sortKey === "summary") return r.summaryValue;
      if (sortKey.startsWith("g:")) {
        const gid = Number(sortKey.slice(2));
        const cell = r.cells.find((c) => c.gameId === gid);
        return cell?.played ? cell.value : null;
      }
      return r.summaryValue;
    };

    list.sort((a, b) => {
      const va = getSortVal(a);
      const vb = getSortVal(b);
      if (va === null && vb === null) return a.playerName.localeCompare(b.playerName);
      if (va === null) return 1;
      if (vb === null) return -1;
      return sortDir === "desc" ? vb - va : va - vb;
    });
    return list;
  }, [rows, sortKey, sortDir]);

  if (spanGames.length === 0) {
    return (
      <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-8 text-center">
        <p className="text-sm text-[#9BAAD0]">
          No hay juegos finalizados en el lapso seleccionado.
        </p>
      </div>
    );
  }

  const handleCellEnter = (
    e: React.MouseEvent<HTMLTableCellElement>,
    row: HotStreakMatrixRow,
    cell: HotStreakCell,
    game: HotStreakGameEntry
  ) => {
    if (!cell.played || tooltip?.pinned) return;
    setTooltip({
      row,
      cell,
      game,
      x: e.clientX,
      y: e.clientY,
      pinned: false,
    });
  };

  const handleCellClick = (
    e: React.MouseEvent<HTMLTableCellElement>,
    row: HotStreakMatrixRow,
    cell: HotStreakCell,
    game: HotStreakGameEntry
  ) => {
    if (!cell.played) return;
    setTooltip((prev) => {
      if (
        prev?.pinned &&
        prev.row.playerId === row.playerId &&
        prev.cell.gameId === cell.gameId
      ) {
        return null;
      }
      return {
        row,
        cell,
        game,
        x: e.clientX,
        y: e.clientY,
        pinned: true,
      };
    });
  };

  const activeBatterLine =
    tooltip && mode === "batting" && !tooltip.row.isTeam
      ? batterLineMap.get(tooltip.row.playerId)?.[tooltip.cell.gameId]
      : undefined;

  const activePitcherLine =
    tooltip && mode === "pitching" && !tooltip.row.isTeam
      ? pitcherLineMap.get(tooltip.row.playerId)?.[tooltip.cell.gameId]
      : undefined;

  // Posición segura del tooltip en el viewport
  const tooltipStyle = (() => {
    if (!tooltip) return undefined;
    const width = 290;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const left = Math.max(12, Math.min(tooltip.x + 14, vw - width - 12));
    const top = Math.max(12, Math.min(tooltip.y + 14, vh - 210));
    return { left, top, width };
  })();

  const renderSortIcon = (key: string) => {
    if (sortKey !== key) return null;
    return sortDir === "desc" ? (
      <ArrowDown className="w-3 h-3 text-[#FDB827] shrink-0" aria-hidden="true" />
    ) : (
      <ArrowUp className="w-3 h-3 text-[#FDB827] shrink-0" aria-hidden="true" />
    );
  };

  const renderRow = (row: HotStreakMatrixRow, isTeam: boolean) => {
    const summaryColors = getHeatColors(row.summaryHeat, row.summaryValue !== null);
    return (
      <tr
        key={isTeam ? `team-${dataset.teamId}` : row.playerId}
        className={isTeam ? "bg-[#121D3A]" : "hover:bg-[#101A33]/70 transition-colors"}
      >
        {/* Columna sticky 1: JUGADOR */}
        <td
          className={`sticky left-0 z-10 px-3 py-2 border-b border-r border-[#1D2B4E] min-w-[168px] max-w-[196px] ${
            isTeam
              ? "bg-[#121D3A] border-l-2 border-l-[#FDB827]"
              : "bg-[#0D152B]"
          }`}
        >
          {isTeam ? (
            <div className="flex flex-col">
              <span className="text-xs font-bold text-[#FDB827] truncate">
                EQUIPO · {dataset.teamAbbr}
              </span>
              <span className="text-[11px] text-[#9BAAD0] tabular-nums">
                {row.totalSampleLabel}
              </span>
            </div>
          ) : (
            <div className="flex flex-col">
              <Link
                href={`/jugadores?player=${row.playerId}`}
                className="text-xs font-semibold text-[#F4F7FC] hover:text-[#FDB827] transition-colors truncate"
              >
                {row.playerName}
              </Link>
              <span className="text-[11px] text-[#7082AD] tabular-nums">
                {row.gamesPlayed} J · {row.totalSampleLabel}
              </span>
            </div>
          )}
        </td>

        {/* Columna sticky 2: LAPSO */}
        <td
          className="sticky left-[168px] sm:left-[180px] z-10 px-2 py-1.5 border-b border-r border-[#2A3D6B] text-center min-w-[74px]"
          style={{
            backgroundColor: isTeam ? "#121D3A" : summaryColors.bg,
          }}
        >
          <div
            className="text-xs font-bold tabular-nums leading-tight"
            style={{ color: isTeam ? "#FDB827" : summaryColors.text }}
          >
            {row.summaryFormatted}
          </div>
          {row.deltaWinLoss !== null && (
            <div className="text-[10px] text-[#9BAAD0] tabular-nums mt-0.5 leading-none">
              Δ {row.deltaFormatted}
            </div>
          )}
        </td>

        {/* Celdas juego a juego */}
        {row.cells.map((cell) => {
          const game = gameById.get(cell.gameId);
          if (!game) return null;
          const colors = getHeatColors(cell.heat, cell.played);
          const stacked =
            cell.played && !isTeam
              ? formatStackedLabel(
                  mode,
                  stackedStats,
                  mode === "batting"
                    ? batterLineMap.get(row.playerId)?.[cell.gameId]
                    : undefined,
                  mode === "pitching"
                    ? pitcherLineMap.get(row.playerId)?.[cell.gameId]
                    : undefined
                )
              : "";

          return (
            <td
              key={cell.gameId}
              onMouseEnter={(e) => handleCellEnter(e, row, cell, game)}
              onMouseLeave={() => {
                if (!tooltip?.pinned) setTooltip(null);
              }}
              onClick={(e) => handleCellClick(e, row, cell, game)}
              className={`px-1.5 py-1.5 border-b border-r text-center align-middle min-w-[68px] ${
                cell.played ? "cursor-pointer" : "cursor-default"
              }`}
              style={{
                backgroundColor: colors.bg,
                borderColor: "#162240",
              }}
            >
              <div
                className={`text-xs font-semibold tabular-nums leading-tight ${
                  cell.played ? "" : "opacity-60"
                }`}
                style={{ color: colors.text }}
              >
                {cell.played ? cell.formatted : "—"}
              </div>
              {stacked && (
                <div className="text-[10px] text-[#E6ECF7]/85 tabular-nums leading-tight mt-0.5 whitespace-nowrap">
                  {stacked}
                </div>
              )}
            </td>
          );
        })}
      </tr>
    );
  };

  return (
    <section
      aria-label="Matriz juego a juego"
      className="bg-[#0D152B] border border-[#1D2B4E] rounded-md overflow-hidden"
    >
      {/* Barra superior con leyenda de calor */}
      <div className="px-3.5 py-2.5 bg-[#121D3A] border-b border-[#1D2B4E] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-sm font-bold text-[#F4F7FC] tracking-tight">
            Matriz Juego a Juego · {metric.label}
          </h2>
          <span className="text-[11px] text-[#7082AD] tabular-nums">
            ({spanGames.length} juegos)
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[#9BAAD0]">
          <span>Frío</span>
          <div className="flex items-center gap-0.5" aria-hidden="true">
            {[-1, -0.5, 0, 0.5, 1].map((level) => {
              const c = getHeatColors(level, true);
              return (
                <span
                  key={level}
                  className="w-4 h-2.5 rounded-[2px] border border-[#1D2B4E]"
                  style={{ backgroundColor: c.bg }}
                />
              );
            })}
          </div>
          <span>Caliente</span>
        </div>
      </div>

      {/* Tabla con scroll horizontal */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[#0A1124]">
              <th
                scope="col"
                className="sticky left-0 z-20 bg-[#0A1124] px-3 py-2 border-b border-r border-[#1D2B4E] text-[11px] font-bold text-[#9BAAD0] min-w-[168px] sm:min-w-[180px]"
              >
                JUGADOR
              </th>

              <th
                scope="col"
                className="sticky left-[168px] sm:left-[180px] z-20 bg-[#0A1124] px-2 py-2 border-b border-r border-[#2A3D6B] text-center min-w-[74px]"
              >
                <button
                  type="button"
                  onClick={() => onSortChange("summary")}
                  className="inline-flex items-center justify-center gap-1 text-[11px] font-bold text-[#F4F7FC] hover:text-[#FDB827] transition-colors cursor-pointer"
                >
                  <span>LAPSO</span>
                  {renderSortIcon("summary")}
                </button>
              </th>

              {spanGames.map((g) => {
                const key = `g:${g.gameId}`;
                const matchLabel = `${g.isHome ? "vs" : "@"}${g.rivalAbbr}`;
                return (
                  <th
                    key={g.gameId}
                    scope="col"
                    className="px-1.5 py-2 border-b border-r border-[#1D2B4E] text-center align-bottom min-w-[68px]"
                  >
                    <button
                      type="button"
                      onClick={() => onSortChange(key)}
                      className="w-full flex flex-col items-center gap-0.5 cursor-pointer group"
                      title={`Ordenar por juego ${formatDateShort(g.date)} ${matchLabel}`}
                    >
                      <span className="text-[10px] text-[#7082AD] tabular-nums leading-none">
                        {formatDateShort(g.date)}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#F4F7FC] group-hover:text-[#FDB827] leading-tight">
                        <span>{matchLabel}</span>
                        {renderSortIcon(key)}
                      </span>
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded-[3px] text-[10px] font-bold tabular-nums leading-none ${
                          g.won
                            ? "bg-emerald-500/15 text-[#34D399]"
                            : "bg-rose-500/15 text-[#F87171]"
                        }`}
                      >
                        {g.won ? "G" : "P"} {g.teamScore}-{g.rivalScore}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {renderRow(teamRow, true)}
            {sortedRows.map((r) => renderRow(r, false))}
          </tbody>
        </table>
      </div>

      {rows.length === 0 && (
        <div className="p-6 text-center text-xs text-[#9BAAD0] border-t border-[#1D2B4E]">
          No hay jugadores seleccionados para mostrar en la matriz.
        </div>
      )}

      {/* Pie informativo */}
      <div className="px-3.5 py-2 bg-[#0A1124] border-t border-[#1D2B4E] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7082AD]">
        <span>
          Toca o pasa el cursor sobre cualquier celda con actividad para ver el
          boxscore completo y el lanzador rival.
        </span>
        <span className="tabular-nums">
          Ordenado por{" "}
          {sortKey === "summary" ? "LAPSO" : "juego seleccionado"} (
          {sortDir === "desc" ? "mayor a menor" : "menor a mayor"})
        </span>
      </div>

      {/* Tooltip flotante / fijado */}
      {tooltip && tooltipStyle && (
        <div
          role="dialog"
          aria-label="Detalle del juego"
          className="fixed z-50 bg-[#0D152B] border border-[#2A3D6B] rounded-md p-3 text-xs text-[#F4F7FC] shadow-xl pointer-events-auto"
          style={tooltipStyle}
        >
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#1D2B4E]">
            <div className="min-w-0">
              <div className="font-bold text-[#F4F7FC] truncate">
                {tooltip.row.isTeam
                  ? `Equipo · ${dataset.teamAbbr}`
                  : tooltip.row.playerName}
              </div>
              <div className="text-[11px] text-[#9BAAD0] mt-0.5 tabular-nums">
                {formatDateShort(tooltip.game.date)} ·{" "}
                {tooltip.game.isHome ? "vs" : "@"} {tooltip.game.rivalAbbr} ·{" "}
                <span
                  className={
                    tooltip.game.won
                      ? "text-[#34D399] font-semibold"
                      : "text-[#F87171] font-semibold"
                  }
                >
                  {tooltip.game.won ? "G" : "P"} {tooltip.game.teamScore}-
                  {tooltip.game.rivalScore}
                </span>
              </div>
            </div>
            {tooltip.pinned && (
              <button
                type="button"
                onClick={() => setTooltip(null)}
                className="text-[#7082AD] hover:text-[#F4F7FC] p-0.5 cursor-pointer"
                aria-label="Cerrar detalle"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="pt-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#9BAAD0]">{metric.shortLabel}:</span>
              <span className="font-bold text-[#FDB827] tabular-nums">
                {tooltip.cell.formatted} ({tooltip.cell.sampleLabel})
              </span>
            </div>

            {activeBatterLine && (
              <div className="text-[11px] text-[#F4F7FC] tabular-nums bg-[#070B19] border border-[#1D2B4E] rounded px-2 py-1">
                {formatBatterBoxscore(activeBatterLine)}
              </div>
            )}

            {activePitcherLine && (
              <div className="text-[11px] text-[#F4F7FC] tabular-nums bg-[#070B19] border border-[#1D2B4E] rounded px-2 py-1">
                {formatPitcherBoxscore(activePitcherLine)}
              </div>
            )}

            {!activeBatterLine && !activePitcherLine && tooltip.cell.secondaryLabel && (
              <div className="text-[11px] text-[#F4F7FC] tabular-nums bg-[#070B19] border border-[#1D2B4E] rounded px-2 py-1">
                {tooltip.cell.secondaryLabel}
              </div>
            )}

            <div className="text-[11px] text-[#7082AD] leading-snug">
              Estadio: <span className="text-[#9BAAD0]">{tooltip.game.venue}</span>
            </div>

            {tooltip.game.opposingStarter && (
              <div className="text-[11px] text-[#7082AD] leading-snug">
                Abridor rival:{" "}
                <span className="text-[#9BAAD0] font-medium">
                  {tooltip.game.opposingStarter.name} (
                  {tooltip.game.opposingStarter.hand})
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
