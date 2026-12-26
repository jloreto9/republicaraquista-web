"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { PitchingStats } from "@/types/sports";
import { ArrowUpDown, Download, Flame, Zap } from "lucide-react";
import { getMlbFallbackHeadshotUrl } from "@/lib/constants";
import {
  PitchingHeatmapField,
  computePitchingTablePercentiles,
  makePlayerRowKey,
} from "@/lib/percentiles-engine";
import { getHeatmapCellStyle, getPercentileColor } from "@/lib/percentile-colors";

interface PitchingTableProps {
  stats: PitchingStats[];
  leaguePool?: PitchingStats[];
  teamGamesMap?: Record<number, number>;
  maxGames?: number;
  season?: number;
  onSelectPlayerForSplits?: (playerId: number) => void;
}

type SortField = keyof PitchingStats;
type ColumnView = "all" | "traditional" | "advanced";

const COLUMN_VIEW_OPTIONS: Array<{ id: ColumnView; label: string }> = [
  { id: "all", label: "Todas" },
  { id: "traditional", label: "Tradicionales" },
  { id: "advanced", label: "Avanzadas y Stats+" },
];

const PITCHING_PLUS_COLUMNS: Array<{
  field: "eraPlus" | "whipPlus" | "fipPlus";
  label: string;
  title: string;
}> = [
  {
    field: "eraPlus",
    label: "ERA+",
    title: "Efectividad ajustada por parque y liga (>100 es mejor, 100 = Promedio LVBP)",
  },
  {
    field: "whipPlus",
    label: "WHIP+",
    title: "Índice ajustado de WHIP (>100 es mejor, 100 = Promedio LVBP)",
  },
  {
    field: "fipPlus",
    label: "FIP+",
    title: "FIP ajustado por parque y liga (>100 es mejor, 100 = Promedio LVBP)",
  },
];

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

