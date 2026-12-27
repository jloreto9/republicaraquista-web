"use client";

import React, { useId } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Grid2x2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ACTIVE_SEASON,
  formatSeason,
  supportsHistoricalSeasons,
} from "@/lib/constants";
import { useSeason } from "@/context/season-context";
import { primaryNavLinks } from "./nav-data";
import { GlobalPlayerSearch } from "./global-player-search";
import { ShareButton } from "./share-button";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { RadioHeaderButton } from "@/components/radio/radio-header-button";

function isHrefActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopNavbar() {
  const pathname = usePathname();
  const selectId = useId();
  const { season, setSeason, availableSeasons, historicalSeasons } = useSeason();
  const showHistorical = supportsHistoricalSeasons(pathname);
  const seasonOptions = showHistorical ? historicalSeasons : availableSeasons;
  const displaySeason = seasonOptions.includes(season) ? season : ACTIVE_SEASON;
  const isMasActive = isHrefActive(pathname, "/mas");

  return (
    <header className="hidden lg:block sticky top-0 z-40 h-14 bg-[#080D1A]/95 backdrop-blur-md border-b border-white/[0.07] shrink-0">
      <div className="max-w-[1440px] mx-auto h-full px-4 xl:px-6 flex items-center justify-between gap-3">
        {/* Izquierda: Wordmark suave en Geist */}
        <div className="flex items-center gap-4 xl:gap-6 h-full min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0 rounded-md focus-visible:outline-2"
          >
            <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-white/[0.14] bg-[#11192E] p-0.5 flex items-center justify-center shrink-0">
              <Image
                src="/assets/logo.png"
                alt="República Caraquista"
                width={28}
                height={28}
                className="object-contain"
                priority
              />
            </div>
            <span className="text-[15px] font-semibold tracking-tight leading-none text-[var(--ink-primary)] whitespace-nowrap">
              República{" "}
              <span className="text-[var(--accent-gold)]">Caraquista</span>
            </span>
          </Link>

          {/* Centro: 6 enlaces directos + Más (/mas), cero dropdowns */}
          <nav
            aria-label="Navegación principal"
            className="h-full flex items-center min-w-0"
          >
            <ul className="flex items-center gap-0.5 xl:gap-1 h-full">
              {primaryNavLinks.map((item) => {
                const active = isHrefActive(pathname, item.href);
                return (
                  <li key={item.href} className="h-full flex items-center">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative h-full px-2.5 xl:px-3 inline-flex items-center text-[13px] font-medium transition-colors whitespace-nowrap",
                        active
                          ? "text-[var(--ink-primary)] font-semibold after:content-[''] after:absolute after:inset-x-2.5 after:bottom-0 after:h-[2px] after:bg-[var(--accent-gold)]"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      )}
                    >
                      {item.name}
                    </Link>
                  </li>
                );
              })}

              <li className="h-full flex items-center">
                <Link
                  href="/mas"
                  aria-current={isMasActive ? "page" : undefined}
                  className={cn(
                    "relative h-full px-2.5 xl:px-3 inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors whitespace-nowrap",
                    isMasActive
                      ? "text-[var(--ink-primary)] font-semibold after:content-[''] after:absolute after:inset-x-2.5 after:bottom-0 after:h-[2px] after:bg-[var(--accent-gold)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  )}
                >
                  <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Más</span>
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        {/* Derecha: Buscador global, selector contextual de temporada, notificaciones y compartir */}
        <div className="flex items-center gap-2 shrink-0">
          <GlobalPlayerSearch className="min-w-[150px] xl:min-w-[210px] bg-[#11192E] border-white/[0.08] rounded-lg" />

          <div className="flex items-center">
            <label htmlFor={selectId} className="sr-only">
              Seleccionar temporada LVBP
            </label>
            <select
              id={selectId}
              name="season"
              value={displaySeason}
              onChange={(e) => setSeason(Number(e.target.value))}
              aria-label="Seleccionar temporada LVBP"
              className="season-select"
            >
              {seasonOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr === 2026 ? "2026-27 (Activa)" : formatSeason(yr)}
                </option>
              ))}
            </select>
          </div>

          <RadioHeaderButton />

          <NotificationBell className="rounded-lg bg-[#11192E] border border-white/[0.08] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[#17223B] hover:border-white/[0.16]" />

          <ShareButton
            compact
            className="[&>button]:rounded-lg [&>button]:bg-[#11192E] [&>button]:border-white/[0.08] [&>button]:text-[var(--ink-secondary)] [&>button]:hover:border-white/[0.16]"
          />
        </div>
      </div>
    </header>
  );
}
