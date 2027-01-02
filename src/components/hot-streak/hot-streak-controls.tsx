"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  RotateCcw,
  Users,
} from "lucide-react";
import type {
  HotStreakMetricId,
  HotStreakMode,
  HotStreakPlayerSummaryOption,
  HotStreakRosterMode,
  HotStreakSpanPreset,
} from "@/types/hot-streak";
import {
  AVAILABLE_SEASONS,
  LVBP_TEAM_IDS,
  LVBP_TEAMS,
  PHASE_NAMES,
  formatSeason,
} from "@/lib/constants";
import { getMetricsForMode } from "@/lib/hot-streak-engine";
import { outsToIp } from "@/lib/pitching-constants";

export type StackedStatKey =
  | "h_ab"
  | "hr"
  | "rbi"
  | "bb"
  | "ip"
  | "er"
  | "so";

export const BATTING_STACKED_OPTIONS: readonly {
  id: StackedStatKey;
  label: string;
}[] = [
  { id: "h_ab", label: "H-VB" },
  { id: "hr", label: "HR" },
  { id: "rbi", label: "CI" },
  { id: "bb", label: "BB" },
];

export const PITCHING_STACKED_OPTIONS: readonly {
  id: StackedStatKey;
  label: string;
}[] = [
  { id: "ip", label: "IP" },
  { id: "er", label: "CL" },
  { id: "so", label: "K" },
];

interface HotStreakControlsProps {
  teamId: number;
  season: number;
  phase: string;
  availablePhases: string[];
  mode: HotStreakMode;
  spanPreset: HotStreakSpanPreset;
  customFrom: string;
  customTo: string;
  metricId: HotStreakMetricId;
  stackedStats: StackedStatKey[];
  rosterMode: HotStreakRosterMode;
  selectedPlayerIds: number[];
  allPlayers: HotStreakPlayerSummaryOption[];
  minSampleOverride: number | null;
  minSampleUsed: number;
  defaultMinSampleUsed: number;
  loading: boolean;
  onTeamChange: (teamId: number) => void;
  onSeasonChange: (season: number) => void;
  onPhaseChange: (phase: string) => void;
  onModeChange: (mode: HotStreakMode) => void;
  onSpanChange: (preset: HotStreakSpanPreset) => void;
  onCustomRangeChange: (from: string, to: string) => void;
  onMetricChange: (metricId: HotStreakMetricId) => void;
  onToggleStackedStat: (stat: StackedStatKey) => void;
  onRosterModeChange: (mode: HotStreakRosterMode) => void;
  onTogglePlayerId: (playerId: number) => void;
  onMinSampleChange: (value: number | null) => void;
  onOpenExport: () => void;
}

const SPAN_PRESETS: readonly { id: HotStreakSpanPreset; label: string }[] = [
  { id: "last_7", label: "Últ. 7" },
  { id: "last_10", label: "Últ. 10" },
  { id: "last_15", label: "Últ. 15" },
  { id: "full_phase", label: "Toda la fase" },
  { id: "custom", label: "Fechas" },
];

function formatPhaseLabel(phase: string): string {
  const key = phase.toLowerCase();
  if (PHASE_NAMES[key]) return PHASE_NAMES[key];
  if (key === "play_in" || key === "playin" || key === "wildcard") {
    return "Play-In";
  }
  return phase;
}

const CONTROL_SELECT_CLASS =
  "bg-[#070B19] border border-[#1D2B4E] hover:border-[#2A3D6B] focus-visible:outline-none focus-visible:border-[#FDB827] text-[#F4F7FC] text-xs font-medium rounded-md px-2.5 py-1.5 transition-colors cursor-pointer";

