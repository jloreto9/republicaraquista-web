"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { HISTORICAL_SEASONS, formatSeason } from "@/lib/constants";
import {
  Award,
  Zap,
  Flame,
  TrendingUp,
  Shield,
  Target,
  Lock,
  Check,
  Shuffle,
  BarChart2,
  BookOpen,
  ChevronDown,
  Trophy,
  Search,
  Clock,
} from "lucide-react";
import {
  CollectiveStatsResult,
  CollectiveBattingTeam,
  CollectivePitchingTeam,
  CollectiveFieldingTeam,
  PitchingRoleFilter,
} from "@/types/collective";
import { cn } from "@/lib/utils";
import { useSeason } from "@/context/season-context";
import { StatheadCollectiveSearch } from "./stathead-collective-search";

interface ColectivasViewProps {
  initialData: CollectiveStatsResult;
  season?: number;
  initialPhase?: string;
}

const PHASES = [
  { value: "R", label: "Temporada Regular" },
  { value: "D", label: "Play-In" },
  { value: "L", label: "Round Robin (Todos contra Todos)" },
  { value: "F", label: "Serie Final" },
  { value: "all", label: "Todas las Fases" },
];

export function ColectivasView({
  initialData,
  season = 2026,
  initialPhase = "R",
}: ColectivasViewProps) {
  const { season: globalSeason, setSeason: setGlobalSeason } = useSeason();
  const [data, setData] = useState<CollectiveStatsResult>(initialData);
  const [currentSeason, setCurrentSeason] = useState<number>(globalSeason || season);
  const [phase, setPhase] = useState<string>(initialPhase);
  const [activeTab, setActiveTab] = useState<
    "bateo" | "pitcheo" | "fildeo" | "stathead"
  >("bateo");
  const [pitchingRole, setPitchingRole] = useState<PitchingRoleFilter>("all");
  const [viewMode, setViewMode] = useState<"totals" | "per_game">("totals");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Métrica seleccionada para el comparador de barras
  const [battingMetric, setBattingMetric] = useState<keyof CollectiveBattingTeam>("ops");
  const [pitchingMetric, setPitchingMetric] = useState<keyof CollectivePitchingTeam>("era");
  const [fieldingMetric, setFieldingMetric] = useState<keyof CollectiveFieldingTeam>("fpct");

  const fetchData = async (
    newSeason: number,
    newPhase: string,
    newRole: PitchingRoleFilter = pitchingRole
  ) => {
    setCurrentSeason(newSeason);
    setPhase(newPhase);
    setPitchingRole(newRole);
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/stats/collective?season=${newSeason}&phase=${newPhase}&pitchingRole=${newRole}`
      );
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch (e) {
      console.error("Error cambiando temporada/fase colectiva:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (globalSeason && globalSeason !== currentSeason) {
      fetchData(globalSeason, phase, pitchingRole);
    }
  }, [globalSeason]);

  const handlePhaseChange = (newPhase: string) => {
    fetchData(currentSeason, newPhase, pitchingRole);
  };

  const handlePitchingRoleChange = (newRole: PitchingRoleFilter) => {
    if (newRole === pitchingRole) return;
    fetchData(currentSeason, phase, newRole);
  };

  const bestPitchIp = data.pitching.length
    ? [...data.pitching].sort((a, b) => {
        const aOuts = Math.floor(a.ip) * 3 + Math.round((a.ip - Math.floor(a.ip)) * 10);
        const bOuts = Math.floor(b.ip) * 3 + Math.round((b.ip - Math.floor(b.ip)) * 10);
        return bOuts - aOuts;
      })[0]
    : null;

  return (
    <div className="space-y-6">
      {/* ── Barra de Control Superior: Fase y Tabs ── */}
      <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Controles de Temporada y Fase */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Selector de Temporada */}
          <div className="flex items-center space-x-1.5 bg-[#070B19] px-2.5 py-1.5 rounded-md border border-[#1D2B4E]">
            <span className="text-[11px] font-medium text-[#9BAAD0]">Temporada:</span>
            <select
              value={currentSeason}
              onChange={(e) => {
                const s = Number(e.target.value);
                setGlobalSeason(s);
                fetchData(s, phase, pitchingRole);
              }}
              disabled={isLoading}
              className="bg-transparent text-xs font-bold tabular-data text-[#FDB827] outline-none cursor-pointer"
            >
              {HISTORICAL_SEASONS.map((yr) => (
                <option key={yr} value={yr} className="bg-[#070B19] text-[#F4F7FC]">
                  {yr === 2026 ? "2026-27 (En Curso)" : formatSeason(yr)}
                </option>
              ))}
            </select>
          </div>

          {/* Selector de Fase */}
          <div className="flex items-center space-x-1.5 bg-[#070B19] px-2.5 py-1.5 rounded-md border border-[#1D2B4E]">
            <Trophy className="w-3.5 h-3.5 text-[#FDB827]" />
            <span className="text-[11px] font-medium text-[#9BAAD0]">Fase:</span>
            <select
              value={phase}
              onChange={(e) => handlePhaseChange(e.target.value)}
              disabled={isLoading}
              className="bg-transparent text-xs font-semibold text-[#F4F7FC] outline-none cursor-pointer"
            >
              {PHASES.map((p) => (
                <option key={p.value} value={p.value} className="bg-[#070B19]">
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Selector de Modo: Totales vs Por Juego */}
          <div className="flex items-center space-x-1 bg-[#070B19] p-1 rounded-md border border-[#1D2B4E]">
            <button
              type="button"
              onClick={() => setViewMode("totals")}
              className={cn(
                "px-2.5 py-1 rounded text-[11px] font-bold transition-colors",
                viewMode === "totals"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              Totales
            </button>
            <button
              type="button"
              onClick={() => setViewMode("per_game")}
              className={cn(
                "px-2.5 py-1 rounded text-[11px] font-bold transition-colors",
                viewMode === "per_game"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              Por Juego (/JJ)
            </button>
          </div>

          {isLoading && (
            <span className="text-[11px] text-[#FDB827] animate-pulse">
              Actualizando...
            </span>
          )}
        </div>

        {/* Pestañas de Navegación */}
        <div className="flex items-center space-x-1.5 bg-[#070B19] p-1 rounded-md border border-[#1D2B4E] self-start md:self-auto" role="tablist" aria-label="Categorías de estadísticas colectivas">
          <button
            onClick={() => setActiveTab("bateo")}
            className={cn(
              "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors",
              activeTab === "bateo"
                ? "bg-[#FDB827] text-[#070B19]"
                : "text-[#9BAAD0] hover:text-[#F4F7FC]"
            )}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Bateo</span>
          </button>
          <button
            onClick={() => setActiveTab("pitcheo")}
            className={cn(
              "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors",
              activeTab === "pitcheo"
                ? "bg-[#FDB827] text-[#070B19]"
                : "text-[#9BAAD0] hover:text-[#F4F7FC]"
            )}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Pitcheo</span>
          </button>
          <button
            onClick={() => setActiveTab("fildeo")}
            className={cn(
              "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors",
              activeTab === "fildeo"
                ? "bg-[#FDB827] text-[#070B19]"
                : "text-[#9BAAD0] hover:text-[#F4F7FC]"
            )}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Fildeo</span>
          </button>
          <button
            onClick={() => setActiveTab("stathead")}
            className={cn(
              "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors",
              activeTab === "stathead"
                ? "bg-[#FDB827] text-[#070B19]"
                : "text-[#9BAAD0] hover:text-[#F4F7FC]"
            )}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Buscador</span>
          </button>
        </div>
      </div>

      {/* ── CONTENIDO: BATEO COLECTIVO ── */}
      {activeTab === "bateo" && (
        <div className="space-y-6">
          {/* Rejilla de 4 KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <KPICard
              title="Líder AVG liga"
              value={data.battingKpis.avgVal}
              teamName={data.battingKpis.avgTeam}
              icon={Award}
            />
            <KPICard
              title="Líder OPS liga"
              value={data.battingKpis.opsVal}
              teamName={data.battingKpis.opsTeam}
              icon={Zap}
            />
            <KPICard
              title="Líder jonrones"
              value={data.battingKpis.hrVal}
              teamName={data.battingKpis.hrTeam}
              icon={Flame}
            />
            <KPICard
              title="Líder anotadas"
              value={data.battingKpis.rVal}
              teamName={data.battingKpis.rTeam}
              icon={TrendingUp}
            />
          </div>

          {/* Tabla de Bateo Colectivo */}
          <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-3 flex-wrap gap-2">
              <h3 className="font-display text-base font-bold text-[#F4F7FC] flex items-center space-x-2">
                <span>Tabla Comparativa de Bateo Colectivo (8 Equipos)</span>
              </h3>
              <span className="text-[11px] text-[#9BAAD0]">
                {viewMode === "totals"
                  ? "Totales Acumulados • Ordenado por OPS Descendente"
                  : "Promedios por Equipo por Juego (Stats / JJ) • Ordenado por OPS"}
              </span>
            </div>

            <div
              className="overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Tabla comparativa de bateo colectivo de los 8 equipos"
            >
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1D2B4E] text-[#9BAAD0] text-[11px]">
                    <th className="py-2.5 px-3">Equipo</th>
                    <th className="py-2.5 px-2 text-center">JJ</th>
                    <th className="py-2.5 px-2 text-center">PA</th>
                    <th className="py-2.5 px-2 text-center">AB</th>
                    <th className="py-2.5 px-2 text-center text-[#F4F7FC] font-bold">R</th>
                    <th className="py-2.5 px-2 text-center text-[#F4F7FC] font-bold">H</th>
                    <th className="py-2.5 px-2 text-center">2B</th>
                    <th className="py-2.5 px-2 text-center">3B</th>
                    <th className="py-2.5 px-2 text-center text-[#FDB827] font-bold">HR</th>
                    <th className="py-2.5 px-2 text-center">RBI</th>
                    <th className="py-2.5 px-2 text-center">BB</th>
                    <th className="py-2.5 px-2 text-center">SO</th>
                    <th className="py-2.5 px-2 text-center" title="Bateo para Doble Play (GIDP)">GIDP</th>
                    <th className="py-2.5 px-2 text-center">SB</th>
                    <th className="py-2.5 px-2 text-center text-[#FDB827] font-bold">AVG</th>
                    <th className="py-2.5 px-2 text-center">OBP</th>
                    <th className="py-2.5 px-2 text-center">SLG</th>
                    <th className="py-2.5 px-2 text-center text-[#FDB827] font-bold">OPS</th>
                    <th className="py-2.5 px-2 text-center">LOB</th>
                    <th className="py-2.5 px-2 text-center">BABIP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                  {data.batting.map((t) => (
                    <tr
                      key={t.teamId}
                      className={cn(
                        "hover:bg-[#121D3A]/60 transition-colors",
                        t.isLeones &&
                          "bg-[#101C38] border-l-4 border-l-[#FDB827] font-semibold"
                      )}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center space-x-2.5">
                          <div className="relative w-6 h-6 rounded bg-[#070B19] p-0.5 shrink-0 flex items-center justify-center">
                            <Image
                              src={t.logo || "/assets/logo.png"}
                              alt={t.teamName}
                              width={24}
                              height={24}
                              className="object-contain"
                            />
                          </div>
                          <span
                            className={cn(
                              "truncate",
                              t.isLeones ? "text-[#FDB827] font-bold" : "text-[#F4F7FC]"
                            )}
                          >
                            {t.teamName}
                          </span>
                          {t.isLeones && (
                            <span className="text-[11px] font-bold px-1.5 py-0.2 rounded bg-[#FDB827]/20 text-[#FDB827] border border-[#FDB827]/30">
                              CAR
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.games}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.pa / (t.games || 1)).toFixed(1) : t.pa}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">
                        {viewMode === "per_game" ? (t.ab / (t.games || 1)).toFixed(1) : t.ab}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#F4F7FC]">
                        {viewMode === "per_game" ? (t.r / (t.games || 1)).toFixed(1) : t.r}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#F4F7FC]">
                        {viewMode === "per_game" ? (t.h / (t.games || 1)).toFixed(1) : t.h}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.doubles / (t.games || 1)).toFixed(1) : t.doubles}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.triples / (t.games || 1)).toFixed(2) : t.triples}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">
                        {viewMode === "per_game" ? (t.hr / (t.games || 1)).toFixed(1) : t.hr}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">
                        {viewMode === "per_game" ? (t.rbi / (t.games || 1)).toFixed(1) : t.rbi}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.bb / (t.games || 1)).toFixed(1) : t.bb}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.so / (t.games || 1)).toFixed(1) : t.so}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.gidp / (t.games || 1)).toFixed(1) : t.gidp}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.sb / (t.games || 1)).toFixed(1) : t.sb}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">{t.avgStr}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.obpStr}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.slgStr}</td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-[#FDB827] font-bold border border-amber-500/20">
                          {t.opsStr}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.lob / (t.games || 1)).toFixed(1) : t.lob}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.babipStr}</td>
                    </tr>
                  ))}
                </tbody>
                {data.battingSummary && (
                  <tfoot className="border-t-2 border-[#FDB827]/40 bg-[#070B19] text-xs tabular-data">
                    {/* Fila 1: Total Liga */}
                    <tr className="border-b border-[#1D2B4E] hover:bg-[#121D3A]/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center space-x-2.5">
                          <div className="relative w-6 h-6 rounded bg-[#FDB827]/15 p-0.5 shrink-0 flex items-center justify-center border border-[#FDB827]/40">
                            <Trophy className="w-3.5 h-3.5 text-[#FDB827]" />
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-[#FDB827] text-[11px]">
                              Total Liga
                            </span>
                            <span className="text-[11px] font-bold px-1.5 py-0.2 rounded bg-[#FDB827]/20 text-[#FDB827] border border-[#FDB827]/30">
                              LVBP
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center text-[#FDB827] font-bold">{data.battingSummary.total.games}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.pa.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#F4F7FC]">{data.battingSummary.total.ab.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center font-bold text-[#F4F7FC]">{data.battingSummary.total.r.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center font-bold text-[#F4F7FC]">{data.battingSummary.total.h.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.doubles.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.triples.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center font-bold text-[#FDB827]">{data.battingSummary.total.hr.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#F4F7FC]">{data.battingSummary.total.rbi.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.bb.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.so.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.gidp.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.sb.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center font-bold text-[#FDB827]">{data.battingSummary.total.avgStr}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.obpStr}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.slgStr}</td>
                      <td className="py-3 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[#FDB827] font-bold border border-amber-500/30">
                          {data.battingSummary.total.opsStr}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.lob.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.battingSummary.total.babipStr}</td>
                    </tr>

                    {/* Fila 2: Promedio por Juego (Partido Completo) */}
                    <tr className="bg-cyan-500/[0.04] hover:bg-cyan-500/[0.07] transition-colors border-t border-cyan-500/20">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center space-x-2.5">
                          <div className="relative w-6 h-6 rounded bg-cyan-500/15 p-0.5 shrink-0 flex items-center justify-center border border-cyan-500/30">
                            <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center space-x-1.5">
                              <span className="font-bold text-cyan-400 text-[11px]">
                                Prom. por Juego
                              </span>
                              <span className="text-[11px] font-bold px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                9 INN
                              </span>
                            </div>
                            <span className="text-[11px] text-[#9BAAD0]">
                              Partido Completo
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center text-cyan-400 font-bold">1 PJ</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.pa}</td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">{data.battingSummary.perGame.ab}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-cyan-300">{data.battingSummary.perGame.r}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-cyan-300">{data.battingSummary.perGame.h}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.doubles}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.triples}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">{data.battingSummary.perGame.hr}</td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">{data.battingSummary.perGame.rbi}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.bb}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.so}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.gidp}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.sb}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">{data.battingSummary.perGame.avgStr}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.obpStr}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.slgStr}</td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400 font-bold border border-cyan-500/30">
                          {data.battingSummary.perGame.opsStr}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.lob}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.battingSummary.perGame.babipStr}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Gráfico Comparativo Horizontal */}
          <HorizontalBarChart
            title="COMPARADOR GRÁFICO DE OFENSIVA"
            items={data.batting.map((b) => ({
              teamName: b.teamName,
              teamAbbr: b.teamAbbr,
              logo: b.logo,
              value: Number(b[battingMetric] || 0),
              valueStr: String(b[battingMetric] || 0),
              isLeones: b.isLeones,
            }))}
            selectedMetric={String(battingMetric)}
            onMetricChange={(m) => setBattingMetric(m as keyof CollectiveBattingTeam)}
            metricOptions={[
              { value: "ops", label: "OPS Colectivo" },
              { value: "avg", label: "Promedio (AVG)" },
              { value: "obp", label: "Embasado (OBP)" },
              { value: "slg", label: "Slugging (SLG)" },
              { value: "hr", label: "Jonrones (HR)" },
              { value: "r", label: "Carreras Anotadas (R)" },
              { value: "h", label: "Hits Totales (H)" },
              { value: "bb", label: "Boletos (BB)" },
              { value: "sb", label: "Bases Robadas (SB)" },
              { value: "lob", label: "Dejados en Base (LOB)" },
              { value: "gidp", label: "Doble Plays Bateados (GIDP)" },
            ]}
          />

          {/* Glosario de Bateo */}
          <GlossarySection
            title="Glosario: Métricas de Bateo Colectivo"
            items={[
              {
                term: "R (Carreras)",
                desc: "Total de anotaciones registradas por el equipo en la fase seleccionada.",
              },
              {
                term: "OPS Colectivo",
                desc: "On-base Plus Slugging global. Mide la potencia combinada de la franquicia.",
              },
              {
                term: "LOB (Left On Base)",
                desc: "Corredores dejados en base que no lograron anotar durante las entradas.",
              },
              {
                term: "GIDP (Grounded Into Double Play)",
                desc: "Bateo para doble matanza. Cantidad de rodados que provocaron dos outs en la jugada.",
              },
              {
                term: "BABIP Colectivo",
                desc: "Promedio de bateo en bolas puestas en juego por todo el lineup.",
              },
            ]}
          />
        </div>
      )}

      {/* ── CONTENIDO: PITCHEO COLECTIVO ── */}
      {activeTab === "pitcheo" && (
        <div className="space-y-6">
          {/* Selector de Rol de Pitcheo */}
          <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <Shield className="w-4 h-4 text-[#FDB827]" />
              <span className="text-xs font-bold text-[#F4F7FC]">
                Rol de Pitcheo
              </span>
            </div>
            <div className="flex items-center space-x-1 bg-[#070B19] p-1 rounded-md border border-[#1D2B4E]">
              {(
                [
                  { value: "all", label: "Todos" },
                  { value: "sp", label: "Abridores (SP)" },
                  { value: "rp", label: "Relevistas (RP)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handlePitchingRoleChange(opt.value)}
                  className={cn(
                    "px-3 py-1 rounded text-[11px] font-bold transition-colors disabled:opacity-50",
                    pitchingRole === opt.value
                      ? "bg-[#FDB827] text-[#070B19]"
                      : "text-[#9BAAD0] hover:text-[#F4F7FC]"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rejilla de 4 KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <KPICard
              title="Mejor efectividad"
              value={data.pitchingKpis.eraVal}
              teamName={data.pitchingKpis.eraTeam}
              icon={Shield}
            />
            <KPICard
              title="Mejor WHIP liga"
              value={data.pitchingKpis.whipVal}
              teamName={data.pitchingKpis.whipTeam}
              icon={Target}
            />
            <KPICard
              title="Líder en ponches"
              value={data.pitchingKpis.soVal}
              teamName={data.pitchingKpis.soTeam}
              icon={Zap}
            />
            {pitchingRole === "sp" ? (
              <KPICard
                title="Más innings (IP)"
                value={bestPitchIp ? bestPitchIp.ipStr : "0.0"}
                teamName={bestPitchIp ? bestPitchIp.teamName : "-"}
                icon={Clock}
              />
            ) : (
              <KPICard
                title="Líder en salvados"
                value={data.pitchingKpis.svVal}
                teamName={data.pitchingKpis.svTeam}
                icon={Lock}
              />
            )}
          </div>

          {/* Tabla de Pitcheo Colectivo */}
          <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-3 flex-wrap gap-2">
              <h3 className="font-display text-base font-bold text-[#F4F7FC]">
                {pitchingRole === "sp"
                  ? "Abridores (SP) y Efectividad Colectiva (8 Equipos)"
                  : pitchingRole === "rp"
                  ? "Relevistas (RP) y Efectividad Colectiva (8 Equipos)"
                  : "Staff Monticular y Efectividad Colectiva (8 Equipos)"}
              </h3>
              <span className="text-[11px] text-[#9BAAD0]">
                {viewMode === "totals"
                  ? "Totales Acumulados • Ordenado por ERA Ascendente"
                  : "Promedios por Equipo por Juego (Stats / JJ) • Ordenado por ERA"}
              </span>
            </div>

            <div
              className="overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Tabla comparativa de pitcheo colectivo de los 8 equipos"
            >
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1D2B4E] text-[#9BAAD0] text-[11px]">
                    <th className="py-2.5 px-3">Equipo</th>
                    <th className="py-2.5 px-2 text-center">JJ</th>
                    <th className="py-2.5 px-2 text-center text-emerald-400 font-bold">G</th>
                    <th className="py-2.5 px-2 text-center text-rose-400 font-bold">P</th>
                    <th className="py-2.5 px-2 text-center text-[#FDB827] font-bold">ERA</th>
                    <th className="py-2.5 px-2 text-center text-[#F4F7FC] font-bold">WHIP</th>
                    <th className="py-2.5 px-2 text-center text-[#FDB827] font-bold">SV</th>
                    <th className="py-2.5 px-2 text-center">HLD</th>
                    <th className="py-2.5 px-2 text-center">BS</th>
                    <th className="py-2.5 px-2 text-center">IP</th>
                    <th className="py-2.5 px-2 text-center">H</th>
                    <th className="py-2.5 px-2 text-center">R</th>
                    <th className="py-2.5 px-2 text-center">CL</th>
                    <th className="py-2.5 px-2 text-center">BB</th>
                    <th className="py-2.5 px-2 text-center text-[#FDB827] font-bold">SO</th>
                    <th className="py-2.5 px-2 text-center">HR</th>
                    <th className="py-2.5 px-2 text-center" title="Doble Plays Inducidos (GIDP)">GIDP</th>
                    <th className="py-2.5 px-2 text-center">K/9</th>
                    <th className="py-2.5 px-2 text-center">BB/9</th>
                    <th className="py-2.5 px-2 text-center">K/BB</th>
                    <th className="py-2.5 px-2 text-center">BAA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                  {data.pitching.map((t) => (
                    <tr
                      key={t.teamId}
                      className={cn(
                        "hover:bg-[#121D3A]/60 transition-colors",
                        t.isLeones &&
                          "bg-[#101C38] border-l-4 border-l-[#FDB827] font-semibold"
                      )}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center space-x-2.5">
                          <div className="relative w-6 h-6 rounded bg-[#070B19] p-0.5 shrink-0 flex items-center justify-center">
                            <Image
                              src={t.logo || "/assets/logo.png"}
                              alt={t.teamName}
                              width={24}
                              height={24}
                              className="object-contain"
                            />
                          </div>
                          <span
                            className={cn(
                              "truncate",
                              t.isLeones ? "text-[#FDB827] font-bold" : "text-[#F4F7FC]"
                            )}
                          >
                            {t.teamName}
                          </span>
                          {t.isLeones && (
                            <span className="text-[11px] font-bold px-1.5 py-0.2 rounded bg-[#FDB827]/20 text-[#FDB827] border border-[#FDB827]/30">
                              CAR
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.games}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-emerald-400">
                        {viewMode === "per_game" ? (t.wins / (t.games || 1)).toFixed(2) : t.wins}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-rose-400">
                        {viewMode === "per_game" ? (t.losses / (t.games || 1)).toFixed(2) : t.losses}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-[#FDB827] font-bold border border-amber-500/20">
                          {t.eraStr}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#F4F7FC]">
                        {t.whipStr}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">
                        {viewMode === "per_game" ? (t.sv / (t.games || 1)).toFixed(2) : t.sv}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.holds / (t.games || 1)).toFixed(2) : t.holds}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.blownSaves / (t.games || 1)).toFixed(2) : t.blownSaves}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">
                        {viewMode === "per_game" ? (t.ip / (t.games || 1)).toFixed(1) : t.ipStr}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.h / (t.games || 1)).toFixed(1) : t.h}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.r / (t.games || 1)).toFixed(1) : t.r}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.er / (t.games || 1)).toFixed(1) : t.er}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.bb / (t.games || 1)).toFixed(1) : t.bb}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">
                        {viewMode === "per_game" ? (t.so / (t.games || 1)).toFixed(1) : t.so}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.hr / (t.games || 1)).toFixed(1) : t.hr}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.gidp / (t.games || 1)).toFixed(1) : t.gidp}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.k9Str}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.bb9Str}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.kbbStr}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.baaStr}</td>
                    </tr>
                  ))}
                </tbody>
                {data.pitchingSummary && (
                  <tfoot className="border-t-2 border-[#FDB827]/40 bg-[#070B19] text-xs tabular-data">
                    {/* Fila 1: Total Liga */}
                    <tr className="border-b border-[#1D2B4E] hover:bg-[#121D3A]/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center space-x-2.5">
                          <div className="relative w-6 h-6 rounded bg-[#FDB827]/15 p-0.5 shrink-0 flex items-center justify-center border border-[#FDB827]/40">
                            <Trophy className="w-3.5 h-3.5 text-[#FDB827]" />
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-[#FDB827] text-[11px]">
                              Total Liga
                            </span>
                            <span className="text-[11px] font-bold px-1.5 py-0.2 rounded bg-[#FDB827]/20 text-[#FDB827] border border-[#FDB827]/30">
                              LVBP
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center text-[#FDB827] font-bold">{data.pitchingSummary.total.games}</td>
                      <td className="py-3 px-2 text-center font-bold text-emerald-400">{data.pitchingSummary.total.wins}</td>
                      <td className="py-3 px-2 text-center font-bold text-rose-400">{data.pitchingSummary.total.losses}</td>
                      <td className="py-3 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[#FDB827] font-bold border border-amber-500/30">
                          {data.pitchingSummary.total.eraStr}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center font-bold text-[#F4F7FC]">{data.pitchingSummary.total.whipStr}</td>
                      <td className="py-3 px-2 text-center font-bold text-[#FDB827]">{data.pitchingSummary.total.sv}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.holds}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.blownSaves}</td>
                      <td className="py-3 px-2 text-center text-[#F4F7FC]">{data.pitchingSummary.total.ipStr}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.h.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.r.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.er.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.bb.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center font-bold text-[#FDB827]">{data.pitchingSummary.total.so.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.hr.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.gidp.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.k9Str}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.bb9Str}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.kbbStr}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.total.baaStr}</td>
                    </tr>

                    {/* Fila 2: Promedio por Juego (Partido Completo) */}
                    <tr className="bg-cyan-500/[0.04] hover:bg-cyan-500/[0.07] transition-colors border-t border-cyan-500/20">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center space-x-2.5">
                          <div className="relative w-6 h-6 rounded bg-cyan-500/15 p-0.5 shrink-0 flex items-center justify-center border border-cyan-500/30">
                            <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center space-x-1.5">
                              <span className="font-bold text-cyan-400 text-[11px]">
                                Prom. por Juego
                              </span>
                              <span className="text-[11px] font-bold px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                9 INN
                              </span>
                            </div>
                            <span className="text-[11px] text-[#9BAAD0]">
                              Partido Completo
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center text-cyan-400 font-bold">1 PJ</td>
                      <td className="py-2.5 px-2 text-center text-emerald-400/80">{data.pitchingSummary.perGame.wins}</td>
                      <td className="py-2.5 px-2 text-center text-rose-400/80">{data.pitchingSummary.perGame.losses}</td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400 font-bold border border-cyan-500/30">
                          {data.pitchingSummary.perGame.eraStr}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-cyan-300">{data.pitchingSummary.perGame.whipStr}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.sv}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.holds}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.blownSaves}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.ipStr}</td>
                      <td className="py-2.5 px-2 text-center text-cyan-300 font-bold">{data.pitchingSummary.perGame.h}</td>
                      <td className="py-2.5 px-2 text-center text-cyan-300 font-bold">{data.pitchingSummary.perGame.r}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.er}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.bb}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">{data.pitchingSummary.perGame.so}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.hr}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.gidp}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.k9Str}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.bb9Str}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.kbbStr}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.pitchingSummary.perGame.baaStr}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Gráfico Comparativo de Pitcheo */}
          <HorizontalBarChart
            title="COMPARADOR GRÁFICO DE PITCHEO"
            items={data.pitching.map((p) => ({
              teamName: p.teamName,
              teamAbbr: p.teamAbbr,
              logo: p.logo,
              value: Number(p[pitchingMetric] || 0),
              valueStr: String(p[pitchingMetric] || 0),
              isLeones: p.isLeones,
            }))}
            selectedMetric={String(pitchingMetric)}
            onMetricChange={(m) => setPitchingMetric(m as keyof CollectivePitchingTeam)}
            metricOptions={[
              { value: "era", label: "Efectividad (ERA)" },
              { value: "whip", label: "WHIP" },
              { value: "so", label: "Ponches (SO)" },
              { value: "k9", label: "Ponches por 9 (K/9)" },
              { value: "bb", label: "Boletos Otorgados (BB)" },
              { value: "kbb", label: "Relación K/BB" },
              { value: "sv", label: "Juegos Salvados (SV)" },
              { value: "baa", label: "Promedio Bateo Oponente (BAA)" },
              { value: "gidp", label: "Doble Plays Inducidos (GIDP)" },
            ]}
            inverted={pitchingMetric === "era" || pitchingMetric === "whip" || pitchingMetric === "bb"}
          />

          {/* Glosario de Pitcheo */}
          <GlossarySection
            title="Glosario: Métricas de Pitcheo Colectivo"
            items={[
              {
                term: "ERA Colectivo",
                desc: "Carreras limpias permitidas por el staff monticular completo cada 9 entradas.",
              },
              {
                term: "WHIP Colectivo",
                desc: "Tráfico promedio de corredores (hits + bases por bolas) permitidos por entrada.",
              },
              {
                term: "HLD & BS",
                desc: "Holds y Blown Saves: miden la retención o pérdida de ventajas del cuerpo de relevistas.",
              },
              {
                term: "GIDP Inducidos",
                desc: "Doble matanzas inducidas por los lanzadores a los bateadores rivales mediante rodados defensivos.",
              },
              {
                term: "BAA",
                desc: "Batting Average Against: promedio de bateo que le conectan a los lanzadores del equipo.",
              },
            ]}
          />
        </div>
      )}

      {/* ── CONTENIDO: FILDEO COLECTIVO ── */}
      {activeTab === "fildeo" && (
        <div className="space-y-6">
          {/* Rejilla de 4 KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <KPICard
              title="Mejor % fildeo"
              value={data.fieldingKpis.fpctVal}
              teamName={data.fieldingKpis.fpctTeam}
              icon={Check}
            />
            <KPICard
              title="Menos errores"
              value={data.fieldingKpis.eVal}
              teamName={data.fieldingKpis.eTeam}
              icon={Shield}
            />
            <KPICard
              title="Más double plays"
              value={data.fieldingKpis.dpVal}
              teamName={data.fieldingKpis.dpTeam}
              icon={Shuffle}
            />
            <KPICard
              title="Mejor % captura"
              value={data.fieldingKpis.csPctVal}
              teamName={data.fieldingKpis.csPctTeam}
              icon={Lock}
            />
          </div>

          {/* Tabla de Fildeo Colectivo */}
          <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-3 flex-wrap gap-2">
              <h3 className="font-display text-base font-bold text-[#F4F7FC]">
                Solidez Defensiva y Fildeo Colectivo (8 Equipos)
              </h3>
              <span className="text-[11px] text-[#9BAAD0]">
                {viewMode === "totals"
                  ? "Totales Acumulados • Ordenado por % de Fildeo (FPCT)"
                  : "Promedios por Equipo por Juego (Stats / JJ) • Ordenado por FPCT"}
              </span>
            </div>

            <div
              className="overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Tabla comparativa de fildeo colectivo de los 8 equipos"
            >
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1D2B4E] text-[#9BAAD0] text-[11px]">
                    <th className="py-2.5 px-3">Equipo</th>
                    <th className="py-2.5 px-2 text-center">JJ</th>
                    <th className="py-2.5 px-2 text-center">Inn</th>
                    <th className="py-2.5 px-2 text-center">PO</th>
                    <th className="py-2.5 px-2 text-center">A</th>
                    <th className="py-2.5 px-2 text-center text-rose-400 font-bold">E</th>
                    <th className="py-2.5 px-2 text-center text-[#FDB827] font-bold">TC</th>
                    <th className="py-2.5 px-2 text-center text-emerald-400 font-bold">FPCT</th>
                    <th className="py-2.5 px-2 text-center">DP</th>
                    <th className="py-2.5 px-2 text-center">TP</th>
                    <th className="py-2.5 px-2 text-center">PB</th>
                    <th className="py-2.5 px-2 text-center text-[#FDB827] font-bold">CS</th>
                    <th className="py-2.5 px-2 text-center">SB</th>
                    <th className="py-2.5 px-2 text-center text-[#FDB827] font-bold">CS%</th>
                    <th className="py-2.5 px-2 text-center">RF/9</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                  {data.fielding.map((t) => (
                    <tr
                      key={t.teamId}
                      className={cn(
                        "hover:bg-[#121D3A]/60 transition-colors",
                        t.isLeones &&
                          "bg-[#101C38] border-l-4 border-l-[#FDB827] font-semibold"
                      )}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center space-x-2.5">
                          <div className="relative w-6 h-6 rounded bg-[#070B19] p-0.5 shrink-0 flex items-center justify-center">
                            <Image
                              src={t.logo || "/assets/logo.png"}
                              alt={t.teamName}
                              width={24}
                              height={24}
                              className="object-contain"
                            />
                          </div>
                          <span
                            className={cn(
                              "truncate",
                              t.isLeones ? "text-[#FDB827] font-bold" : "text-[#F4F7FC]"
                            )}
                          >
                            {t.teamName}
                          </span>
                          {t.isLeones && (
                            <span className="text-[11px] font-bold px-1.5 py-0.2 rounded bg-[#FDB827]/20 text-[#FDB827] border border-[#FDB827]/30">
                              CAR
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.games}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (parseFloat(t.innings) / (t.games || 1)).toFixed(1) : t.innings}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">
                        {viewMode === "per_game" ? (t.po / (t.games || 1)).toFixed(1) : t.po}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">
                        {viewMode === "per_game" ? (t.a / (t.games || 1)).toFixed(1) : t.a}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-rose-400">
                        {viewMode === "per_game" ? (t.e / (t.games || 1)).toFixed(1) : t.e}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">
                        {viewMode === "per_game" ? (t.tc / (t.games || 1)).toFixed(1) : t.tc}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                          {t.fpctStr}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">
                        {viewMode === "per_game" ? (t.dp / (t.games || 1)).toFixed(1) : t.dp}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.tp / (t.games || 1)).toFixed(2) : t.tp}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.pb / (t.games || 1)).toFixed(2) : t.pb}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">
                        {viewMode === "per_game" ? (t.cs / (t.games || 1)).toFixed(2) : t.cs}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                        {viewMode === "per_game" ? (t.sb / (t.games || 1)).toFixed(1) : t.sb}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-[#FDB827] font-bold border border-amber-500/20">
                          {t.csPctStr}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{t.rf9Str}</td>
                    </tr>
                  ))}
                </tbody>
                {data.fieldingSummary && (
                  <tfoot className="border-t-2 border-[#FDB827]/40 bg-[#070B19] text-xs tabular-data">
                    {/* Fila 1: Total Liga */}
                    <tr className="border-b border-[#1D2B4E] hover:bg-[#121D3A]/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center space-x-2.5">
                          <div className="relative w-6 h-6 rounded bg-[#FDB827]/15 p-0.5 shrink-0 flex items-center justify-center border border-[#FDB827]/40">
                            <Trophy className="w-3.5 h-3.5 text-[#FDB827]" />
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-[#FDB827] text-[11px]">
                              Total Liga
                            </span>
                            <span className="text-[11px] font-bold px-1.5 py-0.2 rounded bg-[#FDB827]/20 text-[#FDB827] border border-[#FDB827]/30">
                              LVBP
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center text-[#FDB827] font-bold">{data.fieldingSummary.total.games}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.total.innings}</td>
                      <td className="py-3 px-2 text-center text-[#F4F7FC]">{data.fieldingSummary.total.po.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#F4F7FC]">{data.fieldingSummary.total.a.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center font-bold text-rose-400">{data.fieldingSummary.total.e.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center font-bold text-[#FDB827]">{data.fieldingSummary.total.tc.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                          {data.fieldingSummary.total.fpctStr}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center text-[#F4F7FC]">{data.fieldingSummary.total.dp.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.total.tp}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.total.pb}</td>
                      <td className="py-3 px-2 text-center font-bold text-[#FDB827]">{data.fieldingSummary.total.cs}</td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.total.sb}</td>
                      <td className="py-3 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[#FDB827] font-bold border border-amber-500/30">
                          {data.fieldingSummary.total.csPctStr}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.total.rf9Str}</td>
                    </tr>

                    {/* Fila 2: Promedio por Juego (Partido Completo) */}
                    <tr className="bg-cyan-500/[0.04] hover:bg-cyan-500/[0.07] transition-colors border-t border-cyan-500/20">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center space-x-2.5">
                          <div className="relative w-6 h-6 rounded bg-cyan-500/15 p-0.5 shrink-0 flex items-center justify-center border border-cyan-500/30">
                            <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center space-x-1.5">
                              <span className="font-bold text-cyan-400 text-[11px]">
                                Prom. por Juego
                              </span>
                              <span className="text-[11px] font-bold px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                9 INN
                              </span>
                            </div>
                            <span className="text-[11px] text-[#9BAAD0]">
                              Partido Completo
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center text-cyan-400 font-bold">1 PJ</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.perGame.innings}</td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">{data.fieldingSummary.perGame.po}</td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">{data.fieldingSummary.perGame.a}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-rose-400/90">{data.fieldingSummary.perGame.e}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-cyan-300">{data.fieldingSummary.perGame.tc}</td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                          {data.fieldingSummary.perGame.fpctStr}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#F4F7FC]">{data.fieldingSummary.perGame.dp}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.perGame.tp}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.perGame.pb}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-[#FDB827]">{data.fieldingSummary.perGame.cs}</td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.perGame.sb}</td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-bold border border-cyan-500/20">
                          {data.fieldingSummary.perGame.csPctStr}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#9BAAD0]">{data.fieldingSummary.perGame.rf9Str}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Gráfico Comparativo de Fildeo */}
          <HorizontalBarChart
            title="COMPARADOR GRÁFICO DE FILDEO"
            items={data.fielding.map((f) => ({
              teamName: f.teamName,
              teamAbbr: f.teamAbbr,
              logo: f.logo,
              value: Number(f[fieldingMetric] || 0),
              valueStr: String(f[fieldingMetric] || 0),
              isLeones: f.isLeones,
            }))}
            selectedMetric={String(fieldingMetric)}
            onMetricChange={(m) => setFieldingMetric(m as keyof CollectiveFieldingTeam)}
            metricOptions={[
              { value: "fpct", label: "Porcentaje de Fildeo (FPCT)" },
              { value: "e", label: "Errores (E)" },
              { value: "dp", label: "Doble Plays (DP)" },
              { value: "a", label: "Asistencias (A)" },
              { value: "po", label: "Putouts (PO)" },
              { value: "tc", label: "Chances Totales (TC)" },
              { value: "csPct", label: "% Captura Receptores (CS%)" },
            ]}
            inverted={fieldingMetric === "e"}
          />

          {/* Glosario de Fildeo */}
          <GlossarySection
            title="Glosario: Métricas de Fildeo Colectivo"
            items={[
              {
                term: "FPCT Colectivo",
                desc: "Porcentaje de fildeo sin error de toda la franquicia.",
              },
              {
                term: "DP (Double Plays)",
                desc: "Jugadas de dos outs completadas para abortar rallies ofensivos rivales.",
              },
              {
                term: "CS% Colectivo",
                desc: "Eficiencia de la receptoría para atrapar corredores en intento de robo.",
              },
            ]}
          />
        </div>
      )}

      {/* ── CONTENIDO: BUSCADOR STATHEAD CON RANGO DE FECHAS ── */}
      {activeTab === "stathead" && (
        <StatheadCollectiveSearch initialSeason={currentSeason} />
      )}
    </div>
  );
}

// ── Componente de Tarjeta KPI ────────────────────────────────────────────────
function KPICard({
  title,
  value,
  teamName,
  icon: Icon,
}: {
  title: string;
  value: string;
  teamName: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-3.5 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#9BAAD0]">
          {title}
        </span>
        <Icon className="w-4 h-4 text-[#FDB827]" />
      </div>
      <div className="my-1.5">
        <div className="text-xl font-extrabold text-[#F4F7FC] tabular-data tracking-tight">
          {value}
        </div>
        <div className="text-xs font-semibold text-[#FDB827] truncate">{teamName}</div>
      </div>
    </div>
  );
}

// ── Comparador Gráfico Horizontal de Barras ──────────────────────────────────
function HorizontalBarChart({
  title,
  items,
  selectedMetric,
  onMetricChange,
  metricOptions,
  inverted = false,
}: {
  title: string;
  items: {
    teamName: string;
    teamAbbr: string;
    logo: string;
    value: number;
    valueStr: string;
    isLeones: boolean;
  }[];
  selectedMetric: string;
  onMetricChange: (m: string) => void;
  metricOptions: { value: string; label: string }[];
  inverted?: boolean;
}) {
  // Ordenar los equipos según la métrica seleccionada
  const sorted = [...items].sort((a, b) =>
    inverted ? a.value - b.value : b.value - a.value
  );

  const maxVal = Math.max(...sorted.map((s) => s.value), 0.001);

  return (
    <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1D2B4E] pb-3">
        <div className="flex items-center space-x-2">
          <BarChart2 className="w-4 h-4 text-[#FDB827]" />
          <h4 className="font-display text-base font-bold text-[#F4F7FC]">
            {title}
          </h4>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs text-[#9BAAD0] font-semibold">Métrica:</span>
          <select
            value={selectedMetric}
            onChange={(e) => onMetricChange(e.target.value)}
            className="bg-[#070B19] border border-[#1D2B4E] text-xs text-[#F4F7FC] rounded-md px-2.5 py-1.5 outline-none focus:border-[#FDB827]"
          >
            {metricOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2.5 pt-1">
        {sorted.map((item, idx) => {
          const widthPct = Math.max(8, Math.min(100, (item.value / maxVal) * 100));

          return (
            <div key={item.teamAbbr} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] tabular-data text-[#9BAAD0] w-3">{idx + 1}</span>
                  <div className="relative w-4 h-4 shrink-0">
                    <Image
                      src={item.logo || "/assets/logo.png"}
                      alt={item.teamName}
                      width={16}
                      height={16}
                      className="object-contain"
                    />
                  </div>
                  <span
                    className={cn(
                      "font-semibold truncate",
                      item.isLeones ? "text-[#FDB827]" : "text-[#F4F7FC]"
                    )}
                  >
                    {item.teamName}
                  </span>
                  {item.isLeones && (
                    <span className="text-[11px] font-bold px-1 py-0.2 rounded bg-[#FDB827]/20 text-[#FDB827]">
                      CAR
                    </span>
                  )}
                </div>
                <span className="tabular-data font-bold text-[#F4F7FC]">{item.valueStr}</span>
              </div>

              {/* Barra de progreso */}
              <div className="w-full bg-[#070B19] h-2.5 rounded-full overflow-hidden border border-[#1D2B4E]">
                <div
                  className={cn(
                    "h-full rounded-full transition-opacity duration-500",
                    item.isLeones
                      ? "bg-[#FDB827]"
                      : "bg-[#5A98D4]"
                  )}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Glosario Metodológico ───────────────────────────────────────────────────
function GlossarySection({
  title,
  items,
}: {
  title: string;
  items: { term: string; desc: string }[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full p-4 flex items-center justify-between text-left text-xs font-bold text-[#FDB827] hover:bg-[#121D3A]/50 transition-colors"
      >
        <div className="flex items-center space-x-2">
          <BookOpen className="w-4 h-4" />
          <span>{title}</span>
        </div>
        <ChevronDown
          className={cn("w-4 h-4 text-[#9BAAD0] transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 space-y-2 border-t border-[#1D2B4E] text-xs">
          {items.map((it) => (
            <div key={it.term} className="text-[#9BAAD0]">
              <span className="font-bold text-[#F4F7FC]">{it.term}:</span>{" "}
              <span className="text-[#9BAAD0]">{it.desc}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
