"use client";

import { useState, useMemo } from "react";
import { GameCenterPlay } from "@/types/game-center";
import { Activity, Flame, ShieldAlert, Sparkles } from "lucide-react";

interface PlayByPlayFeedProps {
  plays: GameCenterPlay[];
}

export function PlayByPlayFeed({ plays }: PlayByPlayFeedProps) {
  const [filter, setFilter] = useState<"all" | "hits" | "scoring" | "outs">("all");

  const filteredPlays = useMemo(() => {
    if (filter === "hits") {
      return plays.filter(
        (p) =>
          p.isHit ||
          p.event.includes("Jonrón") ||
          p.event.includes("Doble") ||
          p.event.includes("Triple")
      );
    }
    if (filter === "scoring") {
      return plays.filter((p) => p.isScoringPlay || p.event.includes("Jonrón"));
    }
    if (filter === "outs") {
      return plays.filter((p) => p.isOut || p.event.includes("Ponche"));
    }
    return plays;
  }, [plays, filter]);

  return (
    <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E]">
      {/* Cabecera y Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-[#1D2B4E] gap-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
            Jugada a jugada
          </h3>
          <span className="text-xs text-[#7F91BD] tabular-data">
            ({filteredPlays.length} eventos)
          </span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-2.5 py-1 rounded border transition-colors cursor-pointer ${
              filter === "all"
                ? "bg-[#FDB827] text-[#070B19] font-bold border-[#FDB827]"
                : "bg-[#070B19] text-[#9BAAD0] border-[#1D2B4E] hover:bg-[#121D3A] hover:text-[#F4F7FC]"
            }`}
          >
            Todas
          </button>
          <button
            type="button"
            onClick={() => setFilter("hits")}
            className={`px-2.5 py-1 rounded border transition-colors flex items-center gap-1 cursor-pointer ${
              filter === "hits"
                ? "bg-[#34D399] text-[#070B19] font-bold border-[#34D399]"
                : "bg-[#070B19] text-[#34D399] border-[#1D2B4E] hover:bg-[#121D3A]"
            }`}
          >
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>Hits / HR</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter("scoring")}
            className={`px-2.5 py-1 rounded border transition-colors flex items-center gap-1 cursor-pointer ${
              filter === "scoring"
                ? "bg-[#FDB827] text-[#070B19] font-bold border-[#FDB827]"
                : "bg-[#070B19] text-[#FDB827] border-[#1D2B4E] hover:bg-[#121D3A]"
            }`}
          >
            <Flame className="w-3 h-3" aria-hidden="true" />
            <span>Carreras</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter("outs")}
            className={`px-2.5 py-1 rounded border transition-colors flex items-center gap-1 cursor-pointer ${
              filter === "outs"
                ? "bg-[#F87171] text-[#070B19] font-bold border-[#F87171]"
                : "bg-[#070B19] text-[#F87171] border-[#1D2B4E] hover:bg-[#121D3A]"
            }`}
          >
            <ShieldAlert className="w-3 h-3" aria-hidden="true" />
            <span>Ponches / Outs</span>
          </button>
        </div>
      </div>

      {/* Lista de Jugadas */}
      {filteredPlays.length === 0 ? (
        <div className="py-12 text-center text-[#9BAAD0] text-[13px]">
          No hay jugadas registradas bajo este filtro.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
          {filteredPlays.map((play) => {
            const isGold = play.badgeColor === "gold";
            const isEmerald = play.badgeColor === "emerald";
            const isCrimson = play.badgeColor === "crimson";
            const isBlue = play.badgeColor === "blue";

            return (
              <div
                key={play.id}
                className={`p-3 rounded-md border transition-colors text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  play.isScoringPlay
                    ? "bg-[#101C38] border-[#1D2B4E] border-l-[3px] border-l-[#FDB827]"
                    : "bg-[#070B19] border-[#1D2B4E] hover:bg-[#121D3A]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center justify-center shrink-0 w-12 pt-0.5 tabular-data">
                    <span className="text-xs font-bold text-[#9BAAD0]">
                      {play.half === "Alta" ? "▲" : "▼"} {play.inning}
                      {play.inning === 1
                        ? "ra"
                        : play.inning === 2
                        ? "da"
                        : play.inning === 3
                        ? "ra"
                        : "ta"}
                    </span>
                    <span className="text-[11px] text-[#7F91BD]">
                      {play.outs} out{play.outs === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="overflow-hidden">
                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                          isGold
                            ? "bg-[#FDB827]/15 text-[#FDB827] border-[#FDB827]/40"
                            : isEmerald
                            ? "bg-emerald-500/15 text-[#34D399] border-emerald-500/35"
                            : isCrimson
                            ? "bg-rose-500/15 text-[#F87171] border-rose-500/35"
                            : isBlue
                            ? "bg-[#2B6CB0]/20 text-[#5A98D4] border-[#5A98D4]/40"
                            : "bg-[#121D3A] text-[#9BAAD0] border-[#1D2B4E]"
                        }`}
                      >
                        {play.event}
                      </span>
                      {play.isCaracasBatting && (
                        <span className="text-[11px] font-bold text-[#FDB827] bg-[#121D3A] px-1.5 py-0.2 rounded border border-[#2A3D6B]">
                          Leones
                        </span>
                      )}
                    </div>
                    <p className="text-[#F4F7FC] text-[13px] leading-relaxed">
                      {play.description}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 self-end sm:self-center font-bold tabular-data text-[#9BAAD0] text-xs bg-[#0D152B] px-2 py-1 rounded border border-[#1D2B4E]">
                  {play.score}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
