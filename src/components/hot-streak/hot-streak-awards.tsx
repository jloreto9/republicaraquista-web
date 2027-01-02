"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Thermometer,
  Activity,
} from "lucide-react";
import type { HotStreakAwardItem, HotStreakAwards } from "@/types/hot-streak";
import { getMlbFallbackHeadshotUrl } from "@/lib/constants";

interface HotStreakAwardsProps {
  awards: HotStreakAwards;
  wins: number;
  losses: number;
  minSampleLabel: string;
}

interface AwardCardConfig {
  key: keyof HotStreakAwards;
  title: string;
  subtitle: string;
  accentColor: string;
  icon: typeof TrendingUp;
  emptyReason: (wins: number, losses: number, minSampleLabel: string) => string;
}

const AWARD_CARDS: readonly AwardCardConfig[] = [
  {
    key: "carrying",
    title: "Cargando al Equipo",
    subtitle: "Mejor marca en victorias",
    accentColor: "#34D399",
    icon: TrendingUp,
    emptyReason: (wins, _losses, minSampleLabel) =>
      wins === 0
        ? "Sin victorias en el lapso seleccionado."
        : `Ningún jugador alcanzó ${minSampleLabel} con muestra en victorias.`,
  },
  {
    key: "weakLink",
    title: "Eslabón Débil",
    subtitle: "Menor marca en derrotas",
    accentColor: "#F87171",
    icon: TrendingDown,
    emptyReason: (_wins, losses, minSampleLabel) =>
      losses === 0
        ? "Sin derrotas en el lapso seleccionado."
        : `Ningún jugador alcanzó ${minSampleLabel} con muestra en derrotas.`,
  },
  {
    key: "thermometer",
    title: "Termómetro G-P",
    subtitle: "Mayor diferencial G vs P",
    accentColor: "#FDB827",
    icon: Thermometer,
    emptyReason: (wins, losses, minSampleLabel) =>
      wins === 0 || losses === 0
        ? "Se requieren victorias y derrotas en el lapso."
        : `Sin jugadores con muestra en ambos resultados (${minSampleLabel}).`,
  },
  {
    key: "metronome",
    title: "El Metrónomo",
    subtitle: "Menor variación juego a juego",
    accentColor: "#38BDF8",
    icon: Activity,
    emptyReason: (_wins, _losses, minSampleLabel) =>
      `Se requieren al menos 3 apariciones y ${minSampleLabel}.`,
  },
];

function AwardCard({
  config,
  item,
  wins,
  losses,
  minSampleLabel,
}: {
  config: AwardCardConfig;
  item: HotStreakAwardItem | null;
  wins: number;
  losses: number;
  minSampleLabel: string;
}) {
  const [photoError, setPhotoError] = useState(false);
  const Icon = config.icon;
  const photoUrl = item
    ? photoError
      ? getMlbFallbackHeadshotUrl(item.playerId)
      : item.playerPhoto
    : "";

  return (
    <article
      className="bg-[#0D152B] border border-[#1D2B4E] rounded-md p-3.5 sm:p-4 flex flex-col justify-between min-h-[132px]"
      style={{ borderTopWidth: "2px", borderTopColor: config.accentColor }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-bold tracking-tight text-[#F4F7FC] leading-tight">
            {config.title}
          </h3>
          <p className="text-[11px] text-[#7082AD] mt-0.5 leading-snug">
            {config.subtitle}
          </p>
        </div>
        <Icon
          className="w-4 h-4 shrink-0 mt-0.5"
          style={{ color: config.accentColor }}
          aria-hidden="true"
        />
      </div>

      {item ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-md bg-[#121D3A] border border-[#1D2B4E] overflow-hidden relative shrink-0">
              <Image
                src={photoUrl}
                alt={item.playerName}
                fill
                sizes="40px"
                className="object-cover"
                onError={() => setPhotoError(true)}
                unoptimized
              />
            </div>
            <div className="min-w-0">
              <Link
                href={`/jugadores?player=${item.playerId}`}
                className="block text-[13px] font-semibold text-[#F4F7FC] hover:text-[#FDB827] transition-colors truncate"
              >
                {item.playerName}
              </Link>
              <p className="text-[11px] text-[#9BAAD0] tabular-nums truncate mt-0.5">
                {item.detail}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div
              className="font-display text-2xl font-bold tabular-nums leading-none"
              style={{ color: config.accentColor }}
            >
              {item.formatted}
            </div>
            <div className="text-[11px] text-[#7082AD] tabular-nums mt-1">
              {item.sampleLabel}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 pt-2.5 border-t border-[#1D2B4E]">
          <p className="text-xs text-[#7082AD] leading-snug">
            {config.emptyReason(wins, losses, minSampleLabel)}
          </p>
        </div>
      )}
    </article>
  );
}

export function HotStreakAwardsGrid({
  awards,
  wins,
  losses,
  minSampleLabel,
}: HotStreakAwardsProps) {
  return (
    <section
      aria-label="Indicadores contextuales en victorias y derrotas"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3"
    >
      {AWARD_CARDS.map((config) => (
        <AwardCard
          key={config.key}
          config={config}
          item={awards[config.key]}
          wins={wins}
          losses={losses}
          minSampleLabel={minSampleLabel}
        />
      ))}
    </section>
  );
}
