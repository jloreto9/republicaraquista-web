"use client";

import { useState, type ChangeEvent } from "react";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";

export function HomePlayerSearchBar() {
  const [draft, setDraft] = useState("");

  const dispatchSearch = (initialQuery = "") => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("open-player-search", {
        detail: { initialQuery },
      })
    );
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setDraft("");
    dispatchSearch(value);
  };

  return (
    <section
      aria-label="Buscador rápido de jugadores"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
    >
      <div
        onClick={() => dispatchSearch("")}
        className="flex-1 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#11192E] border border-white/[0.08] hover:border-[#FDB827]/50 focus-within:border-[#FDB827]/70 transition-colors cursor-text"
      >
        <Search
          className="w-4 h-4 text-[#FDB827] shrink-0"
          aria-hidden="true"
        />
        <input
          type="text"
          inputMode="search"
          value={draft}
          onChange={handleChange}
          aria-label="Buscar jugador en RepubliCaraquistApp"
          placeholder="Buscar jugador (Leal, Bericoto, históricos...)"
          className="w-full bg-transparent text-[13px] sm:text-sm text-[#F4F7FC] placeholder:text-[#7F91BD] focus:outline-none"
        />
        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#0B1224] border border-white/[0.07] text-[11px] font-medium text-[#9BAAD0] shrink-0">
          /
        </kbd>
      </div>

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] shrink-0">
        <Link
          href="/individuales"
          className="inline-flex items-center gap-1 font-medium text-[#9BAAD0] hover:text-[#FDB827] transition-colors"
        >
          <span>Stats y Líderes</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
        <span className="text-white/[0.12]" aria-hidden="true">
          ·
        </span>
        <Link
          href="/jugadores?mode=historical"
          className="inline-flex items-center gap-1 font-medium text-[#9BAAD0] hover:text-[#FDB827] transition-colors"
        >
          <span>Historia 1946–2026</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
