"use client";

import { useState } from "react";
import Image from "next/image";
import { LVBP_TEAM_IDS, getTeam } from "@/lib/constants";
import { LVBP_PARK_FACTORS, projectMatchup } from "@/lib/probabilidades-engine";
import type { ParkFactor, SimulatorBaselines } from "@/types/probabilidades";
import { X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface FreeSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  baselines: SimulatorBaselines;
}

export function FreeSimulatorModal({
  isOpen,
  onClose,
  baselines,
}: FreeSimulatorModalProps) {
  const [homeId, setHomeId] = useState<number>(695); // Caracas
  const [awayId, setAwayId] = useState<number>(696); // Magallanes
  const [stadiumKey, setStadiumKey] = useState<string>("Estadio Monumental Simón Bolívar");
  const [totalIdx, setTotalIdx] = useState<number>(3); // 9.5
  const [f5TotIdx, setF5TotIdx] = useState<number>(1); // 4.5

  if (!isOpen) return null;

  const parkMap =
    Object.keys(baselines.parkFactors).length > 0 ? baselines.parkFactors : LVBP_PARK_FACTORS;
  const park: ParkFactor = parkMap[stadiumKey] || Object.values(parkMap)[0];
  const homeTeam = getTeam(homeId);
  const awayTeam = getTeam(awayId);

  const model = projectMatchup(homeId, awayId, park, {
    teamBaselines: baselines.teams,
    leagueAverages: baselines.league,
  });

  const selectedTotal = model.props.totalLines[totalIdx] || model.props.totalLines[0];
  const selectedF5Tot = model.props.f5.totalLines[f5TotIdx] || model.props.f5.totalLines[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#040711]/85 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-md bg-[#0D152B] border border-[#2A3D6B] p-5 sm:p-6 text-[#F4F7FC] my-8 space-y-4">
        {/* Cabecera */}
        <div className="flex items-center justify-between pb-3 border-b border-[#1D2B4E]">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-[#FDB827]">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold tracking-wide text-[#F4F7FC] flex items-center gap-2">
                <span>Simulador de Juego</span>
                <span className="font-sans text-[11px] px-2 py-0.5 rounded bg-[#FDB827] text-[#070B19] font-bold">
                  {baselines.mode === "supabase_live" ? "Datos reales" : "Base liga"}
                </span>
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                {baselines.mode === "supabase_live"
                  ? `Usa ${baselines.gamesAnalyzed} juegos de la temporada ${baselines.season}–${baselines.season + 1} y factores de parque reales.`
                  : "Selecciona equipos y estadio para simular el partido con valores base de liga."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar simulador"
            className="p-1.5 rounded-md text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selectores de equipos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative w-8 h-8 rounded-md bg-[#0D152B] p-1 flex items-center justify-center border border-[#1D2B4E]">
                <Image src={awayTeam.logoUrl} alt={awayTeam.name} width={28} height={28} className="object-contain" />
              </div>
              <span className="text-xs font-bold text-[#9BAAD0]">Visitante</span>
            </div>
            <select
              value={awayId}
              onChange={(e) => setAwayId(Number(e.target.value))}
              className="w-full bg-[#0D152B] border border-[#1D2B4E] rounded-md px-2.5 py-1.5 text-xs text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
            >
              {LVBP_TEAM_IDS.map((id) => {
                const t = getTeam(id);
                return (
                  <option key={id} value={id} disabled={id === homeId}>
                    {t.name} ({t.abbreviation})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative w-8 h-8 rounded-md bg-[#0D152B] p-1 flex items-center justify-center border border-[#1D2B4E]">
                <Image src={homeTeam.logoUrl} alt={homeTeam.name} width={28} height={28} className="object-contain" />
              </div>
              <span className="text-xs font-bold text-[#9BAAD0]">Local</span>
            </div>
            <select
              value={homeId}
              onChange={(e) => setHomeId(Number(e.target.value))}
              className="w-full bg-[#0D152B] border border-[#1D2B4E] rounded-md px-2.5 py-1.5 text-xs text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
            >
              {LVBP_TEAM_IDS.map((id) => {
                const t = getTeam(id);
                return (
                  <option key={id} value={id} disabled={id === awayId}>
                    {t.name} ({t.abbreviation})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Selector de estadio */}
        <div className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex-1">
            <label className="text-xs text-[#9BAAD0] block mb-1">Estadio sede:</label>
            <select
              value={stadiumKey}
              onChange={(e) => setStadiumKey(e.target.value)}
              className="w-full bg-[#0D152B] border border-[#1D2B4E] rounded-md px-2.5 py-1.5 text-xs text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
            >
              {Object.keys(parkMap).map((stKey) => {
                const pf = parkMap[stKey];
                return (
                  <option key={stKey} value={stKey}>
                    {pf.stadiumName} ({pf.city}) · {pf.runFactor.toFixed(2)}x carreras
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Resultados principales */}
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E]">
            <div className="text-xs font-bold text-[#9BAAD0]">{awayTeam.abbreviation} (Visitante)</div>
            <div className="font-display text-3xl font-bold text-[#F4F7FC] mt-1 tabular-data">
              {(model.awayWinProb * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-[#9BAAD0] mt-1 tabular-data">
              Carreras proy.: <strong className="text-[#F4F7FC]">{model.awayExpectedRuns.toFixed(2)}</strong>
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E]">
            <div className="text-xs font-bold text-[#9BAAD0]">{homeTeam.abbreviation} (Local)</div>
            <div className="font-display text-3xl font-bold text-[#F4F7FC] mt-1 tabular-data">
              {(model.homeWinProb * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-[#9BAAD0] mt-1 tabular-data">
              Carreras proy.: <strong className="text-[#F4F7FC]">{model.homeExpectedRuns.toFixed(2)}</strong>
            </div>
          </div>
        </div>

        {/* Total alterno */}
        <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#F4F7FC]">
              Total del partido <span className="font-normal text-[#9BAAD0] tabular-data">(Proy. {model.totalExpectedRuns.toFixed(1)})</span>
            </span>
            <div className="flex flex-wrap gap-1">
              {model.props.totalLines.map((l, idx) => (
                <button
                  key={`sim-tot-${l.line}`}
                  type="button"
                  onClick={() => setTotalIdx(idx)}
                  className={cn(
                    "px-2 py-0.5 rounded text-[11px] font-bold tabular-data border cursor-pointer",
                    idx === totalIdx
                      ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                      : "bg-[#0D152B] text-[#9BAAD0] border-[#1D2B4E]"
                  )}
                >
                  {l.line}
                </button>
              ))}
            </div>
          </div>
          {selectedTotal && (
            <div className="flex justify-between text-[#C7D2EE] tabular-data">
              <span>Más de {selectedTotal.line}: <strong>{(selectedTotal.overProb * 100).toFixed(1)}%</strong></span>
              <span>Menos de {selectedTotal.line}: <strong>{(selectedTotal.underProb * 100).toFixed(1)}%</strong></span>
            </div>
          )}
        </div>

        {/* Props secundarios: Margen, F5 y NRFI/YRFI */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular-data">
          <div className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-1">
            <span className="block font-bold text-[#F4F7FC]">Margen (±1.5)</span>
            <div className="flex justify-between text-[#9BAAD0]">
              <span>{homeTeam.abbreviation} por 2+:</span>
              <strong className="text-[#F4F7FC]">{(model.props.runline.homeMinus15Prob * 100).toFixed(1)}%</strong>
            </div>
            <div className="flex justify-between text-[#9BAAD0]">
              <span>{awayTeam.abbreviation} por 2+:</span>
              <strong className="text-[#F4F7FC]">{(model.props.runline.awayMinus15Prob * 100).toFixed(1)}%</strong>
            </div>
          </div>

          <div className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#F4F7FC]">F5</span>
              <div className="flex gap-1">
                {model.props.f5.totalLines.slice(0, 3).map((l, idx) => (
                  <button
                    key={`sim-f5-${l.line}`}
                    type="button"
                    onClick={() => setF5TotIdx(idx)}
                    className={cn(
                      "px-1 py-0 rounded text-[11px] font-bold border cursor-pointer",
                      idx === f5TotIdx
                        ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
                        : "bg-[#0D152B] text-[#9BAAD0] border-[#1D2B4E]"
                    )}
                  >
                    {l.line}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-between text-[#9BAAD0]">
              <span>{awayTeam.abbreviation} / Emp / {homeTeam.abbreviation}:</span>
              <strong className="text-[#F4F7FC]">
                {Math.round(model.props.f5.awayWinProb * 100)}/{Math.round(model.props.f5.tieProb * 100)}/{Math.round(model.props.f5.homeWinProb * 100)}
              </strong>
            </div>
            {selectedF5Tot && (
              <div className="text-[11px] text-[#C7D2EE]">
                Más {selectedF5Tot.line}: <strong>{(selectedF5Tot.overProb * 100).toFixed(1)}%</strong>
              </div>
            )}
          </div>

          <div className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-1">
            <span className="block font-bold text-[#F4F7FC]">1er Inning</span>
            <div className="flex justify-between text-[#9BAAD0]">
              <span>Sin carreras:</span>
              <strong className="text-emerald-400">{(model.props.firstInning.nrfiProb * 100).toFixed(1)}%</strong>
            </div>
            <div className="flex justify-between text-[#9BAAD0]">
              <span>Con carreras:</span>
              <strong className="text-[#FDB827]">{(model.props.firstInning.yrfiProb * 100).toFixed(1)}%</strong>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md text-xs font-bold bg-[#121D3A] border border-[#1D2B4E] hover:border-[#2A3D6B] text-[#F4F7FC] transition-colors cursor-pointer"
          >
            Cerrar Simulador
          </button>
        </div>
      </div>
    </div>
  );
}
