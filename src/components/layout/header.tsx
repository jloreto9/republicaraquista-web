"use client";

import React, { useId } from "react";
import { usePathname } from "next/navigation";
import { useSeason } from "@/context/season-context";
import {
  ACTIVE_SEASON,
  formatSeason,
  supportsHistoricalSeasons,
} from "@/lib/constants";

interface HeaderProps {
  title: string;
  subtitle?: string;
  season?: number;
}

export function Header({
  title,
  subtitle = "Estadísticas y seguimiento en vivo · LVBP",
}: HeaderProps) {
  const pathname = usePathname();
  const selectId = useId();
  const { season, setSeason, availableSeasons, historicalSeasons } = useSeason();
  const showHistorical = supportsHistoricalSeasons(pathname);
  const seasonOptions = showHistorical ? historicalSeasons : availableSeasons;
  const displaySeason = seasonOptions.includes(season) ? season : ACTIVE_SEASON;

  return (
    <header className="w-full border-b border-white/[0.07] bg-[#080D1A]">
      <div className="max-w-[1440px] mx-auto px-4 xl:px-6 py-4 flex items-start sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink-primary)] leading-snug">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)] max-w-[75ch] leading-snug">
              {subtitle}
            </p>
          )}
        </div>

        <div className="lg:hidden shrink-0">
          <label htmlFor={selectId} className="sr-only">
            Seleccionar temporada LVBP
          </label>
          <select
            id={selectId}
            value={displaySeason}
            onChange={(e) => setSeason(Number(e.target.value))}
            aria-label="Seleccionar temporada LVBP"
            className="season-select !min-w-[7.5rem] !py-1.5 !px-2.5 !text-xs"
          >
            {seasonOptions.map((yr) => (
              <option key={yr} value={yr}>
                {yr === 2026 ? "2026-27" : formatSeason(yr)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
