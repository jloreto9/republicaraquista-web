"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BattingStats } from "@/types/sports";
import { ArrowUpDown, Download, Flame, Zap } from "lucide-react";
import { getMlbFallbackHeadshotUrl } from "@/lib/constants";
import {
  BattingHeatmapField,
  computeBattingTablePercentiles,
  getBatterPlateAppearances,
  getBatterStrikeoutPct,
  getBatterWalkPct,
  makePlayerRowKey,
} from "@/lib/percentiles-engine";
import { getHeatmapCellStyle, getPercentileColor } from "@/lib/percentile-colors";

interface BattingTableProps {
  stats: BattingStats[];
  leaguePool?: BattingStats[];
  teamGamesMap?: Record<number, number>;
  maxGames?: number;
  season?: number;
  onSelectPlayerForSplits?: (playerId: number) => void;
}

type SortField = keyof BattingStats | "bbPct" | "kPct";
type ColumnView = "all" | "traditional" | "advanced";

const COLUMN_VIEW_OPTIONS: Array<{ id: ColumnView; label: string }> = [
  { id: "all", label: "Todas" },
  { id: "traditional", label: "Tradicionales" },
  { id: "advanced", label: "Avanzadas y Stats+" },
];

const BATTING_PLUS_COLUMNS: Array<{
  field: "avgPlus" | "obpPlus" | "slgPlus" | "opsPlus" | "wobaPlus" | "wrcPlus";
  label: string;
  title: string;
}> = [
  {
    field: "avgPlus",
    label: "AVG+",
    title: "Índice ajustado de Promedio de Bateo (100 = Promedio LVBP)",
  },
  {
    field: "obpPlus",
    label: "OBP+",
    title: "Índice ajustado de Embasado (100 = Promedio LVBP)",
  },
  {
    field: "slgPlus",
    label: "SLG+",
    title: "Índice ajustado de Slugging (100 = Promedio LVBP)",
  },
  {
    field: "opsPlus",
    label: "OPS+",
    title: "OPS ajustado por parque y liga (100 = Promedio LVBP)",
  },
  {
    field: "wobaPlus",
    label: "wOBA+",
    title: "Índice ajustado de wOBA (100 = Promedio LVBP)",
  },
  {
    field: "wrcPlus",
    label: "wRC+",
    title: "Carreras Creadas Ponderadas ajustadas por parque y liga (100 = Promedio LVBP)",
  },
];

function formatRate3NoZero(val?: number): string {
  if (typeof val !== "number" || !Number.isFinite(val)) return "--";
  const fixed = val.toFixed(3);
  return val >= 0 && val < 1 ? fixed.replace(/^0(?=\.)/, "") : fixed;
}

function formatPct1(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "--";
  return `${val.toFixed(1)}%`;
}

function getPlusBadgeClass(value: number): string {
  if (value >= 130) {
    return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold";
  }
  if (value >= 110) {
    return "bg-[#FDB827]/15 text-[#FDB827] border-[#FDB827]/35 font-semibold";
  }
  if (value >= 91) {
    return "bg-[#121D3A] text-[#F4F7FC] border-[#1D2B4E]";
  }
  return "bg-rose-500/15 text-rose-300 border-rose-500/30";
}

function formatParkFactorTooltip(row: { parkFactor?: number }): string | undefined {
  const pf = row.parkFactor;
  if (typeof pf === "number" && Number.isFinite(pf) && pf > 0) {
    return `Ajustado por parque • PF efectivo: ${Math.round(pf * 100)}`;
  }
  return undefined;
}

