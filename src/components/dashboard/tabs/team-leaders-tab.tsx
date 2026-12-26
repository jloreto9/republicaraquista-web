"use client";

import Image from "next/image";
import Link from "next/link";
import { BatterLeaderItem, PitcherLeaderItem } from "@/types/leones-stats";
import { Award, Zap, Flame, Shield } from "lucide-react";
import { getMlbFallbackHeadshotUrl } from "@/lib/constants";

interface TeamLeadersTabProps {
  batters: BatterLeaderItem[];
  pitchers: PitcherLeaderItem[];
}

export function TeamLeadersTab({ batters, pitchers }: TeamLeadersTabProps) {
  const topBatter = batters[0];
  const topPitcher = pitchers[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Bateo: Líderes ofensivos */}
      <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1D2B4E] gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
                Líderes de bateo
              </h3>
            </div>
            <span className="text-xs text-[#7F91BD] bg-[#121D3A] px-2 py-0.5 rounded border border-[#1D2B4E]">
              Ordenados por OPS (mín. 10 AB)
            </span>
          </div>

          <div className="overflow-x-auto mb-4">
            <table className="w-full text-left text-[13px] tabular-data border-collapse">
              <thead>
                <tr className="border-b border-[#1D2B4E] text-[#7F91BD] text-xs font-semibold">
                  <th className="py-2 px-2">Jugador</th>
                  <th className="py-2 px-2 text-right">AVG</th>
                  <th className="py-2 px-2 text-right">HR</th>
                  <th className="py-2 px-2 text-right">RBI</th>
                  <th className="py-2 px-2 text-right">OPS</th>
                  <th className="py-2 px-2 text-right">H/AB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2B4E]/60 text-[#F4F7FC]">
                {batters.map((b, idx) => (
                  <tr
                    key={b.playerId || idx}
                    className={`hover:bg-[#121D3A] transition-colors ${
                      idx === 0 ? "bg-[#101C38]" : ""
                    }`}
                  >
                    <td className="py-2 px-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-[#070B19] border border-[#1D2B4E] overflow-hidden relative shrink-0">
                          <Image
                            src={b.avatarUrl}
                            alt={b.playerName}
                            width={28}
                            height={28}
                            className="object-cover"
                            unoptimized
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src =
                                getMlbFallbackHeadshotUrl(b.playerId);
                            }}
                          />
                        </div>
                        <Link
                          href={`/jugadores?player=${b.playerId}`}
                          className="font-semibold text-[#F4F7FC] hover:text-[#FDB827] transition-colors truncate max-w-[140px]"
                        >
                          {b.playerName}
                        </Link>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-right text-[#9BAAD0]">{b.avg}</td>
                    <td className="py-2 px-2 text-right text-[#FDB827] font-bold">
                      {b.hr}
                    </td>
                    <td className="py-2 px-2 text-right text-[#9BAAD0]">{b.rbi}</td>
                    <td className="py-2 px-2 text-right font-bold text-[#FDB827]">
                      {b.ops}
                    </td>
                    <td className="py-2 px-2 text-right text-[#7F91BD]">
                      {b.h}/{b.ab}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {topBatter && (
          <div className="p-3 rounded-md bg-[#121D3A] border border-[#1D2B4E] border-l-[3px] border-l-[#FDB827] flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2 min-w-0">
              <Award className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
              <span className="font-bold text-[#FDB827]">Líder OPS:</span>
              <span className="text-[#F4F7FC] font-semibold truncate">
                {topBatter.playerName}
              </span>
            </div>
            <span className="font-bold tabular-data text-[#FDB827] shrink-0">
              {topBatter.ops} OPS
            </span>
          </div>
        )}
      </div>

      {/* Pitcheo: Líderes en la lomita */}
      <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1D2B4E] gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
                Líderes de pitcheo
              </h3>
            </div>
            <span className="text-xs text-[#7F91BD] bg-[#121D3A] px-2 py-0.5 rounded border border-[#1D2B4E]">
              Ordenados por ERA
            </span>
          </div>

          <div className="overflow-x-auto mb-4">
            <table className="w-full text-left text-[13px] tabular-data border-collapse">
              <thead>
                <tr className="border-b border-[#1D2B4E] text-[#7F91BD] text-xs font-semibold">
                  <th className="py-2 px-2">Lanzador</th>
                  <th className="py-2 px-2 text-right">ERA</th>
                  <th className="py-2 px-2 text-right">WHIP</th>
                  <th className="py-2 px-2 text-right">IP</th>
                  <th className="py-2 px-2 text-right">SO</th>
                  <th className="py-2 px-2 text-right">BB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2B4E]/60 text-[#F4F7FC]">
                {pitchers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-6 text-center text-[#7F91BD] text-[13px]"
                    >
                      Sin lanzadores registrados con entradas lanzadas.
                    </td>
                  </tr>
                ) : (
                  pitchers.map((p, idx) => (
                    <tr
                      key={p.playerId || idx}
                      className={`hover:bg-[#121D3A] transition-colors ${
                        idx === 0 ? "bg-[#101C38]" : ""
                      }`}
                    >
                      <td className="py-2 px-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-[#070B19] border border-[#1D2B4E] overflow-hidden relative shrink-0">
                            <Image
                              src={p.avatarUrl}
                              alt={p.playerName}
                              width={28}
                              height={28}
                              className="object-cover"
                              unoptimized
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  getMlbFallbackHeadshotUrl(p.playerId);
                              }}
                            />
                          </div>
                          <Link
                            href={`/jugadores?player=${p.playerId}`}
                            className="font-semibold text-[#F4F7FC] hover:text-[#FDB827] transition-colors truncate max-w-[140px]"
                          >
                            {p.playerName}
                          </Link>
                        </div>
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-[#34D399]">
                        {p.era}
                      </td>
                      <td className="py-2 px-2 text-right text-[#9BAAD0]">{p.whip}</td>
                      <td className="py-2 px-2 text-right text-[#9BAAD0]">{p.ip}</td>
                      <td className="py-2 px-2 text-right font-bold text-[#FDB827]">
                        {p.so}
                      </td>
                      <td className="py-2 px-2 text-right text-[#7F91BD]">{p.bb}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {topPitcher && (
          <div className="p-3 rounded-md bg-[#121D3A] border border-[#1D2B4E] border-l-[3px] border-l-[#FDB827] flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2 min-w-0">
              <Zap className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
              <span className="font-bold text-[#FDB827]">Líder ERA:</span>
              <span className="text-[#F4F7FC] font-semibold truncate">
                {topPitcher.playerName}
              </span>
            </div>
            <span className="font-bold tabular-data text-[#34D399] shrink-0">
              {topPitcher.era} ERA
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
