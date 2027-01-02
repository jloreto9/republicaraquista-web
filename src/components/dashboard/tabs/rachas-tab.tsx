"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  RachasTabData,
  BatterStreakItem,
  PitcherStreakItem,
  TeamStreakItem,
} from "@/types/streaks";
import {
  Flame,
  ShieldCheck,
  Target,
  TrendingUp,
  TrendingDown,
  Swords,
  Zap,
  Users,
} from "lucide-react";
import { getMlbFallbackHeadshotUrl } from "@/lib/constants";

interface RachasTabProps {
  data?: RachasTabData;
}

export function RachasTab({ data }: RachasTabProps) {
  const [filter, setFilter] = useState<"all" | "batters" | "pitchers" | "team">("all");

  if (!data) {
    return (
      <div className="p-6 rounded-md bg-[#0D152B] border border-[#1D2B4E] text-center text-[#9BAAD0] text-[13px]">
        Información de rachas activas no disponible en este momento.
      </div>
    );
  }

  const { teamStreaks, hittingStreaks, onBaseStreaks, pitchingStreaks } = data;
  const totalBatterStreaks =
    (hittingStreaks?.length || 0) + (onBaseStreaks?.length || 0);
  const totalPitcherStreaks = pitchingStreaks?.length || 0;

  return (
    <div className="space-y-5">
      {/* Encabezado y selector de filtro */}
      <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Flame className="w-4 h-4 text-[#FDB827] shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base font-bold text-[#F4F7FC] tracking-tight">
              Rachas activas · LVBP
            </h3>
            <p className="text-xs text-[#9BAAD0]">
              Seguidillas individuales y colectivas de Leones del Caracas
            </p>
          </div>
          <Link
            href="/rachas"
            className="text-xs font-semibold text-[#FDB827] hover:text-[#E5A31A] transition-colors shrink-0 ml-2"
          >
            Termómetro de Rachas →
          </Link>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto shrink-0 bg-[#070B19] p-1 rounded-md border border-[#1D2B4E]">
          {[
            { id: "all" as const, label: "Todo" },
            { id: "batters" as const, label: "Bateo", badge: totalBatterStreaks },
            { id: "pitchers" as const, label: "Pitcheo", badge: totalPitcherStreaks },
            { id: "team" as const, label: "Equipo" },
          ].map((tab) => {
            const isActive = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-[#FDB827] text-[#070B19] font-bold"
                    : "text-[#9BAAD0] hover:text-[#F4F7FC] hover:bg-[#121D3A]"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded tabular-data ${
                      isActive
                        ? "bg-[#070B19]/20 text-[#070B19] font-bold"
                        : "bg-[#121D3A] text-[#9BAAD0]"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sección 1: Rachas colectivas */}
      {(filter === "all" || filter === "team") && teamStreaks && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
            <h4 className="text-[13px] font-bold text-[#F4F7FC]">
              Rachas colectivas · Leones del Caracas
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <TeamStreakCard item={teamStreaks.general} title="Racha general" />
            <TeamStreakCard item={teamStreaks.home} title="Fortaleza Monumental" />
            <TeamStreakCard item={teamStreaks.away} title="En la carretera" />
          </div>

          {teamStreaks.rivals && teamStreaks.rivals.length > 0 && (
            <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-3">
              <div className="flex items-center justify-between border-b border-[#1D2B4E] pb-2.5">
                <div className="flex items-center gap-2">
                  <Swords className="w-3.5 h-3.5 text-[#FDB827]" aria-hidden="true" />
                  <span className="text-[13px] font-bold text-[#F4F7FC]">
                    Rachas activas frente a rivales
                  </span>
                </div>
                <span className="text-xs text-[#7F91BD]">Series particulares</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {teamStreaks.rivals.map((rival, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-md bg-[#070B19] border border-[#1D2B4E] flex items-center justify-between hover:border-[#2A3D6B] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {rival.lastResult?.rivalLogo ? (
                        <div className="w-7 h-7 rounded bg-[#0D152B] border border-[#1D2B4E] flex items-center justify-center p-1 shrink-0 overflow-hidden relative">
                          <Image
                            src={rival.lastResult.rivalLogo}
                            alt={rival.category}
                            width={22}
                            height={22}
                            className="object-contain"
                          />
                        </div>
                      ) : (
                        <div className="w-7 h-7 rounded bg-[#0D152B] border border-[#1D2B4E] flex items-center justify-center text-xs text-[#7F91BD] shrink-0">
                          VS
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#F4F7FC] truncate">
                          {rival.category}
                        </div>
                        <div className="text-xs text-[#7F91BD] truncate tabular-data">
                          {rival.details}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-bold tabular-data shrink-0 ${
                        rival.trend === "winning"
                          ? "bg-emerald-500/15 text-[#34D399] border border-emerald-500/35"
                          : rival.trend === "losing"
                          ? "bg-rose-500/15 text-[#F87171] border border-rose-500/35"
                          : "bg-[#121D3A] text-[#9BAAD0]"
                      }`}
                    >
                      {rival.streak}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Sección 2: Bateadores encendidos */}
      {(filter === "all" || filter === "batters") && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h4 className="text-[13px] font-bold text-[#F4F7FC]">
                Bateadores encendidos · Seguidillas ofensivas
              </h4>
            </div>
            <span className="text-xs text-[#7F91BD]">
              Mínimo 2 juegos consecutivos
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9BAAD0]">
              <span className="w-2 h-2 rounded-full bg-[#FDB827]" aria-hidden="true" />
              <span>Juegos consecutivos conectando de hit</span>
            </div>

            {hittingStreaks && hittingStreaks.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {hittingStreaks.map((b) => (
                  <BatterStreakCard key={b.playerId} streak={b} badgeType="hit" />
                ))}
              </div>
            ) : (
              <EmptyStreakNotice message="No hay bateadores con racha activa de 2 o más juegos con hit en este momento." />
            )}
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9BAAD0]">
              <span className="w-2 h-2 rounded-full bg-[#34D399]" aria-hidden="true" />
              <span>Juegos consecutivos embasándose (Hit, BB o HBP)</span>
            </div>

            {onBaseStreaks && onBaseStreaks.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {onBaseStreaks.map((b) => (
                  <BatterStreakCard key={b.playerId} streak={b} badgeType="on_base" />
                ))}
              </div>
            ) : (
              <EmptyStreakNotice message="No hay bateadores con racha activa de 3 o más juegos embasándose." />
            )}
          </div>
        </section>
      )}

      {/* Sección 3: Brazos intocables */}
      {(filter === "all" || filter === "pitchers") && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#FDB827]" aria-hidden="true" />
              <h4 className="text-[13px] font-bold text-[#F4F7FC]">
                Brazos intocables · Bullpen y abridores
              </h4>
            </div>
            <span className="text-xs text-[#7F91BD]">
              Apariciones sin permitir carreras limpias (0.00 ERA)
            </span>
          </div>

          {pitchingStreaks && pitchingStreaks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {pitchingStreaks.map((p) => (
                <PitcherStreakCard key={p.playerId} streak={p} />
              ))}
            </div>
          ) : (
            <EmptyStreakNotice message="No hay lanzadores con racha activa de apariciones consecutivas en blanco." />
          )}
        </section>
      )}
    </div>
  );
}

function TeamStreakCard({ item, title }: { item: TeamStreakItem; title: string }) {
  const isWinning = item.trend === "winning";
  const isLosing = item.trend === "losing";

  return (
    <div className="p-4 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-2 flex flex-col justify-between hover:border-[#2A3D6B] transition-colors">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-[#F4F7FC]">{title}</span>
        <span
          className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold tabular-data ${
            isWinning
              ? "bg-emerald-500/15 text-[#34D399] border border-emerald-500/35"
              : isLosing
              ? "bg-rose-500/15 text-[#F87171] border border-rose-500/35"
              : "bg-[#121D3A] text-[#9BAAD0] border border-[#1D2B4E]"
          }`}
        >
          {isWinning ? (
            <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : isLosing ? (
            <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
          ) : null}
          <span>{item.streak}</span>
        </span>
      </div>

      <div className="pt-1 tabular-data">
        <div className="text-xs text-[#9BAAD0]">{item.details}</div>
        {item.lastResult && (
          <div className="text-xs text-[#7F91BD] mt-0.5">
            Último: {item.lastResult.score} vs {item.lastResult.rival} (
            {item.lastResult.won ? "G" : "P"})
          </div>
        )}
      </div>
    </div>
  );
}

function BatterStreakCard({
  streak,
  badgeType,
}: {
  streak: BatterStreakItem;
  badgeType: "hit" | "on_base";
}) {
  const [photoError, setPhotoError] = useState(false);
  const photoUrl = photoError
    ? getMlbFallbackHeadshotUrl(streak.playerId)
    : streak.playerPhoto;

  return (
    <div className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex items-center justify-between gap-3 hover:border-[#2A3D6B] transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-12 h-12 rounded-md bg-white border border-[#1D2B4E] overflow-hidden relative shrink-0">
          <Image
            src={photoUrl}
            alt={streak.playerName}
            fill
            className="object-cover"
            onError={() => setPhotoError(true)}
            unoptimized
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Link
              href={`/jugadores?player=${streak.playerId}`}
              className="text-[13px] font-bold text-[#F4F7FC] hover:text-[#FDB827] transition-colors truncate"
            >
              {streak.playerName}
            </Link>
            <span className="text-[11px] px-1.5 py-0.2 rounded bg-[#121D3A] text-[#9BAAD0] border border-[#1D2B4E]">
              {streak.position}
            </span>
          </div>
          <div className="text-xs text-[#9BAAD0] mt-0.5 truncate tabular-data">
            {streak.statsSummary}
          </div>
          <div className="flex items-center gap-1 text-xs text-[#FDB827] mt-0.5">
            {badgeType === "hit" ? (
              <span className="flex items-center gap-1">
                <Flame className="w-3 h-3 text-[#FDB827]" aria-hidden="true" />
                <span>Racha activa de hits</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[#34D399]">
                <Target className="w-3 h-3 text-[#34D399]" aria-hidden="true" />
                <span>Racha activa embasándose</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="font-display text-2xl font-bold tabular-data text-[#FDB827] leading-none">
          {streak.streakLength}
        </div>
        <div className="text-xs text-[#7F91BD] mt-0.5">Juegos</div>
      </div>
    </div>
  );
}

function PitcherStreakCard({ streak }: { streak: PitcherStreakItem }) {
  const [photoError, setPhotoError] = useState(false);
  const photoUrl = photoError
    ? getMlbFallbackHeadshotUrl(streak.playerId)
    : streak.playerPhoto;

  return (
    <div className="p-3.5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex items-center justify-between gap-3 hover:border-[#2A3D6B] transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-12 h-12 rounded-md bg-white border border-[#1D2B4E] overflow-hidden relative shrink-0">
          <Image
            src={photoUrl}
            alt={streak.playerName}
            fill
            className="object-cover"
            onError={() => setPhotoError(true)}
            unoptimized
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Link
              href={`/jugadores?player=${streak.playerId}`}
              className="text-[13px] font-bold text-[#F4F7FC] hover:text-[#FDB827] transition-colors truncate"
            >
              {streak.playerName}
            </Link>
            <span className="text-[11px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-[#34D399] border border-emerald-500/30">
              {streak.role}
            </span>
          </div>
          <div className="text-xs text-[#9BAAD0] mt-0.5 truncate tabular-data">
            {streak.statsSummary}
          </div>
          <div className="flex items-center gap-1 text-xs text-[#34D399] mt-0.5">
            <ShieldCheck className="w-3 h-3 text-[#34D399]" aria-hidden="true" />
            <span>0.00 ERA en el tramo</span>
          </div>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="font-display text-2xl font-bold tabular-data text-[#34D399] leading-none">
          {streak.streakLength}
        </div>
        <div className="text-xs text-[#7F91BD] mt-0.5">Apariciones</div>
      </div>
    </div>
  );
}

function EmptyStreakNotice({ message }: { message: string }) {
  return (
    <div className="p-4 rounded-md bg-[#070B19] border border-[#1D2B4E] text-center text-[#9BAAD0] text-[13px]">
      {message}
    </div>
  );
}
