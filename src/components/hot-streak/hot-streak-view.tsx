"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Grid3X3, LineChart as LineChartIcon } from "lucide-react";
import type {
  HotStreakDataset,
  HotStreakMetricId,
  HotStreakMode,
  HotStreakRosterMode,
  HotStreakSpanPreset,
} from "@/types/hot-streak";
import {
  computeHotStreakView,
  getMetricDef,
} from "@/lib/hot-streak-engine";
import { outsToIp } from "@/lib/pitching-constants";
import { HotStreakAwardsGrid } from "./hot-streak-awards";
import {
  HotStreakControls,
  type StackedStatKey,
} from "./hot-streak-controls";
import { HotStreakMatrix } from "./hot-streak-matrix";
import { HotStreakRollingChart } from "./hot-streak-rolling-chart";
import { HotStreakExportModal } from "./hot-streak-export-modal";

interface HotStreakViewProps {
  initialDataset: HotStreakDataset;
  initialMode?: HotStreakMode;
  initialSpan?: HotStreakSpanPreset;
  initialMetric?: HotStreakMetricId;
}

type ActiveTab = "matrix" | "rolling";

function defaultMetricForMode(mode: HotStreakMode): HotStreakMetricId {
  return mode === "batting" ? "wrc_plus" : "fip";
}

function defaultStackedForMode(mode: HotStreakMode): StackedStatKey[] {
  return mode === "batting" ? ["h_ab"] : ["ip", "er"];
}

function formatDateShort(iso: string): string {
  const clean = iso.slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return clean;
  return `${parts[2]}/${parts[1]}`;
}