export function HotStreakControls({
  teamId,
  season,
  phase,
  availablePhases,
  mode,
  spanPreset,
  customFrom,
  customTo,
  metricId,
  stackedStats,
  rosterMode,
  selectedPlayerIds,
  allPlayers,
  minSampleOverride,
  minSampleUsed,
  defaultMinSampleUsed,
  loading,
  onTeamChange,
  onSeasonChange,
  onPhaseChange,
  onModeChange,
  onSpanChange,
  onCustomRangeChange,
  onMetricChange,
  onToggleStackedStat,
  onRosterModeChange,
  onTogglePlayerId,
  onMinSampleChange,
  onOpenExport,
}: HotStreakControlsProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const metrics = getMetricsForMode(mode);
  const stackedOptions =
    mode === "batting" ? BATTING_STACKED_OPTIONS : PITCHING_STACKED_OPTIONS;
  const phaseOptions =
    availablePhases.length > 0 ? availablePhases : [phase || "regular"];

  const minSampleUnitLabel =
    mode === "batting"
      ? `${minSampleUsed} PA`
      : `${outsToIp(minSampleUsed)} IP`;

  const handleMinSampleInput = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      onMinSampleChange(null);
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num < 0) return;
    if (mode === "batting") {
      onMinSampleChange(Math.round(num));
    } else {
      // Usuario ingresa innings aproximados en pitcheo -> convertir a outs enteros
      onMinSampleChange(Math.round(num * 3));
    }
  };

  const displayMinInputValue =
    mode === "batting"
      ? String(minSampleOverride ?? minSampleUsed)
      : ((minSampleOverride ?? minSampleUsed) / 3).toFixed(1).replace(/\.0$/, "");

  return (
    <section
      aria-label="Filtros del Termómetro de Rachas"
      className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-3.5 sm:p-4 space-y-3"
    >
      {/* Fila 1: Equipo, Temporada, Fase, Modo y CTA Exportar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-col gap-0.5">
            <label
              htmlFor="hs-team"
              className="text-[11px] font-medium text-[#7082AD]"
            >
              Equipo
            </label>
            <select
              id="hs-team"
              value={teamId}
              onChange={(e) => onTeamChange(Number(e.target.value))}
              className={CONTROL_SELECT_CLASS}
            >
              {LVBP_TEAM_IDS.map((id) => {
                const t = LVBP_TEAMS[id];
                return (
                  <option key={id} value={id}>
                    {t ? t.name : `Equipo ${id}`}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex flex-col gap-0.5">
            <label
              htmlFor="hs-season"
              className="text-[11px] font-medium text-[#7082AD]"
            >
              Temporada
            </label>
            <select
              id="hs-season"
              value={season}
              onChange={(e) => onSeasonChange(Number(e.target.value))}
              className={CONTROL_SELECT_CLASS}
            >
              {AVAILABLE_SEASONS.map((yr) => (
                <option key={yr} value={yr}>
                  {formatSeason(yr)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-0.5">
            <label
              htmlFor="hs-phase"
              className="text-[11px] font-medium text-[#7082AD]"
            >
              Fase
            </label>
            <select
              id="hs-phase"
              value={phase}
              onChange={(e) => onPhaseChange(e.target.value)}
              className={CONTROL_SELECT_CLASS}
            >
              {phaseOptions.map((ph) => (
                <option key={ph} value={ph}>
                  {formatPhaseLabel(ph)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-medium text-[#7082AD]">
              Modalidad
            </span>
            <div
              role="group"
              aria-label="Modalidad de análisis"
              className="inline-flex bg-[#070B19] border border-[#1D2B4E] rounded-md p-0.5"
            >
              {(
                [
                  { id: "batting", label: "Bateadores" },
                  { id: "pitching", label: "Lanzadores" },
                ] as const
              ).map((item) => {
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onModeChange(item.id)}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#FDB827] text-[#070B19]"
                        : "text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenExport}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] disabled:opacity-50 text-[#070B19] text-xs font-bold transition-colors cursor-pointer shrink-0 self-end sm:self-center"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Descargar PNG HD</span>
        </button>
      </div>

      {/* Divisor horizontal hairline */}
      <div className="border-t border-[#1D2B4E]" />

      {/* Fila 2: Lapso, Métrica, Datos apilados, Roster y Mínimo */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          {/* Lapso */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[#7082AD]">
              Lapso de juegos
            </span>
            <div className="inline-flex flex-wrap bg-[#070B19] border border-[#1D2B4E] rounded-md p-0.5 gap-0.5">
              {SPAN_PRESETS.map((preset) => {
                const active = spanPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSpanChange(preset.id)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#121D3A] text-[#FDB827] border border-[#2A3D6B]"
                        : "text-[#9BAAD0] hover:text-[#F4F7FC] border border-transparent"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {spanPreset === "custom" && (
            <div className="flex items-end gap-1.5">
              <div className="flex flex-col gap-0.5">
                <label
                  htmlFor="hs-from"
                  className="text-[11px] text-[#7082AD]"
                >
                  Desde
                </label>
                <input
                  id="hs-from"
                  type="date"
                  value={customFrom}
                  onChange={(e) => onCustomRangeChange(e.target.value, customTo)}
                  className={CONTROL_SELECT_CLASS}
                />
              </div>
              <div className="flex flex-col gap-0.5">
                <label htmlFor="hs-to" className="text-[11px] text-[#7082AD]">
                  Hasta
                </label>
                <input
                  id="hs-to"
                  type="date"
                  value={customTo}
                  onChange={(e) =>
                    onCustomRangeChange(customFrom, e.target.value)
                  }
                  className={CONTROL_SELECT_CLASS}
                />
              </div>
            </div>
          )}

          {/* Métrica */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="hs-metric"
              className="text-[11px] font-medium text-[#7082AD]"
            >
              Métrica principal
            </label>
            <select
              id="hs-metric"
              value={metricId}
              onChange={(e) =>
                onMetricChange(e.target.value as HotStreakMetricId)
              }
              className={`${CONTROL_SELECT_CLASS} min-w-[148px]`}
            >
              {metrics.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Datos apilados en celda (máx. 2) */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[#7082AD]">
              Apilar en celda (máx. 2)
            </span>
            <div className="inline-flex items-center gap-1">
              {stackedOptions.map((opt) => {
                const active = stackedStats.includes(opt.id);
                const disabled = !active && stackedStats.length >= 2;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    disabled={disabled}
                    onClick={() => onToggleStackedStat(opt.id)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors tabular-nums ${
                      active
                        ? "bg-[#121D3A] border-[#FDB827] text-[#FDB827] cursor-pointer"
                        : disabled
                        ? "bg-[#070B19] border-[#1D2B4E] text-[#7082AD] opacity-45 cursor-not-allowed"
                        : "bg-[#070B19] border-[#1D2B4E] text-[#9BAAD0] hover:text-[#F4F7FC] hover:border-[#2A3D6B] cursor-pointer"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Grupo derecho: Plantilla y Mínimo contextual */}
        <div className="flex flex-wrap items-end gap-3">
          {/* Roster slicing */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[#7082AD]">
              Plantilla
            </span>
            <div className="inline-flex items-center bg-[#070B19] border border-[#1D2B4E] rounded-md p-0.5 gap-0.5">
              {(
                [
                  { id: "top9", label: "Top 9" },
                  { id: "all", label: "Todos" },
                  { id: "custom", label: "Personalizado" },
                ] as const
              ).map((item) => {
                const active = rosterMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      onRosterModeChange(item.id);
                      if (item.id === "custom") setPickerOpen(true);
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#121D3A] text-[#FDB827] border border-[#2A3D6B]"
                        : "text-[#9BAAD0] hover:text-[#F4F7FC] border border-transparent"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mínimo para tarjetas G/P */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="hs-min-sample"
              className="text-[11px] font-medium text-[#7082AD]"
            >
              Mín. G/P ({mode === "batting" ? "PA" : "IP"})
            </label>
            <div className="inline-flex items-center gap-1">
              <input
                id="hs-min-sample"
                type="number"
                min={0}
                step={mode === "batting" ? 1 : 0.3}
                value={displayMinInputValue}
                onChange={(e) => handleMinSampleInput(e.target.value)}
                aria-label={`Mínimo de muestra para tarjetas contextuales (${minSampleUnitLabel})`}
                className="w-16 bg-[#070B19] border border-[#1D2B4E] focus-visible:outline-none focus-visible:border-[#FDB827] rounded-md px-2 py-1 text-xs text-[#F4F7FC] tabular-nums"
              />
              {minSampleOverride !== null && (
                <button
                  type="button"
                  onClick={() => onMinSampleChange(null)}
                  title={`Restablecer a automático (${
                    mode === "batting"
                      ? `${defaultMinSampleUsed} PA`
                      : `${outsToIp(defaultMinSampleUsed)} IP`
                  })`}
                  className="p-1.5 rounded-md bg-[#070B19] border border-[#1D2B4E] hover:border-[#FDB827] text-[#9BAAD0] hover:text-[#FDB827] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="sr-only">Restablecer mínimo automático</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Selector colapsable para Plantilla Personalizada */}
      {rosterMode === "custom" && (
        <div className="pt-2.5 border-t border-[#1D2B4E] space-y-2">
          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            className="flex items-center gap-2 text-xs font-semibold text-[#F4F7FC] hover:text-[#FDB827] transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#FDB827]" aria-hidden="true" />
            <span>
              Jugadores seleccionados ({selectedPlayerIds.length})
            </span>
            {pickerOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#9BAAD0]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#9BAAD0]" />
            )}
          </button>

          {pickerOpen && (
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
              {allPlayers.length === 0 ? (
                <span className="text-xs text-[#7082AD]">
                  Sin jugadores disponibles en el lapso.
                </span>
              ) : (
                allPlayers.map((player) => {
                  const selected = selectedPlayerIds.includes(player.playerId);
                  return (
                    <button
                      key={player.playerId}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onTogglePlayerId(player.playerId)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#121D3A] border-[#FDB827] text-[#FDB827]"
                          : "bg-[#070B19] border-[#1D2B4E] text-[#9BAAD0] hover:text-[#F4F7FC] hover:border-[#2A3D6B]"
                      }`}
                    >
                      {player.playerName}{" "}
                      <span className="text-[#7082AD] tabular-nums">
                        ({player.sampleLabel})
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