export function PitchingTable({
  stats,
  leaguePool,
  teamGamesMap,
  maxGames,
  season,
  onSelectPlayerForSplits,
}: PitchingTableProps) {
  const [sortField, setSortField] = useState<SortField>("era");
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [columnView, setColumnView] = useState<ColumnView>("all");
  const [heatmapEnabled, setHeatmapEnabled] = useState<boolean>(true);

  const showTraditional = columnView === "all" || columnView === "traditional";
  const showAdvanced = columnView === "all" || columnView === "advanced";

  const percentileMap = useMemo(
    () =>
      computePitchingTablePercentiles(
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
      setSortAsc(
        field === "era" ||
          field === "whip" ||
          field === "fip" ||
          field === "bbPer9" ||
          field === "playerName"
      );
    }
  };

  const sortedStats = useMemo(() => {
    return [...stats].sort((a, b) => {
      let valA: unknown = a[sortField];
      let valB: unknown = b[sortField];

      if (sortField === "inningsDisplay") {
        valA = a.inningsPitched;
        valB = b.inningsPitched;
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
      "Lanzador",
      "Equipo",
      "JJ",
      "JI",
      "IP",
      "H",
      "C",
      "CL",
      "BB",
      "SO",
      "HR",
      "GIDP",
      "ERA",
      "WHIP",
      "K/9",
      "BB/9",
      "K/BB",
      "FIP",
      "ERA+",
      "WHIP+",
      "FIP+",
    ];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...sortedStats.map((p, idx) =>
        [
          idx + 1,
          p.playerName,
          p.teamAbbr,
          p.games,
          p.gamesStarted,
          p.inningsDisplay,
          p.hits,
          p.runs,
          p.earnedRuns,
          p.walks,
          p.strikeouts,
          p.homeRuns,
          p.gidp ?? 0,
          p.era.toFixed(2),
          p.whip.toFixed(2),
          p.kPer9.toFixed(1),
          p.bbPer9.toFixed(1),
          p.kToBb.toFixed(2),
          typeof p.fip === "number" && Number.isFinite(p.fip) ? p.fip.toFixed(2) : "",
          p.eraPlus ? Math.round(p.eraPlus) : "",
          p.whipPlus ? Math.round(p.whipPlus) : "",
          p.fipPlus ? Math.round(p.fipPlus) : "",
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
    link.download = `lvbp_pitcheo_${season ?? "temporada"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!stats || stats.length === 0) {
    return (
      <div className="p-8 text-center rounded-md bg-[#0D152B] border border-[#1D2B4E] text-[#9BAAD0] text-sm">
        No se encontraron registros de pitcheo con los filtros seleccionados.
      </div>
    );
  }

  const getPct = (
    row: PitchingStats,
    field: PitchingHeatmapField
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
            aria-label="Vista de columnas de pitcheo"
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

        {/* Leyenda de percentiles LVBP */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#9BAAD0]">
          <span className="font-medium text-[#F4F7FC]">
            Percentil LVBP (ERA/WHIP/FIP invertidos):
          </span>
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
        aria-label="Tabla de líderes de pitcheo LVBP"
        tabIndex={0}
        className="overflow-x-auto max-h-[75vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
      >
        <table
          className={`w-full text-left text-xs border-collapse ${
            columnView === "all" ? "min-w-[1040px]" : "min-w-[780px]"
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
                  <span>Lanzador</span>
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
                onClick={() => handleSort("gamesStarted")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
              >
                JI
              </th>
              <th
                onClick={() => handleSort("inningsPitched")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC] text-[#F4F7FC]"
              >
                IP
              </th>
              {showTraditional && (
                <>
                  <th
                    onClick={() => handleSort("hits")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    H
                  </th>
                  <th
                    onClick={() => handleSort("runs")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    C
                  </th>
                  <th
                    onClick={() => handleSort("earnedRuns")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    CL
                  </th>
                  <th
                    onClick={() => handleSort("walks")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    BB
                  </th>
                  <th
                    onClick={() => handleSort("strikeouts")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#FDB827]"
                  >
                    SO
                  </th>
                  <th
                    onClick={() => handleSort("homeRuns")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                  >
                    HR
                  </th>
                  <th
                    onClick={() => handleSort("gidp")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Doble Plays Inducidos (GIDP)"
                  >
                    GIDP
                  </th>
                </>
              )}
              <th
                onClick={() => handleSort("era")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] font-bold text-[#FDB827]"
              >
                ERA
              </th>
              <th
                onClick={() => handleSort("whip")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#F4F7FC]"
              >
                WHIP
              </th>
              <th
                onClick={() => handleSort("kPer9")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
              >
                K/9
              </th>
              <th
                onClick={() => handleSort("bbPer9")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
              >
                BB/9
              </th>
              <th
                onClick={() => handleSort("kToBb")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
              >
                K/BB
              </th>
              {showAdvanced && (
                <>
                  <th
                    onClick={() => handleSort("fip")}
                    className={`py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] ${
                      sortField === "fip" ? "text-[#FDB827] font-bold" : "text-[#F4F7FC]"
                    }`}
                    title="Pitcheo Independiente de Fildeo (FIP, menor es mejor)"
                  >
                    FIP
                  </th>
                  {PITCHING_PLUS_COLUMNS.map((col) => (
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
            {sortedStats.map((pitcher, idx) => {
              const isCaracas = pitcher.teamId === 695;
              const playerHref = season
                ? `/jugadores?player=${pitcher.playerId}&type=pitcher&season=${season}`
                : `/jugadores?player=${pitcher.playerId}&type=pitcher`;

              return (
                <tr
                  key={`${pitcher.playerId}-${pitcher.teamId}`}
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
                          src={pitcher.playerAvatar}
                          alt={pitcher.playerName}
                          width={24}
                          height={24}
                          className="object-cover"
                          unoptimized
                          onError={(e) => {
                            const target = e.currentTarget;
                            const mlbFallback = getMlbFallbackHeadshotUrl(pitcher.playerId);
                            if (target.src !== mlbFallback && !target.src.includes("mlbstatic.com")) {
                              target.src = mlbFallback;
                            } else if (target.src !== pitcher.teamLogo) {
                              target.src = pitcher.teamLogo;
                            }
                          }}
                        />
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Link
                          href={playerHref}
                          title={`Ver perfil y percentiles de ${pitcher.playerName}`}
                          className={`hover:underline truncate ${
                            isCaracas ? "text-[#FDB827]" : "text-[#F4F7FC]"
                          }`}
                        >
                          {pitcher.playerName}
                        </Link>
                        {onSelectPlayerForSplits && (
                          <button
                            type="button"
                            onClick={() => onSelectPlayerForSplits(pitcher.playerId)}
                            title={`Ver splits de ${pitcher.playerName}`}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs bg-[#070B19] hover:bg-[#FDB827] text-[#9BAAD0] hover:text-[#070B19] border border-[#1D2B4E] transition-colors shrink-0 cursor-pointer"
                          >
                            <Zap className="w-3 h-3" />
                            <span className="sr-only">Ver splits de {pitcher.playerName}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-2 px-2 text-center">
                    <div className="inline-flex items-center justify-center gap-1">
                      <div className="w-4 h-4 relative shrink-0">
                        <Image
                          src={pitcher.teamLogo}
                          alt={pitcher.teamAbbr}
                          width={16}
                          height={16}
                          className="object-contain"
                        />
                      </div>
                      <span className="text-xs text-[#9BAAD0] font-semibold">
                        {pitcher.teamAbbr}
                      </span>
                    </div>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                    {pitcher.games}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                    {pitcher.gamesStarted}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-semibold text-[#F4F7FC]">
                    {pitcher.inningsDisplay}
                  </td>
                  {showTraditional && (
                    <>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {pitcher.hits}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {pitcher.runs}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {pitcher.earnedRuns}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {pitcher.walks}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums font-bold text-[#FDB827]">
                        {pitcher.strikeouts}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {pitcher.homeRuns}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {pitcher.gidp ?? 0}
                      </td>
                    </>
                  )}
                  <HeatmapNumberCell
                    display={pitcher.era.toFixed(2)}
                    pct={getPct(pitcher, "era")}
                    enabled={heatmapEnabled}
                    bold
                  />
                  <HeatmapNumberCell
                    display={pitcher.whip.toFixed(2)}
                    pct={getPct(pitcher, "whip")}
                    enabled={heatmapEnabled}
                  />
                  <HeatmapNumberCell
                    display={pitcher.kPer9.toFixed(1)}
                    pct={getPct(pitcher, "kPer9")}
                    enabled={heatmapEnabled}
                  />
                  <HeatmapNumberCell
                    display={pitcher.bbPer9.toFixed(1)}
                    pct={getPct(pitcher, "bbPer9")}
                    enabled={heatmapEnabled}
                  />
                  <HeatmapNumberCell
                    display={pitcher.kToBb.toFixed(1)}
                    pct={getPct(pitcher, "kToBb")}
                    enabled={heatmapEnabled}
                  />
                  {showAdvanced && (
                    <>
                      <HeatmapNumberCell
                        display={
                          typeof pitcher.fip === "number" && Number.isFinite(pitcher.fip)
                            ? pitcher.fip.toFixed(2)
                            : "--"
                        }
                        pct={getPct(pitcher, "fip")}
                        enabled={heatmapEnabled}
                        bold
                      />
                      {PITCHING_PLUS_COLUMNS.map((col) => {
                        const parkTooltip =
                          col.field === "eraPlus" || col.field === "fipPlus"
                            ? formatParkFactorTooltip(
                                pitcher as { parkFactor?: number }
                              )
                            : undefined;

                        if (
                          (col.field === "eraPlus" || col.field === "fipPlus") &&
                          heatmapEnabled
                        ) {
                          const val = pitcher[col.field];
                          return (
                            <HeatmapNumberCell
                              key={col.field}
                              display={
                                typeof val === "number" && Number.isFinite(val) && val > 0
                                  ? String(Math.round(val))
                                  : "--"
                              }
                              pct={getPct(pitcher, col.field)}
                              enabled={heatmapEnabled}
                              bold
                              titleExtra={parkTooltip}
                            />
                          );
                        }

                        return (
                          <td key={col.field} className="py-2 px-2 text-right">
                            <PlusStatBadge
                              value={pitcher[col.field]}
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
