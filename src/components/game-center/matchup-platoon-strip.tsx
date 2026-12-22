"use client";

import React, { useEffect, useState } from "react";
import { GameCenterPlayerMatchup } from "@/types/game-center";
import {
  PitcherSplitRow,
  PlayerSplitRow,
  PlayerSplitsProfile,
} from "@/types/player-splits";
import { Info } from "lucide-react";

export type NormalizedSide = "Z" | "D" | "A";
export type BatterPlatoonBadge = "vs LHP" | "vs RHP";
export type PitcherPlatoonBadge = "vs LHB" | "vs RHB";

export const PLATOON_MIN_SAMPLE = 20;

export function normalizeMatchupSide(raw?: string | null): NormalizedSide | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  if (code === "L" || code === "Z") return "Z";
  if (code === "R" || code === "D") return "D";
  if (code === "S" || code === "A") return "A";
  return null;
}

export function selectPlatoonBadges(
  batterRawSide?: string | null,
  pitcherRawSide?: string | null
): {
  batterBadges: BatterPlatoonBadge[];
  pitcherBadges: PitcherPlatoonBadge[];
} {
  const bSide = normalizeMatchupSide(batterRawSide);
  const pSide = normalizeMatchupSide(pitcherRawSide);

  let batterBadges: BatterPlatoonBadge[];
  if (bSide === "A" || pSide === "A") {
    batterBadges = ["vs LHP", "vs RHP"];
  } else if (pSide === "Z") {
    batterBadges = ["vs LHP"];
  } else if (pSide === "D") {
    batterBadges = ["vs RHP"];
  } else {
    batterBadges = ["vs LHP", "vs RHP"];
  }

  let pitcherBadges: PitcherPlatoonBadge[];
  if (bSide === "A") {
    pitcherBadges = ["vs LHB", "vs RHB"];
  } else if (bSide === "Z") {
    pitcherBadges = ["vs LHB"];
  } else if (bSide === "D") {
    pitcherBadges = ["vs RHB"];
  } else {
    pitcherBadges = ["vs LHB", "vs RHB"];
  }

  return { batterBadges, pitcherBadges };
}

export function formatPlatoonSeasonTooltip(season: number): string {
  return `Splits PBP/BIS LVBP · Temporada ${season} (${season}–${season + 1})`;
}

export function findBatterPlatoonRow(
  rows: PlayerSplitRow[] | undefined,
  badge: BatterPlatoonBadge
): PlayerSplitRow | null {
  if (!rows || rows.length === 0) return null;
  const exact = rows.find((r) => r.badge === badge);
  if (exact) return exact;
  const needle = badge === "vs LHP" ? "zurdo" : "derecho";
  return rows.find((r) => r.splitName.toLowerCase().includes(needle)) ?? null;
}

export function findPitcherPlatoonRow(
  rows: PitcherSplitRow[] | undefined,
  badge: PitcherPlatoonBadge
): PitcherSplitRow | null {
  if (!rows || rows.length === 0) return null;
  const exact = rows.find((r) => r.badge === badge);
  if (exact) return exact;
  const needle = badge === "vs LHB" ? "zurdo" : "derecho";
  return rows.find((r) => r.splitName.toLowerCase().includes(needle)) ?? null;
}

interface FetchEntry {
  key: string;
  profile: PlayerSplitsProfile | null;
  error: boolean;
}

interface MatchupPlatoonStripProps {
  batter: GameCenterPlayerMatchup | null;
  pitcher: GameCenterPlayerMatchup | null;
  season?: number;
}

