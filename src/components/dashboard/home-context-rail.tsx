"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BattingStats, PitchingStats, TeamStanding } from "@/types/sports";
import {
  getPlayerHeadshotUrl,
  getMlbFallbackHeadshotUrl,
} from "@/lib/constants";
import {
  resolveQualifiedBatters,
  resolveQualifiedPitchers,
  sanitizeNumeric,
} from "@/lib/percentiles-engine";
import { ChevronRight } from "lucide-react";

interface FeaturedPlayerCardItem {
  id: string;
  playerId: number;
  playerName: string;
  roleLabel: string;
  valueDisplay: string;
  subDisplay?: string;
  type: "batter" | "pitcher";
}

interface HomeContextRailProps {
  battingStats: BattingStats[];
  pitchingStats: PitchingStats[];
  standings: TeamStanding[];
}

interface LeonesFeaturedStripProps {
  battingStats: BattingStats[];
  pitchingStats: PitchingStats[];
  variant?: "rail" | "mobile";
}

function isLeonesRow(teamId?: number, teamAbbr?: string): boolean {
  if (teamId === 695) return true;
  return (teamAbbr ?? "").trim().toUpperCase() === "CAR";
}

function formatRate3(val: number | null): string {
  if (val === null) return "—";
  const fixed = val.toFixed(3);
  return val >= 0 && val < 1 ? fixed.replace(/^0(?=\.)/, "") : fixed;
}

function formatEra(val: number | null): string {
  if (val === null) return "—";
  return val.toFixed(2);
}

function PlayerCirclePhoto({
  playerId,
  playerName,
  size = 40,
}: {
  playerId: number;
  playerName: string;
  size?: number;
}) {
  const [useFallback, setUseFallback] = useState(false);
  const src = useFallback
    ? getMlbFallbackHeadshotUrl(playerId)
    : getPlayerHeadshotUrl(playerId);

  return (
    <div
      className="relative rounded-full bg-[#0B1224] border border-white/[0.1] overflow-hidden shrink-0"
      style={{ width: size, height: size }}
    >
      <Image
        src={src}
        alt={playerName}
        width={size}
        height={size}
        unoptimized
        className="w-full h-full object-cover object-top"
        onError={() => {
          if (!useFallback) {
            setUseFallback(true);
          }
        }}
      />
    </div>
  );
}

