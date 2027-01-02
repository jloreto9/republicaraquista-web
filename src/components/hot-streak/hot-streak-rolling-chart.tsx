"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  HotStreakMetricDef,
  HotStreakRollingSeries,
} from "@/types/hot-streak";

const SERIES_PALETTE = [
  "#FDB827",
  "#34D399",
  "#38BDF8",
  "#F87171",
  "#C084FC",
] as const;

const WINDOW_OPTIONS: readonly (5 | 7 | 10)[] = [5, 7, 10];

interface HotStreakRollingChartProps {
  series: HotStreakRollingSeries[];
  metric: HotStreakMetricDef;
  leagueRef: number | null;
  rollingWindow: 5 | 7 | 10;
  onWindowChange: (window: 5 | 7 | 10) => void;
}

function formatDateShort(iso: string): string {
  const clean = iso.slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return clean;
  return `${parts[2]}/${parts[1]}`;
}

interface ChartDatum {
  key: string;
  date: string;
  dateShort: string;
  rivalAbbr: string;
  won: boolean;
  [seriesId: string]: string | number | boolean | null;
}

// Tick personalizado: fecha + punto G/P debajo
function CustomGameTick(props: {
  x?: number;
  y?: number;
  payload?: { value: string };
  datumByKey: Map<string, ChartDatum>;
}) {
  const { x = 0, y = 0, payload, datumByKey } = props;
  if (!payload) return null;
  const datum = datumByKey.get(payload.value);
  if (!datum) return null;

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={14}
        textAnchor="middle"
        fill="#9BAAD0"
        fontSize={10}
      >
        {datum.dateShort}
      </text>
      <circle
        cx={0}
        cy={24}
        r={3}
        fill={datum.won ? "#34D399" : "#F87171"}
      />
      <text
        x={0}
        y={35}
        textAnchor="middle"
        fill={datum.won ? "#34D399" : "#F87171"}
        fontSize={9}
        fontWeight={700}
      >
        {datum.won ? "G" : "P"}
      </text>
    </g>
  );
}

