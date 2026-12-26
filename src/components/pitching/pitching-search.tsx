"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Search, Loader2, Sparkles } from "lucide-react";
import { PitcherProfile } from "@/types/pitching";
import {
  CARACAS_FEATURED_PITCHERS,
  getMlbFallbackHeadshotUrl,
} from "@/lib/pitching-constants";

interface PitchingSearchProps {
  onSelectPitcher: (pitcher: PitcherProfile) => void;
  selectedPitcherId?: number;
}

function PitcherThumb({ pitcher }: { pitcher: PitcherProfile }) {
  const fallback = pitcher.mlbPhotoUrl || getMlbFallbackHeadshotUrl(pitcher.id);
  const [src, setSrc] = useState<string>(pitcher.photoUrl || fallback);

  return (
    <div className="w-8 h-8 rounded-full overflow-hidden bg-[#070B19] border border-[#1D2B4E] shrink-0 relative">
      <Image
        src={src}
        alt={pitcher.name}
        fill
        className="object-cover"
        unoptimized
        onError={() => {
          if (src !== fallback) setSrc(fallback);
        }}
      />
    </div>
  );
}

export function PitchingSearch({ onSelectPitcher, selectedPitcherId }: PitchingSearchProps) {
  const [query, setQuery] = useState("");
  const [featuredCaracas, setFeaturedCaracas] =
    useState<PitcherProfile[]>(CARACAS_FEATURED_PITCHERS);
  const [defaultDirectory, setDefaultDirectory] =
    useState<PitcherProfile[]>(CARACAS_FEATURED_PITCHERS);
  const [results, setResults] = useState<PitcherProfile[]>(CARACAS_FEATURED_PITCHERS);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/pitching/search")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.featuredCaracas) && data.featuredCaracas.length > 0) {
          setFeaturedCaracas(data.featuredCaracas);
        }
        if (Array.isArray(data.results) && data.results.length > 0) {
          setDefaultDirectory(data.results);
          setResults((prev) =>
            prev === CARACAS_FEATURED_PITCHERS ? data.results : prev
          );
        }
      })
      .catch(() => {
        // Conservar referentes iniciales si la consulta falla
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(defaultDirectory);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/pitching/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.results || []);
          setIsOpen(true);
        }
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, defaultDirectory]);

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col items-center relative" ref={dropdownRef}>
      {/* Central Input Box */}
      <div className="w-full relative flex items-center bg-[#0D152B] border border-[#2A3D6B] rounded-md p-2 sm:p-2.5 focus-within:border-[#FDB827] transition-colors">
        <Search className="w-5 h-5 text-[#FDB827] ml-2 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Buscar lanzador LVBP o MLB por nombre, club o ID (ej: Erick Leal, Zac Kent, Magallanes, Skubal...)"
          className="w-full bg-transparent border-none text-[#F4F7FC] placeholder-[#7F91BD] text-xs sm:text-sm px-3 focus:outline-none"
        />
        {isSearching ? (
          <Loader2 className="w-4 h-4 text-[#FDB827] animate-spin mr-2 shrink-0" />
        ) : query ? (
          <button
            onClick={() => {
              setQuery("");
              setResults(defaultDirectory);
            }}
            className="text-[#9BAAD0] hover:text-[#F4F7FC] text-xs px-2 cursor-pointer"
          >
            ✕
          </button>
        ) : null}
      </div>

      {/* Quick Access Chips — Brazos activos de Leones en la temporada actual */}
      <div className="w-full flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 mt-3">
        <span className="text-[11px] text-[#9BAAD0] flex items-center gap-1 font-medium mr-1">
          <Sparkles className="w-3 h-3 text-[#FDB827]" />
          Referentes Caraquistas:
        </span>
        {featuredCaracas.map((p) => {
          const isSelected = p.id === selectedPitcherId;
          return (
            <button
              key={p.id}
              onClick={() => {
                onSelectPitcher(p);
                setIsOpen(false);
              }}
              className={`text-[11px] px-2.5 py-1 rounded-md border transition-colors flex items-center gap-1.5 cursor-pointer ${
                isSelected
                  ? "bg-[#FDB827] text-[#070B19] border-[#FDB827] font-bold"
                  : "bg-[#0D152B] text-[#9BAAD0] border-[#1D2B4E] hover:border-[#FDB827]/60 hover:text-[#F4F7FC]"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#FDB827]" />
              {p.name}
            </button>
          );
        })}
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-14 left-0 right-0 z-30 mt-2 bg-[#121D3A] border border-[#2A3D6B] rounded-md overflow-hidden max-h-80 overflow-y-auto divide-y divide-[#1D2B4E]">
          {results.map((p) => {
            const isSelected = p.id === selectedPitcherId;
            return (
              <button
                key={p.id}
                onClick={() => {
                  onSelectPitcher(p);
                  setIsOpen(false);
                }}
                className={`w-full px-4 py-2.5 flex items-center justify-between text-left transition-colors cursor-pointer ${
                  isSelected ? "bg-[#101C38]" : "hover:bg-[#0D152B]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <PitcherThumb pitcher={p} />
                  <div>
                    <div className="text-xs sm:text-sm font-semibold text-[#F4F7FC] flex items-center gap-1.5 flex-wrap">
                      <span>{p.name}</span>
                      {p.hasCaracasHistory ? (
                        <span className="text-[11px] px-1.5 py-0.2 rounded bg-[#101C38] text-[#FDB827] border border-[#FDB827]/40 font-bold">
                          CAR
                        </span>
                      ) : p.lvbpTeamAbbr ? (
                        <span className="text-[11px] px-1.5 py-0.2 rounded bg-[#0D152B] text-cyan-300 border border-cyan-400/30 font-bold">
                          {p.lvbpTeamAbbr}
                        </span>
                      ) : (
                        <span className="text-[11px] px-1.5 py-0.2 rounded bg-[#070B19] text-amber-300 border border-amber-400/30 font-bold">
                          MLB
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#9BAAD0]">
                      {p.team} • {p.position} ({p.throws}HP)
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[11px] tabular-data text-[#9BAAD0]">#{p.id}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
