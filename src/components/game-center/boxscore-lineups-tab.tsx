"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  GameCenterTeam,
  GameCenterBoxscoreBatter,
  GameCenterBoxscorePitcher,
} from "@/types/game-center";
import { Users, ChevronDown, ChevronUp, Sparkles, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

interface BoxscoreLineupsTabProps {
  gamePk?: number;
  homeTeam: GameCenterTeam;
  awayTeam: GameCenterTeam;
  awayBatters: GameCenterBoxscoreBatter[];
  homeBatters: GameCenterBoxscoreBatter[];
  awayPitchers: GameCenterBoxscorePitcher[];
  homePitchers: GameCenterBoxscorePitcher[];
}

export function BoxscoreLineupsTab({
  gamePk,
  homeTeam,
  awayTeam,
  awayBatters,
  homeBatters,
  awayPitchers,
  homePitchers,
}: BoxscoreLineupsTabProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<number>(
    homeTeam.isLeones ? homeTeam.id : awayTeam.id
  );

  const [expandedBatterKey, setExpandedBatterKey] = useState<string | null>(null);
  const [expandedPitcherId, setExpandedPitcherId] = useState<number | null>(null);

  const isHomeSelected = selectedTeamId === homeTeam.id;
  const currentTeam = isHomeSelected ? homeTeam : awayTeam;
  const rawBatters = isHomeSelected ? homeBatters : awayBatters;
  const currentBatters = rawBatters.filter((b) => b.position !== "P");
  const currentPitchers = isHomeSelected ? homePitchers : awayPitchers;

  const teamTotals = currentBatters.reduce(
    (acc, b) => ({
      ab: acc.ab + b.ab,
      r: acc.r + b.r,
      h: acc.h + b.h,
      doubles: acc.doubles + b.doubles,
      triples: acc.triples + b.triples,
      hr: acc.hr + b.hr,
      rbi: acc.rbi + b.rbi,
      bb: acc.bb + b.bb,
      so: acc.so + b.so,
    }),
    { ab: 0, r: 0, h: 0, doubles: 0, triples: 0, hr: 0, rbi: 0, bb: 0, so: 0 }
  );

  const teamAvg =
    teamTotals.ab > 0
      ? (teamTotals.h / teamTotals.ab).toFixed(3).replace(/^0/, "")
      : ".000";

  const startersCount = currentBatters.filter((b) => !b.isSubstitute).length;
  const subsCount = currentBatters.filter((b) => b.isSubstitute).length;
  const optimizerHref = gamePk
    ? `/bullpen?tab=lineups&subtab=optimizer&gamePk=${gamePk}${
        currentTeam.id !== 695 ? `&teamId=${currentTeam.id}` : ""
      }`
    : null;

  return (
    <div className="space-y-5">
      {/* Selector de equipo */}
      <div className="flex items-center gap-1.5 p-1 rounded-md bg-[#070B19] border border-[#1D2B4E] w-full sm:w-fit">
        <button
          type="button"
          onClick={() => setSelectedTeamId(awayTeam.id)}
          className={cn(
            "flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded font-bold text-[13px] transition-colors cursor-pointer",
            selectedTeamId === awayTeam.id
              ? "bg-[#121D3A] text-[#FDB827] border border-[#2A3D6B]"
              : "text-[#9BAAD0] hover:text-[#F4F7FC]"
          )}
        >
          <div className="w-4 h-4 relative shrink-0">
            <Image
              src={awayTeam.logoUrl}
              alt={awayTeam.name}
              width={16}
              height={16}
              className="object-contain"
            />
          </div>
          <span className="truncate">{awayTeam.name}</span>
          <span className="text-xs text-[#7F91BD]">({awayTeam.abbreviation})</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedTeamId(homeTeam.id)}
          className={cn(
            "flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded font-bold text-[13px] transition-colors cursor-pointer",
            selectedTeamId === homeTeam.id
              ? "bg-[#121D3A] text-[#FDB827] border border-[#2A3D6B]"
              : "text-[#9BAAD0] hover:text-[#F4F7FC]"
          )}
        >
          <div className="w-4 h-4 relative shrink-0">
            <Image
              src={homeTeam.logoUrl}
              alt={homeTeam.name}
              width={16}
              height={16}
              className="object-contain"
            />
          </div>
          <span className="truncate">{homeTeam.name}</span>
          <span className="text-xs text-[#7F91BD]">({homeTeam.abbreviation})</span>
        </button>
      </div>

      {/* Tabla de Bateo */}
      <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#1D2B4E]">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight truncate">
              Alineación ofensiva · {currentTeam.name}
            </h3>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xs text-[#7F91BD] tabular-data">
              {currentBatters.length} bateadores{" "}
              {subsCount > 0 ? `(${startersCount}+${subsCount})` : ""}
            </span>
            {optimizerHref && startersCount >= 9 && (
              <Link
                href={optimizerHref}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] text-[#070B19] font-bold text-xs transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Optimizar este Lineup</span>
              </Link>
            )}
          </div>
        </div>

        {/* Vista móvil bateo */}
        <div className="block md:hidden">
          <div className="bg-[#070B19] text-[#7F91BD] tabular-data border-b border-[#1D2B4E] text-[11px] font-semibold grid grid-cols-12 py-2 px-2 text-center">
            <span className="col-span-1">#</span>
            <span className="col-span-5 text-left">Bateador</span>
            <span className="col-span-1">VB</span>
            <span className="col-span-1 text-[#F4F7FC]">C</span>
            <span className="col-span-1 text-[#FDB827]">H</span>
            <span className="col-span-1 text-[#FDB827]">HR</span>
            <span className="col-span-1 text-[#FDB827]">CI</span>
            <span className="col-span-1">AVG</span>
          </div>

          <div className="divide-y divide-[#1D2B4E]/60 tabular-data text-xs">
            {currentBatters.map((b) => {
              const bKey = `m-batter-${b.id}-${b.slot || b.order}-${
                b.isSubstitute ? "sub" : "main"
              }`;
              const isExpanded = expandedBatterKey === bKey;

              return (
                <div key={bKey} className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => setExpandedBatterKey(isExpanded ? null : bKey)}
                    className={cn(
                      "w-full text-left grid grid-cols-12 py-2.5 px-2 items-center text-xs transition-colors cursor-pointer",
                      b.isSubstitute
                        ? "bg-[#070B19]/60"
                        : "hover:bg-[#121D3A]"
                    )}
                  >
                    <span className="col-span-1 text-[#7F91BD] font-bold text-center">
                      {b.isSubstitute ? "" : b.slot || b.order}
                    </span>
                    <div className="col-span-5 flex items-center gap-1 truncate pr-1">
                      {b.isSubstitute && b.note && (
                        <span className="text-[11px] text-[#FDB827] font-bold">
                          {b.note}
                        </span>
                      )}
                      <span
                        className={cn(
                          "truncate text-xs",
                          b.isSubstitute
                            ? "text-[#9BAAD0]"
                            : "text-[#F4F7FC] font-bold"
                        )}
                      >
                        {b.name}
                      </span>
                      <span className="text-[11px] text-[#7F91BD] ml-0.5">
                        {b.position}
                      </span>
                    </div>
                    <span className="col-span-1 text-center text-[#9BAAD0]">
                      {b.ab}
                    </span>
                    <span className="col-span-1 text-center text-[#F4F7FC]">
                      {b.r}
                    </span>
                    <span className="col-span-1 text-center font-bold text-[#FDB827]">
                      {b.h}
                    </span>
                    <span className="col-span-1 text-center font-bold text-[#FDB827]">
                      {b.hr}
                    </span>
                    <span className="col-span-1 text-center font-bold text-[#FDB827]">
                      {b.rbi}
                    </span>
                    <div className="col-span-1 flex items-center justify-center gap-0.5 text-[#9BAAD0] text-[11px]">
                      <span>{b.avg}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-2.5 h-2.5 text-[#FDB827]" />
                      ) : (
                        <ChevronDown className="w-2.5 h-2.5 text-[#7F91BD]" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="p-2.5 bg-[#070B19] border-t border-b border-[#1D2B4E] grid grid-cols-5 gap-1.5 text-center text-[11px]">
                      <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                        <span className="text-[#7F91BD]">2B</span>
                        <p className="font-bold text-[#F4F7FC] mt-0.5">
                          {b.doubles}
                        </p>
                      </div>
                      <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                        <span className="text-[#7F91BD]">3B</span>
                        <p className="font-bold text-[#F4F7FC] mt-0.5">
                          {b.triples}
                        </p>
                      </div>
                      <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                        <span className="text-[#7F91BD]">BB</span>
                        <p className="font-bold text-[#F4F7FC] mt-0.5">{b.bb}</p>
                      </div>
                      <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                        <span className="text-[#7F91BD]">SO</span>
                        <p className="font-bold text-[#F4F7FC] mt-0.5">{b.so}</p>
                      </div>
                      <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                        <span className="text-[#7F91BD]">OPS</span>
                        <p className="font-bold text-[#FDB827] mt-0.5">{b.ops}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="grid grid-cols-12 py-2.5 px-2 bg-[#070B19] border-t-2 border-[#1D2B4E] font-bold text-[#F4F7FC] text-center text-xs">
              <span className="col-span-1" />
              <span className="col-span-5 text-left">Totales</span>
              <span className="col-span-1">{teamTotals.ab}</span>
              <span className="col-span-1">{teamTotals.r}</span>
              <span className="col-span-1 text-[#FDB827]">{teamTotals.h}</span>
              <span className="col-span-1 text-[#FDB827]">{teamTotals.hr}</span>
              <span className="col-span-1 text-[#FDB827]">{teamTotals.rbi}</span>
              <span className="col-span-1 text-[#9BAAD0] text-[11px]">
                {teamAvg}
              </span>
            </div>
          </div>
        </div>

        {/* Vista desktop bateo */}
        <div
          role="region"
          aria-label={`Alineación ofensiva de ${currentTeam.name}`}
          tabIndex={0}
          className="hidden md:block overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
        >
          <table className="w-full min-w-[640px] text-[13px] tabular-data border-collapse">
            <thead>
              <tr className="border-b border-[#1D2B4E] text-[#7F91BD] text-xs font-semibold text-right">
                <th className="py-2.5 px-3 text-left w-10">#</th>
                <th className="py-2.5 px-3 text-left">Bateador</th>
                <th className="py-2.5 px-2 text-center">POS</th>
                <th className="py-2.5 px-2 text-[#F4F7FC]">VB</th>
                <th className="py-2.5 px-2 text-[#F4F7FC]">C</th>
                <th className="py-2.5 px-2 text-[#FDB827]">H</th>
                <th className="py-2.5 px-2">2B</th>
                <th className="py-2.5 px-2">3B</th>
                <th className="py-2.5 px-2 text-[#FDB827]">HR</th>
                <th className="py-2.5 px-2 text-[#FDB827]">CI</th>
                <th className="py-2.5 px-2">BB</th>
                <th className="py-2.5 px-2">SO</th>
                <th className="py-2.5 px-3">AVG</th>
                <th className="py-2.5 px-3">OPS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2B4E]/60 text-[#F4F7FC] text-right">
              {currentBatters.map((b) => (
                <tr
                  key={`batter-${b.id}-${b.slot || b.order}-${
                    b.isSubstitute ? "sub" : "main"
                  }`}
                  className={`hover:bg-[#121D3A] transition-colors ${
                    b.isSubstitute ? "bg-[#070B19]/50" : ""
                  }`}
                >
                  <td className="py-2 px-3 text-left text-[#7F91BD] font-bold">
                    {b.isSubstitute ? "" : b.slot || b.order}
                  </td>
                  <td className="py-2 px-3 text-left">
                    <div
                      className={`flex items-center ${
                        b.isSubstitute ? "pl-6" : ""
                      }`}
                    >
                      {b.isSubstitute && b.note && (
                        <span className="text-xs text-[#FDB827] mr-1.5 font-bold">
                          {b.note}
                        </span>
                      )}
                      <span
                        className={
                          b.isSubstitute
                            ? "text-[#9BAAD0] font-medium"
                            : "text-[#F4F7FC] font-semibold"
                        }
                      >
                        {b.name}
                      </span>
                      {b.jersey !== "-" && (
                        <span className="text-xs text-[#7F91BD] ml-1.5">
                          #{b.jersey}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2 px-2 text-center font-semibold text-[#9BAAD0]">
                    {b.position}
                  </td>
                  <td className="py-2 px-2">{b.ab}</td>
                  <td className="py-2 px-2">{b.r}</td>
                  <td className="py-2 px-2 font-bold text-[#FDB827]">{b.h}</td>
                  <td className="py-2 px-2 text-[#9BAAD0]">{b.doubles}</td>
                  <td className="py-2 px-2 text-[#9BAAD0]">{b.triples}</td>
                  <td className="py-2 px-2 font-bold text-[#FDB827]">{b.hr}</td>
                  <td className="py-2 px-2 font-bold text-[#FDB827]">{b.rbi}</td>
                  <td className="py-2 px-2 text-[#9BAAD0]">{b.bb}</td>
                  <td className="py-2 px-2 text-[#9BAAD0]">{b.so}</td>
                  <td className="py-2 px-3 text-[#9BAAD0]">{b.avg}</td>
                  <td className="py-2 px-3 text-[#9BAAD0]">{b.ops}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-[#1D2B4E] bg-[#070B19] font-bold text-[#F4F7FC] text-right">
              <tr>
                <td className="py-2.5 px-3 text-left" />
                <td className="py-2.5 px-3 text-left text-xs uppercase tracking-wider text-[#9BAAD0]">
                  Totales
                </td>
                <td className="py-2.5 px-2" />
                <td className="py-2.5 px-2">{teamTotals.ab}</td>
                <td className="py-2.5 px-2">{teamTotals.r}</td>
                <td className="py-2.5 px-2 text-[#FDB827]">{teamTotals.h}</td>
                <td className="py-2.5 px-2 text-[#9BAAD0]">{teamTotals.doubles}</td>
                <td className="py-2.5 px-2 text-[#9BAAD0]">{teamTotals.triples}</td>
                <td className="py-2.5 px-2 text-[#FDB827]">{teamTotals.hr}</td>
                <td className="py-2.5 px-2 text-[#FDB827]">{teamTotals.rbi}</td>
                <td className="py-2.5 px-2 text-[#9BAAD0]">{teamTotals.bb}</td>
                <td className="py-2.5 px-2 text-[#9BAAD0]">{teamTotals.so}</td>
                <td className="py-2.5 px-3 text-[#9BAAD0]">{teamAvg}</td>
                <td className="py-2.5 px-3 text-[#7F91BD]">-</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Tabla de Pitcheo */}
      <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1D2B4E]">
          <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <span>Cuerpo de lanzadores · {currentTeam.name}</span>
          </h3>
          <span className="text-xs text-[#7F91BD] tabular-data">
            {currentPitchers.length} pitchers actuantes
          </span>
        </div>

        {/* Vista móvil pitcheo */}
        <div className="block md:hidden">
          <div className="bg-[#070B19] text-[#7F91BD] tabular-data border-b border-[#1D2B4E] text-[11px] font-semibold grid grid-cols-12 py-2 px-2 text-center">
            <span className="col-span-5 text-left">Lanzador</span>
            <span className="col-span-2 text-[#F4F7FC]">IP</span>
            <span className="col-span-1">H</span>
            <span className="col-span-1 text-[#F87171]">CL</span>
            <span className="col-span-1 text-[#34D399]">SO</span>
            <span className="col-span-2">ERA</span>
          </div>

          <div className="divide-y divide-[#1D2B4E]/60 tabular-data text-xs">
            {currentPitchers.map((p) => {
              const isExpanded = expandedPitcherId === p.id;

              return (
                <div key={`m-pitcher-${p.id}`} className="flex flex-col">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPitcherId(isExpanded ? null : p.id)
                    }
                    className="w-full text-left grid grid-cols-12 py-2.5 px-2 items-center text-xs transition-colors hover:bg-[#121D3A] cursor-pointer"
                  >
                    <div className="col-span-5 flex items-center gap-1 truncate pr-1">
                      <span className="font-bold text-[#F4F7FC] truncate">
                        {p.name}
                      </span>
                      {p.jersey !== "-" && (
                        <span className="text-[11px] text-[#7F91BD]">
                          #{p.jersey}
                        </span>
                      )}
                    </div>
                    <span className="col-span-2 text-center font-bold text-[#F4F7FC]">
                      {p.ip}
                    </span>
                    <span className="col-span-1 text-center text-[#9BAAD0]">
                      {p.h}
                    </span>
                    <span className="col-span-1 text-center font-bold text-[#F87171]">
                      {p.er}
                    </span>
                    <span className="col-span-1 text-center font-bold text-[#34D399]">
                      {p.so}
                    </span>
                    <div className="col-span-2 flex items-center justify-center gap-0.5 text-[#9BAAD0] text-[11px]">
                      <span>{p.era}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-2.5 h-2.5 text-[#FDB827]" />
                      ) : (
                        <ChevronDown className="w-2.5 h-2.5 text-[#7F91BD]" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="p-2.5 bg-[#070B19] border-t border-b border-[#1D2B4E] grid grid-cols-4 gap-1.5 text-center text-[11px]">
                      <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                        <span className="text-[#7F91BD]">Carreras (C)</span>
                        <p className="font-bold text-[#F4F7FC] mt-0.5">{p.r}</p>
                      </div>
                      <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                        <span className="text-[#7F91BD]">Boletos (BB)</span>
                        <p className="font-bold text-[#F4F7FC] mt-0.5">{p.bb}</p>
                      </div>
                      <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                        <span className="text-[#7F91BD]">Jonrones</span>
                        <p className="font-bold text-[#F4F7FC] mt-0.5">{p.hr}</p>
                      </div>
                      <div className="p-1.5 rounded bg-[#0D152B] border border-[#1D2B4E]">
                        <span className="text-[#7F91BD]">P-S</span>
                        <p className="font-bold text-[#FDB827] mt-0.5">
                          {p.pitches}-{p.strikes}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Vista desktop pitcheo */}
        <div
          role="region"
          aria-label={`Cuerpo de lanzadores de ${currentTeam.name}`}
          tabIndex={0}
          className="hidden md:block overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB827]"
        >
          <table className="w-full min-w-[620px] text-[13px] tabular-data border-collapse">
            <thead>
              <tr className="border-b border-[#1D2B4E] text-[#7F91BD] text-xs font-semibold text-right">
                <th className="py-2.5 px-3 text-left">Lanzador</th>
                <th className="py-2.5 px-2 text-[#F4F7FC]">IP</th>
                <th className="py-2.5 px-2 text-[#F4F7FC]">H</th>
                <th className="py-2.5 px-2">C</th>
                <th className="py-2.5 px-2 text-[#F87171]">CL</th>
                <th className="py-2.5 px-2">BB</th>
                <th className="py-2.5 px-2 text-[#34D399]">SO</th>
                <th className="py-2.5 px-2">HR</th>
                <th className="py-2.5 px-3 text-[#9BAAD0]">P-S</th>
                <th className="py-2.5 px-3">ERA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2B4E]/60 text-[#F4F7FC] text-right">
              {currentPitchers.map((p) => (
                <tr
                  key={`pitcher-${p.id}`}
                  className="hover:bg-[#121D3A] transition-colors"
                >
                  <td className="py-2 px-3 text-left">
                    <span className="font-semibold text-[#F4F7FC]">{p.name}</span>
                    {p.jersey !== "-" && (
                      <span className="text-xs text-[#7F91BD] ml-1.5">
                        #{p.jersey}
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2 font-bold text-[#F4F7FC]">{p.ip}</td>
                  <td className="py-2 px-2">{p.h}</td>
                  <td className="py-2 px-2">{p.r}</td>
                  <td className="py-2 px-2 font-bold text-[#F87171]">{p.er}</td>
                  <td className="py-2 px-2 text-[#9BAAD0]">{p.bb}</td>
                  <td className="py-2 px-2 font-bold text-[#34D399]">{p.so}</td>
                  <td className="py-2 px-2 text-[#9BAAD0]">{p.hr}</td>
                  <td className="py-2 px-3 text-[#9BAAD0]">
                    {p.pitches}-{p.strikes}
                  </td>
                  <td className="py-2 px-3 text-[#9BAAD0]">{p.era}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
