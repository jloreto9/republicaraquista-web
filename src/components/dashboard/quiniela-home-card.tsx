"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import type { QuinielaSlateResponse } from "@/types/quiniela";

export function QuinielaHomeCard() {
  const [slate, setSlate] = useState<QuinielaSlateResponse | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/quiniela/slate", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: QuinielaSlateResponse | null) => {
        if (active && data) setSlate(data);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  const hasVotedToday = Boolean(
    slate?.mode === "live" &&
      slate.games.some((g) => g.userPick !== null)
  );

  let title = "La Quiniela Caraquista · Pronósticos LVBP";
  let subtitle = "Elige los ganadores de la jornada y compite en la tabla de la Cueva";
  let cta = "Jugar en 30s";

  if (slate) {
    if (slate.mode === "live" && !hasVotedToday) {
      title = `Quiniela abierta: ${slate.games.length} ${slate.games.length === 1 ? "juego" : "juegos"} hoy`;
      subtitle = slate.retoLeones
        ? "Reto Leones activo · Vence al modelo y suma puntos en la tabla"
        : "Elige los ganadores de la jornada antes del playball";
      cta = "Jugar en 30s";
    } else if (slate.mode === "live" && hasVotedToday) {
      title = "Tus pronósticos de hoy están guardados";
      subtitle = slate.profile?.position
        ? `@${slate.profile.alias} · Posición #${slate.profile.position} (${slate.profile.totalPoints} pts)`
        : "Revisa el consenso de la Cueva o comparte tu tarjeta HD";
      cta = "Ver / Compartir";
    } else {
      title = "La Quiniela Caraquista · Tabla y Modo Práctica";
      subtitle = slate.topLeader
        ? `Líder actual: @${slate.topLeader.alias} (${slate.topLeader.totalPoints} pts)`
        : "Practica con la última jornada jugada y prepárate para el próximo juego";
      cta = "Ver Tabla / Práctica";
    }
  }

  return (
    <Link
      href="/quiniela"
      className="flex flex-col justify-between gap-2 rounded-lg border border-[#FDB827]/35 bg-[#0D152B] px-4 py-3 transition-colors hover:border-[#FDB827]/70 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Trophy
          className="mt-0.5 h-4 w-4 shrink-0 text-[#FDB827]"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#F4F7FC]">{title}</p>
          <p className="text-xs text-[#9BAAD0]">{subtitle}</p>
        </div>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#FDB827] transition-colors hover:text-[#E5A31A]">
        <span>{cta}</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
