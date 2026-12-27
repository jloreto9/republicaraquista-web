import Link from "next/link";
import { BattingStats, PitchingStats } from "@/types/sports";
import {
  computeBattingTablePercentiles,
  computePitchingTablePercentiles,
  makePlayerRowKey,
  resolveQualifiedBatters,
  resolveQualifiedPitchers,
  sanitizeNumeric,
} from "@/lib/percentiles-engine";
import {
  getPercentileBadgeTextColor,
  getPercentileColor,
} from "@/lib/percentile-colors";
import { ArrowRight } from "lucide-react";

interface SavantMiniLeaderboardsProps {
  battingStats: BattingStats[];
  pitchingStats: PitchingStats[];
}

interface MiniLeaderRow {
  key: string;
  playerId: number;
  playerName: string;
  teamAbbr: string;
  isCaracas: boolean;
  valueDisplay: string;
  secondaryDisplay?: string;
  percentile: number | null;
}

interface LeaderboardColumn {
  id: string;
  title: string;
  metricLabel: string;
  qualificationLabel: string;
  rows: MiniLeaderRow[];
}

function formatRate3(val: number | null): string {
  if (val === null) return "--";
  const fixed = val.toFixed(3);
  return val >= 0 && val < 1 ? fixed.replace(/^0(?=\.)/, "") : fixed;
}

function formatDec2(val: number | null): string {
  if (val === null) return "--";
  return val.toFixed(2);
}

