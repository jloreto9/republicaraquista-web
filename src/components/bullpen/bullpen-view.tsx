"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Shield,
  ClipboardList,
  CreditCard,
  Star,
  LayoutGrid,
  User,
  Calendar,
  BookOpen,
  BarChart2,
  Activity,
  Sparkles,
} from "lucide-react";
import {
  BullpenAndLineupsData,
  GameLineup,
} from "@/types/bullpen";
import { BullpenBudgetTab } from "./bullpen-budget-tab";
import { TangoLineupOptimizerTab } from "./tango-lineup-optimizer-tab";
import { cn } from "@/lib/utils";
import { LVBP_TEAMS, LVBP_TEAM_IDS } from "@/lib/constants";
import { useSeason } from "@/context/season-context";

const POS_FULL_MAP: Record<string, string> = {
  "1B": "Primera Base",
  "2B": "Segunda Base",
  "3B": "Tercera Base",
  SS: "Campocorto",
  LF: "Jardín Izquierdo",
  CF: "Jardín Central",
  RF: "Jardín Derecho",
  C: "Receptor",
  DH: "Bateador Designado",
};

interface BullpenViewProps {
  initialData: BullpenAndLineupsData;
  season?: number;
  initialTab?: "bullpen" | "budget" | "lineups";
  initialLineupSubtab?: "card" | "frequent" | "heatmap" | "player" | "optimizer";
  initialGamePk?: number;
  initialTeamId?: number;
}

