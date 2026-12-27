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
type ColumnView = "basic" | "advanced";

const COLUMN_VIEW_OPTIONS: Array<{ id: ColumnView; label: string }> = [
  { id: "basic", label: "Básico" },
  { id: "advanced", label: "Avanzado" },
];

function formatRate3NoZero(val?: number): string {
  if (typeof val !== "number" || !Number.isFinite(val)) return "--";
  const fixed = val.toFixed(3);
  return val >= 0 && val < 1 ? fixed.replace(/^0(?=\.)/, "") : fixed;
}

function getPlusBadgeClass(value: number): string {
  if (value >= 130) {
    return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold";
  }
  if (value >= 110) {
    return "bg-[#FDB827]/15 text-[#FDB827] border-[#FDB827]/35 font-semibold";
  }
  if (value >= 91) {
    return "bg-[#17223B] text-[#F4F7FC] border-white/[0.08]";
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
  const [columnView, setColumnView] = useState<ColumnView>("basic");
  const [heatmapEnabled, setHeatmapEnabled] = useState<boolean>(true);

  const isAdvanced = columnView === "advanced";
  const applyHeatmap = isAdvanced && heatmapEnabled;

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
      "H",
      "2B",
      "3B",
      "HR",
      "CI",
      "BB",
      "K",
      "AVG",
      "OBP",
      "SLG",
      "OPS",
      "ISO",
      "BABIP",
      "wOBA",
      "wRC+",
      "OPS+",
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
          p.hits,
          p.doubles,
          p.triples,
          p.homeRuns,
          p.rbi,
          p.walks,
          p.strikeouts,
          formatRate3NoZero(p.avg),
          formatRate3NoZero(p.obp),
          formatRate3NoZero(p.slg),
          formatRate3NoZero(p.ops),
          formatRate3NoZero(p.iso),
          formatRate3NoZero(p.babip),
          formatRate3NoZero(p.woba),
          p.wrcPlus ? Math.round(p.wrcPlus) : "",
          p.opsPlus ? Math.round(p.opsPlus) : "",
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
      <div className="p-8 text-center rounded-xl bg-[#11192E] border border-white/[0.07] text-[#9BAAD0] text-sm">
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
    <div className="rounded-xl bg-[#11192E] border border-white/[0.07] overflow-hidden">
      {/* Barra superior con Toggle Básico / Avanzado */}
      <div className="px-3.5 py-2.5 bg-[#080D1A]/75 border-b border-white/[0.07] flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Nivel de detalle de columnas de bateo"
            className="inline-flex items-center gap-1 bg-[#0B1224] p-1 rounded-lg border border-white/[0.07]"
          >
            {COLUMN_VIEW_OPTIONS.map((option) => {
              const active = columnView === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setColumnView(option.id)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827] cursor-pointer ${
                    active
                      ? "bg-[#FDB827] text-[#080D1A] font-bold"
                      : "text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#17223B]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {isAdvanced && (
            <button
              type="button"
              aria-pressed={heatmapEnabled}
              onClick={() => setHeatmapEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                heatmapEnabled
                  ? "bg-[#17223B] border-[#FDB827]/50 text-[#F4F7FC]"
                  : "bg-[#0B1224] border-white/[0.07] text-[#9BAAD0] hover:text-[#F4F7FC]"
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-[#FDB827]" />
              <span>Mapa de calor LVBP</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0B1224] hover:bg-[#17223B] text-[#F4F7FC] border border-white/[0.07] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#FDB827]" />
            <span>Exportar CSV</span>
          </button>
        </div>

        {/* Leyenda compacta en modo Avanzado */}
        {isAdvanced ? (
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
        ) : (
          <span className="text-xs text-[#7F91BD] hidden sm:inline">
            Cambia a Avanzado para ver wOBA, wRC+, OPS+ y mapa de calor LVBP
          </span>
        )}
      </div>

      <p className="sm:hidden px-3.5 py-1.5 text-xs text-[#7F91BD] bg-[#0B1224] border-b border-white/[0.06]">
        Desliza de lado · toca una columna para ordenar
      </p>

      {/* Contenedor scrollable accesible con header sticky */}
      <div
        role="region"
        aria-label="Tabla de líderes de bateo LVBP"
        tabIndex={0}
        className="overflow-x-auto max-h-[75vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
      >
        <table
          className={`w-full text-left text-xs border-collapse ${
            isAdvanced ? "min-w-[1220px]" : "min-w-[740px]"
          }`}
        >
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
              <th className="py-2.5 px-2 text-center">Equipo</th>
              <th
                onClick={() => handleSort("games")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
              >
                JJ
              </th>
              {isAdvanced && (
                <th
                  onClick={() => handleSort("plateAppearances")}
                  className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#F4F7FC]"
                  title="Apariciones al Plato (VB + BB + HBP + SF + SH)"
                >
                  AP
                </th>
              )}
              <th
                onClick={() => handleSort("atBats")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
              >
                VB
              </th>
              <th
                onClick={() => handleSort("hits")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC] text-[#F4F7FC]"
              >
                H
              </th>
              {isAdvanced && (
                <>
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
                </>
              )}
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
              {isAdvanced && (
                <>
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
                    K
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
              {isAdvanced && (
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
                    onClick={() => handleSort("woba")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] text-[#F4F7FC]"
                    title="Promedio Ponderado en Base (wOBA, constantes LVBP)"
                  >
                    wOBA
                  </th>
                  <th
                    onClick={() => handleSort("wrcPlus")}
                    title="Carreras Creadas Ponderadas ajustadas por parque y liga (100 = Promedio LVBP)"
                    className={`py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] whitespace-nowrap ${
                      sortField === "wrcPlus"
                        ? "text-[#FDB827] font-bold"
                        : "text-[#9BAAD0] font-semibold"
                    }`}
                  >
                    wRC+
                  </th>
                  <th
                    onClick={() => handleSort("opsPlus")}
                    title="OPS ajustado por parque y liga (100 = Promedio LVBP)"
                    className={`py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] whitespace-nowrap ${
                      sortField === "opsPlus"
                        ? "text-[#FDB827] font-bold"
                        : "text-[#9BAAD0] font-semibold"
                    }`}
                  >
                    OPS+
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {sortedStats.map((player, idx) => {
              const isCaracas = player.teamId === 695;
              const playerHref = season
                ? `/jugadores?player=${player.playerId}&type=batter&season=${season}`
                : `/jugadores?player=${player.playerId}&type=batter`;
              const parkTooltip = formatParkFactorTooltip(player);

              return (
                <tr
                  key={`${player.playerId}-${player.teamId}`}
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
                      <div className="w-6 h-6 rounded-full overflow-hidden bg-[#080D1A] border border-white/[0.1] relative shrink-0">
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
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs bg-[#080D1A] hover:bg-[#FDB827] text-[#9BAAD0] hover:text-[#080D1A] border border-white/[0.08] transition-colors shrink-0 cursor-pointer"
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
                  {isAdvanced && (
                    <td className="py-2 px-2 text-right tabular-nums font-semibold text-[#F4F7FC]">
                      {getBatterPlateAppearances(player)}
                    </td>
                  )}
                  <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                    {player.atBats}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-semibold text-[#F4F7FC]">
                    {player.hits}
                  </td>
                  {isAdvanced && (
                    <>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.doubles}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.triples}
                      </td>
                    </>
                  )}
                  <td className="py-2 px-2 text-right tabular-nums font-bold text-[#FDB827]">
                    {player.homeRuns}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-[#F4F7FC]">
                    {player.rbi}
                  </td>
                  {isAdvanced && (
                    <>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.walks}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {player.strikeouts}
                      </td>
                    </>
                  )}
                  <HeatmapNumberCell
                    display={formatRate3NoZero(player.avg)}
                    pct={getPct(player, "avg")}
                    enabled={applyHeatmap}
                    bold
                  />
                  <HeatmapNumberCell
                    display={formatRate3NoZero(player.obp)}
                    pct={getPct(player, "obp")}
                    enabled={applyHeatmap}
                  />
                  <HeatmapNumberCell
                    display={formatRate3NoZero(player.slg)}
                    pct={getPct(player, "slg")}
                    enabled={applyHeatmap}
                  />
                  <HeatmapNumberCell
                    display={formatRate3NoZero(player.ops)}
                    pct={getPct(player, "ops")}
                    enabled={applyHeatmap}
                    bold
                  />
                  {isAdvanced && (
                    <>
                      <HeatmapNumberCell
                        display={formatRate3NoZero(player.iso)}
                        pct={getPct(player, "iso")}
                        enabled={applyHeatmap}
                      />
                      <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                        {formatRate3NoZero(player.babip)}
                      </td>
                      <HeatmapNumberCell
                        display={formatRate3NoZero(player.woba)}
                        pct={getPct(player, "woba")}
                        enabled={applyHeatmap}
                        bold
                      />
                      {applyHeatmap ? (
                        <HeatmapNumberCell
                          display={
                            typeof player.wrcPlus === "number" &&
                            Number.isFinite(player.wrcPlus) &&
                            player.wrcPlus > 0
                              ? String(Math.round(player.wrcPlus))
                              : "--"
                          }
                          pct={getPct(player, "wrcPlus")}
                          enabled={applyHeatmap}
                          bold
                          titleExtra={parkTooltip}
                        />
                      ) : (
                        <td className="py-2 px-2 text-right">
                          <PlusStatBadge value={player.wrcPlus} tooltip={parkTooltip} />
                        </td>
                      )}
                      <td className="py-2 px-2 text-right">
                        <PlusStatBadge value={player.opsPlus} tooltip={parkTooltip} />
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
  );
}
