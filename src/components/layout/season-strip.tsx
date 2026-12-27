"use client";

import React, { useEffect, useState, useId } from "react";
import { usePathname } from "next/navigation";
import { useSeason } from "@/context/season-context";
import {
  ACTIVE_SEASON,
  formatSeason,
  supportsHistoricalSeasons,
} from "@/lib/constants";
import type { SeasonKPIs } from "@/types/sports";

// Caché en memoria por temporada moderna para evitar parpadeos al navegar
const kpiCache = new Map<number, SeasonKPIs>();

function formatDiff(diff: number): string {
  if (diff > 0) return `+${diff}`;
  return String(diff);
}

function getStreakTone(streak: string): string {
  const upper = streak.trim().toUpperCase();
  if (upper.startsWith("G") || upper.startsWith("W")) {
    return "text-[var(--status-positive)]";
  }
  if (upper.startsWith("P") || upper.startsWith("L")) {
    return "text-[var(--status-negative)]";
  }
  return "text-[var(--ink-primary)]";
}

export function SeasonStrip() {
  const pathname = usePathname();
  const mobileSelectId = useId();
  const {
    season,
    modernSeason,
    setSeason,
    availableSeasons,
    historicalSeasons,
  } = useSeason();

  const showHistorical = supportsHistoricalSeasons(pathname);
  const seasonOptions = showHistorical ? historicalSeasons : availableSeasons;
  const displaySeason = seasonOptions.includes(season) ? season : ACTIVE_SEASON;
  const isHistoricalView = showHistorical && displaySeason <= 2024;

  const [kpiBySeason, setKpiBySeason] = useState<Record<number, SeasonKPIs>>(
    () => {
      const cached = kpiCache.get(modernSeason);
      return cached ? { [modernSeason]: cached } : {};
    }
  );

  const kpis = kpiCache.get(modernSeason) ?? kpiBySeason[modernSeason] ?? null;

  useEffect(() => {
    if (kpiCache.has(modernSeason)) return;

    let alive = true;
    const controller = new AbortController();

    fetch(`/api/kpis?season=${modernSeason}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!alive || !json?.success || !json?.data) return;
        const data = json.data as SeasonKPIs;
        kpiCache.set(modernSeason, data);
        setKpiBySeason((prev) => ({ ...prev, [modernSeason]: data }));
      })
      .catch(() => {
        // Silencioso: la franja conserva la temporada activa sin romper SSR
      });

    return () => {
      alive = false;
      controller.abort();
    };
  }, [modernSeason]);

  const hasGames = Boolean(kpis && kpis.totalGames > 0);
  const diffColor =
    kpis && kpis.caracasRunDiff > 0
      ? "text-[var(--status-positive)]"
      : kpis && kpis.caracasRunDiff < 0
      ? "text-[var(--status-negative)]"
      : "text-[var(--ink-primary)]";

  return (
    <div
      role="region"
      aria-label="Resumen de temporada de Leones del Caracas"
      className="min-h-9 bg-[var(--surface-raised)] border-b border-[var(--border-subtle)] shrink-0"
    >
      <div className="max-w-[1800px] mx-auto min-h-9 px-4 xl:px-6 py-1 flex items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-3 sm:gap-4 text-[13px] whitespace-nowrap">
          <span className="font-semibold text-[var(--accent-gold)] tabular-data">
            {isHistoricalView
              ? `Archivo LVBP ${formatSeason(displaySeason)}`
              : `LVBP ${formatSeason(displaySeason)}`}
          </span>

          <span
            className="h-3.5 w-px bg-[var(--border-subtle)] shrink-0"
            aria-hidden="true"
          />

          <span className="font-semibold text-[var(--ink-primary)]">
            Leones del Caracas
          </span>

          {hasGames && kpis ? (
            <>
              <span className="tabular-data text-[var(--ink-secondary)]">
                Récord{" "}
                <strong className="text-[var(--ink-primary)] font-semibold">
                  {kpis.caracasWins}-{kpis.caracasLosses}
                </strong>
              </span>

              <span
                className="h-3.5 w-px bg-[var(--border-subtle)] shrink-0"
                aria-hidden="true"
              />

              <span className="tabular-data text-[var(--ink-secondary)]">
                Pos{" "}
                <strong className="text-[var(--ink-primary)] font-semibold">
                  {kpis.caracasPosition}°
                </strong>
              </span>

              <span
                className="h-3.5 w-px bg-[var(--border-subtle)] shrink-0"
                aria-hidden="true"
              />

              <span className="tabular-data text-[var(--ink-secondary)]">
                Dif{" "}
                <strong className={`font-semibold ${diffColor}`}>
                  {formatDiff(kpis.caracasRunDiff)}
                </strong>
              </span>

              <span
                className="h-3.5 w-px bg-[var(--border-subtle)] shrink-0 hidden sm:inline-block"
                aria-hidden="true"
              />

              <span className="tabular-data text-[var(--ink-secondary)] hidden sm:inline">
                Racha{" "}
                <strong
                  className={`font-semibold ${getStreakTone(kpis.caracasStreak)}`}
                >
                  {kpis.caracasStreak || "-"}
                </strong>
              </span>
            </>
          ) : (
            <span className="text-[var(--ink-secondary)] tabular-data">
              {kpis
                ? `Temporada ${formatSeason(modernSeason)} · 0-0`
                : `Temporada ${formatSeason(modernSeason)}`}
            </span>
          )}
        </div>

        {/* Selector contextual de temporada visible en móvil/tablet (< lg) */}
        <div className="lg:hidden flex items-center shrink-0">
          <label htmlFor={mobileSelectId} className="sr-only">
            Seleccionar temporada LVBP
          </label>
          <select
            id={mobileSelectId}
            name="mobile-season"
            value={displaySeason}
            onChange={(e) => setSeason(Number(e.target.value))}
            aria-label="Seleccionar temporada LVBP"
            className="season-select !min-w-[7.5rem] !py-1"
          >
            {seasonOptions.map((yr) => (
              <option key={yr} value={yr}>
                {yr === 2026 ? "2026-27" : formatSeason(yr)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
