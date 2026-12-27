"use client";

import { useState } from "react";
import Image from "next/image";
import {
  LVBP_TEAM_IDS,
  getTeam,
} from "@/lib/constants";
import {
  LVBP_PARK_FACTORS,
  projectMatchup,
} from "@/lib/probabilidades-engine";
import { ParkFactor } from "@/types/probabilidades";
import { X, Sparkles } from "lucide-react";

interface FreeSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FreeSimulatorModal({ isOpen, onClose }: FreeSimulatorModalProps) {
  const [homeId, setHomeId] = useState<number>(695); // Caracas
  const [awayId, setAwayId] = useState<number>(696); // Magallanes
  const [stadiumKey, setStadiumKey] = useState<string>("Estadio Universitario de Caracas");

  const homeTeam = getTeam(homeId);
  const awayTeam = getTeam(awayId);
  const park: ParkFactor = LVBP_PARK_FACTORS[stadiumKey] || Object.values(LVBP_PARK_FACTORS)[0];

  if (!isOpen) return null;

  // Ejecución de la proyección multi-factor
  const model = projectMatchup(homeId, awayId, park);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#040711]/85 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-md bg-[#0D152B] border border-[#2A3D6B] p-5 sm:p-6 text-[#F4F7FC] my-8">
        {/* Cabecera del Modal */}
        <div className="flex items-center justify-between pb-3 border-b border-[#1D2B4E]">
          <div className="flex items-center space-x-2.5">
            <span className="p-1.5 rounded-md bg-[#121D3A] border border-[#2A3D6B] text-[#FDB827]">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold tracking-wide text-[#F4F7FC] flex items-center gap-2">
                <span>Simulador de Juego</span>
                <span className="font-sans text-xs px-2 py-0.5 rounded bg-[#FDB827] text-[#070B19] font-bold">
                  Libre
                </span>
              </h2>
              <p className="text-xs text-[#9BAAD0]">
                Selecciona los equipos y el estadio para proyectar el partido sin datos de abridores.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar simulador"
            className="p-1.5 rounded-md text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Selectores de equipos ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          {/* Visitante (Away) */}
          <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-3">
            <div className="flex items-center space-x-2">
              <div className="relative w-8 h-8 rounded-md bg-[#0D152B] p-1 flex items-center justify-center border border-[#1D2B4E]">
                <Image
                  src={awayTeam.logoUrl}
                  alt={awayTeam.name}
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <span className="text-xs font-bold text-[#9BAAD0]">
                Visitante (Away)
              </span>
            </div>

            <div>
              <label className="text-xs text-[#9BAAD0] block mb-1">Franquicia:</label>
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
          </div>

          {/* Local (Home) */}
          <div className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-3">
            <div className="flex items-center space-x-2">
              <div className="relative w-8 h-8 rounded-md bg-[#0D152B] p-1 flex items-center justify-center border border-[#1D2B4E]">
                <Image
                  src={homeTeam.logoUrl}
                  alt={homeTeam.name}
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <span className="text-xs font-bold text-[#9BAAD0]">
                Local (Home - Ventaja de Localía)
              </span>
            </div>

            <div>
              <label className="text-xs text-[#9BAAD0] block mb-1">Franquicia:</label>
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
        </div>

        {/* ── Selector de Estadio y Factor de Parque ── */}
        <div className="mt-3 p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex-1">
            <label className="text-xs text-[#9BAAD0] block mb-0.5">Estadio Sede (Factor de Parque):</label>
            <select
              value={stadiumKey}
              onChange={(e) => setStadiumKey(e.target.value)}
              className="w-full bg-[#0D152B] border border-[#1D2B4E] rounded-md px-2.5 py-1.5 text-xs text-[#F4F7FC] focus:outline-none focus:border-[#FDB827]"
            >
              {Object.keys(LVBP_PARK_FACTORS).map((stKey) => {
                const pf = LVBP_PARK_FACTORS[stKey];
                return (
                  <option key={stKey} value={stKey}>
                    {pf.stadiumName} ({pf.city}) • {pf.runFactor.toFixed(2)}x carreras
                  </option>
                );
              })}
            </select>
          </div>
          <div className="text-xs text-[#9BAAD0] sm:max-w-xs pt-1 sm:pt-4">
            {park.description}
          </div>
        </div>

        {/* ── Resultados de la Proyección ── */}
        <div className="mt-4 p-4 rounded-md bg-[#070B19] border border-[#1D2B4E] space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-[#F4F7FC]">
            <span>Probabilidades de victoria y carreras proyectadas</span>
            <span className="tabular-data text-[#FDB827]">
              Total Carreras: {model.totalExpectedRuns.toFixed(1)}
            </span>
          </div>

          {/* Carreras y Probabilidad */}
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="text-xs font-bold text-[#9BAAD0]">{awayTeam.abbreviation} (Visitante)</div>
              <div className="font-display text-3xl font-bold text-[#F4F7FC] mt-1 tabular-data">
                {(model.awayWinProb * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-[#9BAAD0] mt-1 tabular-data">
                xR: <strong className="text-[#F4F7FC]">{model.awayExpectedRuns.toFixed(2)}</strong> carreras
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
              <div className="text-xs font-bold text-[#9BAAD0]">{homeTeam.abbreviation} (Local)</div>
              <div className="font-display text-3xl font-bold text-[#F4F7FC] mt-1 tabular-data">
                {(model.homeWinProb * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-[#9BAAD0] mt-1 tabular-data">
                xR: <strong className="text-[#F4F7FC]">{model.homeExpectedRuns.toFixed(2)}</strong> carreras
              </div>
            </div>
          </div>
        </div>

        {/* Botón de Cierre */}
        <div className="mt-4 flex justify-end">
          <button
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