function PlusStatBadge({
  value,
  tooltip,
}: {
  value?: number;
  tooltip?: string;
}) {
  const rounded =
    typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 0;
  if (rounded <= 0) {
    return <span className="text-[#7F91BD] tabular-nums">--</span>;
  }
  return (
    <span
      title={tooltip}
      className={`inline-flex items-center justify-center min-w-[2.25rem] px-1.5 py-0.5 rounded border text-xs tabular-nums ${getPlusBadgeClass(
        rounded
      )}`}
    >
      {rounded}
    </span>
  );
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function HeatmapNumberCell({
  display,
  pct,
  enabled,
  bold = false,
  titleExtra,
}: {
  display: string;
  pct: number | null | undefined;
  enabled: boolean;
  bold?: boolean;
  titleExtra?: string;
}) {
  const hasPct = enabled && typeof pct === "number" && Number.isFinite(pct);
  const style = hasPct ? getHeatmapCellStyle(pct) : undefined;
  const pctLabel =
    typeof pct === "number" && Number.isFinite(pct)
      ? `Percentil ${pct} LVBP`
      : undefined;
  const title = [pctLabel, titleExtra].filter(Boolean).join(" • ") || undefined;

  return (
    <td className="py-1.5 px-1.5 text-right tabular-nums" title={title}>
      <span
        style={style}
        className={`inline-block min-w-[3.1rem] text-right px-1.5 py-0.5 rounded border border-transparent ${
          bold ? "font-bold" : "font-medium"
        } ${hasPct ? "" : "text-[#F4F7FC]"}`}
      >
        {display}
      </span>
    </td>
  );
}

export function BattingTable({
  stats,
  leaguePool,
  teamGamesMap,
  maxGames,
  season,
  onSelectPlayerForSplits,
}: BattingTableProps) {
  const [sortField, setSortField] = useState<SortField>("ops");
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [columnView, setColumnView] = useState<ColumnView>("all");
  const [heatmapEnabled, setHeatmapEnabled] = useState<boolean>(true);

  const showTraditional = columnView === "all" || columnView === "traditional";
  const showAdvanced = columnView === "all" || columnView === "advanced";

  const percentileMap = useMemo(
    () =>
      computeBattingTablePercentiles(
        stats,
        leaguePool && leaguePool.length > 0 ? leaguePool : stats,
        { teamGamesMap, maxGames }
      ),
    [stats, leaguePool, teamGamesMap, maxGames]
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === "kPct" || field === "playerName");
    }
  };

  const sortedStats = useMemo(() => {
    return [...stats].sort((a, b) => {
      let valA: unknown;
      let valB: unknown;

      if (sortField === "plateAppearances") {
        valA = getBatterPlateAppearances(a);
        valB = getBatterPlateAppearances(b);
      } else if (sortField === "bbPct") {
        valA = getBatterWalkPct(a) ?? -1;
        valB = getBatterWalkPct(b) ?? -1;
      } else if (sortField === "kPct") {
        valA = getBatterStrikeoutPct(a) ?? 999;
        valB = getBatterStrikeoutPct(b) ?? 999;
      } else {
        valA = a[sortField];
        valB = b[sortField];
      }

      if (typeof valA === "string" || typeof valB === "string") {
        return sortAsc
          ? String(valA ?? "").localeCompare(String(valB ?? ""))
          : String(valB ?? "").localeCompare(String(valA ?? ""));
      }

      const numA = Number(valA ?? 0);
      const numB = Number(valB ?? 0);
      const safeA = Number.isFinite(numA) ? numA : 0;
      const safeB = Number.isFinite(numB) ? numB : 0;
      return sortAsc ? safeA - safeB : safeB - safeA;
    });
  }, [stats, sortField, sortAsc]);

  const handleExportCsv = () => {
    const headers = [
      "Rank",
      "Jugador",
      "Equipo",
      "JJ",
      "AP",
      "VB",
      "CA",
      "H",
      "2B",
      "3B",
      "HR",
      "CI",
      "BB",
      "SO",
      "GIDP",
      "BR",
      "CS",
      "AVG",
      "OBP",
      "SLG",
      "OPS",
      "ISO",
      "BABIP",
      "BB%",
      "K%",
      "wOBA",
      "OPS+",
      "wRC+",
    ];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...sortedStats.map((p, idx) =>
        [
          idx + 1,
          p.playerName,
          p.teamAbbr,
          p.games,
          getBatterPlateAppearances(p),
          p.atBats,
          p.runs,
          p.hits,
          p.doubles,
          p.triples,
          p.homeRuns,
          p.rbi,
          p.walks,
          p.strikeouts,
          p.gidp ?? 0,
          p.stolenBases,
          p.caughtStealing ?? 0,
          formatRate3NoZero(p.avg),
          formatRate3NoZero(p.obp),
          formatRate3NoZero(p.slg),
          formatRate3NoZero(p.ops),
          formatRate3NoZero(p.iso),
          formatRate3NoZero(p.babip),
          formatPct1(getBatterWalkPct(p)),
          formatPct1(getBatterStrikeoutPct(p)),
          formatRate3NoZero(p.woba),
          p.opsPlus ? Math.round(p.opsPlus) : "",
          p.wrcPlus ? Math.round(p.wrcPlus) : "",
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
    link.download = `lvbp_bateo_${season ?? "temporada"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!stats || stats.length === 0) {
    return (
      <div className="p-8 text-center rounded-md bg-[#0D152B] border border-[#1D2B4E] text-[#9BAAD0] text-sm">
        No se encontraron registros de bateo con los filtros seleccionados.
      </div>
    );
  }

  const getPct = (
    row: BattingStats,
    field: BattingHeatmapField
  ): number | null => {
    const entry = percentileMap.get(makePlayerRowKey(row.playerId, row.teamId));
    return entry ? entry[field] : null;
  };

  return (
    <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
      {/* Barra superior editorial */}
      <div className="px-3.5 py-2.5 bg-[#070B19]/80 border-b border-[#1D2B4E] flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Vista de columnas de bateo"
            className="inline-flex flex-wrap items-center gap-1 bg-[#0D152B] p-1 rounded-md border border-[#1D2B4E]"
          >
            {COLUMN_VIEW_OPTIONS.map((option) => {
              const active = columnView === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setColumnView(option.id)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827] cursor-pointer ${
                    active
                      ? "bg-[#FDB827] text-[#070B19] font-bold"
                      : "text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={heatmapEnabled}
            onClick={() => setHeatmapEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
              heatmapEnabled
                ? "bg-[#121D3A] border-[#FDB827]/50 text-[#F4F7FC]"
                : "bg-[#0D152B] border-[#1D2B4E] text-[#9BAAD0] hover:text-[#F4F7FC]"
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-[#FDB827]" />
            <span>Mapa de calor LVBP</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#0D152B] hover:bg-[#121D3A] text-[#F4F7FC] border border-[#1D2B4E] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#FDB827]" />
            <span>Exportar CSV</span>
          </button>
        </div>

        {/* Leyenda de escala de percentiles LVBP */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#9BAAD0]">
          <span className="font-medium text-[#F4F7FC]">Percentil LVBP:</span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: getPercentileColor(0) }}
              aria-hidden="true"
            />
            <span>Bajo</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: getPercentileColor(50) }}
              aria-hidden="true"
            />
            <span>Promedio</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: getPercentileColor(100) }}
              aria-hidden="true"
            />
            <span>Élite</span>
          </span>
        </div>
      </div>

      {/* Contenedor scrollable accesible con header sticky */}
      <div
        role="region"
        aria-label="Tabla de líderes de bateo LVBP"
        tabIndex={0}
        className="overflow-x-auto max-h-[75vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
      >
        <table
          className={`w-full text-left text-xs border-collapse ${
            columnView === "all" ? "min-w-[1280px]" : "min-w-[820px]"
          }`}
        >
          <thead className="sticky top-0 z-10 bg-[#070B19] border-b border-[#1D2B4E]">
            <tr className="text-[#9BAAD0] text-xs font-semibold">
              <th className="py-2.5 px-2.5 text-right w-10">#</th>
              <th
                onClick={() => handleSort("playerName")}
                className="py-2.5 px-3 text-left cursor-pointer hover:text-[#F4F7FC] sticky left-0 z-20 bg-[#070B19]"
              >
                <div className="flex items-center gap-1">
                  <span>Jugador</span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="py-2.5 px-2 text-center">Eq</th>
              <th
                onClick={() => handleSort("games")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
              >
                JJ
              </th>
              <th
                onClick={() => handleSort("plateAppearances")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#F4F7FC]"
                title="Apariciones al Plato (VB + BB + HBP + SF + SH)"
              >
                AP
              </th>
              {showTraditional && (
                <>
                  <th
                    onClick={() => handleSort("atBats")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    VB
                  </th>
                  <th
                    onClick={() => handleSort("runs")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    CA
                  </th>
                  <th
                    onClick={() => handleSort("hits")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC] text-[#F4F7FC]"
                  >
                    H
                  </th>
                  <th
                    onClick={() => handleSort("doubles")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    2B
                  </th>
                  <th
                    onClick={() => handleSort("triples")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    3B
                  </th>
                  <th
                    onClick={() => handleSort("homeRuns")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#FDB827]"
                  >
                    HR
                  </th>
                  <th
                    onClick={() => handleSort("rbi")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    CI
                  </th>
                  <th
                    onClick={() => handleSort("walks")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    BB
                  </th>
                  <th
                    onClick={() => handleSort("strikeouts")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    SO
                  </th>
                  <th
                    onClick={() => handleSort("gidp")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Bateo para Doble Play (GIDP)"
                  >
                    GIDP
                  </th>
                  <th
                    onClick={() => handleSort("stolenBases")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    BR
                  </th>
                  <th
                    onClick={() => handleSort("caughtStealing")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Atrapado Robando (CS)"
                  >
                    CS
                  </th>
                </>
              )}
              <th
                onClick={() => handleSort("avg")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#F4F7FC]"
              >
                AVG
              </th>
              <th
                onClick={() => handleSort("obp")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#F4F7FC]"
              >
                OBP
              </th>
              <th
                onClick={() => handleSort("slg")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#F4F7FC]"
              >
                SLG
              </th>
              <th
                onClick={() => handleSort("ops")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] font-bold text-[#FDB827]"
              >
                OPS
              </th>
              {showAdvanced && (
                <>
                  <th
                    onClick={() => handleSort("iso")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    ISO
                  </th>
                  <th
                    onClick={() => handleSort("babip")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    BABIP
                  </th>
                  <th
                    onClick={() => handleSort("bbPct")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Porcentaje de Boletos (BB%)"
                  >
                    BB%
                  </th>
                  <th
                    onClick={() => handleSort("kPct")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Porcentaje de Ponches (K%, menor es mejor)"
                  >
                    K%
                  </th>
                  <th
                    onClick={() => handleSort("woba")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#F4F7FC]"
                    title="Promedio Ponderado en Base (wOBA, constantes LVBP)"
                  >
                    wOBA
                  </th>
                  {BATTING_PLUS_COLUMNS.map((col) => (
                    <th
                      key={col.field}
                      onClick={() => handleSort(col.field)}
                      title={col.title}
                      className={`py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] whitespace-nowrap ${
                        sortField === col.field
                          ? "text-[#FDB827] font-bold"
                          : "text-[#9BAAD0] font-semibold"
                      }`}
                    >
                      {col.label}
                    </th>
                  ))}
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1D2B4E]/60">
            {sortedStats.map((player, idx) => {
              const isCaracas = player.teamId === 695;
              const bbPct = getBatterWalkPct(player);
              const kPct = getBatterStrikeoutPct(player);
              const playerHref = season
                ? `/jugadores?player=${player.playerId}&type=batter&season=${season}`
                : `/jugadores?player=${player.playerId}&type=batter`;

              return (
                <tr
                  key={`${player.playerId}-${player.teamId}`}
                  className={`transition-colors ${
                    isCaracas
                      ? "bg-[#101C38] hover:bg-[#142347] text-[#F4F7FC]"
                      : "hover:bg-[#121D3A]/60 text-[#F4F7FC]"
                  }`}
                >
                  <td className="py-2 px-2.5 text-right tabular-nums text-[#9BAAD0]">
                    {idx + 1}
                  </td>
                  <td
                    className={`py-2 px-3 font-semibold sticky left-0 z-10 ${
                      isCaracas ? "bg-[#101C38]" : "bg-[#0D152B]"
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
                            if (target.src !== mlbFallback && !target.src.includes("mlbstatic.com")) {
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
                  <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                    {player.games}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-semibold text-[#F4F7FC]">
                    {getBatterPlateAppearances(player)}
                  </td>
                  {showTraditional && (
                    <>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.atBats}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.runs}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums font-semibold text-[#F4F7FC]">
                        {player.hits}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.doubles}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.triples}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums font-bold text-[#FDB827]">
                        {player.homeRuns}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#F4F7FC]">
                        {player.rbi}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.walks}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.strikeouts}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.gidp ?? 0}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-emerald-400">
                        {player.stolenBases}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-rose-300">
                        {player.caughtStealing ?? 0}
                      </td>
                    </>
                  )}
                  <HeatmapNumberCell
                    display={formatRate3NoZero(player.avg)}
                    pct={getPct(player, "avg")}
                    enabled={heatmapEnabled}
                    bold
                  />
                  <HeatmapNumberCell
                    display={formatRate3NoZero(player.obp)}
                    pct={getPct(player, "obp")}
                    enabled={heatmapEnabled}
                  />
                  <HeatmapNumberCell
                    display={formatRate3NoZero(player.slg)}
                    pct={getPct(player, "slg")}
                    enabled={heatmapEnabled}
                  />
                  <HeatmapNumberCell
                    display={formatRate3NoZero(player.ops)}
                    pct={getPct(player, "ops")}
                    enabled={heatmapEnabled}
                    bold
                  />
                  {showAdvanced && (
                    <>
                      <HeatmapNumberCell
                        display={formatRate3NoZero(player.iso)}
                        pct={getPct(player, "iso")}
                        enabled={heatmapEnabled}
                      />
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {formatRate3NoZero(player.babip)}
                      </td>
                      <HeatmapNumberCell
                        display={formatPct1(bbPct)}
                        pct={getPct(player, "bbPct")}
                        enabled={heatmapEnabled}
                      />
                      <HeatmapNumberCell
                        display={formatPct1(kPct)}
                        pct={getPct(player, "kPct")}
                        enabled={heatmapEnabled}
                      />
                      <HeatmapNumberCell
                        display={formatRate3NoZero(player.woba)}
                        pct={getPct(player, "woba")}
                        enabled={heatmapEnabled}
                        bold
                      />
                      {BATTING_PLUS_COLUMNS.map((col) => {
                        const parkTooltip =
                          col.field === "opsPlus" || col.field === "wrcPlus"
                            ? formatParkFactorTooltip(
                                player as { parkFactor?: number }
                              )
                            : undefined;

                        if (col.field === "wrcPlus" && heatmapEnabled) {
                          return (
                            <HeatmapNumberCell
                              key={col.field}
                              display={
                                typeof player.wrcPlus === "number" &&
                                Number.isFinite(player.wrcPlus) &&
                                player.wrcPlus > 0
                                  ? String(Math.round(player.wrcPlus))
                                  : "--"
                              }
                              pct={getPct(player, "wrcPlus")}
                              enabled={heatmapEnabled}
                              bold
                              titleExtra={parkTooltip}
                            />
                          );
                        }

                        return (
                          <td key={col.field} className="py-2 px-2 text-right">
                            <PlusStatBadge
                              value={player[col.field]}
                              tooltip={parkTooltip}
                            />
                          </td>
                        );
                      })}
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
