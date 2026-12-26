"use client";

import React, { useState } from "react";
import { History, Activity } from "lucide-react";
import { PlayerSplitsView } from "@/components/stats/splits/player-splits-view";
import { HistoricalPlayersView } from "@/components/stats/historical-players-view";

interface JugadoresHubProps {
  initialPlayerId?: number;
  initialType?: "batter" | "pitcher";
  season: number;
  initialMode?: "modern" | "historical";
  initialHistoricalId?: string;
}

export function JugadoresHub({
  initialPlayerId,
  initialType = "batter",
  season,
  initialMode = "modern",
  initialHistoricalId,
}: JugadoresHubProps) {
  const [mode, setMode] = useState<"modern" | "historical">(initialMode);

  return (
    <div className="space-y-5">
      {/* Selector de Alcance */}
      <div
        role="tablist"
        aria-label="Modo de consulta de jugadores"
        className="flex flex-wrap items-center gap-2 border-b border-[#1D2B4E] pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "modern"}
          onClick={() => setMode("modern")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer border ${
            mode === "modern"
              ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
              : "bg-[#0D152B] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC] hover:border-[#FDB827]/40"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Temporada Activa y Percentiles (2025–2026)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "historical"}
          onClick={() => setMode("historical")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer border ${
            mode === "historical"
              ? "bg-[#FDB827] text-[#070B19] border-[#FDB827]"
              : "bg-[#0D152B] text-[#9BAAD0] border-[#1D2B4E] hover:text-[#F4F7FC] hover:border-[#FDB827]/40"
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Archivo Histórico LVBP (1946–2026)</span>
        </button>
      </div>

      {mode === "modern" ? (
        <PlayerSplitsView
          initialPlayerId={initialPlayerId}
          initialType={initialType}
          season={season}
          syncUrl={true}
        />
      ) : (
        <HistoricalPlayersView initialPlayerId={initialHistoricalId} />
      )}
    </div>
  );
}