export function HotStreakView({
  initialDataset,
  initialMode = "batting",
  initialSpan = "last_10",
  initialMetric,
}: HotStreakViewProps) {
  const [dataset, setDataset] = useState<HotStreakDataset>(initialDataset);
  const loadedKeyRef = useRef(
    `${initialDataset.teamId}:${initialDataset.season}:${initialDataset.phase}`
  );

  // Filtros que disparan fetch si cambian
  const [teamId, setTeamId] = useState<number>(initialDataset.teamId);
  const [season, setSeason] = useState<number>(initialDataset.season);
  const [phase, setPhase] = useState<string>(initialDataset.phase);

  // Filtros instantáneos (client-side via useMemo)
  const [mode, setMode] = useState<HotStreakMode>(initialMode);
  const [metricId, setMetricId] = useState<HotStreakMetricId>(
    initialMetric ?? defaultMetricForMode(initialMode)
  );
  const [spanPreset, setSpanPreset] =
    useState<HotStreakSpanPreset>(initialSpan);
  const [customFrom, setCustomFrom] = useState<string>("");
  const [customTo, setCustomTo] = useState<string>("");
  const [rosterMode, setRosterMode] = useState<HotStreakRosterMode>("top9");
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<number[]>([]);
  const [stackedStats, setStackedStats] = useState<StackedStatKey[]>(() =>
    defaultStackedForMode(initialMode)
  );
  const [minSampleOverride, setMinSampleOverride] = useState<number | null>(
    null
  );
  const [rollingWindow, setRollingWindow] = useState<5 | 7 | 10>(5);

  const [activeTab, setActiveTab] = useState<ActiveTab>("matrix");
  const [sortKey, setSortKey] = useState<string>("summary");
  const [sortDir, setSortDir] = useState<"asc" | "desc">(() =>
    getMetricDef(initialMode, initialMetric ?? defaultMetricForMode(initialMode))
      .higherIsBetter
      ? "desc"
      : "asc"
  );

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState<boolean>(false);

  // Fetch únicamente cuando cambian teamId, season o phase respecto al dataset cargado
  useEffect(() => {
    const targetKey = `${teamId}:${season}:${phase}`;
    if (targetKey === loadedKeyRef.current) return;

    const controller = new AbortController();
    let cancelled = false;

    async function loadDataset() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          teamId: String(teamId),
          season: String(season),
          phase,
        });
        const res = await fetch(`/api/hot-streak?${params.toString()}`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(
            json?.error || "No se pudieron cargar los datos del lapso."
          );
        }
        if (cancelled) return;
        const nextDataset = json as HotStreakDataset;
        loadedKeyRef.current = `${nextDataset.teamId}:${nextDataset.season}:${nextDataset.phase}`;
        setDataset(nextDataset);
        if (nextDataset.phase !== phase) {
          setPhase(nextDataset.phase);
        }
      } catch (err) {
        if (cancelled || (err instanceof Error && err.name === "AbortError")) {
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Error inesperado al cargar los datos."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDataset();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [teamId, season, phase]);

  // Sincronizar URL sin recargar página
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    params.set("teamId", String(teamId));
    params.set("season", String(season));
    params.set("phase", phase);
    params.set("mode", mode);
    params.set("span", spanPreset);
    params.set("metric", metricId);
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", nextUrl);
  }, [teamId, season, phase, mode, spanPreset, metricId]);

  const computed = useMemo(
    () =>
      computeHotStreakView(dataset, {
        mode,
        metricId,
        spanPreset,
        customRange:
          spanPreset === "custom"
            ? {
                from: customFrom || undefined,
                to: customTo || undefined,
              }
            : undefined,
        rosterMode,
        selectedPlayerIds,
        rollingWindow,
        minSample: minSampleOverride,
      }),
    [
      dataset,
      mode,
      metricId,
      spanPreset,
      customFrom,
      customTo,
      rosterMode,
      selectedPlayerIds,
      rollingWindow,
      minSampleOverride,
    ]
  );

  const spanLabel = useMemo(() => {
    switch (spanPreset) {
      case "last_7":
        return "Últimos 7 juegos";
      case "last_10":
        return "Últimos 10 juegos";
      case "last_15":
        return "Últimos 15 juegos";
      case "custom": {
        if (customFrom && customTo) {
          return `${formatDateShort(customFrom)} – ${formatDateShort(customTo)}`;
        }
        if (customFrom) return `Desde ${formatDateShort(customFrom)}`;
        if (customTo) return `Hasta ${formatDateShort(customTo)}`;
        return "Rango personalizado";
      }
      case "full_phase":
      default:
        return "Toda la fase";
    }
  }, [spanPreset, customFrom, customTo]);

  const minSampleLabel =
    mode === "batting"
      ? `${computed.minSampleUsed} PA`
      : `${outsToIp(computed.minSampleUsed)} IP`;

  const handleModeChange = (nextMode: HotStreakMode) => {
    if (nextMode === mode) return;
    const nextMetric = defaultMetricForMode(nextMode);
    setMode(nextMode);
    setMetricId(nextMetric);
    setStackedStats(defaultStackedForMode(nextMode));
    setSelectedPlayerIds([]);
    setMinSampleOverride(null);
    setSortKey("summary");
    setSortDir(getMetricDef(nextMode, nextMetric).higherIsBetter ? "desc" : "asc");
  };

  const handleMetricChange = (nextMetricId: HotStreakMetricId) => {
    setMetricId(nextMetricId);
    const def = getMetricDef(mode, nextMetricId);
    setSortKey("summary");
    setSortDir(def.higherIsBetter ? "desc" : "asc");
  };

  const handleToggleStackedStat = (stat: StackedStatKey) => {
    setStackedStats((prev) => {
      if (prev.includes(stat)) return prev.filter((s) => s !== stat);
      if (prev.length >= 2) return prev;
      return [...prev, stat];
    });
  };

  const handleTogglePlayerId = (playerId: number) => {
    setSelectedPlayerIds((prev) =>
      prev.includes(playerId)
        ? prev.filter((id) => id !== playerId)
        : [...prev, playerId]
    );
  };

  const handleSortChange = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(computed.metric.higherIsBetter ? "desc" : "asc");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <HotStreakControls
        teamId={teamId}
        season={season}
        phase={phase}
        availablePhases={dataset.availablePhases}
        mode={mode}
        spanPreset={spanPreset}
        customFrom={customFrom}
        customTo={customTo}
        metricId={metricId}
        stackedStats={stackedStats}
        rosterMode={rosterMode}
        selectedPlayerIds={selectedPlayerIds}
        allPlayers={computed.allPlayers}
        minSampleOverride={minSampleOverride}
        minSampleUsed={computed.minSampleUsed}
        defaultMinSampleUsed={computed.defaultMinSampleUsed}
        loading={loading}
        onTeamChange={(id) => {
          setTeamId(id);
          setSelectedPlayerIds([]);
        }}
        onSeasonChange={(yr) => {
          setSeason(yr);
          setSelectedPlayerIds([]);
        }}
        onPhaseChange={(ph) => {
          setPhase(ph);
          setSelectedPlayerIds([]);
        }}
        onModeChange={handleModeChange}
        onSpanChange={setSpanPreset}
        onCustomRangeChange={(from, to) => {
          setCustomFrom(from);
          setCustomTo(to);
        }}
        onMetricChange={handleMetricChange}
        onToggleStackedStat={handleToggleStackedStat}
        onRosterModeChange={(nextRoster) => {
          setRosterMode(nextRoster);
          if (nextRoster === "custom" && selectedPlayerIds.length === 0) {
            setSelectedPlayerIds(
              computed.allPlayers.slice(0, 9).map((p) => p.playerId)
            );
          }
        }}
        onTogglePlayerId={handleTogglePlayerId}
        onMinSampleChange={setMinSampleOverride}
        onOpenExport={() => setExportOpen(true)}
      />

      {error && (
        <div
          role="alert"
          className="bg-[#0D152B] border border-[#F87171]/50 rounded-md px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#F87171]"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Resumen de lapso + indicador de carga */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-[#F4F7FC]">
            {dataset.teamName}
          </span>
          <span className="text-[#7082AD]">·</span>
          <span className="text-[#9BAAD0]">{spanLabel}</span>
          <span className="text-[#7082AD]">·</span>
          <span className="tabular-nums font-semibold">
            <span className="text-[#34D399]">{computed.wins}G</span>
            <span className="text-[#7082AD] mx-1">-</span>
            <span className="text-[#F87171]">{computed.losses}P</span>
          </span>
          <span className="text-[#7082AD]">·</span>
          <span className="text-[#7082AD] tabular-nums">
            Mínimo tarjetas: {minSampleLabel}
          </span>
        </div>

        {loading && (
          <span className="text-xs font-medium text-[#FDB827]">
            Actualizando datos…
          </span>
        )}
      </div>

      {/* 4 Tarjetas Contextuales G/P */}
      <HotStreakAwardsGrid
        awards={computed.awards}
        wins={computed.wins}
        losses={computed.losses}
        minSampleLabel={minSampleLabel}
      />

      {/* Tabs de visualización */}
      <div className="flex items-center gap-1 border-b border-[#1D2B4E]">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "matrix"}
          onClick={() => setActiveTab("matrix")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === "matrix"
              ? "border-[#FDB827] text-[#FDB827]"
              : "border-transparent text-[#9BAAD0] hover:text-[#F4F7FC]"
          }`}
        >
          <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Matriz Juego a Juego</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "rolling"}
          onClick={() => setActiveTab("rolling")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === "rolling"
              ? "border-[#FDB827] text-[#FDB827]"
              : "border-transparent text-[#9BAAD0] hover:text-[#F4F7FC]"
          }`}
        >
          <LineChartIcon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Gráfico Tendencia Móvil</span>
        </button>
      </div>

      {/* Vista principal */}
      {activeTab === "matrix" ? (
        <HotStreakMatrix
          dataset={dataset}
          mode={mode}
          metric={computed.metric}
          spanGames={computed.spanGames}
          teamRow={computed.teamRow}
          rows={computed.rows}
          stackedStats={stackedStats}
          sortKey={sortKey}
          sortDir={sortDir}
          onSortChange={handleSortChange}
        />
      ) : (
        <HotStreakRollingChart
          series={computed.rollingSeries}
          metric={computed.metric}
          leagueRef={computed.leagueRef}
          rollingWindow={rollingWindow}
          onWindowChange={setRollingWindow}
        />
      )}

      {/* Modal de exportación PNG HD 2400×2400 */}
      <HotStreakExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        dataset={dataset}
        computed={computed}
        mode={mode}
        metricId={metricId}
        spanLabel={spanLabel}
        rollingWindow={rollingWindow}
      />
    </div>
  );
}
