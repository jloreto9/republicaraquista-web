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
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1E2B4D] pb-3">
        <button
          type="button"
          onClick={() => setMode("modern")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            mode === "modern"
              ? "bg-[#FDB827] text-[#070B19]"
              : "bg-[#0D152B] text-slate-300 border border-[#1E2B4D] hover:border-[#FDB827]/40"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Temporada Activa y Splits (2025–2026)
        </button>

        <button
          type="button"
          onClick={() => setMode("historical")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            mode === "historical"
              ? "bg-[#FDB827] text-[#070B19]"
              : "bg-[#0D152B] text-slate-300 border border-[#1E2B4D] hover:border-[#FDB827]/40"
          }`}
        >
          <History className="w-3.5 h-3.5" />
          Jugadores Históricos (1946–2026)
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
