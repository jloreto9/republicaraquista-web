"use client";

import { useId } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Compass,
  History,
  Search,
  Swords,
} from "lucide-react";
import { BattingStats, PitchingStats } from "@/types/sports";
import { useSeason } from "@/context/season-context";
import {
  formatSeason,
  getMlbFallbackHeadshotUrl,
  getPlayerHeadshotUrl,
  HISTORICAL_SEASONS,
} from "@/lib/constants";
import {
  resolveQualifiedBatters,
  resolveQualifiedPitchers,
} from "@/lib/percentiles-engine";

interface StatsHubHeroProps {
  season: number;
  battingStats: BattingStats[];
  pitchingStats: PitchingStats[];
  teamGamesMap?: Record<number, number>;
  maxGames?: number;
}

const QUICK_ACCESS_LINKS = [
  { href: "/matchup", label: "Duelo H2H", icon: Swords },
  { href: "/spray-charts", label: "Spray/Zonas", icon: Compass },
  { href: "/bullpen", label: "Bullpen", icon: Activity },
  { href: "/colectivas", label: "Colectivas", icon: BarChart3 },
] as const;

function formatRate3(val?: number): string {
  if (typeof val !== "number" || !Number.isFinite(val)) return "--";
  const fixed = val.toFixed(3);
  return val >= 0 && val < 1 ? fixed.replace(/^0(?=\.)/, "") : fixed;
}

function openGlobalSearch(initialQuery?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("open-player-search", {
      detail: { initialQuery: initialQuery ?? "" },
    })
  );
}

