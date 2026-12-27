"use client";

import React, { useState, useEffect } from "react";
import { SituationalData } from "@/types/situational";
import {
  PieChart,
  Target,
  Users,
  Flame,
  Search,
  Info,
  Shield,
} from "lucide-react";
import { useSeason } from "@/context/season-context";

interface SituacionalViewProps {
  initialData: SituationalData;
  season?: number;
}

export function SituacionalView({ initialData, season = 2026 }: SituacionalViewProps) {
  const { season: globalSeason, setSeason: setGlobalSeason } = useSeason();
  const [data, setData] = useState<SituationalData>(initialData);
  const [currentSeason, setCurrentSeason] = useState<number>(globalSeason || season);
  const [activeTab, setActiveTab] = useState<"splits" | "lob" | "bvp">("splits");
  const [bvpSearch, setBvpSearch] = useState("");
  const [loading, setLoading] = useState<boolean>(false);
  const [splitMode, setSplitMode] = useState<"batting" | "pitching">("batting");

  const { splits = [], pitchingSplits = [], lobSummary, lobBatterRanking, bvpRecords } = data;

  const handleSeasonChange = async (newSeason: number) => {
    setCurrentSeason(newSeason);
    setGlobalSeason(newSeason);
    setLoading(true);
    try {
      const res = await fetch(`/api/situacional?season=${newSeason}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Error al actualizar temporada en Splits Situacionales:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (globalSeason && globalSeason !== currentSeason) {
      handleSeasonChange(globalSeason);
    }
  }, [globalSeason]);

  useEffect(() => {
    if (initialData) {
      setData(initialData);
    }
  }, [initialData]);

  useEffect(() => {
    if (currentSeason >= 2026 && (data.lobSummary?.totalPa <= 35 || data.splits?.length <= 1)) {
      handleSeasonChange(currentSeason);
    }
  }, []);

  // Encontrar splits clave para KPIs
  const rispSplit = splits.find((s) => s.situacion.includes("RISP") && !s.situacion.includes("2 Outs"));
  const clutchSplit = splits.find((s) => s.situacion.includes("Clutch") || s.situacion.includes("2 Outs"));

  const pitchTotal = pitchingSplits.find((s) => s.situacion.includes("Total General")) || pitchingSplits[0];
  const pitchRisp = pitchingSplits.find((s) => s.situacion.includes("RISP") && !s.situacion.includes("2 Outs"));
  const pitchClutch = pitchingSplits.find((s) => s.situacion.includes("Clutch") || s.situacion.includes("2 Outs"));

  const filteredBvp = bvpRecords.filter((b) =>
    b.pitcherName.toLowerCase().includes(bvpSearch.toLowerCase()) ||
    b.opposingTeam.toLowerCase().includes(bvpSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* ── Switcher Superior de Temporada & Módulo ── */}
      <div className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-bold text-[#F4F7FC] flex items-center gap-2">
              <PieChart className="w-4 h-4 text-[#FDB827]" />
              <span>Splits Situacionales & LOB Tracker</span>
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
            {currentSeason >= 2026
              ? `Datos oficiales en curso • Temporada Regular ${currentSeason}-${currentSeason + 1}`
              : `Línea base histórica auditada • Temporada Regular ${currentSeason}-${currentSeason + 1}`}
          </p>
        </div>

        {/* Selector de Temporada */}
        <div className="flex items-center gap-1.5 bg-[#070B19] px-3 py-1.5 rounded-md border border-[#1D2B4E] self-start sm:self-auto">
          <span className="text-[11px] text-[#9BAAD0] font-medium">Temporada:</span>
          <select
            value={currentSeason}
            onChange={(e) => handleSeasonChange(Number(e.target.value))}
            className="bg-transparent text-[#FDB827] text-xs font-bold tabular-data focus:outline-none cursor-pointer"
          >
            <option value={2026} className="bg-[#070B19] text-[#F4F7FC]">
              2026-27 (En Curso)
            </option>
            <option value={2025} className="bg-[#070B19] text-[#F4F7FC]">
              2025-26
            </option>
          </select>
        </div>
      </div>

      {/* 4 KPIs Clave (Bateo o Pitcheo según splitMode) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {splitMode === "batting" ? (
          <>
            <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="flex items-center justify-between text-[#9BAAD0] text-xs font-semibold mb-2">
                <span>AVG en RISP</span>
                <Target className="w-4 h-4 text-[#FDB827]" />
              </div>
              <div className="text-xl tabular-data font-extrabold text-[#FDB827]">
                {rispSplit?.avg || ".000"}
              </div>
              <div className="text-[11px] text-[#9BAAD0] mt-1">
                OPS en RISP: <span className="text-[#F4F7FC] tabular-data font-bold">{rispSplit?.ops || ".000"}</span>
              </div>
            </div>

            <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="flex items-center justify-between text-[#9BAAD0] text-xs font-semibold mb-2">
                <span>Clutch (2 Outs RISP)</span>
                <Flame className="w-4 h-4 text-rose-400" />
              </div>
              <div className="text-xl tabular-data font-extrabold text-rose-400">
                {clutchSplit?.avg || ".000"}
              </div>
              <div className="text-[11px] text-[#9BAAD0] mt-1">
                OPS: <span className="text-[#F4F7FC] tabular-data font-bold">{clutchSplit?.ops || ".000"}</span>
              </div>
            </div>

            <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="flex items-center justify-between text-[#9BAAD0] text-xs font-semibold mb-2">
                <span>LOB al terminar inning</span>
                <Shield className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-xl tabular-data font-extrabold text-[#F4F7FC]">
                {lobSummary.totalLobEnding}
              </div>
              <div className="text-[11px] text-[#9BAAD0] mt-1">
                Corredores en base con 3er out
              </div>
            </div>

            <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="flex items-center justify-between text-[#9BAAD0] text-xs font-semibold mb-2">
                <span>Total RISP LOB</span>
                <Users className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-xl tabular-data font-extrabold text-amber-400">
                {lobSummary.totalRispLob}
              </div>
              <div className="text-[11px] text-[#9BAAD0] mt-1">
                Oportunidades en 2B/3B no remolcadas
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="flex items-center justify-between text-[#9BAAD0] text-xs font-semibold mb-2">
                <span>OPP BAA en RISP</span>
                <Target className="w-4 h-4 text-[#FDB827]" />
              </div>
              <div className="text-xl tabular-data font-extrabold text-[#FDB827]">
                {pitchRisp?.baa || ".000"}
              </div>
              <div className="text-[11px] text-[#9BAAD0] mt-1">
                OPS Rival: <span className="text-[#F4F7FC] tabular-data font-bold">{pitchRisp?.ops || ".000"}</span>
              </div>
            </div>

            <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="flex items-center justify-between text-[#9BAAD0] text-xs font-semibold mb-2">
                <span>OPP Clutch (2 Outs RISP)</span>
                <Flame className="w-4 h-4 text-rose-400" />
              </div>
              <div className="text-xl tabular-data font-extrabold text-rose-400">
                {pitchClutch?.baa || ".000"}
              </div>
              <div className="text-[11px] text-[#9BAAD0] mt-1">
                OPS Rival: <span className="text-[#F4F7FC] tabular-data font-bold">{pitchClutch?.ops || ".000"}</span>
              </div>
            </div>

            <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="flex items-center justify-between text-[#9BAAD0] text-xs font-semibold mb-2">
                <span>WHIP colectivo</span>
                <Shield className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-xl tabular-data font-extrabold text-[#F4F7FC]">
                {pitchTotal?.whip || "0.00"}
              </div>
              <div className="text-[11px] text-[#9BAAD0] mt-1">
                BB/9: <span className="text-[#F4F7FC] tabular-data font-bold">{pitchTotal?.bbPer9 || "0.0"}</span>
              </div>
            </div>

            <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="flex items-center justify-between text-[#9BAAD0] text-xs font-semibold mb-2">
                <span>Efectividad & K/9</span>
                <Users className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-xl tabular-data font-extrabold text-emerald-400">
                {pitchTotal?.era || "0.00"}
              </div>
              <div className="text-[11px] text-[#9BAAD0] mt-1">
                K/9: <span className="text-[#F4F7FC] tabular-data font-bold">{pitchTotal?.kPer9 || "0.0"}</span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#1D2B4E] gap-2" role="tablist" aria-label="Secciones de splits situacionales">
        <button
          onClick={() => setActiveTab("splits")}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-md transition-colors ${
            activeTab === "splits"
              ? "bg-[#0D152B] text-[#FDB827] border-t-2 border-[#FDB827] border-x border-[#1D2B4E]"
              : "text-[#9BAAD0] hover:text-[#F4F7FC]"
          }`}
        >
          Splits Situacionales
        </button>
        <button
          onClick={() => setActiveTab("lob")}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-md transition-colors ${
            activeTab === "lob"
              ? "bg-[#0D152B] text-[#FDB827] border-t-2 border-[#FDB827] border-x border-[#1D2B4E]"
              : "text-[#9BAAD0] hover:text-[#F4F7FC]"
          }`}
        >
          LOB Tracker (Dejados en Base)
        </button>
        <button
          onClick={() => setActiveTab("bvp")}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-md transition-colors ${
            activeTab === "bvp"
              ? "bg-[#0D152B] text-[#FDB827] border-t-2 border-[#FDB827] border-x border-[#1D2B4E]"
              : "text-[#9BAAD0] hover:text-[#F4F7FC]"
          }`}
        >
          Enfrentamientos Cara a Cara (BvP)
        </button>
      </div>

      {/* Tab 1: Splits Situacionales */}
      {activeTab === "splits" && (
        <div className="p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#F4F7FC] flex items-center gap-2">
                <PieChart className="w-4 h-4 text-[#FDB827]" />
                {splitMode === "batting"
                  ? "Rendimiento Ofensivo por Situación de Juego"
                  : "Rendimiento Monticular por Situación de Juego"}
              </h3>
              <p className="text-xs text-[#9BAAD0] mt-0.5">
                {splitMode === "batting"
                  ? "Producción de los bateadores de Leones según el contexto del turno."
                  : "Contención del cuerpo de lanzadores caraquista frente a la ofensiva rival."}
              </p>
            </div>

            <div className="flex items-center gap-2 bg-[#070B19] p-1 rounded-md border border-[#1D2B4E] self-start sm:self-auto">
              <button
                onClick={() => setSplitMode("batting")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                  splitMode === "batting"
                    ? "bg-[#FDB827] text-[#070B19] font-bold"
                    : "text-[#9BAAD0] hover:text-[#F4F7FC]"
                }`}
              >
                <span>Bateo</span>
              </button>
              <button
                onClick={() => setSplitMode("pitching")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                  splitMode === "pitching"
                    ? "bg-[#FDB827] text-[#070B19] font-bold"
                    : "text-[#9BAAD0] hover:text-[#F4F7FC]"
                }`}
              >
                <span>Pitcheo</span>
              </button>
            </div>
          </div>

          {splitMode === "batting" ? (
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de splits ofensivos por situación de juego">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#1D2B4E] text-[11px] font-semibold text-[#9BAAD0]">
                    <th className="py-2.5 px-3">Situación</th>
                    <th className="py-2.5 px-3 text-center">PA</th>
                    <th className="py-2.5 px-3 text-center">AB</th>
                    <th className="py-2.5 px-3 text-center">H</th>
                    <th className="py-2.5 px-3 text-center">2B</th>
                    <th className="py-2.5 px-3 text-center">3B</th>
                    <th className="py-2.5 px-3 text-center">HR</th>
                    <th className="py-2.5 px-3 text-center">RBI</th>
                    <th className="py-2.5 px-3 text-center">BB</th>
                    <th className="py-2.5 px-3 text-center">SO</th>
                    <th className="py-2.5 px-3 text-center" title="Bateo para Doble Play (GIDP)">GIDP</th>
                    <th className="py-2.5 px-3 text-right">AVG</th>
                    <th className="py-2.5 px-3 text-right">OBP</th>
                    <th className="py-2.5 px-3 text-right">SLG</th>
                    <th className="py-2.5 px-3 text-right">OPS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                  {splits.map((s, idx) => (
                    <tr
                      key={s.situacion}
                      className={`hover:bg-[#121D3A]/60 transition-colors ${
                        idx === 0 ? "bg-[#101C38] font-semibold" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3 font-bold text-[#F4F7FC] flex items-center gap-2">
                        {s.situacion}
                        {s.badge && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#FDB827]/10 text-[#FDB827] border border-[#FDB827]/20 font-medium">
                            {s.badge}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.pa}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.ab}</td>
                      <td className="py-2.5 px-3 text-center text-[#F4F7FC]">{s.h}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.doubles}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.triples}</td>
                      <td className="py-2.5 px-3 text-center text-[#F4F7FC]">{s.hr}</td>
                      <td className="py-2.5 px-3 text-center text-emerald-400 font-bold">{s.rbi}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.bb}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.so}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.gidp ?? 0}</td>
                      <td className="py-2.5 px-3 text-right text-[#F4F7FC] font-bold">{s.avg}</td>
                      <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{s.obp}</td>
                      <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{s.slg}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#FDB827]">{s.ops}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de splits de pitcheo por situación de juego">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#1D2B4E] text-[11px] font-semibold text-[#9BAAD0]">
                    <th className="py-2.5 px-3">Situación</th>
                    <th className="py-2.5 px-3 text-center">IP</th>
                    <th className="py-2.5 px-3 text-center">BF</th>
                    <th className="py-2.5 px-3 text-center">AB</th>
                    <th className="py-2.5 px-3 text-center">H</th>
                    <th className="py-2.5 px-3 text-center">2B</th>
                    <th className="py-2.5 px-3 text-center">3B</th>
                    <th className="py-2.5 px-3 text-center">HR</th>
                    <th className="py-2.5 px-3 text-center">BB</th>
                    <th className="py-2.5 px-3 text-center">SO</th>
                    <th className="py-2.5 px-3 text-center" title="Doble Plays Inducidos (GIDP)">GIDP</th>
                    <th className="py-2.5 px-3 text-right">ERA</th>
                    <th className="py-2.5 px-3 text-right">WHIP</th>
                    <th className="py-2.5 px-3 text-right">BAA</th>
                    <th className="py-2.5 px-3 text-right">OBP</th>
                    <th className="py-2.5 px-3 text-right">SLG</th>
                    <th className="py-2.5 px-3 text-right">OPS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                  {pitchingSplits.map((s, idx) => (
                    <tr
                      key={s.situacion}
                      className={`hover:bg-[#121D3A]/60 transition-colors ${
                        idx === 0 ? "bg-[#101C38] font-semibold" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3 font-bold text-[#F4F7FC] flex items-center gap-2">
                        {s.situacion}
                        {s.badge && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#FDB827]/10 text-[#FDB827] border border-[#FDB827]/20 font-medium">
                            {s.badge}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center text-[#F4F7FC] font-bold">{s.ipDisplay}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.bf}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.ab}</td>
                      <td className="py-2.5 px-3 text-center text-[#F4F7FC]">{s.h}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.doubles}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.triples}</td>
                      <td className="py-2.5 px-3 text-center text-[#F4F7FC]">{s.hr}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{s.bb}</td>
                      <td className="py-2.5 px-3 text-center text-emerald-400 font-bold">{s.so}</td>
                      <td className="py-2.5 px-3 text-center text-[#9BAAD0] font-bold">{s.gidp ?? 0}</td>
                      <td className="py-2.5 px-3 text-right text-[#F4F7FC] font-bold">{s.era}</td>
                      <td className="py-2.5 px-3 text-right text-[#F4F7FC] font-bold">{s.whip}</td>
                      <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{s.baa}</td>
                      <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{s.obp}</td>
                      <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{s.slg}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#FDB827]">{s.ops}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: LOB Tracker */}
      {activeTab === "lob" && (
        <div className="p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#F4F7FC] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#FDB827]" />
                LOB Tracker — Dejados en Base por Bateador
              </h3>
              <p className="text-xs text-[#9BAAD0] mt-0.5">
                Distingue entre el 3er out que cierra el inning y oportunidades no aprovechadas en medio de la entrada.
              </p>
            </div>
            <span className="text-[11px] px-2 py-1 rounded-md bg-[#070B19] border border-[#1D2B4E] text-[#FDB827]">
              Líderes de Oportunidades
            </span>
          </div>

          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de corredores dejados en base por bateador">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#1D2B4E] text-[11px] font-semibold text-[#9BAAD0]">
                  <th className="py-2.5 px-3">Bateador</th>
                  <th className="py-2.5 px-3 text-center">PA Total</th>
                  <th className="py-2.5 px-3 text-center">PA en RISP</th>
                  <th className="py-2.5 px-3 text-center">RBI</th>
                  <th className="py-2.5 px-3 text-center">AVG en RISP</th>
                  <th className="py-2.5 px-3 text-center" title="Bateos para Doble Play (GIDP)">GIDP</th>
                  <th className="py-2.5 px-3 text-right">LOB Terminar Inning</th>
                  <th className="py-2.5 px-3 text-right">RISP LOB Terminar</th>
                  <th className="py-2.5 px-3 text-right">RISP LOB Dentro</th>
                  <th className="py-2.5 px-3 text-right font-bold text-[#FDB827]">Total RISP LOB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                {lobBatterRanking.map((b) => (
                  <tr key={b.batterId} className="hover:bg-[#121D3A]/60 transition-colors">
                    <td className="py-2.5 px-3 font-bold text-[#F4F7FC]">{b.batterName}</td>
                    <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{b.pa}</td>
                    <td className="py-2.5 px-3 text-center text-[#F4F7FC]">{b.paRisp}</td>
                    <td className="py-2.5 px-3 text-center text-emerald-400 font-bold">{b.rbi}</td>
                    <td className="py-2.5 px-3 text-center text-[#FDB827] font-bold">{b.avgRisp}</td>
                    <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{b.gidp ?? 0}</td>
                    <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{b.lobEnding}</td>
                    <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{b.rispLobEnding}</td>
                    <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{b.rispLobMid}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-amber-400">{b.totalRispLob}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: BvP */}
      {activeTab === "bvp" && (
        <div className="p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#F4F7FC] flex items-center gap-2">
                <Target className="w-4 h-4 text-[#FDB827]" />
                Enfrentamientos Directos Bateador vs Lanzador (BvP)
              </h3>
              <p className="text-xs text-[#9BAAD0] mt-0.5">
                Historial cara a cara acumulado frente a lanzadores abridores y relevistas rivales.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#9BAAD0] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar lanzador o equipo..."
                value={bvpSearch}
                onChange={(e) => setBvpSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-[#070B19] border border-[#1D2B4E] rounded-md text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]/50"
              />
            </div>
          </div>

          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de enfrentamientos bateador contra lanzador">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#1D2B4E] text-[11px] font-semibold text-[#9BAAD0]">
                  <th className="py-2.5 px-3">Lanzador Rival</th>
                  <th className="py-2.5 px-3">Equipo</th>
                  <th className="py-2.5 px-3 text-center">PA</th>
                  <th className="py-2.5 px-3 text-center">AB</th>
                  <th className="py-2.5 px-3 text-center">H</th>
                  <th className="py-2.5 px-3 text-center">HR</th>
                  <th className="py-2.5 px-3 text-center">RBI</th>
                  <th className="py-2.5 px-3 text-center">BB</th>
                  <th className="py-2.5 px-3 text-center">SO</th>
                  <th className="py-2.5 px-3 text-right">AVG</th>
                  <th className="py-2.5 px-3 text-right">OBP</th>
                  <th className="py-2.5 px-3 text-right">SLG</th>
                  <th className="py-2.5 px-3 text-right">OPS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2B4E]/60 tabular-data">
                {filteredBvp.map((b) => (
                  <tr key={b.pitcherId} className="hover:bg-[#121D3A]/60 transition-colors">
                    <td className="py-2.5 px-3 font-bold text-[#F4F7FC]">{b.pitcherName}</td>
                    <td className="py-2.5 px-3 text-[#9BAAD0]">{b.opposingTeam}</td>
                    <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{b.pa}</td>
                    <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{b.ab}</td>
                    <td className="py-2.5 px-3 text-center text-[#F4F7FC]">{b.h}</td>
                    <td className="py-2.5 px-3 text-center text-[#F4F7FC]">{b.hr}</td>
                    <td className="py-2.5 px-3 text-center text-emerald-400 font-bold">{b.rbi}</td>
                    <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{b.bb}</td>
                    <td className="py-2.5 px-3 text-center text-[#9BAAD0]">{b.so}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#F4F7FC]">{b.avg}</td>
                    <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{b.obp}</td>
                    <td className="py-2.5 px-3 text-right text-[#9BAAD0]">{b.slg}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#FDB827]">{b.ops}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Nota Metodológica */}
      <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] text-xs text-[#9BAAD0] space-y-2">
        <div className="flex items-center gap-2 text-[#F4F7FC] font-semibold">
          <Info className="w-4 h-4 text-[#FDB827]" />
          <span>Glosario de Términos Situacionales</span>
        </div>
        <p>
          • <strong>RISP:</strong> Corredores en Posición Anotadora (Segunda y/o Tercera base).
        </p>
        <p>
          • <strong>Clutch (2 Outs RISP):</strong> Situación de máxima presión ofensiva donde un out termina la entrada.
        </p>
        <p>
          • <strong>LOB al Terminar Inning:</strong> Corredores varados en base en el momento en que se concreta el 3er out.
        </p>
        <p>
          • <strong>RISP LOB Dentro de Inning:</strong> Oportunidad con 0 o 1 out donde el bateador fue retirado o no remolcó a los corredores en posición anotadora.
        </p>
        <p>
          • <strong>Splits de Pitcheo (Montículo):</strong> BAA (Batting Average Against / Promedio de bateo permitido a los rivales), WHIP (Bases por bolas + Hits permitidos por inning) y BF (Batters Faced / Bateadores enfrentados) clasificados por situación.
        </p>
      </div>
    </div>
  );
}
