"use client";

import Image from "next/image";
import { TrendGameItem } from "@/types/leones-stats";
import { TrendingUp } from "lucide-react";

interface TrendsTabProps {
  trends: TrendGameItem[];
}

export function TrendsTab({ trends }: TrendsTabProps) {
  const wins = trends.filter((t) => t.won).length;
  const losses = trends.length - wins;
  const pctStr = Math.round((wins / (trends.length || 1)) * 1000)
    .toString()
    .padStart(3, "0");

  return (
    <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1D2B4E] pb-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
            Tendencias · Últimos 10 juegos
          </h3>
        </div>
        <div className="flex items-center gap-2 text-[13px] tabular-data">
          <span className="text-[#9BAAD0]">Balance:</span>
          <span className="font-bold text-[#F4F7FC] bg-[#121D3A] px-2.5 py-0.5 rounded-md border border-[#1D2B4E]">
            {wins}G - {losses}P (.{pctStr})
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px] tabular-data border-collapse">
          <thead>
            <tr className="border-b border-[#1D2B4E] text-[#7F91BD] text-xs font-semibold">
              <th className="py-2.5 px-3">Fecha</th>
              <th className="py-2.5 px-3">Rival</th>
              <th className="py-2.5 px-3 text-center">Condición</th>
              <th className="py-2.5 px-3 text-center">Resultado</th>
              <th className="py-2.5 px-3 text-right">Marcador</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1D2B4E]/60 text-[#F4F7FC]">
            {trends.map((game, idx) => (
              <tr
                key={game.id || idx}
                className="hover:bg-[#121D3A] transition-colors"
              >
                <td className="py-2.5 px-3 font-medium text-[#9BAAD0]">
                  {game.fecha}
                </td>
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded bg-[#070B19] border border-[#1D2B4E] flex items-center justify-center p-0.5 shrink-0 overflow-hidden relative">
                      <Image
                        src={game.rivalLogo}
                        alt={game.rivalName}
                        width={20}
                        height={20}
                        className="object-contain"
                      />
                    </div>
                    <span className="font-semibold text-[#F4F7FC]">
                      {game.rivalName}
                    </span>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-center text-[#9BAAD0]">
                  {game.isHome ? "vs (Local)" : "@ (Visita)"}
                </td>
                <td className="py-2.5 px-3 text-center">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-6 rounded font-bold text-xs ${
                      game.won
                        ? "bg-emerald-500/15 text-[#34D399] border border-emerald-500/35"
                        : "bg-rose-500/15 text-[#F87171] border border-rose-500/35"
                    }`}
                  >
                    {game.won ? "G" : "P"}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right font-bold text-[#F4F7FC]">
                  {game.score}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