function CompactLeaderCard({
  playerId,
  playerName,
  teamId,
  teamAbbr,
  teamLogo,
  metricLabel,
  metricValue,
  type,
  season,
  rank,
}: {
  playerId: number;
  playerName: string;
  teamId: number;
  teamAbbr: string;
  teamLogo: string;
  metricLabel: string;
  metricValue: string;
  type: "batter" | "pitcher";
  season: number;
  rank: number;
}) {
  const isCaracas = teamId === 695;
  return (
    <Link
      href={`/jugadores?player=${playerId}&type=${type}&season=${season}`}
      className={`group flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-colors min-w-0 ${
        isCaracas
          ? "bg-[#15213F] border-[#FDB827]/35 hover:border-[#FDB827]/70"
          : "bg-[#0B1224] border-white/[0.06] hover:border-white/[0.16]"
      }`}
    >
      <div className="relative shrink-0">
        <div
          className={`w-9 h-9 rounded-full overflow-hidden bg-[#080D1A] border ${
            isCaracas ? "border-[#FDB827]/70" : "border-white/[0.12]"
          }`}
        >
          <Image
            src={getPlayerHeadshotUrl(playerId)}
            alt={playerName}
            width={36}
            height={36}
            className="w-full h-full object-cover object-top"
            unoptimized
            onError={(e) => {
              const target = e.currentTarget;
              const fallback = getMlbFallbackHeadshotUrl(playerId);
              if (target.src !== fallback && !target.src.includes("mlbstatic.com")) {
                target.src = fallback;
              } else if (teamLogo && target.src !== teamLogo) {
                target.src = teamLogo;
              }
            }}
          />
        </div>
        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#080D1A] border border-white/[0.12] flex items-center justify-center text-[11px] font-bold text-[#FDB827] tabular-nums leading-none">
          {rank}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-[#F4F7FC] truncate group-hover:text-[#FDB827] transition-colors">
          {playerName}
        </div>
        <div className="flex items-center gap-1 text-[11px] text-[#9BAAD0]">
          <span className="font-medium">{teamAbbr}</span>
          <span className="text-[#7F91BD]">·</span>
          <span>{metricLabel}</span>
        </div>
      </div>

      <span className="text-sm font-bold text-[#FDB827] tabular-nums shrink-0">
        {metricValue}
      </span>
    </Link>
  );
}

export function StatsHubHero({
  season,
  battingStats,
  pitchingStats,
  teamGamesMap,
  maxGames,
}: StatsHubHeroProps) {
  const seasonLabel = formatSeason(season);
  const mobileSeasonSelectId = useId();
  const { setSeason } = useSeason();

  const { qualified: qualifiedBatters } = resolveQualifiedBatters(battingStats, {
    teamGamesMap,
    maxGames,
    minPoolSize: 2,
  });
  const topBatters = [...qualifiedBatters]
    .filter((b) => typeof b.ops === "number" && Number.isFinite(b.ops))
    .sort((a, b) => (b.ops ?? 0) - (a.ops ?? 0))
    .slice(0, 2);

  const { qualified: qualifiedPitchers } = resolveQualifiedPitchers(pitchingStats, {
    teamGamesMap,
    maxGames,
    minPoolSize: 2,
  });
  const topPitchers = [...qualifiedPitchers]
    .filter((p) => typeof p.era === "number" && Number.isFinite(p.era))
    .sort((a, b) => (a.era ?? 99) - (b.era ?? 99) || (a.whip ?? 99) - (b.whip ?? 99))
    .slice(0, 2);

  return (
    <section
      aria-label="Cabecera del hub de estadísticas"
      className="rounded-xl bg-[#11192E] border border-white/[0.07] p-3.5 sm:p-4 space-y-3"
    >
      {/* Fila 1: Switch Temporada | Historia LVBP + Buscador en una sola línea desktop */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex flex-wrap items-center justify-between md:justify-start gap-2 shrink-0">
          <div
            role="group"
            aria-label="Alcance de estadísticas"
            className="inline-flex items-center p-1 rounded-xl bg-[#080D1A] border border-white/[0.07] shrink-0"
          >
            <span
              aria-current="page"
              className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#FDB827] text-[#080D1A] text-xs font-bold whitespace-nowrap"
            >
              Temporada {seasonLabel}
            </span>
            <Link
              href="/jugadores?mode=historical"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#17223B] transition-colors whitespace-nowrap"
            >
              <History className="w-3.5 h-3.5 shrink-0" />
              <span>Historia LVBP</span>
            </Link>
          </div>

          <div className="lg:hidden shrink-0">
            <label htmlFor={mobileSeasonSelectId} className="sr-only">
              Seleccionar temporada histórica LVBP
            </label>
            <select
              id={mobileSeasonSelectId}
              value={HISTORICAL_SEASONS.includes(season) ? season : 2026}
              onChange={(e) => setSeason(Number(e.target.value))}
              aria-label="Seleccionar temporada histórica LVBP"
              className="season-select !min-w-[7.25rem] !py-1.5 !px-2.5 !text-xs"
            >
              {HISTORICAL_SEASONS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr === 2026 ? "2026-27" : formatSeason(yr)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openGlobalSearch("")}
          className="flex-1 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#080D1A] border border-white/[0.1] hover:border-[#FDB827]/60 text-left transition-colors cursor-pointer group min-w-0"
        >
          <Search className="w-4 h-4 text-[#FDB827] shrink-0" />
          <span className="flex-1 text-sm text-[#9BAAD0] group-hover:text-[#F4F7FC] truncate transition-colors">
            Buscar pelotero o equipo...
          </span>
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-[#11192E] border border-white/[0.08] text-xs text-[#9BAAD0]">
            /
          </kbd>
        </button>
      </div>

      {/* Fila 2: 4 accesos rápidos compactos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {QUICK_ACCESS_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-xl bg-[#0B1224] border border-white/[0.06] hover:border-[#FDB827]/45 hover:bg-[#17223B] text-xs font-semibold text-[#F4F7FC] transition-colors"
            >
              <Icon className="w-3.5 h-3.5 text-[#FDB827] shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Fila 3: Tira compacta de 4 líderes destacados (Top 2 OPS + Top 2 ERA) */}
      {(topBatters.length > 0 || topPitchers.length > 0) && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {topBatters.map((b, i) => (
            <CompactLeaderCard
              key={`bat-${b.playerId}-${b.teamId}`}
              playerId={b.playerId}
              playerName={b.playerName}
              teamId={b.teamId}
              teamAbbr={b.teamAbbr}
              teamLogo={b.teamLogo}
              metricLabel="OPS"
              metricValue={formatRate3(b.ops)}
              type="batter"
              season={season}
              rank={i + 1}
            />
          ))}
          {topPitchers.map((p, i) => (
            <CompactLeaderCard
              key={`pit-${p.playerId}-${p.teamId}`}
              playerId={p.playerId}
              playerName={p.playerName}
              teamId={p.teamId}
              teamAbbr={p.teamAbbr}
              teamLogo={p.teamLogo}
              metricLabel="ERA"
              metricValue={p.era.toFixed(2)}
              type="pitcher"
              season={season}
              rank={i + 1}
            />
          ))}
        </div>
      )}
    </section>
  );
}