function buildLeonesFeaturedItems(
  battingStats: BattingStats[],
  pitchingStats: PitchingStats[]
): FeaturedPlayerCardItem[] {
  const safeBatters = Array.isArray(battingStats)
    ? battingStats.filter((b) => isLeonesRow(b.teamId, b.teamAbbr))
    : [];
  const safePitchers = Array.isArray(pitchingStats)
    ? pitchingStats.filter((p) => isLeonesRow(p.teamId, p.teamAbbr))
    : [];

  const items: FeaturedPlayerCardItem[] = [];

  if (safeBatters.length > 0) {
    const { qualified: qualBatters } = resolveQualifiedBatters(safeBatters, {
      minPoolSize: 3,
    });
    const activeBatters = safeBatters.filter(
      (b) => (sanitizeNumeric(b.atBats) ?? 0) > 0
    );
    const opsPool = qualBatters.length > 0 ? qualBatters : activeBatters;

    const opsLeader = [...opsPool]
      .filter((b) => sanitizeNumeric(b.ops) !== null)
      .sort(
        (a, b) => (sanitizeNumeric(b.ops) ?? -1) - (sanitizeNumeric(a.ops) ?? -1)
      )[0];

    if (opsLeader) {
      items.push({
        id: `ops-${opsLeader.playerId}`,
        playerId: opsLeader.playerId,
        playerName: opsLeader.playerName,
        roleLabel: "Líder OPS",
        valueDisplay: formatRate3(sanitizeNumeric(opsLeader.ops)),
        subDisplay: `AVG ${formatRate3(sanitizeNumeric(opsLeader.avg))}`,
        type: "batter",
      });
    }

    const hrLeader = [...safeBatters].sort((a, b) => {
      const hrDiff =
        (sanitizeNumeric(b.homeRuns) ?? 0) - (sanitizeNumeric(a.homeRuns) ?? 0);
      if (hrDiff !== 0) return hrDiff;
      return (sanitizeNumeric(b.ops) ?? -1) - (sanitizeNumeric(a.ops) ?? -1);
    })[0];

    if (hrLeader) {
      items.push({
        id: `hr-${hrLeader.playerId}`,
        playerId: hrLeader.playerId,
        playerName: hrLeader.playerName,
        roleLabel: "Líder HR",
        valueDisplay: `${Math.round(sanitizeNumeric(hrLeader.homeRuns) ?? 0)}`,
        subDisplay: `${Math.round(sanitizeNumeric(hrLeader.hits) ?? 0)} H`,
        type: "batter",
      });
    }

    const rbiLeader = [...safeBatters].sort((a, b) => {
      const rbiDiff =
        (sanitizeNumeric(b.rbi) ?? 0) - (sanitizeNumeric(a.rbi) ?? 0);
      if (rbiDiff !== 0) return rbiDiff;
      const hrDiff =
        (sanitizeNumeric(b.homeRuns) ?? 0) - (sanitizeNumeric(a.homeRuns) ?? 0);
      if (hrDiff !== 0) return hrDiff;
      return (sanitizeNumeric(b.ops) ?? -1) - (sanitizeNumeric(a.ops) ?? -1);
    })[0];

    if (rbiLeader) {
      items.push({
        id: `rbi-${rbiLeader.playerId}`,
        playerId: rbiLeader.playerId,
        playerName: rbiLeader.playerName,
        roleLabel: "Líder CI",
        valueDisplay: `${Math.round(sanitizeNumeric(rbiLeader.rbi) ?? 0)}`,
        subDisplay: `${Math.round(sanitizeNumeric(rbiLeader.atBats) ?? 0)} VB`,
        type: "batter",
      });
    }
  }

  if (safePitchers.length > 0) {
    const withIp = safePitchers.filter(
      (p) => (sanitizeNumeric(p.inningsPitched) ?? 0) > 0
    );
    const { qualified: qualPitchers, isFallback } = resolveQualifiedPitchers(
      withIp,
      { minPoolSize: 3 }
    );

    let bestPitcher: PitchingStats | undefined;
    if (qualPitchers.length > 0 && !isFallback) {
      bestPitcher = [...qualPitchers]
        .filter((p) => sanitizeNumeric(p.era) !== null)
        .sort((a, b) => {
          const eraDiff =
            (sanitizeNumeric(a.era) ?? 99) - (sanitizeNumeric(b.era) ?? 99);
          if (Math.abs(eraDiff) > 1e-6) return eraDiff;
          return (
            (sanitizeNumeric(a.whip) ?? 99) - (sanitizeNumeric(b.whip) ?? 99)
          );
        })[0];
    } else if (withIp.length > 0) {
      // Temporada temprana: prioriza brazos con mayor carga de innings y mejor WHIP
      bestPitcher = [...withIp].sort((a, b) => {
        const ipDiff =
          (sanitizeNumeric(b.inningsPitched) ?? 0) -
          (sanitizeNumeric(a.inningsPitched) ?? 0);
        if (Math.abs(ipDiff) > 0.05) return ipDiff;
        return (
          (sanitizeNumeric(a.era) ?? 99) - (sanitizeNumeric(b.era) ?? 99)
        );
      })[0];
    }

    if (bestPitcher) {
      const whipNum = sanitizeNumeric(bestPitcher.whip);
      items.push({
        id: `era-${bestPitcher.playerId}`,
        playerId: bestPitcher.playerId,
        playerName: bestPitcher.playerName,
        roleLabel: "Mejor ERA",
        valueDisplay: formatEra(sanitizeNumeric(bestPitcher.era)),
        subDisplay:
          whipNum !== null
            ? `${whipNum.toFixed(2)} WHIP · ${bestPitcher.inningsDisplay} IP`
            : `${bestPitcher.inningsDisplay} IP`,
        type: "pitcher",
      });
    }
  }

  return items;
}

