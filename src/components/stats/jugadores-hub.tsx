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
    <div className="space-y-3.5">
      {/* Control segmentado compacto de alcance */}
      <div
        role="tablist"
        aria-label="Modo de consulta de jugadores"
        className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-[#11192E] border border-white/[0.07]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "modern"}
          onClick={() => setMode("modern")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            mode === "modern"
              ? "bg-[#FDB827] text-[#080D1A]"
              : "text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#17223B]"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Temporada Activa</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "historical"}
          onClick={() => setMode("historical")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            mode === "historical"
              ? "bg-[#FDB827] text-[#080D1A]"
              : "text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#17223B]"
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Archivo Histórico (1946–2026)</span>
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
