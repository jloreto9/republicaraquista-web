"use client";

import { useId, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import {
  LeonesAdvancedStats,
  WeeklyRecord,
  BroadcastChannelRecord,
  HeadToHeadRecord,
} from "@/types/leones-stats";
import {
  parseRecordString,
  getRecordTone,
  getRecordToneColor,
  formatWinPct,
  findBestAndWorstDay,
} from "@/lib/leones-stats-visual";
import { Calendar, Tv, ShieldCheck, Swords, BarChart3 } from "lucide-react";

interface LeonesStatsTabProps {
  stats: LeonesAdvancedStats;
  weeklyRecords: WeeklyRecord[];
  channelRecords: BroadcastChannelRecord[];
  h2hRecords?: HeadToHeadRecord[];
  seasonLabel?: string;
}

type SubTabId = "series" | "tv" | "weekly";

const SUB_TABS: ReadonlyArray<{ id: SubTabId; label: string }> = [
  { id: "series", label: "Series particulares" },
  { id: "tv", label: "Canales de TV" },
  { id: "weekly", label: "Semana a semana" },
];

const WEEK_DAYS: ReadonlyArray<{
  key: keyof LeonesAdvancedStats["daysRecord"];
  label: string;
}> = [
  { key: "lunes", label: "Lunes" },
  { key: "martes", label: "Martes" },
  { key: "miercoles", label: "Miércoles" },
  { key: "jueves", label: "Jueves" },
  { key: "viernes", label: "Viernes" },
  { key: "sabado", label: "Sábado" },
  { key: "domingo", label: "Domingo" },
];

function RecordBarRow({
  label,
  rawRecord,
  tooltip,
  badge,
}: {
  label: string;
  rawRecord?: string;
  tooltip?: string;
  badge?: string;
}) {
  const parsed = parseRecordString(rawRecord);
  const tone = getRecordTone(parsed.winPct);
  const barColor = getRecordToneColor(tone);
  const pctWidth =
    parsed.winPct !== null ? Math.max(6, Math.round(parsed.winPct * 100)) : 0;

  return (
    <div title={tooltip} className="py-2 space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[#9BAAD0] truncate">{label}</span>
          {badge && (
            <span className="px-1.5 py-0.5 rounded bg-[#121D3A] border border-[#1D2B4E] text-[11px] font-medium text-[#34D399] shrink-0">
              {badge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 tabular-data">
          <span className="font-semibold text-[#F4F7FC]">{parsed.display}</span>
          <span className="text-xs text-[#7F91BD] min-w-[2.5rem] text-right">
            {formatWinPct(parsed.winPct)}
          </span>
        </div>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[#121D3A] overflow-hidden">
        <div
          className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
          style={{
            width: `${pctWidth}%`,
            backgroundColor: parsed.total > 0 ? barColor : "transparent",
          }}
        />
      </div>
    </div>
  );
}

function MetricCountRow({
  label,
  value,
  valueClass = "text-[#F4F7FC]",
  tooltip,
}: {
  label: string;
  value: number;
  valueClass?: string;
  tooltip?: string;
}) {
  return (
    <div
      title={tooltip}
      className="py-2 flex items-center justify-between gap-2 text-[13px]"
    >
      <span className="text-[#9BAAD0]">{label}</span>
      <span className={`font-semibold tabular-data ${valueClass}`}>{value}</span>
    </div>
  );
}

function getStreakColor(streak: string): string {
  const s = (streak || "").trim().toUpperCase();
  if (s.startsWith("G") || s.startsWith("W") || s.endsWith("W") || s.endsWith("G")) {
    return "text-[#34D399]";
  }
  if (s.startsWith("P") || s.startsWith("L") || s.endsWith("L") || s.endsWith("P")) {
    return "text-[#F87171]";
  }
  return "text-[#FDB827]";
}

export function LeonesStatsTab({
  stats,
  weeklyRecords,
  channelRecords,
  h2hRecords = [],
  seasonLabel = "25-26",
}: LeonesStatsTabProps) {
  const [subTab, setSubTab] = useState<SubTabId>("series");
  const subTabBaseId = useId();

  const overallRecord = parseRecordString(stats.record);
  const last10Parsed = parseRecordString(stats.last10);
  const { bestDay } = findBestAndWorstDay(stats.daysRecord);

  const monthRows = [
    { label: "Octubre (OCT)", value: stats.oct },
    { label: "Noviembre (NOV)", value: stats.nov },
    { label: "Diciembre (DEC)", value: stats.dec },
  ];

  const handleSubTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % SUB_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + SUB_TABS.length) % SUB_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = SUB_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      setSubTab(SUB_TABS[nextIndex].id);
    }
  };

  return (
    <div className="space-y-5">
      {/* ── A. Franja superior de pulso rápido (2x2 móvil, 4 cols desktop) ── */}
      <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="px-4 py-2.5 bg-[#070B19]/70 border-b border-[#1D2B4E] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-[#F4F7FC]">
              Leones del Caracas {seasonLabel}
            </h3>
          </div>
          <span className="text-xs font-medium text-[#9BAAD0]">
            Pulso situacional de temporada
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#1D2B4E] tabular-data">
          <div className="px-4 py-3 border-l-[3px] border-l-[#FDB827] bg-[#101C38]">
            <span className="text-xs text-[#9BAAD0] block">Juego N°</span>
            <span className="mt-0.5 text-xl font-semibold text-[#F4F7FC] block">
              {stats.totalGames}
            </span>
          </div>

          <div className="px-4 py-3">
            <span className="text-xs text-[#9BAAD0] block">Récord</span>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-xl font-semibold text-[#FDB827]">
                {stats.record}
              </span>
              <span className="text-xs text-[#7F91BD]">
                {formatWinPct(overallRecord.winPct)}
              </span>
            </div>
          </div>

          <div className="px-4 py-3">
            <span className="text-xs text-[#9BAAD0] block">Racha</span>
            <span
              className={`mt-0.5 text-xl font-semibold block ${getStreakColor(
                stats.streak
              )}`}
            >
              {stats.streak}
            </span>
          </div>

          <div className="px-4 py-3">
            <span className="text-xs text-[#9BAAD0] block">Últimos 10</span>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-xl font-semibold text-[#F4F7FC]">
                {stats.last10}
              </span>
              <span className="text-xs text-[#7F91BD]">
                {formatWinPct(last10Parsed.winPct)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── B. Splits situacionales con barras de % de victoria en 3 grupos ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Grupo 1: Localía y horario */}
        <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] p-4 flex flex-col">
          <h4 className="text-[13px] font-semibold text-[#F4F7FC] pb-2.5 mb-1 border-b border-[#1D2B4E]">
            Localía y horario
          </h4>
          <div className="divide-y divide-[#1D2B4E]/50">
            <RecordBarRow label="Home Club" rawRecord={stats.homeRecord} />
            <RecordBarRow label="Visitante" rawRecord={stats.awayRecord} />
            <RecordBarRow label="De noche" rawRecord={stats.nightRecord} />
            <RecordBarRow label="De día" rawRecord={stats.dayRecord} />
          </div>
        </div>

        {/* Grupo 2: Drama y cierres */}
        <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] p-4 flex flex-col">
          <h4 className="text-[13px] font-semibold text-[#F4F7FC] pb-2.5 mb-1 border-b border-[#1D2B4E]">
            Drama y cierres
          </h4>
          <div className="divide-y divide-[#1D2B4E]/50">
            <RecordBarRow label="Por 1 carrera" rawRecord={stats.oneRun} />
            <RecordBarRow label="En extrainning" rawRecord={stats.extraInning} />
            <RecordBarRow
              label="Arriba"
              rawRecord={stats.up}
              tooltip="Récord ganando tras completar el 6° inning"
            />
            <MetricCountRow
              label="Remontados"
              value={stats.remontados}
              valueClass="text-[#34D399]"
              tooltip="Victorias viniendo de atrás tras el 6° inning"
            />
            <MetricCountRow label="Blanqueo" value={stats.shutouts} />
            <MetricCountRow
              label="Terreneadas"
              value={stats.terreneadas}
              valueClass="text-[#FDB827]"
              tooltip="Victorias dejando en el terreno al rival (walk-off)"
            />
            <MetricCountRow
              label="Pechofriadas"
              value={stats.pechofriadas}
              valueClass="text-[#F87171]"
              tooltip="Derrotas tras ir ganando por 5 o más carreras en cualquier momento del juego"
            />
          </div>
        </div>

        {/* Grupo 3: Pitcheo y factor Rondón */}
        <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] p-4 flex flex-col">
          <h4 className="text-[13px] font-semibold text-[#F4F7FC] pb-2.5 mb-1 border-b border-[#1D2B4E]">
            Pitcheo y factor Rondón
          </h4>
          <div className="divide-y divide-[#1D2B4E]/50">
            <RecordBarRow label="Abridores" rawRecord={stats.starters} />
            <RecordBarRow label="Relevistas" rawRecord={stats.relievers} />
            <MetricCountRow label="Salvados" value={stats.saves} />
            <RecordBarRow
              label="Con Rondón"
              rawRecord={stats.withRondon || "0-0"}
              tooltip="Récord de Leones del Caracas en juegos con la participación activa de José Rondón"
            />
            <RecordBarRow
              label="Sin Rondón"
              rawRecord={stats.withoutRondon || "0-0"}
              tooltip="Récord de Leones del Caracas en juegos sin la participación de José Rondón"
            />
          </div>
        </div>
      </div>

      {/* ── C. Ritmo por mes y por día de la semana ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] p-4">
          <div className="flex items-center gap-2 pb-2.5 mb-1 border-b border-[#1D2B4E]">
            <Calendar className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <h4 className="text-[13px] font-semibold text-[#F4F7FC]">
              Ritmo por mes
            </h4>
          </div>
          <div className="divide-y divide-[#1D2B4E]/50">
            {monthRows.map((m) => (
              <RecordBarRow key={m.label} label={m.label} rawRecord={m.value} />
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-md bg-[#0D152B] border border-[#1D2B4E] p-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-1 border-b border-[#1D2B4E]">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h4 className="text-[13px] font-semibold text-[#F4F7FC]">
                Por día de la semana
              </h4>
            </div>
            <span className="text-xs text-[#7F91BD]">
              Rendimiento acumulado
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y divide-[#1D2B4E]/50 sm:divide-y-0">
            {WEEK_DAYS.map((day) => (
              <div
                key={day.key}
                className="sm:border-b sm:border-[#1D2B4E]/50 last:border-b-0"
              >
                <RecordBarRow
                  label={day.label}
                  rawRecord={stats.daysRecord[day.key]}
                  badge={bestDay === day.key ? "Mejor día" : undefined}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── D. Sub-navegación interna limpia: Series particulares / Canales de TV / Semana a semana ── */}
      <div className="rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div
          role="tablist"
          aria-label="Desgloses detallados de Leones Stats"
          className="px-4 bg-[#070B19]/70 border-b border-[#1D2B4E] flex flex-nowrap items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {SUB_TABS.map((tab, idx) => {
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`${subTabBaseId}-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setSubTab(tab.id)}
                onKeyDown={(e) => handleSubTabKeyDown(e, idx)}
                className="relative flex-none whitespace-nowrap px-3.5 py-2.5 text-[13px] font-medium aria-selected:font-semibold text-[#9BAAD0] hover:text-[#F4F7FC] aria-selected:text-[#FDB827] transition-colors cursor-pointer after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-transparent aria-selected:after:border-[#FDB827]"
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Sub-panel 1: Series particulares */}
        {subTab === "series" && (
          <div
            role="tabpanel"
            aria-labelledby={`${subTabBaseId}-series`}
            className="p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Swords className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
                <h4 className="font-display text-base font-semibold text-[#F4F7FC]">
                  Series particulares (récord vs. rivales)
                </h4>
              </div>
              <span className="text-xs text-[#9BAAD0] bg-[#121D3A] px-2.5 py-1 rounded-md border border-[#1D2B4E]">
                <span className="text-[#FDB827] font-semibold">
                  Serie Regular:
                </span>{" "}
                8 juegos programados vs. cada equipo
              </span>
            </div>

            {h2hRecords.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-[#9BAAD0] bg-[#070B19] rounded-md border border-[#1D2B4E]">
                No hay registros de series particulares disponibles.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {h2hRecords.map((rival) => {
                  const hasPlayed = rival.gamesPlayed > 0;
                  const isLeading = rival.wins > rival.losses;
                  const isTrailing = rival.losses > rival.wins;
                  const totalScheduled = Math.max(1, rival.scheduledGames || 8);
                  const winsWidth = Math.round(
                    (rival.wins / totalScheduled) * 100
                  );
                  const lossesWidth = Math.round(
                    (rival.losses / totalScheduled) * 100
                  );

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
                            <p className="text-[13px] font-semibold text-[#F4F7FC] truncate flex items-center gap-1.5">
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
                              ? "bg-emerald-500/15 text-[#34D399] border-emerald-500/35 font-semibold"
                              : isTrailing
                              ? "bg-rose-500/15 text-[#F87171] border-rose-500/35 font-semibold"
                              : "bg-[#121D3A] text-[#FDB827] border-[#2A3D6B] font-semibold"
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

                      {/* Barra visual de ventaja sobre los juegos programados */}
                      <div
                        aria-label={`Serie contra ${rival.rivalName}: ${rival.wins} ganados, ${rival.losses} perdidos de ${totalScheduled}`}
                        className="h-2 w-full rounded-full bg-[#121D3A] overflow-hidden flex"
                      >
                        {winsWidth > 0 && (
                          <div
                            className="h-full bg-[#34D399]"
                            style={{ width: `${winsWidth}%` }}
                          />
                        )}
                        {lossesWidth > 0 && (
                          <div
                            className="h-full bg-[#F87171]"
                            style={{ width: `${lossesWidth}%` }}
                          />
                        )}
                      </div>

                      <div className="flex items-baseline justify-between border-t border-[#1D2B4E]/60 pt-2 tabular-data">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-sm font-semibold text-[#FDB827]">
                            {rival.record}
                          </span>
                          <span className="text-xs text-[#9BAAD0]">
                            {rival.pct} PCT
                          </span>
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
                          <span className="text-[#7F91BD] block">
                            Casa / Visita:
                          </span>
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
            )}
          </div>
        )}

        {/* Sub-panel 2: Canales de TV */}
        {subTab === "tv" && (
          <div
            role="tabpanel"
            aria-labelledby={`${subTabBaseId}-tv`}
            className="p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
                <h4 className="font-display text-base font-semibold text-[#F4F7FC]">
                  Récord por canal de transmisión
                </h4>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#9BAAD0] bg-[#121D3A] px-2.5 py-1 rounded-md border border-[#1D2B4E]">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-[#34D399] shrink-0"
                  aria-hidden="true"
                />
                <span>Sin contar BeisbolPlay (transmite los 56 juegos)</span>
              </div>
            </div>

            {channelRecords.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-[#9BAAD0] bg-[#070B19] rounded-md border border-[#1D2B4E]">
                No hay registros de canales de transmisión disponibles.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {channelRecords.map((ch) => {
                  const winPct =
                    ch.gamesPlayed > 0 ? ch.wins / ch.gamesPlayed : null;
                  const toneColor = getRecordToneColor(getRecordTone(winPct));
                  const barWidth =
                    winPct !== null ? Math.max(8, Math.round(winPct * 100)) : 0;

                  return (
                    <div
                      key={ch.channelKey}
                      className="p-3.5 rounded-md bg-[#070B19] border border-[#1D2B4E] hover:border-[#2A3D6B] transition-colors flex flex-col justify-between space-y-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded bg-white border border-[#1D2B4E] flex items-center justify-center p-1 shrink-0 overflow-hidden relative">
                          <Image
                            src={ch.logoUrl}
                            alt={ch.channelName}
                            width={26}
                            height={26}
                            className="object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#F4F7FC] truncate">
                            {ch.channelName}
                          </p>
                          <p className="text-xs text-[#7F91BD] tabular-data">
                            {ch.scheduledGames}{" "}
                            {ch.scheduledGames === 1 ? "juego" : "juegos"}
                          </p>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-[#121D3A] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor:
                              ch.gamesPlayed > 0 ? toneColor : "transparent",
                          }}
                        />
                      </div>

                      <div className="flex items-baseline justify-between pt-1 border-t border-[#1D2B4E]/60 tabular-data">
                        <span className="text-[13px] font-semibold text-[#FDB827]">
                          {ch.record}
                        </span>
                        <span className="text-xs text-[#9BAAD0]">
                          {ch.pct} PCT
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Sub-panel 3: Semana a semana */}
        {subTab === "weekly" && (
          <div
            role="tabpanel"
            aria-labelledby={`${subTabBaseId}-weekly`}
            className="p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h4 className="font-display text-base font-semibold text-[#F4F7FC]">
                Desglose semana a semana de campeonato
              </h4>
            </div>

            <div
              role="region"
              aria-label="Desglose semana a semana de campeonato"
              tabIndex={0}
              className="overflow-x-auto max-h-[65vh] overflow-y-auto rounded-md border border-[#1D2B4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
            >
              <table className="w-full text-left text-[13px] min-w-[600px] tabular-data border-separate border-spacing-0">
                <thead className="sticky top-0 z-10 bg-[#070B19]">
                  <tr className="text-[#7F91BD] text-xs font-semibold">
                    <th className="py-2.5 px-3 border-b border-[#1D2B4E]">
                      Semana
                    </th>
                    <th className="py-2.5 px-2 text-right border-b border-[#1D2B4E]">
                      Juegos
                    </th>
                    <th className="py-2.5 px-2 text-right border-b border-[#1D2B4E]">
                      G
                    </th>
                    <th className="py-2.5 px-2 text-right border-b border-[#1D2B4E]">
                      P
                    </th>
                    <th className="py-2.5 px-2 text-right border-b border-[#1D2B4E]">
                      PCT
                    </th>
                    <th className="py-2.5 px-2 text-right border-b border-[#1D2B4E]">
                      CF
                    </th>
                    <th className="py-2.5 px-2 text-right border-b border-[#1D2B4E]">
                      CP
                    </th>
                    <th className="py-2.5 px-2 text-right border-b border-[#1D2B4E]">
                      DIF
                    </th>
                    <th className="py-2.5 px-3 text-right border-b border-[#1D2B4E]">
                      Récord
                    </th>
                  </tr>
                </thead>
                <tbody className="text-[#F4F7FC]">
                  {weeklyRecords.map((week) => (
                    <tr
                      key={week.weekNum}
                      className="hover:bg-[#121D3A] transition-colors"
                    >
                      <td className="py-2.5 px-3 font-medium text-[#F4F7FC] whitespace-nowrap border-b border-[#1D2B4E]/60">
                        {week.semana}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#9BAAD0] border-b border-[#1D2B4E]/60">
                        {week.juegos}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#34D399] font-semibold border-b border-[#1D2B4E]/60">
                        {week.w}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#F87171] font-semibold border-b border-[#1D2B4E]/60">
                        {week.l}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#FDB827] font-semibold border-b border-[#1D2B4E]/60">
                        {week.pct}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#9BAAD0] border-b border-[#1D2B4E]/60">
                        {week.cf}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#9BAAD0] border-b border-[#1D2B4E]/60">
                        {week.cp}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-semibold border-b border-[#1D2B4E]/60 ${
                          week.dif.startsWith("+")
                            ? "text-[#34D399]"
                            : week.dif.startsWith("-")
                            ? "text-[#F87171]"
                            : "text-[#7F91BD]"
                        }`}
                      >
                        {week.dif}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[#F4F7FC] whitespace-nowrap border-b border-[#1D2B4E]/60">
                        {week.record}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