export function LeonesFeaturedStrip({
  battingStats,
  pitchingStats,
  variant = "rail",
}: LeonesFeaturedStripProps) {
  const items = buildLeonesFeaturedItems(battingStats, pitchingStats);

  return (
    <section
      aria-label="Destacados de Leones"
      className="rounded-xl bg-[#11192E] border border-white/[0.07] overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#F4F7FC] tracking-tight">
          Destacados de Leones
        </h2>
        <Link
          href="/individuales"
          className="inline-flex items-center gap-0.5 text-xs font-medium text-[#FDB827] hover:text-[#E5A31A] transition-colors shrink-0"
        >
          <span>Ver todos</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="px-4 py-6 text-center text-[13px] text-[#9BAAD0]">
          Sin líderes registrados para esta temporada.
        </div>
      ) : variant === "mobile" ? (
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar p-3">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/jugadores?player=${item.playerId}&type=${item.type}`}
              className="flex-none w-[210px] p-3 rounded-lg bg-[#0B1224] border border-white/[0.06] hover:border-[#FDB827]/40 transition-colors flex items-center gap-3"
            >
              <PlayerCirclePhoto
                playerId={item.playerId}
                playerName={item.playerName}
                size={40}
              />
              <div className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium text-[#FDB827]">
                  {item.roleLabel}
                </span>
                <span className="block text-[13px] font-semibold text-[#F4F7FC] truncate">
                  {item.playerName}
                </span>
                <div className="mt-0.5 flex items-baseline gap-1.5 tabular-data">
                  <span className="text-sm font-semibold text-[#F4F7FC]">
                    {item.valueDisplay}
                  </span>
                  {item.subDisplay && (
                    <span className="text-[11px] text-[#7F91BD] truncate">
                      {item.subDisplay}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06]">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/jugadores?player=${item.playerId}&type=${item.type}`}
              className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#17223B]/70 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <PlayerCirclePhoto
                  playerId={item.playerId}
                  playerName={item.playerName}
                  size={40}
                />
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-[#FDB827]">
                    {item.roleLabel}
                  </span>
                  <span className="block text-[13px] font-semibold text-[#F4F7FC] group-hover:text-[#FDB827] transition-colors truncate">
                    {item.playerName}
                  </span>
                  {item.subDisplay && (
                    <span className="block text-[11px] text-[#7F91BD] tabular-data truncate">
                      {item.subDisplay}
                    </span>
                  )}
                </div>
              </div>

              <span className="text-base font-semibold text-[#F4F7FC] tabular-data shrink-0">
                {item.valueDisplay}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function HomeContextRail({
  battingStats,
  pitchingStats,
  standings,
}: HomeContextRailProps) {
  return (
    <div className="space-y-5">
      {/* Bloque 1: Destacados de Leones */}
      <LeonesFeaturedStrip
        battingStats={battingStats}
        pitchingStats={pitchingStats}
        variant="rail"
      />

      {/* Bloque 2: Posiciones compactas con líneas de corte */}
      <section
        aria-label="Posiciones compactas LVBP"
        className="rounded-xl bg-[#11192E] border border-white/[0.07] overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#F4F7FC] tracking-tight">
            Posiciones
          </h2>
          <Link
            href="/standings"
            className="inline-flex items-center gap-0.5 text-xs font-medium text-[#FDB827] hover:text-[#E5A31A] transition-colors shrink-0"
          >
            <span>Ver tabla</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {standings.length === 0 ? (
          <div className="px-4 py-6 text-center text-[13px] text-[#9BAAD0]">
            Sin tabla disponible.
          </div>
        ) : (
          <>
            <div className="px-4 py-2 bg-[#0B1224] border-b border-white/[0.06] grid grid-cols-[1fr_56px_42px] text-[11px] font-medium text-[#7F91BD]">
              <span>Equipo</span>
              <span className="text-right">G-P</span>
              <span className="text-right">DIF</span>
            </div>

            <div>
              {standings.map((team, idx) => {
                const isCaracas = isLeonesRow(team.teamId, team.abbreviation);
                const isTop4Cut = idx === 3 && standings.length > 4;
                const isWildcardCut = idx === 5 && standings.length > 6;

                return (
                  <div
                    key={team.teamId}
                    className={`px-4 py-2.5 grid grid-cols-[1fr_56px_42px] items-center gap-2 text-[13px] tabular-data transition-colors hover:bg-[#17223B]/60 ${
                      isCaracas
                        ? "bg-[#15213F] border-l-[3px] border-l-[#FDB827]"
                        : ""
                    } ${
                      isTop4Cut
                        ? "border-b-2 border-b-[#FDB827]/70"
                        : isWildcardCut
                        ? "border-b border-dashed border-b-white/[0.22]"
                        : idx < standings.length - 1
                        ? "border-b border-white/[0.05]"
                        : ""
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-4 text-[11px] font-semibold shrink-0 ${
                          idx < 4 ? "text-[#FDB827]" : "text-[#7F91BD]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="w-5 h-5 relative shrink-0">
                        <Image
                          src={team.logoUrl}
                          alt={team.teamName}
                          width={20}
                          height={20}
                          className="object-contain"
                        />
                      </div>
                      <span
                        className={`truncate font-medium ${
                          isCaracas
                            ? "text-[#FDB827] font-semibold"
                            : "text-[#F4F7FC]"
                        }`}
                      >
                        {team.abbreviation || team.teamName}
                      </span>
                    </div>

                    <span className="text-right font-semibold text-[#F4F7FC]">
                      {team.wins}-{team.losses}
                    </span>

                    <span className="text-right text-xs text-[#9BAAD0]">
                      {team.gamesBack}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="px-4 py-2 bg-[#0B1224] border-t border-white/[0.06] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#7F91BD]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 border-t-2 border-[#FDB827]/70"
                  aria-hidden="true"
                />
                <span>Round Robin (1–4)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 border-t border-dashed border-white/[0.35]"
                  aria-hidden="true"
                />
                <span>Comodín (5–6)</span>
              </span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