export function HotStreakRollingChart({
  series,
  metric,
  leagueRef,
  rollingWindow,
  onWindowChange,
}: HotStreakRollingChartProps) {
  const teamSeries = useMemo(
    () => series.find((s) => s.isTeam) ?? null,
    [series]
  );
  const playerSeries = useMemo(
    () => series.filter((s) => !s.isTeam),
    [series]
  );

  // Por defecto activar los primeros 3 jugadores
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    playerSeries.slice(0, 3).map((s) => s.id)
  );

  // Mantener seleccionados válidos si cambia la lista de jugadores
  const activePlayerIds = useMemo(() => {
    const valid = new Set(playerSeries.map((s) => s.id));
    const filtered = selectedIds.filter((id) => valid.has(id));
    if (filtered.length > 0) return filtered.slice(0, 5);
    return playerSeries.slice(0, 3).map((s) => s.id);
  }, [playerSeries, selectedIds]);

  const togglePlayerSeries = (id: string) => {
    setSelectedIds((prev) => {
      const validSet = new Set(playerSeries.map((s) => s.id));
      const clean = prev.filter((item) => validSet.has(item));
      if (clean.includes(id)) {
        return clean.filter((item) => item !== id);
      }
      if (clean.length >= 5) return clean;
      return [...clean, id];
    });
  };

  const chartData = useMemo<ChartDatum[]>(() => {
    const refSeries = teamSeries ?? playerSeries[0];
    if (!refSeries) return [];

    return refSeries.points.map((pt, idx) => {
      const datum: ChartDatum = {
        key: `${pt.gameId}`,
        date: pt.date,
        dateShort: formatDateShort(pt.date),
        rivalAbbr: pt.rivalAbbr,
        won: pt.won,
      };
      for (const s of series) {
        const p = s.points[idx];
        datum[s.id] = p && p.value !== null ? Number(p.value.toFixed(4)) : null;
      }
      return datum;
    });
  }, [series, teamSeries, playerSeries]);

  const datumByKey = useMemo(() => {
    const map = new Map<string, ChartDatum>();
    for (const d of chartData) map.set(d.key, d);
    return map;
  }, [chartData]);

  const activePlayerSeries = useMemo(
    () => playerSeries.filter((s) => activePlayerIds.includes(s.id)),
    [playerSeries, activePlayerIds]
  );

  if (chartData.length === 0) {
    return (
      <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-8 text-center">
        <p className="text-sm text-[#9BAAD0]">
          No hay datos suficientes para graficar la tendencia móvil.
        </p>
      </div>
    );
  }

  return (
    <section
      aria-label="Gráfico de tendencia móvil"
      className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-4"
    >
      {/* Cabecera y selector de ventana móvil */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
            Tendencia Móvil · {metric.label}
          </h2>
          <p className="text-xs text-[#9BAAD0]">
            Promedio acumulado de los últimos {rollingWindow} juegos por cada fecha
          </p>
        </div>

        <div
          role="group"
          aria-label="Ventana de juegos móvil"
          className="inline-flex bg-[#070B19] border border-[#1D2B4E] rounded-md p-0.5 gap-0.5"
        >
          {WINDOW_OPTIONS.map((w) => {
            const active = rollingWindow === w;
            return (
              <button
                key={w}
                type="button"
                aria-pressed={active}
                onClick={() => onWindowChange(w)}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                  active
                    ? "bg-[#FDB827] text-[#070B19]"
                    : "text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A]"
                }`}
              >
                {w} Juegos
              </button>
            );
          })}
        </div>
      </div>

      {/* Chips de selección de jugadores (máx. 5) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-[#7082AD] mr-1">
          Líneas (máx. 5):
        </span>
        {playerSeries.map((s) => {
          const activeIdx = activePlayerIds.indexOf(s.id);
          const isActive = activeIdx !== -1;
          const color = isActive
            ? SERIES_PALETTE[activeIdx % SERIES_PALETTE.length]
            : undefined;
          const disabled = !isActive && activePlayerIds.length >= 5;

          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={isActive}
              disabled={disabled}
              onClick={() => togglePlayerSeries(s.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                isActive
                  ? "bg-[#121D3A] text-[#F4F7FC] cursor-pointer"
                  : disabled
                  ? "bg-[#070B19] border-[#1D2B4E] text-[#7082AD] opacity-45 cursor-not-allowed"
                  : "bg-[#070B19] border-[#1D2B4E] text-[#9BAAD0] hover:text-[#F4F7FC] hover:border-[#2A3D6B] cursor-pointer"
              }`}
              style={isActive ? { borderColor: color } : undefined}
            >
              {isActive && (
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                />
              )}
              <span>{s.label}</span>
            </button>
          );
        })}

        {teamSeries && (
          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] text-[#9BAAD0]">
            <span
              className="w-4 border-t-2 border-dotted border-[#9BAAD0]"
              aria-hidden="true"
            />
            <span>Equipo</span>
          </span>
        )}
      </div>

      {/* Gráfico Recharts */}
      <div className="w-full h-[340px] sm:h-[380px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 12, right: 20, bottom: 28, left: 0 }}
          >
            <CartesianGrid
              stroke="#1D2B4E"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="key"
              axisLine={{ stroke: "#1D2B4E" }}
              tickLine={false}
              interval={chartData.length > 14 ? 1 : 0}
              tick={(tickProps) => (
                <CustomGameTick
                  x={Number(tickProps.x ?? 0)}
                  y={Number(tickProps.y ?? 0)}
                  payload={tickProps.payload}
                  datumByKey={datumByKey}
                />
              )}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#9BAAD0", fontSize: 11 }}
              tickFormatter={(val: number) => metric.format(val)}
              width={52}
              domain={["auto", "auto"]}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const d = payload[0]?.payload as ChartDatum | undefined;
                if (!d) return null;
                return (
                  <div className="bg-[#070B19] border border-[#2A3D6B] rounded-md p-2.5 text-xs space-y-1.5 min-w-[180px]">
                    <div className="flex items-center justify-between gap-3 pb-1 border-b border-[#1D2B4E]">
                      <span className="font-bold text-[#F4F7FC] tabular-nums">
                        {d.dateShort} · {d.rivalAbbr}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          d.won ? "text-[#34D399]" : "text-[#F87171]"
                        }`}
                      >
                        {d.won ? "Victoria" : "Derrota"}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {payload.map((entry) => {
                        const rawVal =
                          typeof entry.value === "number" ? entry.value : null;
                        return (
                          <div
                            key={String(entry.dataKey)}
                            className="flex items-center justify-between gap-3"
                          >
                            <span className="inline-flex items-center gap-1.5 text-[#9BAAD0] truncate">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: entry.color }}
                              />
                              <span className="truncate">{entry.name}</span>
                            </span>
                            <span className="font-bold text-[#F4F7FC] tabular-nums">
                              {metric.format(rawVal)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }}
            />

            {leagueRef !== null && Number.isFinite(leagueRef) && (
              <ReferenceLine
                y={leagueRef}
                stroke="#7082AD"
                strokeDasharray="4 4"
                label={{
                  value: `Liga ${metric.format(leagueRef)}`,
                  position: "insideTopRight",
                  fill: "#9BAAD0",
                  fontSize: 10,
                }}
              />
            )}

            {teamSeries && (
              <Line
                type="monotone"
                dataKey={teamSeries.id}
                name={`Equipo (${teamSeries.label})`}
                stroke="#9BAAD0"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
            )}

            {activePlayerSeries.map((s) => {
              const colorIdx = activePlayerIds.indexOf(s.id);
              const color = SERIES_PALETTE[colorIdx % SERIES_PALETTE.length];
              return (
                <Line
                  key={s.id}
                  type="monotone"
                  dataKey={s.id}
                  name={s.label}
                  stroke={color}
                  strokeWidth={2.25}
                  dot={{ r: 3, fill: color, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: color, stroke: "#070B19", strokeWidth: 1.5 }}
                  connectNulls
                  isAnimationActive={false}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