function usePlayerSplits(
  playerId: number | undefined,
  type: "batter" | "pitcher",
  season?: number
): { loading: boolean; profile: PlayerSplitsProfile | null; error: boolean } {
  const validId = playerId && playerId > 0 ? playerId : null;
  const requestKey = validId ? `${validId}-${type}-${season ?? "active"}` : "";

  const [entry, setEntry] = useState<FetchEntry>({
    key: "",
    profile: null,
    error: false,
  });

  useEffect(() => {
    if (!validId || !requestKey) return;

    let isMounted = true;
    const controller = new AbortController();
    const params = new URLSearchParams({
      player_id: String(validId),
      type,
    });
    if (season && season > 0) {
      params.set("season", String(season));
    }

    fetch(`/api/stats/player-splits?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!isMounted) return;
        if (json?.success && json.profile) {
          setEntry({ key: requestKey, profile: json.profile, error: false });
        } else {
          setEntry({ key: requestKey, profile: null, error: true });
        }
      })
      .catch((err) => {
        if (!isMounted || (err instanceof Error && err.name === "AbortError")) return;
        setEntry({ key: requestKey, profile: null, error: true });
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [validId, type, season, requestKey]);

  if (!validId) {
    return { loading: false, profile: null, error: false };
  }
  const loading = entry.key !== requestKey;
  return {
    loading,
    profile: loading ? null : entry.profile,
    error: loading ? false : entry.error,
  };
}

export function MatchupPlatoonStrip({
  batter,
  pitcher,
  season,
}: MatchupPlatoonStripProps) {
  const batterState = usePlayerSplits(batter?.id, "batter", season);
  const pitcherState = usePlayerSplits(pitcher?.id, "pitcher", season);

  if (!batter && !pitcher) return null;

  const { batterBadges, pitcherBadges } = selectPlatoonBadges(
    batter?.side,
    pitcher?.side
  );
  const tooltipSeason =
    season ??
    batterState.profile?.season ??
    pitcherState.profile?.season ??
    null;
  const tooltipText = tooltipSeason
    ? formatPlatoonSeasonTooltip(tooltipSeason)
    : "Splits PBP/BIS LVBP";

  return (
    <div className="mt-4 pt-3.5 border-t border-[#1E2B4D]">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
          Duelo de platoon
        </span>
        <span
          className="inline-flex items-center gap-1 text-[11px] text-slate-400"
          title={tooltipText}
        >
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{tooltipText}</span>
          <span className="sm:hidden">
            {tooltipSeason ? `Temp. ${tooltipSeason}–${String(tooltipSeason + 1).slice(-2)}` : "PBP/BIS"}
          </span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        {/* Bateador */}
        <div className="space-y-1.5">
          <div className="text-[11px] text-slate-400 font-medium truncate">
            {batter?.name || "Bateador"}
          </div>
          {batterState.loading ? (
            <div className="h-7 rounded bg-[#131E3D]/70 animate-pulse" />
          ) : batterState.error ? (
            <p className="text-xs text-rose-300">No se pudo cargar el split</p>
          ) : (
            batterBadges.map((badge) => {
              const row = findBatterPlatoonRow(
                batterState.profile?.platoonSplits,
                badge
              );
              if (!row) {
                return (
                  <p key={badge} className="text-xs text-slate-400">
                    {badge}: Sin split de platoon disponible
                  </p>
                );
              }
              const shortSample = row.pa < PLATOON_MIN_SAMPLE;
              return (
                <div
                  key={badge}
                  className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5 border-b border-[#1E2B4D]/60 last:border-b-0 text-xs font-mono ${
                    shortSample ? "opacity-65" : ""
                  }`}
                >
                  <span className="text-[#FDB827] font-semibold">{badge}</span>
                  <span className="text-slate-100">
                    {row.avg} AVG · {row.ops} OPS · {row.pa} PA
                  </span>
                  {shortSample && (
                    <span className="text-[11px] font-sans text-amber-300">
                      Muestra corta
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Lanzador */}
        <div className="space-y-1.5 pt-2 border-t border-[#1E2B4D]/60 md:pt-0 md:border-t-0 md:border-l md:pl-4">
          <div className="text-[11px] text-slate-400 font-medium truncate">
            {pitcher?.name || "Lanzador"}
          </div>
          {pitcherState.loading ? (
            <div className="h-7 rounded bg-[#131E3D]/70 animate-pulse" />
          ) : pitcherState.error ? (
            <p className="text-xs text-rose-300">No se pudo cargar el split</p>
          ) : (
            pitcherBadges.map((badge) => {
              const row = findPitcherPlatoonRow(
                pitcherState.profile?.pitcherPlatoonSplits,
                badge
              );
              if (!row) {
                return (
                  <p key={badge} className="text-xs text-slate-400">
                    {badge}: Sin split de platoon disponible
                  </p>
                );
              }
              const bf = row.bf ?? 0;
              const shortSample = bf < PLATOON_MIN_SAMPLE;
              const eraText =
                row.eraAvailable !== false && row.ip > 0 ? row.era : "—";
              return (
                <div
                  key={badge}
                  className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5 border-b border-[#1E2B4D]/60 last:border-b-0 text-xs font-mono ${
                    shortSample ? "opacity-65" : ""
                  }`}
                >
                  <span className="text-sky-300 font-semibold">{badge}</span>
                  <span className="text-slate-100">
                    {eraText} ERA · {row.baa} BAA · {row.ipDisplay} IP
                  </span>
                  {shortSample && (
                    <span className="text-[11px] font-sans text-amber-300">
                      Muestra corta
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
