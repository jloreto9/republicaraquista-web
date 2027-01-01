"use client";

import Link from "next/link";
import {
  LeonesStatsPhase,
  LEONES_STATS_PHASES,
} from "@/types/leones-stats";

interface PhaseSwitchProps {
  activePhase: LeonesStatsPhase;
  availablePhases: LeonesStatsPhase[];
  /** Si se provee `basePath`, renderiza `<Link>` SSR con `?phase=...`. */
  basePath?: string;
  /** Parámetros extra de query para preservar en `<Link>`. */
  extraQuery?: Record<string, string | undefined>;
  /** Si se provee `onChange`, renderiza botones controlados en cliente. */
  onChange?: (phase: LeonesStatsPhase) => void;
  className?: string;
}

/**
 * Switch condicional de fase (Temporada Regular / Play-In / Round Robin / Final).
 * Solo se renderiza cuando hay 2 o más fases disponibles con juegos finalizados.
 */
export function PhaseSwitch({
  activePhase,
  availablePhases,
  basePath,
  extraQuery,
  onChange,
  className = "",
}: PhaseSwitchProps) {
  const options = LEONES_STATS_PHASES.filter((p) =>
    availablePhases.includes(p.id)
  );
  if (options.length <= 1) return null;

  const buildHref = (phaseId: LeonesStatsPhase) => {
    const params = new URLSearchParams();
    params.set("phase", phaseId);
    if (extraQuery) {
      for (const [k, v] of Object.entries(extraQuery)) {
        if (v) params.set(k, v);
      }
    }
    return `${basePath ?? "/"}?${params.toString()}`;
  };

  return (
    <nav
      aria-label="Fase de temporada"
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
    >
      {options.map((phase) => {
        const isSelected = phase.id === activePhase;
        const cls = `px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border cursor-pointer ${
          isSelected
            ? "bg-[#FDB827] text-[#070B14] border-[#FDB827] font-semibold"
            : "bg-[#11192E] text-[#9BAAD0] border-white/[0.08] hover:text-[#F4F7FC] hover:border-white/[0.16]"
        }`;

        if (onChange) {
          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => onChange(phase.id)}
              aria-pressed={isSelected}
              className={cls}
            >
              {phase.label}
            </button>
          );
        }

        return (
          <Link
            key={phase.id}
            href={buildHref(phase.id)}
            scroll={false}
            aria-current={isSelected ? "page" : undefined}
            className={cls}
          >
            {phase.label}
          </Link>
        );
      })}
    </nav>
  );
}
