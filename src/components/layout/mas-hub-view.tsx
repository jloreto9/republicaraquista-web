"use client";

import React, { useId } from "react";
import Link from "next/link";
import { Search, ChevronRight } from "lucide-react";
import { masHubSections } from "./nav-data";
import { useSeason } from "@/context/season-context";
import { ACTIVE_SEASON, formatSeason } from "@/lib/constants";

export function MasHubView() {
  const selectId = useId();
  const { season, setSeason, availableSeasons, historicalSeasons } = useSeason();
  const allSeasons = historicalSeasons.length > 0 ? historicalSeasons : availableSeasons;
  const displaySeason = allSeasons.includes(season) ? season : ACTIVE_SEASON;

  const openSearch = () => {
    window.dispatchEvent(
      new CustomEvent("open-player-search", { detail: { initialQuery: "" } })
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto w-full px-4 xl:px-6 py-5 sm:py-6 space-y-6">
      {/* Cabecera compacta + selector cómodo de temporada + buscador */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink-primary)] leading-tight">
            Más
          </h1>
          <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
            Todos los módulos, archivo histórico y herramientas de análisis de la LVBP.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex items-center justify-between sm:justify-start gap-2.5 bg-[#11192E] border border-white/[0.07] rounded-xl px-3 py-2">
            <label
              htmlFor={selectId}
              className="text-xs font-medium text-[var(--ink-secondary)] whitespace-nowrap"
            >
              Temporada
            </label>
            <select
              id={selectId}
              name="hub-season"
              value={displaySeason}
              onChange={(e) => setSeason(Number(e.target.value))}
              className="season-select !min-w-[8.75rem]"
            >
              {allSeasons.map((yr) => (
                <option key={yr} value={yr}>
                  {yr === 2026 ? "2026-27 (Activa)" : formatSeason(yr)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Barra rápida de búsqueda de jugador */}
      <button
        type="button"
        onClick={openSearch}
        aria-label="Buscar jugador activo o histórico en la LVBP"
        className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#11192E] border border-white/[0.07] hover:border-[#FDB827]/40 text-left transition-colors group"
      >
        <span className="flex items-center gap-3 min-w-0">
          <Search
            className="w-4 h-4 text-[var(--accent-gold)] shrink-0"
            aria-hidden="true"
          />
          <span className="text-sm text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)] truncate transition-colors">
            Buscar pelotero (activos o históricos)...
          </span>
        </span>
        <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-[#080D1A] border border-white/[0.08] text-xs font-semibold text-[var(--ink-muted)] shrink-0">
          /
        </kbd>
      </button>

      {/* Secciones en bloques limpios de tarjetas */}
      <div className="space-y-7">
        {masHubSections.map((section) => (
          <section
            key={section.id}
            aria-labelledby={`mas-section-${section.id}`}
            className="space-y-3"
          >
            <h2
              id={`mas-section-${section.id}`}
              className="text-sm font-semibold text-[var(--ink-secondary)]"
            >
              {section.category}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-start justify-between gap-3 p-4 rounded-xl bg-[#11192E] border border-white/[0.07] hover:border-[#FDB827]/40 hover:bg-[#17223B] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#080D1A] border border-white/[0.08] flex items-center justify-center shrink-0 text-[var(--accent-gold)]">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[var(--ink-primary)] leading-snug group-hover:text-[var(--accent-gold)] transition-colors">
                          {item.name}
                        </div>
                        {item.description && (
                          <p className="mt-0.5 text-xs text-[var(--ink-secondary)] leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <ChevronRight
                      aria-hidden="true"
                      className="w-4 h-4 mt-1 text-[var(--ink-muted)] group-hover:text-[var(--accent-gold)] shrink-0 transition-colors"
                    />
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
