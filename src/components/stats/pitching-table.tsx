"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { PitchingStats } from "@/types/sports";
import { ArrowUpDown, Download, Flame, Zap } from "lucide-react";
import { getMlbFallbackHeadshotUrl } from "@/lib/constants";
import {
  PitchingHeatmapField,
  computePercentileRank,
  computePitchingTablePercentiles,
  getPitcherHrPer9,
  getPitcherStrikeoutPct,
  getPitcherWalkPct,
  makePlayerRowKey,
  resolveQualifiedPitchers,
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

type SortField = keyof PitchingStats | "hrPer9" | "kPct" | "bbPct" | "fipMinus";
type ColumnView = "basic" | "advanced";

const COLUMN_VIEW_OPTIONS: Array<{ id: ColumnView; label: string }> = [
  { id: "basic", label: "Básico" },
  { id: "advanced", label: "Avanzado" },
];

function getPitcherFipMinus(row: PitchingStats): number | null {
  if (typeof row.fipPlus === "number" && Number.isFinite(row.fipPlus) && row.fipPlus > 0) {
    return Math.max(1, Math.round(10000 / row.fipPlus));
  }
  return null;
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
    return "bg-[#17223B] text-[#F4F7FC] border-white/[0.08]";
  }
  return "bg-rose-500/15 text-rose-300 border-rose-500/30";
}

