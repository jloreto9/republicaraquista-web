"use client";

import Image from "next/image";
import { GameCenterLinescore, GameCenterTeam } from "@/types/game-center";
import { BarChart3 } from "lucide-react";

interface LinescoreTableProps {
  linescore: GameCenterLinescore;
  homeTeam: GameCenterTeam;
  awayTeam: GameCenterTeam;
}

export function LinescoreTable({
  linescore,
  homeTeam,
  awayTeam,
}: LinescoreTableProps) {
  const innings = linescore.innings;
  const currentInning = linescore.currentInning;

  return (
    <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1D2B4E]">
        <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
          <span>Marcador entrada por entrada</span>
        </h3>
        <span className="text-xs text-[#7F91BD]">
          Oficial MLB Winter Leagues
        </span>
      </div>

      <div
        role="region"
        aria-label="Marcador entrada por entrada"
        tabIndex={0}
        className="overflow-x-auto pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
      >
        <table className="w-full min-w-[500px] border-collapse text-center text-[13px] tabular-data">
          <thead>
            <tr className="border-b border-[#1D2B4E] text-[#7F91BD] text-xs font-semibold">
              <th className="py-2 px-3 text-left w-32">Equipo</th>
              {innings.map((inn) => {
                const isCurrent = inn.num === currentInning;
                return (
                  <th
                    key={`th-inn-${inn.num}`}
                    className={`py-2 px-2.5 font-bold ${
                      isCurrent
                        ? "text-[#FDB827] bg-[#121D3A]"
                        : "text-[#7F91BD]"
                    }`}
                  >
                    {inn.num}
                  </th>
                );
              })}
              <th className="py-2 px-3 font-bold text-[#F4F7FC] border-l border-[#1D2B4E] bg-[#070B19]">
                C
              </th>
              <th className="py-2 px-3 font-bold text-[#F4F7FC] bg-[#070B19]">
                H
              </th>
              <th className="py-2 px-3 font-bold text-[#F4F7FC] bg-[#070B19]">
                E
              </th>
              <th className="py-2 px-3 font-semibold text-[#9BAAD0] bg-[#070B19]">
                QOB
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1D2B4E]/60 text-[#F4F7FC]">
            <tr className="hover:bg-[#121D3A] transition-colors">
              <td className="py-2.5 px-3 text-left">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 relative shrink-0">
                    <Image
                      src={awayTeam.logoUrl}
                      alt={awayTeam.name}
                      width={20}
                      height={20}
                      className="object-contain"
                    />
                  </div>
                  <span
                    className={`font-bold text-[13px] ${
                      awayTeam.isLeones ? "text-[#FDB827]" : "text-[#F4F7FC]"
                    }`}
                  >
                    {awayTeam.abbreviation}
                  </span>
                  <span className="text-xs text-[#7F91BD] hidden sm:inline">
                    (Visita)
                  </span>
                </div>
              </td>
              {innings.map((inn) => {
                const isCurrent = inn.num === currentInning;
                return (
                  <td
                    key={`away-inn-${inn.num}`}
                    className={`py-2.5 px-2.5 ${
                      isCurrent
                        ? "font-bold text-[#FDB827] bg-[#121D3A]"
                        : "text-[#9BAAD0]"
                    }`}
                  >
                    {inn.away !== null ? inn.away : "-"}
                  </td>
                );
              })}
              <td className="py-2.5 px-3 font-bold text-[#FDB827] text-sm border-l border-[#1D2B4E] bg-[#070B19]">
                {awayTeam.score}
              </td>
              <td className="py-2.5 px-3 font-semibold text-[#F4F7FC] bg-[#070B19]">
                {awayTeam.hits}
              </td>
              <td className="py-2.5 px-3 text-[#9BAAD0] bg-[#070B19]">
                {awayTeam.errors}
              </td>
              <td className="py-2.5 px-3 text-[#7F91BD] bg-[#070B19]">
                {awayTeam.lob}
              </td>
            </tr>

            <tr className="hover:bg-[#121D3A] transition-colors">
              <td className="py-2.5 px-3 text-left">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 relative shrink-0">
                    <Image
                      src={homeTeam.logoUrl}
                      alt={homeTeam.name}
                      width={20}
                      height={20}
                      className="object-contain"
                    />
                  </div>
                  <span
                    className={`font-bold text-[13px] ${
                      homeTeam.isLeones ? "text-[#FDB827]" : "text-[#F4F7FC]"
                    }`}
                  >
                    {homeTeam.abbreviation}
                  </span>
                  <span className="text-xs text-[#7F91BD] hidden sm:inline">
                    (Local)
                  </span>
                </div>
              </td>
              {innings.map((inn) => {
                const isCurrent = inn.num === currentInning;
                return (
                  <td
                    key={`home-inn-${inn.num}`}
                    className={`py-2.5 px-2.5 ${
                      isCurrent
                        ? "font-bold text-[#FDB827] bg-[#121D3A]"
                        : "text-[#9BAAD0]"
                    }`}
                  >
                    {inn.home !== null ? inn.home : "-"}
                  </td>
                );
              })}
              <td className="py-2.5 px-3 font-bold text-[#FDB827] text-sm border-l border-[#1D2B4E] bg-[#070B19]">
                {homeTeam.score}
              </td>
              <td className="py-2.5 px-3 font-semibold text-[#F4F7FC] bg-[#070B19]">
                {homeTeam.hits}
              </td>
              <td className="py-2.5 px-3 text-[#9BAAD0] bg-[#070B19]">
                {homeTeam.errors}
              </td>
              <td className="py-2.5 px-3 text-[#7F91BD] bg-[#070B19]">
                {homeTeam.lob}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
