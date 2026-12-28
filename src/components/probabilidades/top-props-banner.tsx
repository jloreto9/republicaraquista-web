"use client";

import type { TopPropCategory, TopPropHighlight } from "@/types/probabilidades";
import { Target, User, Shield, Flame, ArrowDownRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface TopPropsBannerProps {
  topProps: TopPropHighlight[];
  onSelectGame?: (gameId: string) => void;
}

const CATEGORY_META: Record<
  TopPropCategory,
  { label: string; icon: typeof Target; badgeClass: string }
> = {
  juego: {
    label: "Juego",
    icon: Flame,
    badgeClass: "bg-[#FDB827]/15 text-[#FDB827] border-[#FDB827]/35",
  },
  equipo: {
    label: "Totales",
    icon: Target,
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/35",
  },
  bateador: {
    label: "Bateador",
    icon: User,
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  },
  abridor: {
    label: "Abridor",
    icon: Shield,
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  },
};

export function TopPropsBanner({ topProps, onSelectGame }: TopPropsBannerProps) {
  if (topProps.length === 0) return null;

  return (
    <section
      aria-label="Top Props del Día"
      className="rounded-md bg-[#0D152B] border border-[#1D2B4E] overflow-hidden"
    >
      <div className="px-4 py-3 bg-[#070B19] border-b border-[#1D2B4E] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-[#FDB827]" />
          <h2 className="font-display text-base sm:text-lg font-bold text-[#F4F7FC] tracking-wide">
            Top Props del Día
          </h2>
        </div>
        <span className="text-xs text-[#9BAAD0]">
          Mayor probabilidad proyectada · Toca un prop para ir al partido
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 divide-[#1D2B4E]">
        {topProps.map((item, idx) => {
          const meta = CATEGORY_META[item.category];
          const Icon = meta.icon;
          const pct = item.probability * 100;
          const isHigh = pct >= 70;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectGame?.(item.gameId)}
              className={cn(
                "text-left p-4 bg-[#0D152B] hover:bg-[#121D3A] transition-colors cursor-pointer flex flex-col justify-between gap-3 border-b border-[#1D2B4E]",
                idx % 3 !== 2 && "lg:border-r",
                idx % 2 === 0 && "sm:border-r lg:border-r"
              )}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border",
                      meta.badgeClass
                    )}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{meta.label}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#9BAAD0] tabular-data">
                    {item.matchupLabel}
                  </span>
                </div>

                <div>
                  <p className="text-sm font-bold text-[#F4F7FC] truncate">
                    {item.entityName}
                  </p>
                  <p className="text-xs text-[#C7D2EE] font-medium">
                    {item.label}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      "font-display text-2xl font-bold tabular-data leading-none",
                      isHigh ? "text-emerald-400" : "text-[#FDB827]"
                    )}
                  >
                    {pct.toFixed(1)}%
                  </span>
                  <div className="flex items-center gap-1 text-[11px] text-[#9BAAD0] tabular-data">
                    {item.hitRate && item.hitRate.games > 0 ? (
                      <span>
                        Acierto: <strong className="text-[#F4F7FC]">{item.hitRate.hits}/{item.hitRate.games}</strong>
                      </span>
                    ) : (
                      <span>{item.subtitle}</span>
                    )}
                    <ArrowDownRight className="w-3 h-3 text-[#7082AD]" />
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#070B19] overflow-hidden border border-[#1D2B4E]">
                  <div
                    className={cn(
                      "h-full transition-all duration-200",
                      isHigh ? "bg-emerald-400" : "bg-[#FDB827]"
                    )}
                    style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
                  />
                </div>

                {item.hitRate && item.hitRate.games > 0 && (
                  <p className="text-[11px] text-[#9BAAD0] truncate">
                    {item.subtitle}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
