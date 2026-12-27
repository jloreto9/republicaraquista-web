"use client";

import React from "react";
import { PitcherGameLog } from "@/types/pitching";
import { Calendar, Smartphone } from "lucide-react";

interface PitchingGameLogsTableProps {
  gameLogs: PitcherGameLog[];
  selectedGamePk?: number;
  onSelectGamePk?: (pk: number) => void;
  title?: string;
  maxRows?: number;
}

export function PitchingGameLogsTable({
  gameLogs,
  selectedGamePk,
  onSelectGamePk,
  title = "Historial de Salidas (Últimos 10 Juegos)",
  maxRows = 10,
}: PitchingGameLogsTableProps) {
  if (!gameLogs || gameLogs.length === 0) {
    return null;
  }

  // Ordenar cronológicamente descendente (más reciente primero) y tomar hasta maxRows
  const recentLogs = [...gameLogs]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, maxRows);

  return (
    <div className="w-full max-w-full lg:max-w-6xl bg-[#0D152B] border border-[#1D2B4E] rounded-md p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#1D2B4E] pb-3 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-md bg-[#121D3A] text-[#FDB827] border border-[#2A3D6B]">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#F4F7FC] flex items-center gap-2 flex-wrap">
              <span>{title}</span>
              <span className="text-[11px] font-sans tabular-data px-2 py-0.5 rounded-md bg-[#FDB827]/10 text-[#FDB827] border border-[#FDB827]/30">
                {recentLogs.length} Salidas • PBP 100% Real
              </span>
            </h3>
            <p className="text-xs text-[#9BAAD0]">
              Haz clic en cualquier salida para inspeccionar su telemetría y reporte oficial 3:4
            </p>
          </div>
        </div>

        {/* Tip de rotación visible solo en móvil vertical */}
        <div className="flex sm:hidden landscape:hidden items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#121D3A] border border-[#FDB827]/30 text-[11px] text-amber-300 font-medium">
          <Smartphone className="w-3.5 h-3.5 text-[#FDB827] rotate-90 shrink-0" />
          <span>Gira tu teléfono a horizontal para ver el boxscore extendido</span>
        </div>
      </div>

      <div
        className="overflow-x-auto rounded-md border border-[#1D2B4E] bg-[#070B19]"
        tabIndex={0}
        role="region"
        aria-label="Historial de salidas del lanzador"
      >
        <table className="w-full text-xs text-center border-collapse">
          <thead>
            <tr className="bg-[#121D3A] text-[#FDB827] font-bold border-b border-[#1D2B4E]">
              <th className="py-2.5 px-3 landscape:py-2 landscape:px-2 text-left">Fecha</th>
              <th className="py-2.5 px-3 landscape:py-2 landscape:px-2 text-left">Rival</th>
              <th className="py-2.5 px-3 landscape:py-2 landscape:px-2">Rol</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5">Dec.</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5">IP</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5">H</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5">CL</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5">BB</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5">K</th>
              <th className="py-2.5 px-3 landscape:py-2 landscape:px-2">Pitcheos (S-B)</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5 text-emerald-300">GSv2</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5 text-cyan-300">WPA</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5 text-[#FDB827]">CSW%</th>
              <th className="py-2.5 px-2 landscape:py-2 landscape:px-1.5 text-blue-400">Whiff%</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1D2B4E]/60 text-[#F4F7FC] tabular-data">
            {recentLogs.map((log) => {
              const isSelected = selectedGamePk === log.gamePk;
              const strikes = log.strikes ?? 0;
              const balls = Math.max(0, (log.pitches || 0) - strikes);

              const decColor =
                log.decision === "W"
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                  : log.decision === "L"
                  ? "bg-rose-500/20 text-rose-400 border-rose-500/30"
                  : log.decision === "SV" || log.decision === "HLD"
                  ? "bg-[#FDB827]/20 text-[#FDB827] border-[#FDB827]/30"
                  : "text-[#9BAAD0]";

              const isStarter = log.isStarter || log.role === "Abridor";
              const wpaVal = typeof log.wpa === "number" ? log.wpa : null;

              return (
                <tr
                  key={log.gamePk}
                  onClick={() => onSelectGamePk?.(log.gamePk)}
                  className={`transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#101C38] border-l-4 border-l-[#FDB827] text-[#F4F7FC] font-bold"
                      : "hover:bg-[#121D3A]/70"
                  }`}
                >
                  <td className="py-2.5 px-3 text-left text-[#9BAAD0] font-medium whitespace-nowrap">
                    {log.date}
                  </td>
                  <td className="py-2.5 px-3 text-left font-semibold text-[#F4F7FC] whitespace-nowrap">
                    {log.opponent}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                        isStarter
                          ? "bg-[#121D3A] text-[#FDB827] border border-[#FDB827]/40"
                          : "bg-[#121D3A] text-[#9BAAD0] border border-[#2A3D6B]"
                      }`}
                    >
                      {log.role || (isStarter ? "Abridor" : "Relevista")}
                    </span>
                  </td>
                  <td className="py-2.5 px-2">
                    {log.decision ? (
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-bold border ${decColor}`}
                      >
                        {log.decision}
                      </span>
                    ) : (
                      <span className="text-[#7F91BD]">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-[#FDB827] font-bold">{log.ip}</td>
                  <td className="py-2.5 px-2">{log.h}</td>
                  <td className="py-2.5 px-2">{log.er}</td>
                  <td className="py-2.5 px-2">{log.bb}</td>
                  <td className="py-2.5 px-2 text-emerald-400 font-bold">{log.so}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span>{log.pitches}</span>
                    <span className="text-[11px] text-[#9BAAD0] ml-1">
                      ({strikes}-{balls})
                    </span>
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    {isStarter && typeof log.gsv2 === "number" ? (
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          log.gsv2 >= 60
                            ? "text-emerald-400"
                            : log.gsv2 <= 40
                            ? "text-rose-400"
                            : "text-[#F4F7FC]"
                        }`}
                      >
                        {log.gsv2}
                        {log.isQS && (
                          <span
                            title="Salida de Calidad (≥6.0 IP y ≤3 CL)"
                            className="text-[11px] px-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          >
                            QS
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-[#7F91BD]">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap font-bold">
                    {wpaVal !== null ? (
                      <span
                        className={
                          wpaVal >= 0.05
                            ? "text-emerald-400"
                            : wpaVal <= -0.05
                            ? "text-rose-400"
                            : "text-[#9BAAD0]"
                        }
                      >
                        {wpaVal >= 0 ? `+${wpaVal.toFixed(2)}` : wpaVal.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-[#7F91BD]">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 font-bold text-amber-300">
                    {log.cswPct || "—"}
                  </td>
                  <td className="py-2.5 px-2 font-bold text-blue-300">
                    {log.whiffPct || "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