function getMinusBadgeClass(value: number): string {
  if (value <= 77) {
    return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold";
  }
  if (value <= 91) {
    return "bg-[#FDB827]/15 text-[#FDB827] border-[#FDB827]/35 font-semibold";
  }
  if (value <= 109) {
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

function MinusStatBadge({
  value,
  tooltip,
}: {
  value: number | null;
  tooltip?: string;
}) {
  if (value === null || !Number.isFinite(value) || value <= 0) {
    return <span className="text-[#7F91BD] tabular-nums">--</span>;
  }
  return (
    <span
      title={tooltip}
      className={`inline-flex items-center justify-center min-w-[2.25rem] px-1.5 py-0.5 rounded border text-xs tabular-nums ${getMinusBadgeClass(
        value
      )}`}
    >
      {value}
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
  const [columnView, setColumnView] = useState<ColumnView>("basic");
  const [heatmapEnabled, setHeatmapEnabled] = useState<boolean>(true);

  const isAdvanced = columnView === "advanced";
  const applyHeatmap = isAdvanced && heatmapEnabled;

  const { percentileMap, extraPctMap } = useMemo(() => {
    const basePool = leaguePool && leaguePool.length > 0 ? leaguePool : stats;
    const baseMap = computePitchingTablePercentiles(stats, basePool, {
      teamGamesMap,
      maxGames,
    });
    const { qualified } = resolveQualifiedPitchers(basePool, {
      teamGamesMap,
      maxGames,
    });
    const hr9Pool = qualified.map((r) => getPitcherHrPer9(r));
    const kPctPool = qualified.map((r) => getPitcherStrikeoutPct(r));
    const bbPctPool = qualified.map((r) => getPitcherWalkPct(r));
    const fipMinusPool = qualified.map((r) => getPitcherFipMinus(r));

    const extras = new Map<
      string,
      {
        hrPer9: number | null;
        kPct: number | null;
        bbPct: number | null;
        fipMinus: number | null;
      }
    >();

    for (const row of stats) {
      extras.set(makePlayerRowKey(row.playerId, row.teamId), {
        hrPer9: computePercentileRank(getPitcherHrPer9(row), hr9Pool, {
          lowerIsBetter: true,
        }),
        kPct: computePercentileRank(getPitcherStrikeoutPct(row), kPctPool),
        bbPct: computePercentileRank(getPitcherWalkPct(row), bbPctPool, {
          lowerIsBetter: true,
        }),
        fipMinus: computePercentileRank(getPitcherFipMinus(row), fipMinusPool, {
          lowerIsBetter: true,
        }),
      });
    }

    return { percentileMap: baseMap, extraPctMap: extras };
  }, [stats, leaguePool, teamGamesMap, maxGames]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(
        field === "era" ||
          field === "whip" ||
          field === "fip" ||
          field === "fipMinus" ||
          field === "bbPer9" ||
          field === "bbPct" ||
          field === "hrPer9" ||
          field === "playerName"
      );
    }
  };

  const sortedStats = useMemo(() => {
    return [...stats].sort((a, b) => {
      let valA: unknown;
      let valB: unknown;

      if (sortField === "inningsDisplay") {
        valA = a.inningsPitched;
        valB = b.inningsPitched;
      } else if (sortField === "hrPer9") {
        valA = getPitcherHrPer9(a) ?? 999;
        valB = getPitcherHrPer9(b) ?? 999;
      } else if (sortField === "kPct") {
        valA = getPitcherStrikeoutPct(a) ?? -1;
        valB = getPitcherStrikeoutPct(b) ?? -1;
      } else if (sortField === "bbPct") {
        valA = getPitcherWalkPct(a) ?? 999;
        valB = getPitcherWalkPct(b) ?? 999;
      } else if (sortField === "fipMinus") {
        valA = getPitcherFipMinus(a) ?? 999;
        valB = getPitcherFipMinus(b) ?? 999;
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
      "Lanzador",
      "Equipo",
      "JJ",
      "G",
      "P",
      "S",
      "IP",
      "H",
      "CL",
      "BB",
      "K",
      "ERA",
      "WHIP",
      "FIP",
      "K/9",
      "BB/9",
      "HR/9",
      "K%",
      "BB%",
      "ERA+",
      "FIP-",
    ];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...sortedStats.map((p, idx) =>
        [
          idx + 1,
          p.playerName,
          p.teamAbbr,
          p.games,
          p.wins ?? 0,
          p.losses ?? 0,
          p.saves ?? 0,
          p.inningsDisplay,
          p.hits,
          p.earnedRuns,
          p.walks,
          p.strikeouts,
          p.era.toFixed(2),
          p.whip.toFixed(2),
          typeof p.fip === "number" && Number.isFinite(p.fip) ? p.fip.toFixed(2) : "",
          p.kPer9.toFixed(1),
          p.bbPer9.toFixed(1),
          getPitcherHrPer9(p)?.toFixed(2) ?? "",
          formatPct1(getPitcherStrikeoutPct(p)),
          formatPct1(getPitcherWalkPct(p)),
          p.eraPlus ? Math.round(p.eraPlus) : "",
          getPitcherFipMinus(p) ?? "",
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
      <div className="p-8 text-center rounded-xl bg-[#11192E] border border-white/[0.07] text-[#9BAAD0] text-sm">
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
    <div className="rounded-xl bg-[#11192E] border border-white/[0.07] overflow-hidden">
      {/* Barra superior con Toggle Básico / Avanzado */}
      <div className="px-3.5 py-2.5 bg-[#080D1A]/75 border-b border-white/[0.07] flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Nivel de detalle de columnas de pitcheo"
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
            <span className="font-medium text-[#F4F7FC]">
              Percentil LVBP (ERA/WHIP/FIP/FIP- invertidos):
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
        ) : (
          <span className="text-xs text-[#7F91BD] hidden sm:inline">
            Cambia a Avanzado para ver FIP, K%, BB%, ERA+, FIP- y mapa de calor LVBP
          </span>
        )}
      </div>

      <p className="sm:hidden px-3.5 py-1.5 text-xs text-[#7F91BD] bg-[#0B1224] border-b border-white/[0.06]">
        Desliza de lado · toca una columna para ordenar
      </p>

      {/* Contenedor scrollable accesible con header sticky */}
      <div
        role="region"
        aria-label="Tabla de líderes de pitcheo LVBP"
        tabIndex={0}
        className="overflow-x-auto max-h-[75vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
      >
        <table
          className={`w-full text-left text-xs border-collapse ${
            isAdvanced ? "min-w-[1160px]" : "min-w-[740px]"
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
              <th
                onClick={() => handleSort("wins")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                title="Ganados y Perdidos"
              >
                G-P
              </th>
              <th
                onClick={() => handleSort("saves")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                title="Salvados"
              >
                S
              </th>
              <th
                onClick={() => handleSort("inningsPitched")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC] text-[#F4F7FC]"
              >
                IP
              </th>
              <th
                onClick={() => handleSort("hits")}
                className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
              >
                H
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
                K
              </th>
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
              {isAdvanced && (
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
                    onClick={() => handleSort("hrPer9")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Jonrones permitidos por cada 9 entradas (menor es mejor)"
                  >
                    HR/9
                  </th>
                  <th
                    onClick={() => handleSort("kPct")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Porcentaje de ponches sobre bateadores enfrentados"
                  >
                    K%
                  </th>
                  <th
                    onClick={() => handleSort("bbPct")}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#F4F7FC]"
                    title="Porcentaje de boletos otorgados (menor es mejor)"
                  >
                    BB%
                  </th>
                  <th
                    onClick={() => handleSort("eraPlus")}
                    title="Efectividad ajustada por parque y liga (>100 es mejor, 100 = Promedio LVBP)"
                    className={`py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] whitespace-nowrap ${
                      sortField === "eraPlus"
                        ? "text-[#FDB827] font-bold"
                        : "text-[#9BAAD0] font-semibold"
                    }`}
                  >
                    ERA+
                  </th>
                  <th
                    onClick={() => handleSort("fipMinus")}
                    title="FIP ajustado por parque y liga (<100 es mejor, 100 = Promedio LVBP)"
                    className={`py-2.5 px-2 text-right cursor-pointer hover:text-[#FDB827] whitespace-nowrap ${
                      sortField === "fipMinus"
                        ? "text-[#FDB827] font-bold"
                        : "text-[#9BAAD0] font-semibold"
                    }`}
                  >
                    FIP-
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {sortedStats.map((pitcher, idx) => {
              const isCaracas = pitcher.teamId === 695;
              const playerHref = season
                ? `/jugadores?player=${pitcher.playerId}&type=pitcher&season=${season}`
                : `/jugadores?player=${pitcher.playerId}&type=pitcher`;
              const rowKey = makePlayerRowKey(pitcher.playerId, pitcher.teamId);
              const extraPcts = extraPctMap.get(rowKey);
              const hr9 = getPitcherHrPer9(pitcher);
              const kPct = getPitcherStrikeoutPct(pitcher);
              const bbPct = getPitcherWalkPct(pitcher);
              const fipMinus = getPitcherFipMinus(pitcher);
              const parkTooltip = formatParkFactorTooltip(pitcher);

              return (
                <tr
                  key={rowKey}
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
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs bg-[#080D1A] hover:bg-[#FDB827] text-[#9BAAD0] hover:text-[#080D1A] border border-white/[0.08] transition-colors shrink-0 cursor-pointer"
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
                  <td className="py-2 px-2 text-right tabular-nums text-[#F4F7FC] whitespace-nowrap">
                    {pitcher.wins ?? 0}-{pitcher.losses ?? 0}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                    {pitcher.saves ?? 0}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-semibold text-[#F4F7FC]">
                    {pitcher.inningsDisplay}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-[#9BAAD0]">
                    {pitcher.hits}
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
                  <HeatmapNumberCell
                    display={pitcher.era.toFixed(2)}
                    pct={getPct(pitcher, "era")}
                    enabled={applyHeatmap}
                    bold
                  />
                  <HeatmapNumberCell
                    display={pitcher.whip.toFixed(2)}
                    pct={getPct(pitcher, "whip")}
                    enabled={applyHeatmap}
                  />
                  {isAdvanced && (
                    <>
                      <HeatmapNumberCell
                        display={
                          typeof pitcher.fip === "number" && Number.isFinite(pitcher.fip)
                            ? pitcher.fip.toFixed(2)
                            : "--"
                        }
                        pct={getPct(pitcher, "fip")}
                        enabled={applyHeatmap}
                        bold
                      />
                      <HeatmapNumberCell
                        display={pitcher.kPer9.toFixed(1)}
                        pct={getPct(pitcher, "kPer9")}
                        enabled={applyHeatmap}
                      />
                      <HeatmapNumberCell
                        display={pitcher.bbPer9.toFixed(1)}
                        pct={getPct(pitcher, "bbPer9")}
                        enabled={applyHeatmap}
                      />
                      <HeatmapNumberCell
                        display={hr9 !== null ? hr9.toFixed(2) : "--"}
                        pct={extraPcts?.hrPer9}
                        enabled={applyHeatmap}
                      />
                      <HeatmapNumberCell
                        display={formatPct1(kPct)}
                        pct={extraPcts?.kPct}
                        enabled={applyHeatmap}
                      />
                      <HeatmapNumberCell
                        display={formatPct1(bbPct)}
                        pct={extraPcts?.bbPct}
                        enabled={applyHeatmap}
                      />
                      {applyHeatmap ? (
                        <>
                          <HeatmapNumberCell
                            display={
                              typeof pitcher.eraPlus === "number" &&
                              Number.isFinite(pitcher.eraPlus) &&
                              pitcher.eraPlus > 0
                                ? String(Math.round(pitcher.eraPlus))
                                : "--"
                            }
                            pct={getPct(pitcher, "eraPlus")}
                            enabled={applyHeatmap}
                            bold
                            titleExtra={parkTooltip}
                          />
                          <HeatmapNumberCell
                            display={fipMinus !== null ? String(fipMinus) : "--"}
                            pct={extraPcts?.fipMinus}
                            enabled={applyHeatmap}
                            bold
                            titleExtra={parkTooltip}
                          />
                        </>
                      ) : (
                        <>
                          <td className="py-2 px-2 text-right">
                            <PlusStatBadge value={pitcher.eraPlus} tooltip={parkTooltip} />
                          </td>
                          <td className="py-2 px-2 text-right">
                            <MinusStatBadge value={fipMinus} tooltip={parkTooltip} />
                          </td>
                        </>
                      )}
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