export function BullpenView({
  initialData,
  season = 2026,
  initialTab = "bullpen",
  initialLineupSubtab = "card",
  initialGamePk,
  initialTeamId = 695,
}: BullpenViewProps) {
  const { season: globalSeason, setSeason: setGlobalSeason } = useSeason();
  const [data, setData] = useState<BullpenAndLineupsData>(initialData);
  const [currentSeason, setCurrentSeason] = useState<number>(season);
  const [currentTeamId, setCurrentTeamId] = useState<number>(initialTeamId);
  const [loading, setLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"bullpen" | "budget" | "lineups">(initialTab);
  const [lineupSubtab, setLineupSubtab] = useState<
    "card" | "frequent" | "heatmap" | "player" | "optimizer"
  >(initialLineupSubtab);

  // Dugout Scorecard Selector
  const [selectedGameIndex, setSelectedGameIndex] = useState<number>(0);
  const selectedGame: GameLineup | null =
    data.lineups.gameLineups[selectedGameIndex] ||
    data.lineups.gameLineups[0] ||
    null;

  // Impacto por Jugador Selector
  const [selectedPlayerName, setSelectedPlayerName] = useState<string>(
    data.lineups.availablePlayers[0] || ""
  );

  const handleSeasonOrTeamChange = async (
    newSeason: number,
    newTeamId: number,
    targetGamePk?: number
  ) => {
    setCurrentSeason(newSeason);
    setCurrentTeamId(newTeamId);
    setGlobalSeason(newSeason);
    setLoading(true);
    try {
      const gamePkQuery = targetGamePk ? `&gamePk=${targetGamePk}` : "";
      const res = await fetch(
        `/api/bullpen?season=${newSeason}&teamId=${newTeamId}${gamePkQuery}`
      );
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        setSelectedGameIndex(0);
        setSelectedPlayerName(json.data.lineups.availablePlayers[0] || "");
      }
    } catch (err) {
      console.error("Error fetching bullpen data:", err);
    } finally {
      setLoading(false);
    }
  };

  // Sincronizar si la temporada global cambia desde el Header u otra pestaña
  useEffect(() => {
    if (globalSeason && globalSeason !== currentSeason) {
      handleSeasonOrTeamChange(globalSeason, currentTeamId);
    }
  }, [globalSeason]);

  useEffect(() => {
    if (initialData) {
      setData(initialData);
      setSelectedGameIndex(0);
      setSelectedPlayerName(initialData.lineups.availablePlayers[0] || "");
    }
  }, [initialData]);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialLineupSubtab) setLineupSubtab(initialLineupSubtab);
  }, [initialLineupSubtab]);

  useEffect(() => {
    if (initialTeamId) setCurrentTeamId(initialTeamId);
  }, [initialTeamId]);

  useEffect(() => {
    if (
      (!globalSeason || globalSeason === currentSeason) &&
      currentSeason >= 2026 &&
      data.lineups.gameLineups.length <= 1 &&
      !data.lineups.todayLineup &&
      !data.lineups.requestedLineup
    ) {
      handleSeasonOrTeamChange(currentSeason, currentTeamId, initialGamePk);
    }
  }, []);

  const irRelievers = useMemo(
    () => data.bullpen.relievers.filter((r) => r.ir > 0),
    [data.bullpen.relievers]
  );
  const maxIr = useMemo(
    () => Math.max(...irRelievers.map((x) => x.ir), 1),
    [irRelievers]
  );

  const selectedPlayerImpact = useMemo(() => {
    const defaultPlayer = data.lineups.availablePlayers[0] || "";
    const player =
      selectedPlayerName && data.lineups.playerImpacts[selectedPlayerName]
        ? selectedPlayerName
        : defaultPlayer;

    return (
      data.lineups.playerImpacts[player] || {
        playerName: player || "Sin datos",
        games: 0,
        record: "0G - 0P",
        pct: ".000",
        breakdown: [],
      }
    );
  }, [data.lineups.playerImpacts, data.lineups.availablePlayers, selectedPlayerName]);

  const activeTeam = LVBP_TEAMS[currentTeamId] || {
    id: currentTeamId,
    name: "Equipo",
    abbreviation: "LVBP",
    logoUrl: "/assets/logo.png",
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── Switcher Principal del Módulo & Controles ── */}
      <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-lg font-bold text-[#F4F7FC] flex items-center space-x-2">
              <span>{activeTeam.name} — Bullpen & Lineup Analytics</span>
            </h2>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#FDB827]/10 text-[#FDB827] border border-[#FDB827]/20 tabular-data font-bold">
              {currentSeason}-{String(currentSeason + 1).slice(-2)}
            </span>
            {loading && (
              <span className="text-[11px] px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20 animate-pulse">
                Actualizando...
              </span>
            )}
          </div>
          <p className="text-xs text-[#9BAAD0]">
            {activeTab === "budget"
              ? "Monitoreo rolling de carga, fatiga y disponibilidad de lanzadores."
              : activeTab === "lineups"
              ? "Optimización y análisis de alineaciones titulares 1 al 9."
              : "Contención de corredores heredados (IR/IRS) y efectividad de relevistas."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector de Temporada */}
          <div className="flex items-center gap-1.5 bg-[#070B19] px-2.5 py-1.5 rounded-md border border-[#1D2B4E]">
            <span className="text-[11px] text-[#9BAAD0] font-medium">Temporada:</span>
            <select
              value={currentSeason}
              onChange={(e) =>
                handleSeasonOrTeamChange(Number(e.target.value), currentTeamId)
              }
              className="bg-transparent text-[#F4F7FC] text-xs font-bold tabular-data focus:outline-none cursor-pointer"
            >
              <option value={2026} className="bg-[#070B19]">2026-27 (En Curso)</option>
              <option value={2025} className="bg-[#070B19]">2025-26</option>
              <option value={2024} className="bg-[#070B19]">2024-25</option>
              <option value={2023} className="bg-[#070B19]">2023-24</option>
              <option value={2022} className="bg-[#070B19]">2022-23</option>
            </select>
          </div>

          {/* Selector de Franquicia */}
          <div className="flex items-center gap-1.5 bg-[#070B19] px-2.5 py-1.5 rounded-md border border-[#1D2B4E]">
            <span className="text-[11px] text-[#9BAAD0] font-medium">Equipo:</span>
            <select
              value={currentTeamId}
              onChange={(e) =>
                handleSeasonOrTeamChange(currentSeason, Number(e.target.value))
              }
              className="bg-transparent text-[#F4F7FC] text-xs font-bold focus:outline-none cursor-pointer"
            >
              {LVBP_TEAM_IDS.map((tId) => (
                <option key={tId} value={tId} className="bg-[#070B19]">
                  {LVBP_TEAMS[tId]?.name || `Equipo ${tId}`}
                </option>
              ))}
            </select>
          </div>

          {/* Switcher de Pestañas Bullpen vs Budget vs Lineups */}
          <div className="flex items-center space-x-1 bg-[#070B19] p-1 rounded-md border border-[#1D2B4E]" role="tablist" aria-label="Secciones de bullpen y alineaciones">
            <button
              onClick={() => setActiveTab("bullpen")}
              className={cn(
                "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors",
                activeTab === "bullpen"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Relevistas (IR/IRS)</span>
            </button>
            <button
              onClick={() => setActiveTab("budget")}
              className={cn(
                "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors",
                activeTab === "budget"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Bullpen Budget (Carga 7D)</span>
            </button>
            <button
              onClick={() => setActiveTab("lineups")}
              className={cn(
                "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors",
                activeTab === "lineups"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "text-[#9BAAD0] hover:text-[#F4F7FC]"
              )}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Tracker Lineups 1-9</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 1. VISTA DE CORREDORES HEREDADOS DEL BULLPEN ── */}
      {activeTab === "bullpen" && (
        <div className="space-y-6 pb-12">
          {/* 4 KPIs de Bullpen */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#9BAAD0]">
                Corredores heredados (IR)
              </span>
              <div className="text-2xl font-extrabold text-[#38BDF8] tabular-data">
                {data.bullpen.kpis.totalIr}
              </div>
              <div className="text-[11px] text-[#9BAAD0]">
                Encontrados en base al ingresar
              </div>
            </div>

            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#9BAAD0]">
                Heredados que anotaron (IRS)
              </span>
              <div className="text-2xl font-extrabold text-rose-500 tabular-data">
                {data.bullpen.kpis.totalIrs}
              </div>
              <div className="text-[11px] text-[#9BAAD0]">
                Carreras ajenas permitidas
              </div>
            </div>

            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#9BAAD0]">
                Tasa IRS% colectiva
              </span>
              <div className="text-2xl font-extrabold text-[#FDB827] tabular-data">
                {data.bullpen.kpis.irsPct}
              </div>
              <div className="text-[11px] text-[#9BAAD0]">
                Porcentaje de contención
              </div>
            </div>

            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#9BAAD0]">
                Líder apagafuegos (mín. 5 IR)
              </span>
              <div className="text-base font-bold text-[#F4F7FC] truncate">
                {data.bullpen.kpis.bestReliever}
              </div>
              <div className="text-[11px] text-emerald-400 font-semibold truncate">
                {data.bullpen.kpis.bestRelieverSub}
              </div>
            </div>
          </div>

          {/* Gráfico y Tabla de Relevistas */}
          {data.bullpen.relievers.length === 0 ? (
            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-8 text-center space-y-2">
              <div className="text-sm font-bold text-[#F4F7FC]">
                Sin registros de relevistas con corredores heredados
              </div>
              <p className="text-xs text-[#9BAAD0]">
                No se registraron situaciones de corredores en base al ingreso de relevistas para este equipo en la temporada seleccionada.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              {/* Gráfico IR vs IRS */}
              <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-5 space-y-4">
                <div className="flex items-center space-x-2 border-b border-[#1D2B4E] pb-3">
                  <BarChart2 className="w-4 h-4 text-[#FDB827]" />
                  <h3 className="font-display text-base font-bold text-[#F4F7FC]">
                    Comparativa: Heredados (IR) vs Anotaron (IRS)
                  </h3>
                </div>

                {irRelievers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#9BAAD0]">
                    Ningún relevista ha heredado corredores en base (IR &gt; 0) en esta temporada.
                  </div>
                ) : (
                  <>
                    <div className="space-y-3 pt-1">
                      {irRelievers.slice(0, 10).map((r) => {
                        const irWidth = r.ir > 0 ? Math.max(10, (r.ir / maxIr) * 100) : 0;
                        const irsWidth =
                          r.ir > 0 ? Math.min(irWidth, (r.irs / r.ir) * irWidth) : 0;

                        return (
                          <div
                            key={
                              r.pitcherId
                                ? `chart-${r.pitcherId}`
                                : `chart-${r.pitcherName}`
                            }
                            className="space-y-1"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#F4F7FC]">{r.pitcherName}</span>
                              <div className="flex items-center space-x-2 tabular-data text-[11px]">
                                <span className="text-[#38BDF8]">{r.ir} IR</span>
                                <span className="text-[#7F91BD]">/</span>
                                <span className="text-rose-400">{r.irs} IRS</span>
                                <span className="text-[#FDB827] font-bold">({r.irsPct})</span>
                              </div>
                            </div>

                            <div className="relative w-full bg-[#070B19] h-3 rounded-full overflow-hidden border border-[#1D2B4E]">
                              {/* Barra Total IR */}
                              <div
                                className="absolute top-0 left-0 h-full bg-[#38BDF8]/60 rounded-full"
                                style={{ width: `${irWidth}%` }}
                              />
                              {/* Barra IRS (anotados) */}
                              <div
                                className="absolute top-0 left-0 h-full bg-rose-500 rounded-full"
                                style={{ width: `${irsWidth}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-end space-x-4 pt-2 text-[11px] text-[#9BAAD0]">
                      <div className="flex items-center space-x-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
                        <span>Corredores Heredados (IR)</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                        <span>Anotaron (IRS)</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Tabla por Relevista */}
              <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-5 space-y-4">
                <div className="flex items-center space-x-2 border-b border-[#1D2B4E] pb-3">
                  <Shield className="w-4 h-4 text-[#FDB827]" />
                  <h3 className="font-display text-base font-bold text-[#F4F7FC]">
                    Efectividad por Lanzador Relevista
                  </h3>
                </div>

                <div
                  className="max-h-[380px] overflow-y-auto overflow-x-auto pr-1"
                  tabIndex={0}
                  role="region"
                  aria-label="Tabla de efectividad por lanzador relevista"
                >
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#0D152B] z-10 border-b border-[#1D2B4E] text-[#9BAAD0] text-[11px]">
                      <tr>
                        <th className="py-2 px-3">Lanzador Relevista</th>
                        <th
                          className="py-2 px-2 text-center"
                          title="Relevos donde ingresó con corredores heredados en base"
                        >
                          Salidas c/ IR
                        </th>
                        <th className="py-2 px-2 text-center text-[#38BDF8] font-bold">Total IR</th>
                        <th className="py-2 px-2 text-center text-rose-400 font-bold">Total IRS</th>
                        <th className="py-2 px-3 text-right text-[#FDB827] font-bold">% IRS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                      {data.bullpen.relievers.map((r) => (
                        <tr
                          key={r.pitcherId ? `row-${r.pitcherId}` : `row-${r.pitcherName}`}
                          className="hover:bg-[#121D3A]/60 transition-colors"
                        >
                          <td className="py-2.5 px-3 font-semibold text-[#F4F7FC] truncate">
                            <Link
                              href={
                                r.pitcherId
                                  ? `/pitching?playerId=${r.pitcherId}`
                                  : "/pitching"
                              }
                              title={`Ver Pitching Summary de ${r.pitcherName}`}
                              className="hover:underline hover:text-[#FDB827] inline-flex items-center gap-1 group"
                            >
                              <span>{r.pitcherName}</span>
                              <span className="text-[11px] text-[#9BAAD0] opacity-60 group-hover:opacity-100 group-hover:text-[#FDB827]">
                                ↗
                              </span>
                            </Link>
                          </td>
                          <td className="py-2.5 px-2 text-center text-[#9BAAD0]">
                            {r.appearances}
                          </td>
                          <td className="py-2.5 px-2 text-center font-bold text-[#38BDF8]">
                            {r.ir}
                          </td>
                          <td className="py-2.5 px-2 text-center font-bold text-rose-400">
                            {r.irs}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <span
                              className={cn(
                                "text-[11px] font-bold px-2 py-0.5 rounded-md border",
                                r.ir === 0
                                  ? "bg-[#121D3A] text-[#9BAAD0] border-[#2A3D6B]"
                                  : r.irsPctNum <= 20
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                                  : r.irsPctNum > 20 && r.irsPctNum <= 40
                                  ? "bg-amber-500/10 text-[#FDB827] border-amber-500/30"
                                  : "bg-rose-500/10 text-rose-400 border-rose-500/30"
                              )}
                            >
                              {r.ir === 0 ? "—" : r.irsPct}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Registro Detallado de Entradas con Corredores en Base */}
          <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-3">
              <h3 className="font-display text-base font-bold text-[#F4F7FC] flex items-center space-x-2">
                <span>Bitácora de Relevos con Corredores Heredados (Últimas Entradas)</span>
              </h3>
              <span className="text-[11px] text-[#9BAAD0] tabular-data">
                {data.bullpen.logs.length} Relevos Registrados
              </span>
            </div>

            {data.bullpen.logs.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#9BAAD0]">
                No hay relevos con corredores heredados registrados en la bitácora para este equipo en la temporada seleccionada.
              </div>
            ) : (
              <div
                className="overflow-x-auto max-h-[340px]"
                tabIndex={0}
                role="region"
                aria-label="Bitácora de relevos con corredores heredados"
              >
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#0D152B] z-10 border-b border-[#1D2B4E] text-[#9BAAD0] text-[11px]">
                    <tr>
                      <th className="py-2 px-3">Fecha</th>
                      <th className="py-2 px-3">Rival</th>
                      <th className="py-2 px-2 text-center">Inning</th>
                      <th className="py-2 px-3">Lanzador</th>
                      <th className="py-2 px-2 text-center text-[#38BDF8] font-bold">Heredados (IR)</th>
                      <th className="py-2 px-2 text-center text-rose-400 font-bold">Anotaron (IRS)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                    {data.bullpen.logs.map((log, idx) => (
                      <tr
                        key={`log-${log.gamePk}-${log.pitcher}-${log.inning}-${idx}`}
                        className="hover:bg-[#121D3A]/60 transition-colors"
                      >
                        <td className="py-2 px-3 text-[#9BAAD0] text-[11px]">
                          {log.gameDate}
                        </td>
                        <td className="py-2 px-3 font-semibold text-[#F4F7FC]">
                          {log.opp}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-[#FDB827] text-[11px] font-bold">
                            Inn {log.inning}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-medium text-[#F4F7FC]">
                          {log.pitcher}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-[#38BDF8]">
                          {log.ir}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-rose-400">
                          {log.irs}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── 2. VISTA BULLPEN BUDGET (CARGA DE TRABAJO 7D) ── */}
      {activeTab === "budget" && (
        <BullpenBudgetTab
          budgetData={data.bullpenBudget}
          teamName={activeTeam.name}
          season={currentSeason}
        />
      )}

      {/* ── 3. VISTA DEL TRACKER DE ALINEACIONES 1-9 ── */}
      {activeTab === "lineups" && (
        <div className="space-y-6 pb-12">
          {/* 4 KPIs de Lineups */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#9BAAD0]">
                Juegos analizados
              </span>
              <div className="text-2xl font-extrabold text-[#F4F7FC] tabular-data">
                {data.lineups.kpis.totalGames} JJ
              </div>
              <div className="text-[11px] text-[#9BAAD0]">Muestra de partidos</div>
            </div>

            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#9BAAD0]">
                Titulares utilizados
              </span>
              <div className="text-2xl font-extrabold text-[#FDB827] tabular-data">
                {data.lineups.kpis.totalPlayers}
              </div>
              <div className="text-[11px] text-[#9BAAD0]">Peloteros en el 1-9</div>
            </div>

            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#9BAAD0]">
                Más titularidades
              </span>
              <div className="text-base font-bold text-[#F4F7FC] truncate">
                {data.lineups.kpis.topStarter}
              </div>
              <div className="text-[11px] text-emerald-400 font-semibold truncate">
                {data.lineups.kpis.topStarterJj}
              </div>
            </div>

            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#9BAAD0]">
                4to bate más frecuente
              </span>
              <div className="text-base font-bold text-[#F4F7FC] truncate">
                {data.lineups.kpis.topCleanup}
              </div>
              <div className="text-[11px] text-[#FDB827] font-semibold truncate">
                {data.lineups.kpis.topCleanupJj}
              </div>
            </div>
          </div>

          {/* Sub-tabs de Lineups */}
          <div className="flex items-center space-x-2 border-b border-[#1D2B4E] pb-3 overflow-x-auto" role="tablist" aria-label="Subsecciones de alineaciones">
            <button
              onClick={() => setLineupSubtab("card")}
              className={cn(
                "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors",
                lineupSubtab === "card"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
              )}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Tarjeta de Juego (Scorecard)</span>
            </button>
            <button
              onClick={() => setLineupSubtab("frequent")}
              className={cn(
                "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors",
                lineupSubtab === "frequent"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
              )}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Alineaciones Frecuentes</span>
            </button>
            <button
              onClick={() => setLineupSubtab("heatmap")}
              className={cn(
                "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors",
                lineupSubtab === "heatmap"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Matriz de Calor (1 al 9)</span>
            </button>
            <button
              onClick={() => setLineupSubtab("player")}
              className={cn(
                "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors",
                lineupSubtab === "player"
                  ? "bg-[#FDB827] text-[#070B19]"
                  : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
              )}
            >
              <User className="w-3.5 h-3.5" />
              <span>Impacto por Jugador</span>
            </button>
            <button
              onClick={() => setLineupSubtab("optimizer")}
              className={cn(
                "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors",
                lineupSubtab === "optimizer"
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "bg-[#070B19] text-[#9BAAD0] hover:text-[#F4F7FC] border border-[#1D2B4E]"
              )}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Optimizador Lineups (Tom Tango - The Book)</span>
            </button>
          </div>

          {/* Subtab 1: Dugout Scorecard */}
          {lineupSubtab === "card" && (
            <div className="space-y-4">
              {data.lineups.gameLineups.length === 0 ? (
                <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-8 text-center space-y-2">
                  <div className="text-sm font-bold text-[#F4F7FC]">
                    Sin tarjetas de juego disponibles
                  </div>
                  <p className="text-xs text-[#9BAAD0]">
                    No se encontraron alineaciones titulares registradas para {activeTeam.name} en la temporada {currentSeason}-{String(currentSeason + 1).slice(-2)}.
                  </p>
                </div>
              ) : (
                <>
                  {/* Selector de Partido */}
                  <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-[#FDB827]" />
                      <span className="text-xs font-bold text-[#F4F7FC]">
                        Seleccionar Encuentro:
                      </span>
                    </div>
                    <select
                      value={selectedGameIndex}
                      onChange={(e) => setSelectedGameIndex(Number(e.target.value))}
                      className="bg-[#070B19] border border-[#1D2B4E] text-xs text-[#F4F7FC] rounded-md px-3 py-1.5 outline-none focus:border-[#FDB827] w-full sm:w-auto cursor-pointer"
                    >
                      {data.lineups.gameLineups.map((g, idx) => (
                        <option key={`${g.gamePk}-${idx}`} value={idx}>
                          {g.gameDate} vs {g.opp} ({g.scoreStr}) — {g.won ? "G" : "P"}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedGame && (
                    <>
                      {/* Banner de Partido */}
                      <div className="bg-[#070B19] border border-[#1D2B4E] rounded-md p-4 flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="relative w-11 h-11 rounded-md overflow-hidden border border-[#FDB827]/40 bg-[#0D152B] p-1 flex items-center justify-center shrink-0">
                            <Image
                              src={
                                currentTeamId === 695
                                  ? "/assets/logo.png"
                                  : activeTeam.logoUrl || "/assets/logo.png"
                              }
                              alt={activeTeam.name}
                              width={40}
                              height={40}
                              className="object-contain"
                            />
                          </div>
                          <div>
                            <h4 className="font-display text-base font-bold text-[#F4F7FC] flex items-center space-x-2">
                              <span>{activeTeam.name}</span>
                              <span className="text-xs font-sans text-[#9BAAD0] font-normal">
                                vs {selectedGame.opp}
                              </span>
                            </h4>
                            <div className="text-xs text-[#9BAAD0] tabular-data flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#7F91BD]" />
                              <span>{selectedGame.gameDate} • Marcador: {selectedGame.scoreStr}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <span
                            className={cn(
                              "text-xs font-bold px-3 py-1 rounded-md border",
                              selectedGame.won
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                                : "bg-rose-500/10 text-rose-400 border-rose-500/30"
                            )}
                          >
                            {selectedGame.won ? "Victoria" : "Derrota"}
                          </span>
                          {selectedGame.oppLogo && (
                            <div className="relative w-8 h-8 shrink-0">
                              <Image
                                src={selectedGame.oppLogo}
                                alt={selectedGame.opp}
                                width={32}
                                height={32}
                                className="object-contain"
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Grilla 3x3 de Titulares (1 al 9) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {selectedGame.starters.map((st) => (
                          <div
                            key={`starter-${st.order}`}
                            className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-3 flex items-center justify-between"
                          >
                            <div className="flex items-center space-x-3">
                              <div
                                className="w-7 h-7 rounded-md flex items-center justify-center font-bold tabular-data text-xs text-white"
                                style={{ backgroundColor: st.badgeColor }}
                              >
                                #{st.order}
                              </div>
                              <div>
                                <div className="text-xs font-bold text-[#F4F7FC]">
                                  {st.playerName}
                                </div>
                                <div className="text-[11px] text-[#9BAAD0]">
                                  {POS_FULL_MAP[st.position] || st.position}
                                </div>
                              </div>
                            </div>

                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#121D3A] text-[#FDB827] border border-[#2A3D6B]">
                              {st.position}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {/* Subtab 2: Combinaciones Frecuentes */}
          {lineupSubtab === "frequent" && (
            <div className="space-y-4">
              <div className="font-display text-base font-bold text-[#F4F7FC]">
                Combinaciones de Orden al Bate Más Utilizadas
              </div>

              {data.lineups.topFrequentLineups.length === 0 ? (
                <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-8 text-center space-y-2">
                  <div className="text-sm font-bold text-[#F4F7FC]">
                    Sin combinaciones frecuentes registradas
                  </div>
                  <p className="text-xs text-[#9BAAD0]">
                    No se han registrado combinaciones repetidas de 9 titulares para {activeTeam.name} en esta temporada.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {data.lineups.topFrequentLineups.map((lu) => (
                    <div
                      key={`top-lu-${lu.rank}`}
                      className="bg-[#0D152B] border border-[#FDB827]/25 rounded-md p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-2.5">
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-0.5 rounded bg-[#FDB827] text-[#070B19] font-bold text-xs">
                            Top {lu.rank}
                          </span>
                          <span className="text-xs font-bold text-[#F4F7FC]">
                            {lu.games} {lu.games === 1 ? "Juego Disputado" : "Juegos Disputados"}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs tabular-data font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            {lu.record}
                          </span>
                          <span className="text-xs tabular-data font-bold text-[#FDB827]">
                            {lu.pct} PCT
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        {lu.starters.map((st) => (
                          <div
                            key={`lu-st-${st.order}`}
                            className="bg-[#070B19] rounded-md p-2 flex items-center space-x-2 border border-[#1D2B4E] text-xs"
                          >
                            <span
                              className="w-5 h-5 rounded flex items-center justify-center font-bold tabular-data text-[11px] text-white shrink-0"
                              style={{ backgroundColor: st.badgeColor }}
                            >
                              {st.order}
                            </span>
                            <span className="font-semibold text-[#F4F7FC] truncate flex-1">
                              {st.playerName}
                            </span>
                            <span className="text-[11px] text-[#FDB827] font-semibold">
                              {st.position}
                            </span>
                          </div>
                        ))}
                      </div>

                      {lu.gamesDetail && (
                        <div className="text-[11px] text-[#9BAAD0] pt-1 border-t border-[#1D2B4E] flex items-center space-x-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#7F91BD] shrink-0" />
                          <span className="truncate">{lu.gamesDetail}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Subtab 3: Matriz de Calor (1 al 9) */}
          {lineupSubtab === "heatmap" && (
            <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-3">
                <div className="flex items-center space-x-2">
                  <LayoutGrid className="w-4 h-4 text-[#FDB827]" />
                  <h3 className="font-display text-base font-bold text-[#F4F7FC]">
                    Distribución de Titularidades por Turno al Bate (1ro al 9no)
                  </h3>
                </div>
                <span className="text-[11px] text-[#9BAAD0] tabular-data">
                  {data.lineups.heatmap.length} Titulares Registrados
                </span>
              </div>

              {data.lineups.heatmap.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <div className="text-sm font-bold text-[#F4F7FC]">
                    Sin datos para matriz de calor
                  </div>
                  <p className="text-xs text-[#9BAAD0]">
                    No hay registros de titulares para generar la matriz en esta temporada.
                  </p>
                </div>
              ) : (
                <div
                  className="overflow-x-auto"
                  tabIndex={0}
                  role="region"
                  aria-label="Matriz de titularidades por turno al bate del 1 al 9"
                >
                  <table className="w-full text-center text-xs">
                    <thead>
                      <tr className="border-b border-[#1D2B4E] text-[#9BAAD0] text-[11px]">
                        <th className="py-2.5 px-3 text-left">Pelotero</th>
                        <th className="py-2.5 px-2">1º</th>
                        <th className="py-2.5 px-2">2º</th>
                        <th className="py-2.5 px-2">3º</th>
                        <th className="py-2.5 px-2 text-[#FDB827] font-bold">4º</th>
                        <th className="py-2.5 px-2">5º</th>
                        <th className="py-2.5 px-2">6º</th>
                        <th className="py-2.5 px-2">7º</th>
                        <th className="py-2.5 px-2">8º</th>
                        <th className="py-2.5 px-2">9º</th>
                        <th className="py-2.5 px-3 text-right font-bold text-[#F4F7FC]">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1D2B4E]/60">
                      {data.lineups.heatmap.map((row) => (
                        <tr key={row.player} className="hover:bg-[#121D3A]/60 transition-colors">
                          <td className="py-2.5 px-3 text-left font-semibold text-[#F4F7FC] truncate">
                            {row.player}
                          </td>
                          {row.counts.map((cnt, slotIdx) => (
                            <td key={`slot-${slotIdx}`} className="py-2.5 px-2 tabular-data">
                              {cnt > 0 ? (
                                <span
                                  className={cn(
                                    "px-1.5 py-0.5 rounded text-[11px] font-bold",
                                    slotIdx === 3
                                      ? "bg-[#FDB827]/20 text-[#FDB827]"
                                      : cnt >= 10
                                      ? "bg-blue-600/30 text-blue-300 font-extrabold"
                                      : "bg-[#121D3A] text-[#F4F7FC]"
                                  )}
                                >
                                  {cnt}
                                </span>
                              ) : (
                                <span className="text-[#7F91BD]">-</span>
                              )}
                            </td>
                          ))}
                          <td className="py-2.5 px-3 text-right tabular-data font-bold text-[#FDB827]">
                            {row.total}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Subtab 4: Impacto por Jugador */}
          {lineupSubtab === "player" && (
            <div className="space-y-4">
              {data.lineups.availablePlayers.length === 0 ? (
                <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-8 text-center space-y-2">
                  <div className="text-sm font-bold text-[#F4F7FC]">
                    Sin jugadores titulares registrados
                  </div>
                  <p className="text-xs text-[#9BAAD0]">
                    No hay alineaciones titulares registradas para {activeTeam.name} en esta temporada.
                  </p>
                </div>
              ) : (
                <>
                  {/* Selector de Jugador */}
                  <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-[#FDB827]" />
                      <span className="text-xs font-bold text-[#F4F7FC]">
                        Seleccionar Pelotero Titular:
                      </span>
                    </div>
                    <select
                      value={selectedPlayerName}
                      onChange={(e) => setSelectedPlayerName(e.target.value)}
                      className="bg-[#070B19] border border-[#1D2B4E] text-xs text-[#F4F7FC] rounded-md px-3 py-1.5 outline-none focus:border-[#FDB827] w-full sm:w-auto cursor-pointer"
                    >
                      {data.lineups.availablePlayers.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* KPIs de Impacto */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
                      <span className="text-[11px] font-semibold text-[#9BAAD0]">
                        Juegos como titular
                      </span>
                      <div className="text-2xl font-extrabold text-[#F4F7FC] tabular-data">
                        {selectedPlayerImpact.games} JJ
                      </div>
                    </div>

                    <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
                      <span className="text-[11px] font-semibold text-[#9BAAD0]">
                        Récord del equipo
                      </span>
                      <div className="text-2xl font-extrabold text-[#FDB827] tabular-data">
                        {selectedPlayerImpact.record}
                      </div>
                    </div>

                    <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 space-y-1">
                      <span className="text-[11px] font-semibold text-[#9BAAD0]">
                        % de victorias
                      </span>
                      <div className="text-2xl font-extrabold text-emerald-400 tabular-data">
                        {selectedPlayerImpact.pct}
                      </div>
                    </div>
                  </div>

                  {/* Tabla de Desglose por Turno al Bate */}
                  <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-5 space-y-3">
                    <h4 className="font-display text-base font-bold text-[#F4F7FC]">
                      Rendimiento y Récord por Turno al Bate de {selectedPlayerImpact.playerName}
                    </h4>

                    <div
                      className="overflow-x-auto"
                      tabIndex={0}
                      role="region"
                      aria-label={`Desglose por turno al bate de ${selectedPlayerImpact.playerName}`}
                    >
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#1D2B4E] text-[#9BAAD0] text-[11px]">
                            <th className="py-2.5 px-3">Turno al Bate</th>
                            <th className="py-2.5 px-3 text-center">Titularidades</th>
                            <th className="py-2.5 px-3 text-center text-emerald-400 font-bold">Victorias</th>
                            <th className="py-2.5 px-3 text-center text-rose-400 font-bold">Derrotas</th>
                            <th className="py-2.5 px-3 text-right text-[#FDB827] font-bold">% Victorias</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                          {selectedPlayerImpact.breakdown.map((row) => (
                            <tr key={row.slot} className="hover:bg-[#121D3A]/60 transition-colors">
                              <td className="py-2.5 px-3 font-semibold text-[#F4F7FC]">
                                {row.slot}
                              </td>
                              <td className="py-2.5 px-3 text-center text-[#9BAAD0]">
                                {row.starts}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-emerald-400">
                                {row.wins}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-rose-400">
                                {row.losses}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-[#FDB827] font-bold border border-amber-500/20">
                                  {row.pct}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Subtab 5: Optimizador de Lineup (Tom Tango) */}
          {lineupSubtab === "optimizer" && (
            <TangoLineupOptimizerTab
              gameLineups={data.lineups.gameLineups}
              topFrequentLineups={data.lineups.topFrequentLineups}
              todayLineup={data.lineups.todayLineup}
              todayLineupStatus={data.lineups.todayLineupStatus}
              requestedLineup={data.lineups.requestedLineup}
              playerStatsMap={data.lineups.playerStatsMap}
              activeRosterPool={data.lineups.activeRosterPool}
              initialGamePk={initialGamePk}
              teamName={activeTeam.name}
              season={currentSeason}
            />
          )}
        </div>
      )}

      {/* ── Guía Metodológica del Módulo ── */}
      <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 text-xs text-[#9BAAD0] space-y-3">
        <div className="flex items-center space-x-2 text-[#F4F7FC] font-bold">
          <BookOpen className="w-4 h-4 text-[#FDB827]" />
          <span>Conceptos Clave: Bullpen y Órdenes al Bate</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-[#070B19] p-3 rounded-md border border-[#1D2B4E] space-y-1">
            <div className="text-[#FDB827] font-bold">Corredores Heredados (IR / IRS)</div>
            <p className="text-[11px] leading-relaxed">
              IR son corredores que ya estaban en base cuando entró el relevista; IRS son los que lograron anotar. Una tasa IRS% menor al 20% califica al relevista como &apos;apagafuegos élite&apos;.
            </p>
          </div>
          <div className="bg-[#070B19] p-3 rounded-md border border-[#1D2B4E] space-y-1">
            <div className="text-[#FDB827] font-bold">Optimización de Órdenes (The Book)</div>
            <p className="text-[11px] leading-relaxed">
              Según Tom Tango (<em>The Book</em>), los turnos #1 y #2 deben maximizar OBP; el #4 y #5 concentran extrabases y SLG para capitalizar corredores en posición anotadora.
            </p>
          </div>
          <div className="bg-[#070B19] p-3 rounded-md border border-[#1D2B4E] space-y-1">
            <div className="text-[#FDB827] font-bold">Rotación de Alineaciones</div>
            <p className="text-[11px] leading-relaxed">
              Monitorear el récord obtenido con combinaciones exactas de 9 peloteros permite identificar sinergias ofensivas para instancias decisivas de postemporada.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
