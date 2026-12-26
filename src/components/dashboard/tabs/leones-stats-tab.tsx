"use client";

import Image from "next/image";
import {
  LeonesAdvancedStats,
  WeeklyRecord,
  BroadcastChannelRecord,
  HeadToHeadRecord,
} from "@/types/leones-stats";
import { Calendar, Tv, ShieldCheck, Swords, BarChart3 } from "lucide-react";

interface LeonesStatsTabProps {
  stats: LeonesAdvancedStats;
  weeklyRecords: WeeklyRecord[];
  channelRecords: BroadcastChannelRecord[];
  h2hRecords?: HeadToHeadRecord[];
  seasonLabel?: string;
}

export function LeonesStatsTab({
  stats,
  weeklyRecords,
  channelRecords,
  h2hRecords = [],
  seasonLabel = "25-26",
}: LeonesStatsTabProps) {
  return (
    <div className="space-y-5">
      {/* Cuadrícula principal: Estadísticas de situación */}
      <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[#1D2B4E] gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#F4F7FC] tracking-tight">
              Leones del Caracas {seasonLabel}
            </h3>
          </div>
          <span className="text-xs font-semibold text-[#FDB827] bg-[#121D3A] px-2.5 py-1 rounded-md border border-[#1D2B4E]">
            Estadísticas de situación
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-[13px] tabular-data">
          {/* Columna 1 */}
          <div className="space-y-2 text-[#9BAAD0]">
            <p className="font-bold text-sm text-[#FDB827]">
              Juego N°{stats.totalGames} ({stats.record})
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Home Club:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.homeRecord}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Visitante:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.awayRecord}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>De noche:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.nightRecord}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>De día:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.dayRecord}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Blanqueo:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.shutouts}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Racha:</span>
              <span className="font-semibold text-[#FDB827]">{stats.streak}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>En extrainning:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.extraInning}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Ult-10J:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.last10}</span>
            </p>
            <p
              className="flex justify-between border-b border-[#1D2B4E]/60 pb-1"
              title="Récord de Leones del Caracas en juegos con la participación activa de José Rondón"
            >
              <span>Con Rondón:</span>
              <span className="font-semibold text-[#F4F7FC]">
                {stats.withRondon || "0-0"}
              </span>
            </p>
            <p
              className="flex justify-between pt-0.5"
              title="Récord de Leones del Caracas en juegos sin la participación de José Rondón"
            >
              <span>Sin Rondón:</span>
              <span className="font-semibold text-[#FDB827]">
                {stats.withoutRondon || "0-0"}
              </span>
            </p>
          </div>

          {/* Columna 2 */}
          <div className="space-y-2 text-[#9BAAD0]">
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Por 1 carrera:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.oneRun}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Remontados:</span>
              <span className="font-semibold text-[#34D399]">{stats.remontados}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Arriba:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.up}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Terreneadas:</span>
              <span className="font-semibold text-[#FDB827]">{stats.terreneadas}</span>
            </p>
            <p
              className="flex justify-between border-b border-[#1D2B4E]/60 pb-1"
              title="Derrotas tras ir ganando por 5 o más carreras en cualquier momento del juego"
            >
              <span>Pechofriadas:</span>
              <span className="font-semibold text-[#F87171]">{stats.pechofriadas}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Abridores:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.starters}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Relevistas:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.relievers}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Salvados:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.saves}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>OCT:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.oct}</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>NOV:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.nov}</span>
            </p>
            <p className="flex justify-between pt-0.5">
              <span>DEC:</span>
              <span className="font-semibold text-[#F4F7FC]">{stats.dec}</span>
            </p>
          </div>

          {/* Columna 3: Por día de semana */}
          <div className="space-y-2 text-[#9BAAD0]">
            <p className="font-bold text-[13px] mb-2 flex items-center gap-1.5 text-[#FDB827]">
              <Calendar className="w-3.5 h-3.5 text-[#FDB827]" aria-hidden="true" />
              <span>Por día de semana</span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Lunes:</span>
              <span className="font-semibold text-[#F4F7FC]">
                {stats.daysRecord.lunes}
              </span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Martes:</span>
              <span className="font-semibold text-[#F4F7FC]">
                {stats.daysRecord.martes}
              </span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Miércoles:</span>
              <span className="font-semibold text-[#F4F7FC]">
                {stats.daysRecord.miercoles}
              </span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Jueves:</span>
              <span className="font-semibold text-[#F4F7FC]">
                {stats.daysRecord.jueves}
              </span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Viernes:</span>
              <span className="font-semibold text-[#F4F7FC]">
                {stats.daysRecord.viernes}
              </span>
            </p>
            <p className="flex justify-between border-b border-[#1D2B4E]/60 pb-1">
              <span>Sábado:</span>
              <span className="font-semibold text-[#F4F7FC]">
                {stats.daysRecord.sabado}
              </span>
            </p>
            <p className="flex justify-between pt-0.5">
              <span>Domingo:</span>
              <span className="font-semibold text-[#F4F7FC]">
                {stats.daysRecord.domingo}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Series particulares */}
      {h2hRecords && h2hRecords.length > 0 && (
        <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1D2B4E] pb-3">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h4 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
                Series particulares (récord vs. rivales)
              </h4>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#9BAAD0] bg-[#121D3A] px-2.5 py-1 rounded-md border border-[#1D2B4E]">
              <span className="text-[#FDB827] font-semibold">Serie Regular:</span>
              <span>8 juegos programados vs. cada equipo</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {h2hRecords.map((rival) => {
              const hasPlayed = rival.gamesPlayed > 0;
              const isLeading = rival.wins > rival.losses;
              const isTrailing = rival.losses > rival.wins;

              return (
                <div
                  key={rival.rivalId}
                  className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] hover:border-[#2A3D6B] transition-colors flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded bg-[#0D152B] border border-[#1D2B4E] flex items-center justify-center p-1 shrink-0 overflow-hidden relative">
                        <Image
                          src={rival.rivalLogo}
                          alt={rival.rivalName}
                          width={26}
                          height={26}
                          className="object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#F4F7FC] truncate flex items-center gap-1.5">
                          <span>{rival.rivalName}</span>
                          <span className="text-[11px] text-[#FDB827] bg-[#121D3A] px-1 rounded">
                            {rival.rivalAbbr}
                          </span>
                        </p>
                        <p className="text-xs text-[#7F91BD] tabular-data">
                          {rival.gamesPlayed} / {rival.scheduledGames} JJ (
                          {rival.remainingGames} rest.)
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-xs px-2 py-0.5 rounded border shrink-0 tabular-data ${
                        !hasPlayed
                          ? "bg-[#121D3A] text-[#7F91BD] border-[#1D2B4E]"
                          : isLeading
                          ? "bg-emerald-500/15 text-[#34D399] border-emerald-500/35 font-bold"
                          : isTrailing
                          ? "bg-rose-500/15 text-[#F87171] border-rose-500/35 font-bold"
                          : "bg-[#121D3A] text-[#FDB827] border-[#2A3D6B] font-bold"
                      }`}
                    >
                      {!hasPlayed
                        ? "Por jugar"
                        : isLeading
                        ? `+${rival.wins - rival.losses}`
                        : isTrailing
                        ? `-${rival.losses - rival.wins}`
                        : "Empate"}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-[#1D2B4E]/60 pt-2 tabular-data">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-sm font-bold text-[#FDB827]">
                        {rival.record}
                      </span>
                      <span className="text-xs text-[#9BAAD0]">{rival.pct} PCT</span>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        rival.runDiff.startsWith("+")
                          ? "text-[#34D399]"
                          : rival.runDiff.startsWith("-")
                          ? "text-[#F87171]"
                          : "text-[#7F91BD]"
                      }`}
                    >
                      DIF: {rival.runDiff}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs tabular-data text-[#9BAAD0] pt-1 border-t border-[#1D2B4E]/40">
                    <div>
                      <span className="text-[#7F91BD] block">Carreras:</span>
                      <span className="font-semibold text-[#F4F7FC]">
                        {rival.runsFor} CF - {rival.runsAgainst} CP
                      </span>
                    </div>
                    <div>
                      <span className="text-[#7F91BD] block">Casa / Visita:</span>
                      <span className="font-semibold text-[#F4F7FC]">
                        {rival.homeRecord} / {rival.awayRecord}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-[#9BAAD0] bg-[#0D152B] px-2 py-1 rounded border border-[#1D2B4E] flex items-center justify-between gap-2">
                    <span className="truncate">{rival.statusText}</span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        !hasPlayed
                          ? "bg-[#7F91BD]"
                          : isLeading
                          ? "bg-[#34D399]"
                          : isTrailing
                          ? "bg-[#F87171]"
                          : "bg-[#FDB827]"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Récord por canal de transmisión */}
      <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1D2B4E] pb-3">
          <div className="flex items-center gap-2">
            <Tv className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <h4 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
              Récord por canal de transmisión
            </h4>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#9BAAD0] bg-[#121D3A] px-2.5 py-1 rounded-md border border-[#1D2B4E]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
            <span>Sin contar BeisbolPlay (transmite los 56 juegos)</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {channelRecords.map((ch) => (
            <div
              key={ch.channelKey}
              className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] hover:border-[#2A3D6B] transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded bg-white border border-[#1D2B4E] flex items-center justify-center p-1 shrink-0 overflow-hidden relative">
                  <Image
                    src={ch.logoUrl}
                    alt={ch.channelName}
                    width={24}
                    height={24}
                    className="object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#F4F7FC] truncate">
                    {ch.channelName}
                  </p>
                  <p className="text-xs text-[#7F91BD] tabular-data">
                    {ch.scheduledGames}{" "}
                    {ch.scheduledGames === 1 ? "juego" : "juegos"}
                  </p>
                </div>
              </div>

              <div className="flex items-baseline justify-between pt-1.5 border-t border-[#1D2B4E]/60 tabular-data">
                <span className="text-[13px] font-bold text-[#FDB827]">
                  {ch.record}
                </span>
                <span className="text-xs text-[#9BAAD0]">{ch.pct} PCT</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desglose semana a semana */}
      <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-3">
        <div className="flex items-center gap-2 border-b border-[#1D2B4E] pb-3">
          <Calendar className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
          <h4 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
            Desglose semana a semana de campeonato
          </h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] tabular-data border-collapse">
            <thead>
              <tr className="border-b border-[#1D2B4E] text-[#7F91BD] text-xs font-semibold">
                <th className="py-2.5 px-3">Semana</th>
                <th className="py-2.5 px-2 text-right">Juegos</th>
                <th className="py-2.5 px-2 text-right">G</th>
                <th className="py-2.5 px-2 text-right">P</th>
                <th className="py-2.5 px-2 text-right">PCT</th>
                <th className="py-2.5 px-2 text-right">CF</th>
                <th className="py-2.5 px-2 text-right">CP</th>
                <th className="py-2.5 px-2 text-right">DIF</th>
                <th className="py-2.5 px-3 text-right">Récord</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2B4E]/60 text-[#F4F7FC]">
              {weeklyRecords.map((week) => (
                <tr
                  key={week.weekNum}
                  className="hover:bg-[#121D3A] transition-colors"
                >
                  <td className="py-2 px-3 font-semibold text-[#F4F7FC] whitespace-nowrap">
                    {week.semana}
                  </td>
                  <td className="py-2 px-2 text-right text-[#9BAAD0]">
                    {week.juegos}
                  </td>
                  <td className="py-2 px-2 text-right text-[#34D399] font-bold">
                    {week.w}
                  </td>
                  <td className="py-2 px-2 text-right text-[#F87171] font-bold">
                    {week.l}
                  </td>
                  <td className="py-2 px-2 text-right text-[#FDB827] font-semibold">
                    {week.pct}
                  </td>
                  <td className="py-2 px-2 text-right text-[#9BAAD0]">{week.cf}</td>
                  <td className="py-2 px-2 text-right text-[#9BAAD0]">{week.cp}</td>
                  <td
                    className={`py-2 px-2 text-right font-bold ${
                      week.dif.startsWith("+")
                        ? "text-[#34D399]"
                        : week.dif.startsWith("-")
                        ? "text-[#F87171]"
                        : "text-[#7F91BD]"
                    }`}
                  >
                    {week.dif}
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-[#F4F7FC] whitespace-nowrap">
                    {week.record}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