export function SavantMiniLeaderboards({
  battingStats,
  pitchingStats,
}: SavantMiniLeaderboardsProps) {
  const safeBatters = Array.isArray(battingStats) ? battingStats : [];
  const safePitchers = Array.isArray(pitchingStats) ? pitchingStats : [];

  const { qualified: qualBatters, minPaUsed } =
    resolveQualifiedBatters(safeBatters);
  const { qualified: qualPitchers, minIpUsed } =
    resolveQualifiedPitchers(safePitchers);

  const battingPctMap = computeBattingTablePercentiles(qualBatters, safeBatters);
  const pitchingPctMap = computePitchingTablePercentiles(
    qualPitchers,
    safePitchers
  );

  // Top 5 OPS (bateadores calificados LVBP)
  const opsRows: MiniLeaderRow[] = [...qualBatters]
    .filter((b) => sanitizeNumeric(b.ops) !== null)
    .sort((a, b) => (sanitizeNumeric(b.ops) ?? -1) - (sanitizeNumeric(a.ops) ?? -1))
    .slice(0, 5)
    .map((row) => {
      const rowKey = makePlayerRowKey(row.playerId, row.teamId);
      const pct = battingPctMap.get(rowKey)?.ops ?? null;
      return {
        key: `ops-${rowKey}`,
        playerId: row.playerId,
        playerName: row.playerName,
        teamAbbr: row.teamAbbr || "LVBP",
        isCaracas: row.teamId === 695,
        valueDisplay: formatRate3(sanitizeNumeric(row.ops)),
        secondaryDisplay: `${row.homeRuns} HR`,
        percentile: pct,
      };
    });

  // Top 5 wOBA (bateadores calificados LVBP; fallback limpio a SLG si wOBA no está poblado)
  const hasWoba = qualBatters.some((b) => sanitizeNumeric(b.woba) !== null);
  const wobaRows: MiniLeaderRow[] = [...qualBatters]
    .filter((b) =>
      hasWoba ? sanitizeNumeric(b.woba) !== null : sanitizeNumeric(b.slg) !== null
    )
    .sort((a, b) => {
      const aVal = hasWoba
        ? sanitizeNumeric(a.woba) ?? -1
        : sanitizeNumeric(a.slg) ?? -1;
      const bVal = hasWoba
        ? sanitizeNumeric(b.woba) ?? -1
        : sanitizeNumeric(b.slg) ?? -1;
      return bVal - aVal;
    })
    .slice(0, 5)
    .map((row) => {
      const rowKey = makePlayerRowKey(row.playerId, row.teamId);
      const pctEntry = battingPctMap.get(rowKey);
      const pct = hasWoba ? pctEntry?.woba ?? null : pctEntry?.slg ?? null;
      const val = hasWoba ? sanitizeNumeric(row.woba) : sanitizeNumeric(row.slg);
      return {
        key: `woba-${rowKey}`,
        playerId: row.playerId,
        playerName: row.playerName,
        teamAbbr: row.teamAbbr || "LVBP",
        isCaracas: row.teamId === 695,
        valueDisplay: formatRate3(val),
        secondaryDisplay:
          sanitizeNumeric(row.wrcPlus) !== null
            ? `${Math.round(row.wrcPlus as number)} wRC+`
            : undefined,
        percentile: pct,
      };
    });

  // Top 5 Pitcheo ERA / WHIP (menor ERA es mejor; percentil invertido desde percentiles-engine)
  const pitchingRows: MiniLeaderRow[] = [...qualPitchers]
    .filter(
      (p) =>
        sanitizeNumeric(p.era) !== null &&
        (sanitizeNumeric(p.inningsPitched) ?? 0) > 0
    )
    .sort((a, b) => {
      const eraDiff = (sanitizeNumeric(a.era) ?? 99) - (sanitizeNumeric(b.era) ?? 99);
      if (eraDiff !== 0) return eraDiff;
      return (sanitizeNumeric(a.whip) ?? 99) - (sanitizeNumeric(b.whip) ?? 99);
    })
    .slice(0, 5)
    .map((row) => {
      const rowKey = makePlayerRowKey(row.playerId, row.teamId);
      const pct = pitchingPctMap.get(rowKey)?.era ?? null;
      const whipNum = sanitizeNumeric(row.whip);
      return {
        key: `era-${rowKey}`,
        playerId: row.playerId,
        playerName: row.playerName,
        teamAbbr: row.teamAbbr || "LVBP",
        isCaracas: row.teamId === 695,
        valueDisplay: formatDec2(sanitizeNumeric(row.era)),
        secondaryDisplay: whipNum !== null ? `${formatDec2(whipNum)} WHIP` : undefined,
        percentile: pct,
      };
    });

  const columns: LeaderboardColumn[] = [
    {
      id: "ops",
      title: "Líderes OPS",
      metricLabel: "OPS",
      qualificationLabel: minPaUsed > 0 ? `Mín. ${minPaUsed} AP` : "Calificados LVBP",
      rows: opsRows,
    },
    {
      id: "woba",
      title: hasWoba ? "Líderes wOBA" : "Líderes Slugging",
      metricLabel: hasWoba ? "wOBA" : "SLG",
      qualificationLabel: minPaUsed > 0 ? `Mín. ${minPaUsed} AP` : "Calificados LVBP",
      rows: wobaRows,
    },
    {
      id: "pitching",
      title: "Pitcheo ERA / WHIP",
      metricLabel: "ERA",
      qualificationLabel:
        minIpUsed > 0 ? `Mín. ${minIpUsed.toFixed(1)} IP` : "Calificados LVBP",
      rows: pitchingRows,
    },
  ];

  const hasAnyData = columns.some((c) => c.rows.length > 0);

  return (
    <section aria-label="Líderes de la LVBP con percentiles" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-lg font-bold tracking-tight text-[#F4F7FC]">
            Líderes de la LVBP
          </h2>
          <div
            aria-label="Escala de percentiles LVBP"
            className="hidden sm:flex items-center gap-2.5 text-[13px] text-[#9BAAD0]"
          >
            <span className="inline-flex items-center gap-1">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getPercentileColor(0) }}
                aria-hidden="true"
              />
              <span>Bajo</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getPercentileColor(50) }}
                aria-hidden="true"
              />
              <span>Promedio</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getPercentileColor(100) }}
                aria-hidden="true"
              />
              <span>Élite</span>
            </span>
          </div>
        </div>

        <Link
          href="/individuales"
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#FDB827] hover:text-[#E5A31A] transition-colors"
        >
          <span>Ver todos los líderes</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {!hasAnyData ? (
        <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] px-4 py-6 text-center text-[13px] text-[#9BAAD0]">
          Sin registros calificados disponibles para mostrar líderes en esta temporada.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 rounded-md bg-[#0D152B] border border-[#1D2B4E] divide-y lg:divide-y-0 lg:divide-x divide-[#1D2B4E] overflow-hidden">
          {columns.map((col) => (
            <div key={col.id} className="flex flex-col">
              <div className="px-4 py-2.5 bg-[#070B19]/70 border-b border-[#1D2B4E] flex items-center justify-between gap-2">
                <h3 className="text-[13px] font-bold text-[#F4F7FC]">
                  {col.title}
                </h3>
                <span className="text-xs text-[#7F91BD] tabular-data">
                  {col.qualificationLabel}
                </span>
              </div>

              {col.rows.length === 0 ? (
                <div className="px-4 py-6 text-center text-[13px] text-[#7F91BD]">
                  Sin líderes disponibles.
                </div>
              ) : (
                <ol className="divide-y divide-[#1D2B4E]/60">
                  {col.rows.map((row, idx) => {
                    const hasPct =
                      row.percentile !== null && Number.isFinite(row.percentile);
                    const pct = hasPct
                      ? Math.max(0, Math.min(100, row.percentile as number))
                      : 50;
                    const barColor = hasPct ? getPercentileColor(pct) : "#334155";
                    const badgeTextColor = hasPct
                      ? getPercentileBadgeTextColor(pct)
                      : "#9BAAD0";

                    return (
                      <li
                        key={row.key}
                        className={`px-4 py-2.5 transition-colors hover:bg-[#121D3A] ${
                          row.isCaracas
                            ? "bg-[#101C38] border-l-[3px] border-l-[#FDB827]"
                            : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-4 text-xs font-semibold text-[#7F91BD] tabular-data shrink-0">
                              {idx + 1}
                            </span>
                            <Link
                              href={`/jugadores?player=${row.playerId}`}
                              className={`text-[13px] font-semibold truncate hover:underline ${
                                row.isCaracas
                                  ? "text-[#FDB827]"
                                  : "text-[#F4F7FC]"
                              }`}
                            >
                              {row.playerName}
                            </Link>
                            <span className="text-xs text-[#7F91BD] shrink-0">
                              {row.teamAbbr}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {row.secondaryDisplay && (
                              <span className="hidden sm:inline text-xs text-[#7F91BD] tabular-data">
                                {row.secondaryDisplay}
                              </span>
                            )}
                            <span className="text-[13px] font-bold text-[#F4F7FC] tabular-data min-w-[2.75rem] text-right">
                              {row.valueDisplay}
                            </span>
                            <span
                              title={
                                hasPct
                                  ? `Percentil ${pct} de 100 en la LVBP`
                                  : "Sin percentil disponible"
                              }
                              className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold tabular-data shrink-0"
                              style={{
                                backgroundColor: hasPct ? barColor : "#121D3A",
                                color: badgeTextColor,
                              }}
                            >
                              {hasPct ? pct : "--"}
                            </span>
                          </div>
                        </div>

                        {/* Barra compacta de percentil LVBP */}
                        <div className="mt-1.5 pl-6 flex items-center gap-2">
                          <div className="relative flex-1 h-1.5 rounded-full bg-[#121D3A] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
                              style={{
                                width: `${hasPct ? Math.max(8, pct) : 0}%`,
                                backgroundColor: barColor,
                              }}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
